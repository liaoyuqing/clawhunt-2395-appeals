import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AttachmentPicker } from "./AttachmentPicker";
import type { Attachment } from "../../types";

function png(name: string, size = 1024): File {
  const file = new File([new Uint8Array(size)], name, { type: "image/png" });
  return file;
}

describe("AttachmentPicker 的 blob 预览生命周期", () => {
  it("删除附件时释放对应的 blob URL", async () => {
    const created: string[] = [];
    const revoked: string[] = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
      const url = `blob:preview-${created.length + 1}`;
      created.push(url);
      return url;
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation((url: string) => {
      revoked.push(url);
    });

    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<AttachmentPicker value={[]} onChange={onChange} />);
    await user.upload(screen.getByTestId("attachment-input"), png("a.png"));
    const first = onChange.mock.calls[0][0] as Attachment[];
    expect(created).toHaveLength(1);
    rerender(<AttachmentPicker value={first} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "移除 a.png" }));
    expect(revoked).toContain(created[0]);
  });

  it("组件卸载时释放仍在列表里的 blob URL", async () => {
    const created: string[] = [];
    const revoked: string[] = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
      const url = `blob:preview-${created.length + 1}`;
      created.push(url);
      return url;
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation((url: string) => {
      revoked.push(url);
    });
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender, unmount } = render(<AttachmentPicker value={[]} onChange={onChange} />);
    await user.upload(screen.getByTestId("attachment-input"), png("b.png"));
    const first = onChange.mock.calls[0][0] as Attachment[];
    rerender(<AttachmentPicker value={first} onChange={onChange} />);
    unmount();
    expect(revoked).toContain(created[0]);
  });
});
