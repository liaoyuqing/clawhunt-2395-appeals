import type { LeadParty } from "../../types";
import { STAGE_LABEL, formatDateTime } from "../../domain/labels";

export interface PartyCardProps {
  party: LeadParty;
  side: "my" | "other";
  title: string;
  earlier: boolean;
}

/** 左右对比中的一栏：报备时间较早的一方加高亮与「先报备」标记。 */
export function PartyCard({ party, side, title, earlier }: PartyCardProps) {
  return (
    <section
      className={`appeal-party${earlier ? " appeal-party--earlier" : ""}`}
      data-testid={`party-card-${side}`}
      data-earlier={earlier ? "true" : "false"}
      aria-label={title}
    >
      <header className="appeal-party__head">
        <span className="appeal-party__side">{title}</span>
        <h3 className="appeal-party__name">{party.companyName}</h3>
        {earlier ? (
          <span className="appeal-party__badge" data-testid={`earlier-badge-${side}`}>
            先报备
          </span>
        ) : null}
      </header>
      <dl className="appeal-party__meta">
        <div>
          <dt>报备时间</dt>
          <dd data-testid={`report-time-${side}`} className="appeal-party__time">
            {formatDateTime(party.registeredAt)}
          </dd>
        </div>
        <div>
          <dt>报备人</dt>
          <dd>{party.reporterName}</dd>
        </div>
        <div>
          <dt>所属团队</dt>
          <dd>{party.teamName}</dd>
        </div>
        <div>
          <dt>当前阶段</dt>
          <dd>{STAGE_LABEL[party.stage]}</dd>
        </div>
      </dl>
      <div className="appeal-party__followups">
        <h4>最近 3 条跟进</h4>
        {party.followUps.length === 0 ? (
          <p className="appeal-party__empty">暂无跟进记录</p>
        ) : (
          <ol>
            {party.followUps.slice(0, 3).map((item) => (
              <li key={`${party.leadId}-${item.at}`}>
                <time>{formatDateTime(item.at)}</time>
                <span>{item.summary}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

