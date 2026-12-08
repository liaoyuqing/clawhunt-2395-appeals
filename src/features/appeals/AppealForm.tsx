import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Textarea } from "tdesign-react";
import type { Attachment, LeadPair, LeadParty } from "../../types";
import type { Actor, AppealsApi } from "../../api";
import { ApiError } from "../../api";
import { STAGE_LABEL, formatDateTime } from "../../domain/labels";
import { EVIDENCE_MIN_CHARS, countChars, validateEvidence } from "../../domain/validation";
import { AttachmentPicker } from "./AttachmentPicker";

export interface AppealFormProps {
  api: AppealsApi;
  actor: Actor;
  initialMatchedLeadId?: string;
  onCreated: (count: number) => void;
  onCancel: () => void;
}

function uniqueByLead(parties: LeadParty[]): LeadParty[] {
  const seen = new Map<string, LeadParty>();
  for (const party of parties) seen.set(party.leadId, party);
  return [...seen.values()];
}

export function AppealForm({ api, actor, initialMatchedLeadId, onCreated, onCancel }: AppealFormProps) {
  const [pairs, setPairs] = useState<LeadPair[]>([]);
  const [myLeadId, setMyLeadId] = useState("");
  const [matchedLeadId, setMatchedLeadId] = useState("");
  const [evidence, setEvidence] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.listLeadPairs().then((data) => {
      if (cancelled) return;
      setPairs(data);
      const preset = initialMatchedLeadId
        ? data.find((item) => item.matchedLead.leadId === initialMatchedLeadId)
        : undefined;
      const first = preset ?? data[0];
      if (first) {
        setMyLeadId(first.myLead.leadId);
        setMatchedLeadId(first.matchedLead.leadId);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [api, initialMatchedLeadId]);

  const myLeads = useMemo(() => uniqueByLead(pairs.map((item) => item.myLead)), [pairs]);
  const matchedLeads = useMemo(() => uniqueByLead(pairs.map((item) => item.matchedLead)), [pairs]);
  const matchedParty = matchedLeads.find((item) => item.leadId === matchedLeadId);
  const myParty = myLeads.find((item) => item.leadId === myLeadId);
  const evidenceCount = countChars(evidence);

  const sameLead = Boolean(myLeadId) && myLeadId === matchedLeadId;
  const submit = async () => {
    if (submitting) return;
    const evidenceError = validateEvidence(evidence);
    if (evidenceError) {
      setError(evidenceError);
      return;
    }
    if (sameLead) {
      setError("被撞线索不能与本人线索相同");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await api.createAppeal({ myLeadId, matchedLeadId, evidence, attachments, actor });
      onCreated(attachments.length);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "提交失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="appeal-form" data-testid="appeal-form">
      <header className="appeal-form__head">
        <h2>发起撞单申诉</h2>
        <p>提交后进入主管待裁决队列，待裁决期间可撤回。</p>
      </header>

      <div className="field-row">
        <label className="field">
          <span>本人线索</span>
          <select
            aria-label="本人线索"
            value={myLeadId}
            onChange={(event) => setMyLeadId(event.target.value)}
          >
            {myLeads.map((item) => (
              <option key={item.leadId} value={item.leadId}>
                {item.companyName}（{formatDateTime(item.registeredAt)}）
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>被撞线索</span>
          <select
            aria-label="被撞线索"
            value={matchedLeadId}
            onChange={(event) => setMatchedLeadId(event.target.value)}
          >
            {matchedLeads.map((item) => (
              <option key={item.leadId} value={item.leadId}>
                {item.companyName}（{formatDateTime(item.registeredAt)}）
              </option>
            ))}
          </select>
        </label>
      </div>

      {matchedParty ? (
        <div className="matched-preview" data-testid="matched-preview">
          <h3>被撞线索信息（自动带出）</h3>
          <dl>
            <div>
              <dt>被撞企业</dt>
              <dd data-testid="matched-company">{matchedParty.companyName}</dd>
            </div>
            <div>
              <dt>对方报备时间</dt>
              <dd data-testid="matched-registered-at">{formatDateTime(matchedParty.registeredAt)}</dd>
            </div>
            <div>
              <dt>对方报备人</dt>
              <dd>{matchedParty.reporterName}</dd>
            </div>
            <div>
              <dt>所属团队</dt>
              <dd>{matchedParty.teamName}</dd>
            </div>
            <div>
              <dt>当前阶段</dt>
              <dd>{STAGE_LABEL[matchedParty.stage]}</dd>
            </div>
            <div>
              <dt>本人报备时间</dt>
              <dd>{myParty ? formatDateTime(myParty.registeredAt) : "—"}</dd>
            </div>
          </dl>
        </div>
      ) : null}

      <label className="field">
        <span>证据说明（不少于 {EVIDENCE_MIN_CHARS} 字）</span>
        <Textarea
          value={evidence}
          onChange={(value) => setEvidence(String(value))}
          placeholder="说明首次接触时间、沟通方式与可核对的记录，便于主管判断"
          autosize={{ minRows: 4, maxRows: 8 }}
          data-testid="evidence-input"
        />
        <span className={`field__count${evidenceCount < EVIDENCE_MIN_CHARS ? " field__count--warn" : ""}`} data-testid="evidence-count">
          当前 {evidenceCount} 字
        </span>
      </label>

      <AttachmentPicker value={attachments} onChange={setAttachments} />

      {error ? <Alert theme="error" message={error} data-testid="form-error" /> : null}

      <div className="appeal-form__actions">
        <Button theme="default" variant="outline" onClick={onCancel} data-testid="btn-form-cancel">
          取消
        </Button>
        <Button theme="primary" loading={submitting} onClick={submit} data-testid="btn-submit-appeal">
          提交申诉
        </Button>
      </div>
    </section>
  );
}

