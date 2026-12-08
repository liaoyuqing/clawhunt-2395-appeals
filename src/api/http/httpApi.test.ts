import { afterEach, describe, expect, it, vi } from "vitest";
import { createHttpApi } from "./httpApi";
import type { Actor } from "../contract";

const actor: Actor = { id: "U-1001", name: "顾问甲", role: "advisor" };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("真实后端适配器只按会话鉴权", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("请求带会话 Cookie，且不发送任何身份头与角色字段", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));
    const api = createHttpApi("https://gateway.example.com");
    await api.listMyAppeals(actor);
    const [url, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://gateway.example.com/sales/appeals?scope=mine");
    expect(init.credentials).toBe("include");
    // 请求头只有 Content-Type：身份、角色、actor id 一律不出现在请求里，凭据只有会话 Cookie
    expect(Object.keys(init.headers as Record<string, string>)).toEqual(["Content-Type"]);
    expect(JSON.stringify(init.headers)).not.toContain("U-1001");
    expect(JSON.stringify(init.headers)).not.toContain("advisor");
  });

  it("所有写接口同样不携带身份头，操作人只由网关会话决定", async () => {
    // 每次调用返回新的 Response：Response 的 body 只能读一次
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => jsonResponse({}));
    const api = createHttpApi("https://gateway.example.com");
    await api.createAppeal({ myLeadId: "L-1", matchedLeadId: "L-2", evidence: "x".repeat(20), attachments: [], actor });
    await api.decideAppeal({ appealId: "A-1", verdict: "granted", opinion: "证据一致，判给申诉人。", actor });
    for (const [, init] of spy.mock.calls as [string, RequestInit][]) {
      expect(Object.keys(init.headers as Record<string, string>)).toEqual(["Content-Type"]);
      expect(init.credentials).toBe("include");
    }
  });

  it("网关的 403 文案原样抛给界面，前端不自行放行", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ detail: "仅主管可裁决" }, 403),
    );
    const api = createHttpApi("https://gateway.example.com");
    await expect(api.decideAppeal({ appealId: "A-1", verdict: "granted", opinion: "证据一致", actor })).rejects.toMatchObject({
      status: 403,
      message: "仅主管可裁决",
    });
  });
});
