import type { AppealKind, Role } from "../../types";
import type { AppealsApi } from "../../api";
import { ACTORS } from "../../api";
import { AdvisorView } from "./AdvisorView";
import { SupervisorView } from "./SupervisorView";

export interface AppealsPageProps {
  role: Role;
  api: AppealsApi;
  initialMatchedLeadId?: string;
  initialOpenId?: string;
  initialTab?: AppealKind;
}

/** /sales/appeals 页面入口：按当前账号角色渲染顾问视角或主管/会所负责人视角。 */
export function AppealsPage({ role, api, initialMatchedLeadId, initialOpenId, initialTab }: AppealsPageProps) {
  const actor = ACTORS[role];
  if (role === "advisor") {
    return ( <AdvisorView api={api} actor={actor} initialMatchedLeadId={initialMatchedLeadId} /> );
  }
  return (
    <SupervisorView api={api} actor={actor} initialTab={initialTab} initialOpenId={initialOpenId} />
  );
}

