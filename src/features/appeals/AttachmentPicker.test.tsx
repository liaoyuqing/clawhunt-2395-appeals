import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Attachment } from "../../types";
import { AttachmentPicker } from "./AttachmentPicker";
import { ONE_MB, makeFiles } from "../../test/factories";

function Harness() {
  const [files, setFiles] = useState<Attachment[]>([]);
  return (
    <div>
      <AttachmentPicker value={files} onChange={setFiles} />
      <span data-testid="accepted-count">{files.length}</span>
    </div>
  );
}

const input = () => screen.getByTestId("attachment-input") as HTMLInputElement;

describe("AttachmentPicker（AC4：附件数量与大小限制）", () => {
  it("一次选择 6 个文件时只加入 5 个并提示第 6 个未加入", () => {
    render(<Harness />);
    fireEvent.change(input(), {
      target: {
        files: makeFiles(
          Array.from({ length: 6 }, (_, index) => ({
            name: `现场照片-${index + 1}.png`,
            type: "image/png",
            size: 300 * 1024,
          })),
        ),
      },
    });
    expect(screen.getByTestId("attachment-error")).toHaveTextContent("本次选择 6 个，未加入 1 个");
    expect(screen.getByTestId("accepted-count")).toHaveTextContent("5");
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });

  it("单个附件超过 10MB 时阻止上传并提示", () => {
    render(<Harness />);
    fireEvent.change(input(), {
      target: { files: makeFiles([{ name: "合同扫描件.pdf", type: "application/pdf", size: 10 * ONE_MB + 2048 }]) },
    });
    expect(screen.getByTestId("attachment-error")).toHaveTextContent("单个附件不超过 10MB");
    expect(screen.getByTestId("accepted-count")).toHaveTextContent("0");
  });

  it("类型不在图片/PDF 白名单时阻止上传", () => {
    render(<Harness />);
    fireEvent.change(input(), {
      target: { files: makeFiles([{ name: "leads.csv", type: "text/csv", size: 2048 }]) },
    });
    expect(screen.getByTestId("attachment-error")).toHaveTextContent("仅支持图片或 PDF");
    expect(screen.getByTestId("accepted-count")).toHaveTextContent("0");
  });

  it("5 个 10MB 以内图片可以正常加入列表", () => {
    render(<Harness />);
    fireEvent.change(input(), {
      target: {
        files: makeFiles(
          Array.from({ length: 5 }, (_, index) => ({
            name: `拜访记录-${index + 1}.png`,
            type: "image/png",
            size: 400 * 1024,
          })),
        ),
      },
    });
    expect(screen.queryByTestId("attachment-error")).toBeNull();
    expect(screen.getByTestId("accepted-count")).toHaveTextContent("5");
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });

  it("已有 4 个时再选 2 个只加入 1 个，已有附件不受影响", () => {
    render(<Harness />);
    fireEvent.change(input(), {
      target: {
        files: makeFiles(
          Array.from({ length: 4 }, (_, index) => ({
            name: `材料-${index + 1}.pdf`,
            type: "application/pdf",
            size: 100 * 1024,
          })),
        ),
      },
    });
    expect(screen.getByTestId("accepted-count")).toHaveTextContent("4");
    fireEvent.change(input(), {
      target: {
        files: makeFiles([
          { name: "补充-1.png", type: "image/png", size: 1000 },
          { name: "补充-2.png", type: "image/png", size: 1000 },
        ]),
      },
    });
    const error = screen.getByTestId("attachment-error");
    expect(error).toHaveTextContent("最多上传 5 个附件，当前已有 4 个，本次选择 2 个，未加入 1 个");
    expect(error.closest("[role='alert']")).not.toBeNull();
    expect(error.closest("[aria-live='assertive']")).not.toBeNull();
    expect(screen.getByTestId("accepted-count")).toHaveTextContent("5");
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });
});

