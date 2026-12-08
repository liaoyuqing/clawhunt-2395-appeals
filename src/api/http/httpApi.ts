import type { AppealKind, AppealRecord, LeadPair } from "../../types";
import type { Actor, AppealsApi, CreateAppealInput, DecideAppealInput } from "../contract";
import { ApiError } from "../contract";

const json = { "Content-Type": "application/json" };

async function parse<T>(response: Response): Promise<T> {
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const detail = (body as { detail?: string; message?: string } | null)?.detail;
    const message = (body as { message?: string } | null)?.message;
    throw new ApiError(response.status, detail ?? message ?? `请求失败（${response.status}）`);
  }
  return body as T;
}

/**
 * 真实后端适配器。路径与 mock 的方法一一对应，后端就绪后把 VITE_API_BASE 指向网关即可切换。
 * 鉴权完全由网关会话 Cookie 承担（fetch 带 credentials: "include"）：本层**不发送任何
 * 身份头与角色字段**，操作人与角色一律由网关按会话解析；页面传入的 actor 只用于
 * 与 mock 实现保持同一份接口签名，真实适配器不把它写进请求。
 */
export function createHttpApi(baseUrl: string): AppealsApi {
  const url = (path: string) => `${baseUrl.replace(/\/$/, "")}${path}`;
  const headers = (_actor: Actor) => ({ ...json });

  return {
    async listMyAppeals(actor) {
      const response = await fetch(url("/sales/appeals?scope=mine"), { headers: headers(actor), credentials: "include" });
      return parse<AppealRecord[]>(response);
    },
    async listPendingAppeals(kind: AppealKind, actor) {
      const response = await fetch(url(`/sales/appeals/pending?kind=${kind}`), { headers: headers(actor), credentials: "include" });
      return parse<AppealRecord[]>(response);
    },
    async listLeadPairs() {
      const response = await fetch(url("/sales/leads/pairs"), { credentials: "include" });
      return parse<LeadPair[]>(response);
    },
    async createAppeal(input: CreateAppealInput) {
      const response = await fetch(url("/sales/appeals"), {
        method: "POST",
        headers: headers(input.actor),
        credentials: "include",
        body: JSON.stringify({
          my_lead_id: input.myLeadId,
          matched_lead_id: input.matchedLeadId,
          evidence: input.evidence,
          attachment_ids: input.attachments.map((item) => item.id),
        }),
      });
      return parse<AppealRecord>(response);
    },
    async withdrawAppeal(appealId: string, actor) {
      const response = await fetch(url(`/sales/appeals/${appealId}/withdraw`), {
        method: "POST",
        headers: headers(actor),
        credentials: "include",
      });
      return parse<AppealRecord>(response);
    },
    async decideAppeal(input: DecideAppealInput) {
      const response = await fetch(url(`/sales/appeals/${input.appealId}/decision`), {
        method: "POST",
        headers: headers(input.actor),
        credentials: "include",
        body: JSON.stringify({ verdict: input.verdict, opinion: input.opinion }),
      });
      return parse<AppealRecord>(response);
    },
  };
}

