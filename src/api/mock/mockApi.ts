import type { AppealKind, AppealRecord, LeadPair } from "../../types";
import { validateEvidence, validateOpinion, MAX_ATTACHMENTS, MAX_ATTACHMENT_BYTES } from "../../domain/validation";
import type { Actor, AppealsApi, CreateAppealInput, DecideAppealInput } from "../contract";
import { ApiError } from "../contract";
import { findLead, seedLeadPairs } from "../fixtures";
import { seedAppeals } from "./seed";

export interface MockApiOptions {
  latency?: number;
  appeals?: AppealRecord[];
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** mock 侧的「签发身份表」：角色由 id 决定，客户端传来的 role 只作声明，不一致直接拒绝。 */
const SERVER_ACTOR_ROLES: Record<string, Actor["role"]> = {
  "U-1001": "advisor",
  "U-2001": "supervisor",
  "U-3001": "owner",
};

function resolveActor(actor: Actor): Actor {
  const role = SERVER_ACTOR_ROLES[actor.id];
  if (!role) throw new ApiError(401, "未知操作人");
  if (role !== actor.role) throw new ApiError(403, "操作人角色与签发身份不一致");
  return { ...actor, role };
}

/**
 * 内存 mock：行为对齐真实服务端的最小约束（证据字数、附件上限、状态机、权限、跨团队裁决）。
 * 前端禁用只是体验层，越权请求在这里会被 403/409 拒绝。
 */
export function createMockApi(options: MockApiOptions = {}): AppealsApi {
  const latency = options.latency ?? 0;
  let appeals: AppealRecord[] = options.appeals ? [...options.appeals] : seedAppeals();
  let sequence = 0;
  const pairs = seedLeadPairs();

  const findAppeal = (appealId: string): AppealRecord => {
    const found = appeals.find((item) => item.id === appealId);
    if (!found) throw new ApiError(404, "申诉不存在或已删除");
    return found;
  };

  const replace = (next: AppealRecord): AppealRecord => {
    appeals = appeals.map((item) => (item.id === next.id ? next : item));
    return next;
  };

  return {
    async listMyAppeals(actor: Actor): Promise<AppealRecord[]> {
      await wait(latency);
      return appeals.filter((item) => item.initiatorName === actor.name);
    },

    async listPendingAppeals(kind: AppealKind): Promise<AppealRecord[]> {
      await wait(latency);
      return appeals.filter((item) => item.kind === kind && item.status === "pending");
    },

    async listLeadPairs(): Promise<LeadPair[]> {
      await wait(latency);
      return pairs;
    },

    async createAppeal(input: CreateAppealInput): Promise<AppealRecord> {
      await wait(latency);
      resolveActor(input.actor);
      const evidenceError = validateEvidence(input.evidence);
      if (evidenceError) throw new ApiError(400, evidenceError);
      if (input.attachments.length > MAX_ATTACHMENTS) {
        throw new ApiError(400, `最多上传 ${MAX_ATTACHMENTS} 个附件`);
      }
      const oversized = input.attachments.find((item) => item.size > MAX_ATTACHMENT_BYTES);
      if (oversized) throw new ApiError(400, `单个附件不超过 10MB：${oversized.name}`);
      const myParty = findLead(input.myLeadId);
      const otherParty = findLead(input.matchedLeadId);
      if (!myParty || !otherParty) throw new ApiError(404, "线索不存在");
      const duplicated = appeals.some(
        (item) =>
          item.kind === "collision" &&
          item.status === "pending" &&
          item.myParty.leadId === input.myLeadId &&
          item.otherParty.leadId === input.matchedLeadId,
      );
      if (duplicated) throw new ApiError(409, "同一对被撞线索已有待裁决申诉");
      sequence += 1;
      const created: AppealRecord = {
        id: `AP-9${String(sequence).padStart(3, "0")}`,
        kind: "collision",
        status: "pending",
        myParty,
        otherParty,
        evidence: input.evidence.trim(),
        attachments: input.attachments,
        createdAt: new Date().toISOString(),
        initiatorName: input.actor.name,
        crossTeam: myParty.teamId !== otherParty.teamId,
      };
      appeals = [created, ...appeals];
      return created;
    },

    async withdrawAppeal(appealId: string, actor: Actor): Promise<AppealRecord> {
      await wait(latency);
      resolveActor(actor);
      const appeal = findAppeal(appealId);
      if (appeal.initiatorName !== actor.name) throw new ApiError(403, "只能撤回本人发起的申诉");
      if (appeal.status !== "pending") throw new ApiError(409, "仅待裁决的申诉可以撤回");
      return replace({ ...appeal, status: "withdrawn" });
    },

    async decideAppeal(input: DecideAppealInput): Promise<AppealRecord> {
      await wait(latency);
      resolveActor(input.actor);
      const appeal = findAppeal(input.appealId);
      if (appeal.status !== "pending") throw new ApiError(409, "该申诉已裁决，不能重复提交");
      if (input.actor.role === "advisor") throw new ApiError(403, "顾问无权裁决申诉");
      if (input.actor.role === "supervisor" && appeal.crossTeam) {
        throw new ApiError(403, "跨团队申诉需会所负责人裁决");
      }
      // 「判给申诉人」与「维持原归属」都需不少于 10 字意见；疑似重复的两个动作不需意见。
      const needsOpinion = input.verdict === "granted" || input.verdict === "kept";
      if (needsOpinion) {
        const opinionError = validateOpinion(input.opinion);
        if (opinionError) throw new ApiError(400, opinionError);
      }
      return replace({
        ...appeal,
        status: input.verdict,
        decision: {
          verdict: input.verdict,
          opinion: input.opinion.trim(),
          decidedBy: input.actor.name,
          decidedAt: new Date().toISOString(),
        },
      });
    },
  };
}
