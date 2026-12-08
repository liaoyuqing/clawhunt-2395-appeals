import type { Attachment } from "../types";

/** jsdom 里不真正读取文件内容，只构造带 size/type 的 File 供 upload 逻辑判定。 */
export function makeFile(name: string, type: string, size: number): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

export function makeFiles(list: Array<{ name: string; type: string; size: number }>): File[] {
  return list.map((item) => makeFile(item.name, item.type, item.size));
}

export const ONE_MB = 1024 * 1024;

export function pdfAttachment(name: string, size = 512 * 1024): Attachment {
  return { id: `ATT-${name}`, name, mime: "application/pdf", size };
}

