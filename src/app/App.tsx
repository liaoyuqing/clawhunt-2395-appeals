import { useState } from "react";
import { Radio } from "tdesign-react";
import type { AppealKind, Role } from "../types";
import type { AppealsApi } from "../api";
import { AppealsPage } from "../features/appeals/AppealsPage";

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: "advisor", label: "顾问视角" },
  { value: "supervisor", label: "主管视角" },
  { value: "owner", label: "会所负责人视角" },
];

export interface AppProps {
  api: AppealsApi;
  initialRole?: Role;
  initialMatchedLeadId?: string;
  initialOpenId?: string;
  initialTab?: AppealKind;
  demoMode?: boolean;
}

export function App({
  api,
  initialRole = "advisor",
  initialMatchedLeadId,
  initialOpenId,
  initialTab,
  demoMode = true,
}: AppProps) {
  const [role, setRole] = useState<Role>(initialRole);

  const changeRole = (next: Role) => {
    setRole(next);
    const url = new URL(window.location.href);
    url.searchParams.set("role", next);
    if (next === "advisor") url.searchParams.delete("open");
    window.history.replaceState(null, "", url.toString());
  };

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <div className="app-brand">
          <span className="app-brand__mark">MS</span>
          <span className="app-brand__name">会员空间平台</span>
          <span className="app-brand__tag">业务员工作台 v1</span>
        </div>
        {demoMode ? (
        <div className="role-switch" data-testid="role-switch">
          <span className="role-switch__label">当前视角</span>
          <Radio.Group
            value={role}
            onChange={(value) => changeRole(value as Role)}
            variant="default-filled"
          >
            {ROLE_OPTIONS.map((option) => (
              <Radio key={option.value} value={option.value}>
                {option.label}
              </Radio>
            ))}
          </Radio.Group>
        </div>
        ) : null}
      </header>
      <nav className="app-nav">
        <span>招商管理</span>
        <span className="app-nav__sep">/</span>
        <span className="app-nav__current">撞单申诉</span>
        <code className="app-nav__path">/sales/appeals</code>
      </nav>
      <main className="app-main">
        <AppealsPage
          role={role}
          api={api}
          initialMatchedLeadId={initialMatchedLeadId}
          initialOpenId={initialOpenId}
          initialTab={initialTab}
        />
      </main>
    </div>
  );
}

