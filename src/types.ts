export type Role = "advisor" | "supervisor" | "owner";

export type AppealKind = "collision" | "weak_override";

export type AppealStatus =
  | "pending"
  | "granted"
  | "kept"
  | "withdrawn"
  | "different_company"
  | "merged";

export type LeadStage = "new" | "contacted" | "qualified" | "visiting" | "signed";

export interface FollowUp {
  at: string;
  summary: string;
}

export interface LeadParty {
  leadId: string;
  companyName: string;
  teamId: string;
  teamName: string;
  reporterName: string;
  registeredAt: string;
  stage: LeadStage;
  followUps: FollowUp[];
}

export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  previewUrl?: string;
}

export interface DecisionRecord {
  verdict: AppealStatus;
  opinion: string;
  decidedBy: string;
  decidedAt: string;
}

export interface AppealRecord {
  id: string;
  kind: AppealKind;
  status: AppealStatus;
  myParty: LeadParty;
  otherParty: LeadParty;
  evidence: string;
  attachments: Attachment[];
  createdAt: string;
  initiatorName: string;
  crossTeam: boolean;
  decision?: DecisionRecord;
}

export interface LeadPair {
  myLead: LeadParty;
  matchedLead: LeadParty;
}

