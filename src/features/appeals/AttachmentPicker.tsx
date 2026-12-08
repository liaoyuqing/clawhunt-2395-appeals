import { useEffect, useRef, useState } from "react";
import { Alert, Button } from "tdesign-react";
import type { Attachment } from "../../types";
import { formatSize } from "../../domain/labels";
import { checkAttachmentBatch, isImage, MAX_ATTACHMENTS } from "../../domain/validation";

export interface AttachmentPickerProps {
  value: Attachment[];
  onChange: (next: Attachment[]) => void;
}

let counter = 0;
const nextId = () => {
  counter += 1;
  return `LOCAL-${counter}`;
};

export function toAttachment(file: File): Attachment {
  return {
    id: nextId(),
    name: file.name,
    mime: file.type,
    size: file.size,
    previewUrl: isImage(file.type) ? URL.createObjectURL(file) : undefined,
  };
}

/** 附件选择：最多 5 个、单个不超过 10MB、仅图片与 PDF，超出名额与不合格文件逐条提示。 */
export function AttachmentPicker({ value, onChange }: AttachmentPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  // 预览用的 blob: URL 只指向本机选中的文件，组件卸载时统一释放，避免长期占用与跨页面残留
  const liveUrls = useRef<string[]>([]);

  useEffect(() => {
    const urls = liveUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.length = 0;
    };
  }, []);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    const result = checkAttachmentBatch(value, incoming);
    setErrors(result.errors);
    if (result.accepted.length > 0) {
      const added = result.accepted.map(toAttachment);
      added.forEach((item) => {
        if (item.previewUrl) liveUrls.current.push(item.previewUrl);
      });
      onChange([...value, ...added]);
    }
  };

  const remove = (id: string) => {
    setErrors([]);
    const removed = value.find((item) => item.id === id);
    if (removed?.previewUrl) {
      URL.revokeObjectURL(removed.previewUrl);
      liveUrls.current = liveUrls.current.filter((url) => url !== removed.previewUrl);
    }
    onChange(value.filter((item) => item.id !== id));
  };

  return (
    <div className="attachment-picker">
      <div className="attachment-picker__actions">
        <Button
          theme="default"
          variant="outline"
          onClick={() => inputRef.current?.click()}
          data-testid="attachment-trigger"
        >
          选择附件
        </Button>
        <span className="attachment-picker__hint">
          支持图片与 PDF，单个不超过 10MB，最多 {MAX_ATTACHMENTS} 个（已选 {value.length} 个）
        </span>
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,application/pdf"
        className="attachment-picker__input"
        data-testid="attachment-input"
        onChange={(event) => {
          handleFiles(event.target.files);
          event.target.value = "";
        }}
      />
      {errors.length > 0 ? (
        <div role="alert" aria-live="assertive">
          <Alert
            theme="error"
            className="attachment-picker__error"
          message={errors.map((item) => (
            <div key={item} data-testid="attachment-error">
              {item}
            </div>
          ))}
        />
        </div>
      ) : null}
      {value.length > 0 ? (
        <ul className="attachment-picker__list" data-testid="attachment-list">
          {value.map((item) => (
            <li key={item.id} className="attachment-chip">
              {item.previewUrl ? (
                <img src={item.previewUrl} alt={item.name} className="attachment-chip__thumb" />
              ) : (
                <span className="attachment-chip__thumb attachment-chip__thumb--pdf">PDF</span>
              )}
              <span className="attachment-chip__name">{item.name}</span>
              <span className="attachment-chip__size">{formatSize(item.size)}</span>
              <button
                type="button"
                className="attachment-chip__remove"
                aria-label={`移除 ${item.name}`}
                onClick={() => remove(item.id)}
              >
                移除
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

