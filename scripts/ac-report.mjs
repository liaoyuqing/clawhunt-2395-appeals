import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const REPORT = resolve("reports/vitest.json");
const OUT = resolve("docs/checks/ac-states.log");

if (!existsSync(REPORT)) {
  console.error("未找到 reports/vitest.json，请先执行 npm run verify");
  process.exit(1);
}

const report = JSON.parse(readFileSync(REPORT, "utf8"));
const results = report.testResults ?? [];

const EXPECT = {
  AC1: "裁决抽屉中报备时间较早的一方带高亮与先报备标记",
  AC2: "维持原归属未填意见（或不足 10 字）时无法提交",
  AC3: "跨团队申诉在主管视角只读并提示需会所负责人裁决",
  AC4: "附件超过 5 个或单个超过 10MB 时阻止上传并提示",
  "范围": "页面范围与接口边界用例",
  "补充": "校验、状态机与视图补充用例",
};

function tagOf(name) {
  for (const tag of ["AC1", "AC2", "AC3", "AC4"]) {
    if (name.includes(tag)) return tag;
  }
  if (name.includes("列表") || name.includes("表单") || name.includes("Tab") || name.includes("视角")) return "范围";
  return "补充";
}

const rows = [];
for (const file of results) {
  for (const assertion of file.assertionResults ?? []) {
    const name = assertion.fullName ?? assertion.title;
    const tag = tagOf(name);
    rows.push({
      tag,
      name,
      file: String(file.name ?? "")
        .replace(/\\/g, "/")
        .replace(/^.*?(?=src\/)/, "")
        .replace(/^[A-Za-z]:\//, ""),
      expected: EXPECT[tag],
      actual: assertion.status === "passed" ? "用例通过" : `用例失败：${(assertion.failureMessages ?? []).join(" ").slice(0, 200)}`,
      status: assertion.status,
      duration: assertion.duration ?? 0,
    });
  }
}

const passed = rows.filter((row) => row.status === "passed").length;
const failed = rows.length - passed;
const byTag = Object.keys(EXPECT).map((tag) => ({ tag, count: rows.filter((row) => row.tag === tag).length }));

const lines = [
  `# 验收状态日志（生成时间 ${new Date().toISOString()}）`,
  "# 命令：npm run verify（vitest run --reporter=json + scripts/ac-report.mjs）",
  `# 汇总：用例 ${rows.length} 个，通过 ${passed} 个，失败 ${failed} 个；${byTag.map((item) => `${item.tag}=${item.count}`).join(" ")}`,
  "AC|检查项|用例|期望|实测|结果|证据文件",
  ...rows.map((row) => `${row.tag}|${row.name}|${row.file}|${row.expected}|${row.actual}|${row.status === "passed" ? "PASS" : "FAIL"}|docs/screenshots/`),
  "",
  "AC|截图证据|说明",
  "AC1|docs/screenshots/06-ac1-earlier-party-highlighted.png|AP-2401 申诉方 11-12 早于被撞方 11-13，高亮在先报备一方",
  "AC1|docs/screenshots/08-ac3-cross-team-readonly.png|AP-2402 被撞方 11-02 更早，高亮切换到被撞方",
  "AC2|docs/screenshots/07-ac2-opinion-required.png|点击维持原归属且意见为空，提示“裁决意见不少于 10 字，当前 0 字”",
  "AC3|docs/screenshots/08-ac3-cross-team-readonly.png|主管视角跨团队申诉，提示需会所负责人裁决，按钮禁用",
  "AC3|docs/screenshots/09-owner-cross-team-enabled.png|会所负责人视角下同一申诉可裁决",
  "AC4|docs/screenshots/03-ac4-attachment-over-limit.png|一次选择 6 个附件被阻止",
  "AC4|docs/screenshots/04-ac4-attachment-too-large.png|单个 10MB 以上 PDF 被阻止",
  "",
];

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, lines.join("\n"), "utf8");
console.log(`AC 状态日志已写入 docs/checks/ac-states.log（用例 ${rows.length}，通过 ${passed}，失败 ${failed}）`);
if (failed > 0) process.exitCode = 1;

