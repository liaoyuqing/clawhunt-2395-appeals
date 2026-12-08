import React from "react";
import ReactDOM from "react-dom/client";
import "tdesign-react/es/style/index.css";
import "./styles.css";
import { App } from "./app/App";
import { createApi, isMockDemo } from "./api";
import type { AppealKind, Role } from "./types";

// URL 参数只服务于 demo（本机 mock）：真实网关模式下身份与权限由会话决定，不读 role/tab 参数
const params = new URLSearchParams(window.location.search);
const demo = isMockDemo();
const roleParam = demo ? params.get("role") : null;
const role: Role | undefined =
  roleParam === "supervisor" || roleParam === "owner" ? roleParam : demo ? "advisor" : undefined;
const tab: AppealKind | undefined = demo
  ? params.get("tab") === "duplicate"
    ? "weak_override"
    : "collision"
  : undefined;

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App
      api={createApi()}
      initialRole={role}
      initialMatchedLeadId={demo ? params.get("matched_lead_id") ?? undefined : undefined}
      initialOpenId={demo ? params.get("open") ?? undefined : undefined}
      initialTab={tab}
      demoMode={demo}
    />
  </React.StrictMode>,
);

