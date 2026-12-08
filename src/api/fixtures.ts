import type { AppealRecord, Attachment, LeadPair, LeadParty } from "../types";

const png = (label: string, color: string) =>
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" fill="${color}"/><text x="160" y="105" font-family="sans-serif" font-size="18" fill="#ffffff" text-anchor="middle">${label}</text></svg>`,
  );

export const attachmentImage = (id: string, name: string, label: string, color: string): Attachment => ({
  id,
  name,
  mime: "image/png",
  size: 486_912,
  previewUrl: png(label, color),
});

export const attachmentPdf = (id: string, name: string): Attachment => ({
  id,
  name,
  mime: "application/pdf",
  size: 1_240_320,
});

const lead = (input: LeadParty): LeadParty => input;

export const MY_LEADS: LeadParty[] = [
  lead({
    leadId: "L-3001",
    companyName: "星海智造科技",
    teamId: "T01",
    teamName: "招商一组",
    reporterName: "林一舟",
    registeredAt: "2026-11-12T09:20:00+08:00",
    stage: "qualified",
    followUps: [
      { at: "2026-11-12T10:05:00+08:00", summary: "电话初访，对接人确认有 120 人团队扩建计划" },
      { at: "2026-11-14T15:30:00+08:00", summary: "发送共享办公方案与报价区间，等待内部评审" },
      { at: "2026-11-18T09:10:00+08:00", summary: "约下周到访会所，参观独立办公区" },
    ],
  }),
  lead({
    leadId: "L-3002",
    companyName: "远岚新能源",
    teamId: "T01",
    teamName: "招商一组",
    reporterName: "林一舟",
    registeredAt: "2026-11-05T10:10:00+08:00",
    stage: "visiting",
    followUps: [
      { at: "2026-11-06T14:00:00+08:00", summary: "首次到访，关注 8 人独立办公室与会客室额度" },
      { at: "2026-11-10T11:20:00+08:00", summary: "补充报价单，客户要求保留两周" },
      { at: "2026-11-17T16:45:00+08:00", summary: "客户确认预算，进入合同条款沟通" },
    ],
  }),
  lead({
    leadId: "L-3003",
    companyName: "青禾生物医药",
    teamId: "T02",
    teamName: "招商二组",
    reporterName: "林一舟",
    registeredAt: "2026-11-08T16:40:00+08:00",
    stage: "contacted",
    followUps: [
      { at: "2026-11-09T09:30:00+08:00", summary: "微信沟通，客户需要 6 人工位与实验室展示区" },
      { at: "2026-11-13T13:00:00+08:00", summary: "发送楼层平面图，客户反馈动线合适" },
      { at: "2026-11-19T10:00:00+08:00", summary: "等待客户预算批复，约定月底复访" },
    ],
  }),
];

export const MATCHED_LEADS: LeadParty[] = [
  lead({
    leadId: "L-4101",
    companyName: "云栖数据服务",
    teamId: "T01",
    teamName: "招商一组",
    reporterName: "顾清和",
    registeredAt: "2026-11-13T14:05:00+08:00",
    stage: "contacted",
    followUps: [
      { at: "2026-11-13T16:00:00+08:00", summary: "报备后首次电话，客户表示已与其他顾问接触" },
      { at: "2026-11-15T10:30:00+08:00", summary: "补录客户需求：20 人工位与双会议室" },
    ],
  }),
  lead({
    leadId: "L-4102",
    companyName: "蓝湾精工装备",
    teamId: "T01",
    teamName: "招商一组",
    reporterName: "周敏",
    registeredAt: "2026-11-03T09:00:00+08:00",
    stage: "qualified",
    followUps: [
      { at: "2026-11-03T11:15:00+08:00", summary: "现场拜访，客户关注展厅与接待区" },
      { at: "2026-11-07T14:20:00+08:00", summary: "发送定制方案，客户内部比价中" },
      { at: "2026-11-16T09:40:00+08:00", summary: "客户要求增加独立仓储空间" },
    ],
  }),
  lead({
    leadId: "L-4103",
    companyName: "宏图跨境供应链",
    teamId: "T03",
    teamName: "招商三组",
    reporterName: "郑妍",
    registeredAt: "2026-11-02T11:30:00+08:00",
    stage: "visiting",
    followUps: [
      { at: "2026-11-02T15:00:00+08:00", summary: "集团客户报备，涉及三个业务主体" },
      { at: "2026-11-08T10:10:00+08:00", summary: "到访考察，重点看国际会议厅" },
      { at: "2026-11-20T14:30:00+08:00", summary: "进入报价复核，等待决策人回国" },
    ],
  }),
  lead({
    leadId: "L-4104",
    companyName: "同辉精密仪器",
    teamId: "T02",
    teamName: "招商二组",
    reporterName: "何嘉",
    registeredAt: "2026-11-09T15:20:00+08:00",
    stage: "new",
    followUps: [
      { at: "2026-11-09T17:00:00+08:00", summary: "品牌名相同，初步判断为两家关联企业" },
    ],
  }),
  lead({
    leadId: "L-4105",
    companyName: "睿成影业",
    teamId: "T03",
    teamName: "招商三组",
    reporterName: "郑妍",
    registeredAt: "2026-11-20T10:00:00+08:00",
    stage: "contacted",
    followUps: [
      { at: "2026-11-20T13:40:00+08:00", summary: "客户咨询影棚改造可行性" },
      { at: "2026-11-22T09:05:00+08:00", summary: "补充需求：独立配电与隔音" },
    ],
  }),
];

export function seedLeadPairs(): LeadPair[] {
  const pairs: LeadPair[] = [];
  for (const myLead of MY_LEADS) {
    for (const matchedLead of MATCHED_LEADS) {
      if (myLead.leadId === matchedLead.leadId) continue;
      pairs.push({ myLead, matchedLead });
    }
  }
  return pairs;
}

export function findLead(leadId: string): LeadParty | undefined {
  return [...MY_LEADS, ...MATCHED_LEADS].find((item) => item.leadId === leadId);
}

export interface SeedAppealInput {
  id: string;
  kind: AppealRecord["kind"];
  status: AppealRecord["status"];
  myLeadId: string;
  otherLeadId: string;
  evidence: string;
  createdAt: string;
  initiatorName: string;
  attachments?: Attachment[];
  decision?: AppealRecord["decision"];
}

export function buildAppeal(input: SeedAppealInput): AppealRecord {
  const myParty = findLead(input.myLeadId);
  const otherParty = findLead(input.otherLeadId);
  if (!myParty || !otherParty) throw new Error(`unknown lead in seed ${input.id}`);
  return {
    id: input.id,
    kind: input.kind,
    status: input.status,
    myParty,
    otherParty,
    evidence: input.evidence,
    attachments: input.attachments ?? [],
    createdAt: input.createdAt,
    initiatorName: input.initiatorName,
    crossTeam: myParty.teamId !== otherParty.teamId,
    decision: input.decision,
  };
}

