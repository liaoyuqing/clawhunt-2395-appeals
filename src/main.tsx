import React from "react";
import ReactDOM from "react-dom/client";
import "tdesign-react/es/style/index.css";
import "./styles.css";
import { App } from "./app/App";
import { createApi } from "./api";
import type { AppealKind, Role } from "./types";

const params = new URLSearchParams(window.location.search);
const roleParam = params.get("role");
const role: Role =
  roleParam === "supervisor" || roleParam === "owner" ? roleParam : "advisor";
const tab: AppealKind = params.get("tab") === "duplicate" ? "weak_override" : "collision";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App
      api={createApi()}
      initialRole={role}
      initialMatchedLeadId={params.get("matched_lead_id") ?? undefined}
      initialOpenId={params.get("open") ?? undefined}
      initialTab={tab}
    />
  </React.StrictMode>,
);

