import { Tag } from "tdesign-react";
import type { AppealStatus } from "../../types";
import { STATUS_LABEL, STATUS_THEME } from "../../domain/labels";

export function StatusTag({ status }: { status: AppealStatus }) {
  return (
    <Tag theme={STATUS_THEME[status]} variant="light" data-testid={`status-${status}`}>
      {STATUS_LABEL[status]}
    </Tag>
  );
}

