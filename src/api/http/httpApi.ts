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
 * 鉴权由网关会话 Cookie 承担（fetch 带 credentials: "include"），本层不保存任何密钥。
 * X-Actor_Id 只是联调期把页面身份带给网关的辅助头，网关必须以会话为准并忽略或校验它；
 * 前端从不传角色，角色由服务端按会话解析。
 */
export function createHttpApi(baseUrl: string): AppealsApi {
  const url = (path: string) => `${baseUrl.replace(/\/$/, "")}${path}`;
  const headers = (actor: Actor) => ({ ...json, "X-Actor_Id": actor.id });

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

