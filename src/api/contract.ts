import type { AppealKind, AppealRecord, Attachment, LeadPair, Role } from "../types";

export interface Actor {
  id: string;
  name: string;
  role: Role;
}

export interface CreateAppealInput {
  myLeadId: string;
  matchedLeadId: string;
  evidence: string;
  attachments: Attachment[];
  actor: Actor;
}

export type DecisionVerdict = "granted" | "kept";
export type DuplicateVerdict = "different_company" | "merged";

export interface DecideAppealInput {
  appealId: string;
  verdict: DecisionVerdict | DuplicateVerdict;
  opinion: string;
  actor: Actor;
}

export interface AppealsApi {
  listMyAppeals(actor: Actor): Promise<AppealRecord[]>;
  listPendingAppeals(kind: AppealKind, actor: Actor): Promise<AppealRecord[]>;
  listLeadPairs(): Promise<LeadPair[]>;
  createAppeal(input: CreateAppealInput): Promise<AppealRecord>;
  withdrawAppeal(appealId: string, actor: Actor): Promise<AppealRecord>;
  decideAppeal(input: DecideAppealInput): Promise<AppealRecord>;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

