import { useCallback, useEffect, useState } from "react";
import { Alert, Button, MessagePlugin, Tabs } from "tdesign-react";
import type { AppealKind, AppealRecord } from "../../types";
import type { Actor, AppealsApi } from "../../api";
import { ApiError } from "../../api";
import { STATUS_LABEL, formatDateTime } from "../../domain/labels";
import { DecisionDrawer } from "./DecisionDrawer";

const { TabPanel } = Tabs;

export interface SupervisorViewProps {
  api: AppealsApi;
  actor: Actor;
  initialTab?: AppealKind;
  initialOpenId?: string;
}

export function SupervisorView({ api, actor, initialTab, initialOpenId }: SupervisorViewProps) {
  const [tab, setTab] = useState<AppealKind>(initialTab ?? "collision");
  const [lists, setLists] = useState<Record<AppealKind, AppealRecord[]>>({
    collision: [],
    weak_override: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AppealRecord | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [collision, weak] = await Promise.all([
        api.listPendingAppeals("collision", actor),
        api.listPendingAppeals("weak_override", actor),
      ]);
      setLists({ collision, weak_override: weak });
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

  useEffect(() => {
    if (!initialOpenId || loading) return;
    const found = [...lists.collision, ...lists.weak_override].find((item) => item.id === initialOpenId);
    if (found) {
      setSelected(found);
      setTab(found.kind);
    }
  }, [initialOpenId, loading, lists]);

  const handleDecided = (record: AppealRecord) => {
    setLists((prev) => ({
      collision: prev.collision.filter((item) => item.id !== record.id),
      weak_override: prev.weak_override.filter((item) => item.id !== record.id),
    }));
    setSelected(null);
    MessagePlugin.success(`已提交：${STATUS_LABEL[record.status]}`);
  };

  const table = (kind: AppealKind) => {
    const rows = lists[kind];
    if (loading) return <div className="panel__loading">加载中…</div>;
    if (rows.length === 0) {
      return <div className="panel__empty" data-testid={`empty-${kind}`}>暂无待裁决记录</div>;
    }
    return (
      <table className="data-table">
        <thead>
          <tr>
            <th>双方企业</th>
            <th>团队关系</th>
            <th>发起人</th>
            <th>发起时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((appeal) => (
            <tr key={appeal.id} data-testid={`pending-row-${appeal.id}`}>
              <td>
                <div className="cell-company">
                  {appeal.myParty.companyName}
                  <span className="cell-vs">vs</span>
                  {appeal.otherParty.companyName}
                </div>
                <div className="cell-sub">{appeal.id}</div>
              </td>
              <td>
                <span className={`team-tag${appeal.crossTeam ? " team-tag--cross" : ""}`}>
                  {appeal.crossTeam ? "跨团队" : "同团队"}
                </span>
              </td>
              <td>{appeal.initiatorName}</td>
              <td className="cell-time">{formatDateTime(appeal.createdAt)}</td>
              <td>
                <Button
                  theme="primary"
                  variant="text"
                  onClick={() => setSelected(appeal)}
                  data-testid={`btn-open-${appeal.id}`}
                >
                  打开裁决
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <div className="view" data-testid="supervisor-view">
      <div className="view__head">
        <div>
          <h1>待裁决</h1>
          <p>撞单申诉与疑似重复抽查分开处理，跨团队申诉由会所负责人裁决。</p>
        </div>
      </div>

      {error ? <Alert theme="error" message={error} className="view__alert" /> : null}

      <section className="panel">
        <Tabs value={tab} onChange={(value) => setTab(value as AppealKind)} data-testid="pending-tabs">
          <TabPanel value="collision" label={`撞单申诉（${lists.collision.length}）`}>
            {table("collision")}
          </TabPanel>
          <TabPanel value="weak_override" label={`疑似重复抽查（${lists.weak_override.length}）`}>
            {table("weak_override")}
          </TabPanel>
        </Tabs>
      </section>

      <DecisionDrawer
        appeal={selected}
        actor={actor}
        api={api}
        onClose={() => setSelected(null)}
        onDecided={handleDecided}
      />
    </div>
  );
}

