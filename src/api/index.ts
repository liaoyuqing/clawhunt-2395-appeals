import type { Role } from "../types";
import type { Actor, AppealsApi } from "./contract";
import { createMockApi } from "./mock/mockApi";
import { createHttpApi } from "./http/httpApi";

export type { Actor, AppealsApi, CreateAppealInput, DecideAppealInput, DecisionVerdict, DuplicateVerdict } from "./contract";
export { ApiError } from "./contract";
export { createMockApi } from "./mock/mockApi";

export const ACTORS: Record<Role, Actor> = {
  advisor: { id: "U-1001", name: "林一舟", role: "advisor" },
  supervisor: { id: "U-2001", name: "陆衡", role: "supervisor" },
  owner: { id: "U-3001", name: "沈岚", role: "owner" },
};

/**
 * 演示模式：只有开发态，或在**本机回环地址**上构建并显式 VITE_ALLOW_MOCK=1 时才启用内存 mock。
 * 生产域名上即使误留 VITE_ALLOW_MOCK=1 也不会启用，避免演示数据冒充真实数据。
 */
export function isMockDemo(): boolean {
  if (import.meta.env?.VITE_API_BASE) return false;
  const host = typeof window === "undefined" ? "" : window.location.hostname;
  const loopback = host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
  return Boolean(import.meta.env?.DEV) || (import.meta.env?.VITE_ALLOW_MOCK === "1" && loopback);
}

/**
 * VITE_API_BASE 为空时走内存 mock；设置后走真实网关。
 * VITE_MOCK_LATENCY 用于本地演示延迟，默认 280ms。
 */
export function createApi(): AppealsApi {
  const base = import.meta.env?.VITE_API_BASE;
  if (base) return createHttpApi(base);
  if (!isMockDemo()) {
    // 生产构建兜底：没配网关就不启用内置 mock，避免把演示数据当成真实数据写出去
    throw new Error("未配置 VITE_API_BASE：生产构建不启用内置 mock，请设置网关地址后重新构建");
  }
  const latency = Number(import.meta.env?.VITE_MOCK_LATENCY ?? 280);
  return createMockApi({ latency: Number.isFinite(latency) ? latency : 280 });
}
