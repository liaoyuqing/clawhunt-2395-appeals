import type { AppealRecord } from "../../types";
import { attachmentImage, attachmentPdf, buildAppeal } from "../fixtures";

/** 员工「林一舟」是当前顾问账号，其余为同组/跨组同事，均为虚构数据。 */
export function seedAppeals(): AppealRecord[] {
  return [
    buildAppeal({
      id: "AP-2401",
      kind: "collision",
      status: "pending",
      myLeadId: "L-3001",
      otherLeadId: "L-4101",
      initiatorName: "林一舟",
      createdAt: "2026-11-20T10:12:00+08:00",
      evidence:
        "客户在 11 月 12 日由本人首次电话接触并录入系统，对方 11 月 13 日才报备；拜访记录与报价邮件均可核对。",
      attachments: [
        attachmentImage("ATT-1", "现场拜访照片.png", "11-14 到访现场", "#4b7bec"),
        attachmentPdf("ATT-2", "初次沟通纪要.pdf"),
      ],
    }),
    buildAppeal({
      id: "AP-2402",
      kind: "collision",
      status: "pending",
      myLeadId: "L-3001",
      otherLeadId: "L-4103",
      initiatorName: "林一舟",
      createdAt: "2026-11-21T09:40:00+08:00",
      evidence:
        "该集团客户由本人 11 月 12 日先接触总部采购负责人，同组同事 2 天后才建档，且未发生实际拜访。",
      attachments: [attachmentPdf("ATT-3", "客户确认微信记录.pdf")],
    }),
    buildAppeal({
      id: "AP-2403",
      kind: "collision",
      status: "granted",
      myLeadId: "L-3002",
      otherLeadId: "L-4102",
      initiatorName: "林一舟",
      createdAt: "2026-11-18T11:05:00+08:00",
      evidence:
        "本人在 11 月 5 日完成首访并留存签到记录，对方 11 月 7 日才首次联系，按先报备规则应判给本人。",
      attachments: [attachmentImage("ATT-4", "签到表.png", "11-06 签到", "#20b2aa")],
      decision: {
        verdict: "granted",
        opinion: "核验签到记录与拜访纪要属实，线索归属申诉人。",
        decidedBy: "主管 · 陆衡",
        decidedAt: "2026-11-19T10:20:00+08:00",
      },
    }),
    buildAppeal({
      id: "AP-2404",
      kind: "collision",
      status: "withdrawn",
      myLeadId: "L-3003",
      otherLeadId: "L-4104",
      initiatorName: "林一舟",
      createdAt: "2026-11-20T15:22:00+08:00",
      evidence:
        "疑似与本人 11 月 8 日建档的线索重复，客户名称相近，需要主管核对工商信息后确认。",
    }),
    buildAppeal({
      id: "AP-2405",
      kind: "collision",
      status: "kept",
      myLeadId: "L-3003",
      otherLeadId: "L-4104",
      initiatorName: "林一舟",
      createdAt: "2026-11-15T13:10:00+08:00",
      evidence:
        "本人 11 月 8 日先建档并已发送方案，对方主张同一客户应归其所有，请主管核对报备记录。",
      decision: {
        verdict: "kept",
        opinion: "对方报备时间更早且已完成到访，维持原有归属不变。",
        decidedBy: "主管 · 陆衡",
        decidedAt: "2026-11-16T09:30:00+08:00",
      },
    }),
    buildAppeal({
      id: "AP-2501",
      kind: "weak_override",
      status: "pending",
      myLeadId: "L-3001",
      otherLeadId: "L-4104",
      initiatorName: "林一舟",
      createdAt: "2026-11-22T09:15:00+08:00",
      evidence:
        "系统提示与同辉精密仪器疑似重复，两家公司共用同一前台电话，需确认是否为同一主体。",
    }),
    buildAppeal({
      id: "AP-2502",
      kind: "weak_override",
      status: "pending",
      myLeadId: "L-3002",
      otherLeadId: "L-4105",
      initiatorName: "苏蕾",
      createdAt: "2026-11-23T14:48:00+08:00",
      evidence:
        "两家企业登记地址相同但联系人不同，抽查需确认是否应合并为同一线索再分配。",
    }),
  ];
}

