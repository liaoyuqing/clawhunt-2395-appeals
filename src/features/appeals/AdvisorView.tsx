import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Dialog, MessagePlugin } from "tdesign-react";
import type { AppealRecord } from "../../types";
import type { Actor, AppealsApi } from "../../api";
import { ApiError } from "../../api";
import { formatDateTime } from "../../domain/labels";
import { AppealForm } from "./AppealForm";
import { StatusTag } from "./StatusTag";

export interface AdvisorViewProps {
  api: AppealsApi;
  actor: Actor;
  initialMatchedLeadId?: string;
}

export function AdvisorView({ api, actor, initialMatchedLeadId }: AdvisorViewProps) {
  const [rows, setRows] = useState<AppealRecord[]>([]);
  const [mode, setMode] = useState<"list" | "form">(initialMatchedLeadId ? "form" : "list");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<AppealRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api.listMyAppeals(actor));
      setError(null);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "加载失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  }, [api, actor]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const confirmWithdraw = async () => {
    if (!withdrawTarget) return;
    setBusy(true);
    try {
      await api.withdrawAppeal(withdrawTarget.id, actor);
      MessagePlugin.success("已撤回申诉");
      setWithdrawTarget(null);
      await reload();
    } catch (cause) {
      MessagePlugin.error(cause instanceof ApiError ? cause.message : "撤回失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="view" data-testid="advisor-view">
      <div className="view__head">
        <div>
          <h1>撞单申诉</h1>
          <p>我发起的申诉与处理结果，待裁决期间可撤回。</p>
        </div>
        {mode === "list" ? (
          <Button theme="primary" onClick={() => setMode("form")} data-testid="btn-new-appeal">
            发起申诉
          </Button>
        ) : null}
      </div>

      {error ? <Alert theme="error" message={error} className="view__alert" /> : null}

      {mode === "form" ? (
        <AppealForm
          api={api}
          actor={actor}
          initialMatchedLeadId={initialMatchedLeadId}
          onCreated={(attachmentCount) => {
            MessagePlugin.success(`申诉已提交，附件 ${attachmentCount} 个`);
            setMode("list");
            void reload();
          }}
          onCancel={() => setMode("list")}
        />
      ) : (
        <section className="panel">
          <header className="panel__head">
            <h2>我发起的（{rows.length}）</h2>
            <span className="panel__hint">状态与裁决意见由主管裁决后写回</span>
          </header>
          {loading ? (
            <div className="panel__loading" data-testid="advisor-loading">加载中…</div>
          ) : rows.length === 0 ? (
            <div className="panel__empty" data-testid="advisor-empty">暂无申诉记录</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>被撞企业</th>
                  <th>本人线索</th>
                  <th>发起时间</th>
                  <th>状态</th>
                  <th>裁决意见</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((appeal) => (
                  <tr key={appeal.id} data-testid={`appeal-row-${appeal.id}`}>
                    <td>
                      <div className="cell-company">{appeal.otherParty.companyName}</div>
                      <div className="cell-sub">{appeal.otherParty.teamName}</div>
                    </td>
                    <td>{appeal.myParty.companyName}</td>
                    <td className="cell-time">{formatDateTime(appeal.createdAt)}</td>
                    <td>
                      <StatusTag status={appeal.status} />
                    </td>
                    <td className="cell-opinion" data-testid={`opinion-${appeal.id}`}>
                      {appeal.decision?.opinion ?? "—"}
                    </td>
                    <td>
                      {appeal.status === "pending" ? (
                        <Button
                          theme="danger"
                          variant="text"
                          onClick={() => setWithdrawTarget(appeal)}
                          data-testid={`btn-withdraw-${appeal.id}`}
                        >
                          撤回
                        </Button>
                      ) : (
                        <span className="cell-muted">已处理</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      <Dialog
        visible={Boolean(withdrawTarget)}
        header="撤回申诉"
        confirmBtn={{ content: "确认撤回", loading: busy }}
        cancelBtn="再想想"
        onClose={() => setWithdrawTarget(null)}
        onConfirm={confirmWithdraw}
      >
        <p>撤回后该申诉不再进入裁决队列，且无法恢复。确定撤回吗？</p>
      </Dialog>
    </div>
  );
}

