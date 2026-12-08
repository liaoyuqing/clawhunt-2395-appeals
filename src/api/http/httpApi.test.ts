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

  it("请求带会话 Cookie，且只带身份 id、不带任何角色字段", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));
    const api = createHttpApi("https://gateway.example.com");
    await api.listMyAppeals(actor);
    const [url, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://gateway.example.com/sales/appeals?scope=mine");
    expect(init.credentials).toBe("include");
    const headers = init.headers as Record<string, string>;
    expect(headers["X-Actor_Id"]).toBe("U-1001");
    expect(Object.keys(headers).map((key) => key.toLowerCase())).not.toContain("x-actor-role");
    expect(JSON.stringify(headers)).not.toContain("advisor");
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
