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
 * VITE_API_BASE 为空时走内存 mock；设置后走真实网关。
 * VITE_MOCK_LATENCY 用于本地演示延迟，默认 280ms。
 */
export function createApi(): AppealsApi {
  const base = import.meta.env?.VITE_API_BASE;
  if (base) return createHttpApi(base);
  const devOrExplicit = Boolean(import.meta.env?.DEV) || import.meta.env?.VITE_ALLOW_MOCK === "1";
  if (!devOrExplicit) {
    // 生产构建兜底：没配网关就不启用内置 mock，避免把演示数据当成真实数据写出去
    throw new Error("未配置 VITE_API_BASE：生产构建不启用内置 mock，请设置网关地址后重新构建");
  }
  const latency = Number(import.meta.env?.VITE_MOCK_LATENCY ?? 280);
  return createMockApi({ latency: Number.isFinite(latency) ? latency : 280 });
}

