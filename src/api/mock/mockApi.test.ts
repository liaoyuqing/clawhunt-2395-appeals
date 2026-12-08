import { describe, expect, it } from "vitest";
import { ApiError } from "../contract";
import { createMockApi } from "./mockApi";
import { ACTORS } from "..";
import { findLead } from "../fixtures";
import { ONE_MB, pdfAttachment } from "../../test/factories";

const actor = ACTORS.advisor;
const longEvidence = "本人 11 月 12 日首次电话接触客户并留存沟通纪要，对方 11 月 13 日才报备。";

async function expectApiError(promise: Promise<unknown>, status: number, message?: string) {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await expect(promise).rejects.toMatchObject({ status, ...(message ? { message } : {}) });
}

describe("mock 接口边界", () => {
  it("证据不足 20 字时返回 400", async () => {
    const api = createMockApi({ latency: 0 });
    await expectApiError(
      api.createAppeal({
        myLeadId: "L-3002",
        matchedLeadId: "L-4105",
        evidence: "太短了",
        attachments: [],
        actor,
      }),
      400,
    );
  });

  it("附件超过 5 个或单个超过 10MB 返回 400", async () => {
    const api = createMockApi({ latency: 0 });
    await expectApiError(
      api.createAppeal({
        myLeadId: "L-3002",
        matchedLeadId: "L-4105",
        evidence: longEvidence,
        attachments: Array.from({ length: 6 }, (_, index) => pdfAttachment(`f${index}.pdf`)),
        actor,
      }),
      400,
    );
    await expectApiError(
      api.createAppeal({
        myLeadId: "L-3002",
        matchedLeadId: "L-4105",
        evidence: longEvidence,
        attachments: [pdfAttachment("huge.pdf", 10 * ONE_MB + 1)],
        actor,
      }),
      400,
    );
  });

  it("同一对线索重复提交返回 409", async () => {
    const api = createMockApi({ latency: 0 });
    await expectApiError(
      api.createAppeal({
        myLeadId: "L-3001",
        matchedLeadId: "L-4101",
        evidence: longEvidence,
        attachments: [],
        actor,
      }),
      409,
    );
  });

  it("提交成功后进入本人列表", async () => {
    const api = createMockApi({ latency: 0 });
    const created = await api.createAppeal({
      myLeadId: "L-3002",
      matchedLeadId: "L-4105",
      evidence: longEvidence,
      attachments: [],
      actor,
    });
    const mine = await api.listMyAppeals(actor);
    expect(mine.some((item) => item.id === created.id)).toBe(true);
    expect(created.crossTeam).toBe(true);
  });

  it("非本人或非待裁决的撤回请求被拒绝", async () => {
    const api = createMockApi({ latency: 0 });
    await expectApiError(api.withdrawAppeal("AP-2401", ACTORS.supervisor), 403);
    await expectApiError(api.withdrawAppeal("AP-2403", actor), 409);
  });

  it("主管裁决跨团队申诉被 403 拒绝，会所负责人可以裁决", async () => {
    const api = createMockApi({ latency: 0 });
    await expectApiError(
      api.decideAppeal({
        appealId: "AP-2402",
        verdict: "granted",
        opinion: "双方材料已核对，申诉人先报备。",
        actor: ACTORS.supervisor,
      }),
      403,
      "跨团队申诉需会所负责人裁决",
    );
    const decided = await api.decideAppeal({
      appealId: "AP-2402",
      verdict: "granted",
      opinion: "会所负责人复核：申诉人报备在先，判给申诉人。",
      actor: ACTORS.owner,
    });
    expect(decided.status).toBe("granted");
    expect(decided.decision?.decidedBy).toBe("沈岚");
  });

  it("裁决意见不足 10 字返回 400，重复裁决返回 409", async () => {
    const api = createMockApi({ latency: 0 });
    await expectApiError(
      api.decideAppeal({ appealId: "AP-2401", verdict: "kept", opinion: "同意维持", actor: ACTORS.supervisor }),
      400,
    );
    await expectApiError(
      api.decideAppeal({ appealId: "AP-2401", verdict: "granted", opinion: "同意判给", actor: ACTORS.supervisor }),
      400,
    );
    const decided = await api.decideAppeal({
      appealId: "AP-2401",
      verdict: "kept",
      opinion: "被撞方报备时间更晚，维持原有归属不变。",
      actor: ACTORS.supervisor,
    });
    expect(decided.status).toBe("kept");
    await expectApiError(
      api.decideAppeal({
        appealId: "AP-2401",
        verdict: "kept",
        opinion: "重复提交应当被状态机拒绝。",
        actor: ACTORS.supervisor,
      }),
      409,
    );
  });

it("角色由 mock 侧签发身份决定：未知操作人 401、自称更高角色 403", async () => {
    const api = createMockApi({ latency: 0 });
    await expectApiError(
      api.decideAppeal({
        appealId: "AP-2401",
        verdict: "kept",
        opinion: "未知操作人不得裁决。",
        actor: { id: "U-9999", name: "路人", role: "owner" },
      }),
      401,
      "未知操作人",
    );
    await expectApiError(
      api.decideAppeal({
        appealId: "AP-2402",
        verdict: "granted",
        opinion: "断言自抬角色会被拒绝。",
        actor: { id: "U-2001", name: "陆衡", role: "owner" },
      }),
      403,
      "操作人角色与签发身份不一致",
    );
    const stillPending = await api.listPendingAppeals("collision", ACTORS.supervisor);
    expect(stillPending.some((item) => item.id === "AP-2402")).toBe(true);
  });

  it("线索不存在返回 404", async () => {
    const api = createMockApi({ latency: 0 });
    expect(findLead("L-9999")).toBeUndefined();
    await expectApiError(
      api.createAppeal({
        myLeadId: "L-3001",
        matchedLeadId: "L-9999",
        evidence: longEvidence,
        attachments: [],
        actor,
      }),
      404,
    );
  });
});
