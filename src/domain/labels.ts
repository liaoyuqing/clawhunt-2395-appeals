import type { AppealKind, AppealStatus, LeadStage } from "../types";

export const STATUS_LABEL: Record<AppealStatus, string> = {
  pending: "待裁决",
  granted: "已判给申诉人",
  kept: "维持原归属",
  withdrawn: "已撤回",
  different_company: "已确认不同企业",
  merged: "已合并为同一线索",
};

export const STATUS_THEME: Record<AppealStatus, "default" | "primary" | "success" | "warning" | "danger"> = {
  pending: "warning",
  granted: "success",
  kept: "default",
  withdrawn: "default",
  different_company: "success",
  merged: "primary",
};

export const STAGE_LABEL: Record<LeadStage, string> = {
  new: "新建",
  contacted: "已联系",
  qualified: "已确认商机",
  visiting: "已到访",
  signed: "已签约",
};

export const KIND_LABEL: Record<AppealKind, string> = {
  collision: "撞单申诉",
  weak_override: "疑似重复抽查",
};

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

