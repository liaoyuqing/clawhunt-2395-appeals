import { useEffect, useState } from "react";
import { Alert, Button, Drawer, Textarea } from "tdesign-react";
import type { AppealRecord } from "../../types";
import type { Actor, AppealsApi } from "../../api";
import { ApiError } from "../../api";
import { KIND_LABEL, formatDateTime, formatSize } from "../../domain/labels";
import { OPINION_MIN_CHARS, countChars, isImage, validateOpinion } from "../../domain/validation";
import { PartyCard } from "./PartyCard";

export interface DecisionDrawerProps {
  appeal: AppealRecord | null;
  actor: Actor;
  api: AppealsApi;
  onClose: () => void;
  onDecided: (record: AppealRecord) => void;
}

type Verdict = "granted" | "kept" | "different_company" | "merged";

export function DecisionDrawer({ appeal, actor, api, onClose, onDecided }: DecisionDrawerProps) {
  const [opinion, setOpinion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setOpinion("");
    setError(null);
    setSubmitting(false);
  }, [appeal?.id]);

  const readOnly = Boolean(appeal && actor.role === "supervisor" && appeal.crossTeam);
  const isDuplicate = appeal?.kind === "weak_override";
  const opinionCount = countChars(opinion);

  const earlierSide = (() => {
    if (!appeal) return null;
    const mine = new Date(appeal.myParty.registeredAt).getTime();
    const other = new Date(appeal.otherParty.registeredAt).getTime();
    if (Number.isNaN(mine) || Number.isNaN(other) || mine === other) return null;
    return mine < other ? "my" : "other";
  })();

  const submit = async (verdict: Verdict) => {
    if (!appeal || readOnly || submitting) return;
    // 工单要求「判给申诉人」与「维持原归属」都要填写不少于 10 字意见；
    // 疑似重复的两个抽查动作（确认不同企业 / 合并为同一线索）不属于裁决，不在此列。
    const needsOpinion = verdict === "granted" || verdict === "kept";
    if (needsOpinion) {
      const opinionError = validateOpinion(opinion);
      if (opinionError) {
        setError(opinionError);
        return;
      }
    }
    setError(null);
    setSubmitting(true);
    try {
      const record = await api.decideAppeal({ appealId: appeal.id, verdict, opinion, actor });
      onDecided(record);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "裁决提交失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  const footer = appeal ? (
    <div className="drawer-footer">
      <div role="alert" aria-live="assertive">
        {error ? (
          <Alert theme="error" message={error} data-testid="opinion-error" className="drawer-footer__error" />
        ) : null}
      </div>
      <div className="drawer-footer__actions">
        <Button theme="default" variant="text" onClick={onClose} data-testid="btn-cancel">
          取消
        </Button>
        {isDuplicate ? (
          <>
            <Button
              theme="default"
              variant="outline"
              disabled={readOnly || submitting}
              aria-disabled={readOnly || submitting}
              onClick={() => submit("different_company")}
              data-testid="btn-different-company"
            >
              确认不同企业
            </Button>
            <Button
              theme="primary"
              disabled={readOnly || submitting}
              aria-disabled={readOnly || submitting}
              onClick={() => submit("merged")}
              data-testid="btn-merge-lead"
            >
              合并为同一线索
            </Button>
          </>
        ) : (
          <>
            <Button
              theme="default"
              variant="outline"
              disabled={readOnly || submitting}
              aria-disabled={readOnly || submitting}
              onClick={() => submit("kept")}
              data-testid="btn-keep"
            >
              维持原归属
            </Button>
            <Button
              theme="primary"
              disabled={readOnly || submitting}
              aria-disabled={readOnly || submitting}
              onClick={() => submit("granted")}
              data-testid="btn-grant"
            >
              判给申诉人
            </Button>
          </>
        )}
      </div>
    </div>
  ) : null;

  return (
    <Drawer
      visible={Boolean(appeal)}
      size="920px"
      header={appeal ? `${KIND_LABEL[appeal.kind]} · ${appeal.myParty.companyName} / ${appeal.otherParty.companyName}` : "裁决"}
      footer={footer}
      onClose={onClose}
      destroyOnClose={false}
      className="appeal-drawer"
    >
      {appeal ? (
        <div className="drawer-body" data-testid="decision-drawer">
          <div className="drawer-body__meta">
            <span>申诉单号 {appeal.id}</span>
            <span>发起人 {appeal.initiatorName}</span>
            <span>发起时间 {formatDateTime(appeal.createdAt)}</span>
            <span>状态 {appeal.status === "pending" ? "待裁决" : "已裁决"}</span>
          </div>
          {readOnly ? (
            <Alert
              theme="warning"
              message={
                <div>
                  <div>跨团队申诉，需会所负责人裁决</div>
                  <div style={{ fontSize: 12, opacity: 0.85 }}>
                    当前账号为主管视角，仅可查看双方材料，裁决操作已禁用。
                  </div>
                </div>
              }
              data-testid="cross-team-readonly"
              className="drawer-body__alert"
            />
          ) : null}
          <div className="appeal-compare">
            <PartyCard
              party={appeal.myParty}
              side="my"
              title="申诉方线索"
              earlier={earlierSide === "my"}
            />
            <PartyCard
              party={appeal.otherParty}
              side="other"
              title="被撞方线索"
              earlier={earlierSide === "other"}
            />
          </div>
          <section className="appeal-evidence">
            <h4>申诉证据</h4>
            <p data-testid="evidence-text">{appeal.evidence}</p>
            {appeal.attachments.length > 0 ? (
              <ul className="appeal-evidence__files" data-testid="appeal-attachments">
                {appeal.attachments.map((item) => (
                  <li key={item.id} className="evidence-file">
                    {item.previewUrl && isImage(item.mime) ? (
                      <img src={item.previewUrl} alt={item.name} className="evidence-file__preview" />
                    ) : (
                      <span className="evidence-file__pdf">PDF</span>
                    )}
                    <span className="evidence-file__name">{item.name}</span>
                    <span className="evidence-file__size">{formatSize(item.size)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
          <section className="appeal-opinion">
            <label htmlFor="appeal-opinion-input">
              {isDuplicate ? "抽查说明（可选）" : `裁决意见（不少于 ${OPINION_MIN_CHARS} 字）`}
            </label>
            <Textarea
              id="appeal-opinion-input"
              value={opinion}
              onChange={(value) => {
                setOpinion(String(value));
                setError(null);
              }}
              placeholder={
                isDuplicate ? "可填写抽查说明（可选）" : `请填写不少于 ${OPINION_MIN_CHARS} 字的裁决意见`
              }
              autosize={{ minRows: 3, maxRows: 5 }}
              disabled={readOnly || submitting}
              aria-disabled={readOnly || submitting}
              data-testid="opinion-input"
            />
            <span className="appeal-opinion__count" data-testid="opinion-count">
              当前 {opinionCount} 字
            </span>
          </section>
        </div>
      ) : null}
    </Drawer>
  );
}
