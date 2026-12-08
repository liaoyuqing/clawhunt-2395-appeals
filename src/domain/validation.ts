import type { Attachment } from "../types";

export const MAX_ATTACHMENTS = 5;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const EVIDENCE_MIN_CHARS = 20;
export const OPINION_MIN_CHARS = 10;
export const ACCEPTED_MIME = ["image/png", "image/jpeg", "image/webp", "application/pdf"];

/** 字数按去除首尾空白后的 Unicode 码点计数，中文一个字算一个。 */
export function countChars(value: string): number {
  return Array.from(value.trim()).length;
}

export function validateEvidence(value: string): string | null {
  if (countChars(value) < EVIDENCE_MIN_CHARS) {
    return `证据说明不少于 ${EVIDENCE_MIN_CHARS} 字，当前 ${countChars(value)} 字`;
  }
  return null;
}

export function validateOpinion(value: string): string | null {
  if (countChars(value) < OPINION_MIN_CHARS) {
    return `裁决意见不少于 ${OPINION_MIN_CHARS} 字，当前 ${countChars(value)} 字`;
  }
  return null;
}

export interface AttachmentBatchResult {
  accepted: File[];
  errors: string[];
}

/**
 * 附件准入规则：单批 + 已有总数不超过 5 个；单个不超过 10MB；仅图片与 PDF。
 * 超限的文件整批拒绝，已接受的不会在客户端被裁剪成“看似成功”。
 */
export function checkAttachmentBatch(
  existing: Pick<Attachment, "name">[],
  incoming: File[],
): AttachmentBatchResult {
  const errors: string[] = [];
  const room = MAX_ATTACHMENTS - existing.length;
  if (incoming.length > room) {
    errors.push(
      `最多上传 ${MAX_ATTACHMENTS} 个附件，当前已有 ${existing.length} 个，本次选择 ${incoming.length} 个`,
    );
    return { accepted: [], errors };
  }
  const accepted: File[] = [];
  for (const file of incoming) {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      errors.push(`单个附件不超过 10MB：${file.name}（${formatMegabytes(file.size)}）`);
      continue;
    }
    if (!ACCEPTED_MIME.includes(file.type)) {
      errors.push(`仅支持图片或 PDF：${file.name}`);
      continue;
    }
    accepted.push(file);
  }
  return { accepted, errors };
}

export function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isImage(mime: string): boolean {
  return mime.startsWith("image/");
}

