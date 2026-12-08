import { describe, expect, it } from "vitest";
import {
  EVIDENCE_MIN_CHARS,
  OPINION_MIN_CHARS,
  checkAttachmentBatch,
  countChars,
  validateEvidence,
  validateOpinion,
} from "./validation";
import { makeFile, makeFiles, ONE_MB, pdfAttachment } from "../test/factories";

describe("countChars", () => {
  it("按 Unicode 码点计数并忽略首尾空白", () => {
    expect(countChars("  撞单申诉  ")).toBe(4);
    expect(countChars("ab 12")).toBe(5);
    expect(countChars("")).toBe(0);
  });
});

describe("validateEvidence", () => {
  it("19 字被拒绝、20 字通过（AC4 表单字数下限）", () => {
    const nineteen = "甲".repeat(EVIDENCE_MIN_CHARS - 1);
    const twenty = "甲".repeat(EVIDENCE_MIN_CHARS);
    expect(validateEvidence(nineteen)).toContain("不少于 20 字");
    expect(validateEvidence(twenty)).toBeNull();
  });
});

describe("validateOpinion", () => {
  it("空意见与 9 字被拒绝、10 字通过（AC2 裁决意见下限）", () => {
    expect(validateOpinion("")).toContain("不少于 10 字");
    expect(validateOpinion("甲".repeat(OPINION_MIN_CHARS - 1))).not.toBeNull();
    expect(validateOpinion("甲".repeat(OPINION_MIN_CHARS))).toBeNull();
  });
});

describe("checkAttachmentBatch", () => {
  const png = (name: string) => makeFile(name, "image/png", 256 * 1024);

  it("6 个文件超过 5 个上限时只收 5 个并提示未加入 1 个（AC4）", () => {
    const result = checkAttachmentBatch([], makeFiles([
      { name: "1.png", type: "image/png", size: 1024 },
      { name: "2.png", type: "image/png", size: 1024 },
      { name: "3.png", type: "image/png", size: 1024 },
      { name: "4.png", type: "image/png", size: 1024 },
      { name: "5.png", type: "image/png", size: 1024 },
      { name: "6.png", type: "image/png", size: 1024 },
    ]));
    expect(result.errors.join("")).toContain("最多上传 5 个附件，当前已有 0 个，本次选择 6 个，未加入 1 个");
    expect(result.accepted).toHaveLength(5);
    expect(result.accepted.map((file) => file.name)).toEqual(["1.png", "2.png", "3.png", "4.png", "5.png"]);
  });

  it("单个 10MB 以上被拒绝，10MB 整通过（AC4 边界）", () => {
    const tooBig = checkAttachmentBatch([], [makeFile("over.pdf", "application/pdf", 10 * ONE_MB + 1)]);
    expect(tooBig.errors.join("")).toContain("单个附件不超过 10MB");
    expect(tooBig.accepted).toHaveLength(0);

    const exact = checkAttachmentBatch([], [makeFile("exact.pdf", "application/pdf", 10 * ONE_MB)]);
    expect(exact.errors).toHaveLength(0);
    expect(exact.accepted).toHaveLength(1);
  });

  it("非图片/PDF 类型被拒绝", () => {
    const result = checkAttachmentBatch([], [makeFile("note.txt", "text/plain", 1024)]);
    expect(result.errors.join("")).toContain("仅支持图片或 PDF");
    expect(result.accepted).toHaveLength(0);
  });

  it("已有 4 个时再选 2 个只收 1 个并提示未加入 1 个", () => {
    const existing = [pdfAttachment("a"), pdfAttachment("b"), pdfAttachment("c"), pdfAttachment("d")];
    const result = checkAttachmentBatch(existing, [png("e.png"), png("f.png")]);
    expect(result.errors.join("")).toContain("当前已有 4 个，本次选择 2 个，未加入 1 个");
    expect(result.accepted.map((file) => file.name)).toEqual(["e.png"]);
  });

  it("合法文件被接受并保持顺序", () => {
    const result = checkAttachmentBatch([], [png("a.png"), makeFile("b.pdf", "application/pdf", 2 * ONE_MB)]);
    expect(result.errors).toHaveLength(0);
    expect(result.accepted.map((file) => file.name)).toEqual(["a.png", "b.pdf"]);
  });
});

