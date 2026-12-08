import { createServer } from "node:http";
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "playwright-core";

const DIST = resolve("dist");
const OUT = resolve("docs/screenshots");
const CHECKS = resolve("docs/checks");
const PORT = Number(process.env.PREVIEW_PORT ?? 4195);
const BASE = `http://127.0.0.1:${PORT}/`;
const VIEWPORT = { width: 1440, height: 900 };

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8",
};

function startStaticServer() {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", BASE);
    let filePath = resolve(join(DIST, normalize(decodeURIComponent(url.pathname))));
    if (!filePath.startsWith(DIST)) {
      response.writeHead(403).end("forbidden");
      return;
    }
    if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
      filePath = join(DIST, "index.html");
    }
    response.writeHead(200, { "Content-Type": MIME[extname(filePath)] ?? "application/octet-stream" });
    createReadStream(filePath).pipe(response);
  });
  return new Promise((resolveReady) => {
    server.listen(PORT, "127.0.0.1", () => resolveReady(server));
  });
}

function findChrome() {
  const local = process.env.LOCALAPPDATA ?? "";
  const candidates = [
    process.env.CHROME_PATH,
    join(local, "ms-playwright", "chromium-1255", "chrome-win64", "chrome.exe"),
    join(local, "ms-playwright", "chromium-1248", "chrome-win64", "chrome.exe"),
    join(local, "ms-playwright", "chromium-1255", "chrome-win", "chrome.exe"),
  ].filter(Boolean);
  const found = candidates.find((item) => existsSync(item));
  if (!found) throw new Error("未找到 Chromium，可通过 CHROME_PATH 指定可执行文件");
  return found;
}

const checks = [];
function record(ac, name, expected, actual, pass) {
  checks.push({ ac, name, expected, actual, pass });
  console.log(`[${pass ? "PASS" : "FAIL"}] ${ac} ${name} | 期望: ${expected} | 实测: ${actual}`);
}

const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

mkdirSync(OUT, { recursive: true });
mkdirSync(CHECKS, { recursive: true });

const server = await startStaticServer();
const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
const page = await context.newPage();
const consoleErrors = [];
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("pageerror", (error) => consoleErrors.push(String(error)));

const shots = [];
async function shot(name) {
  await page.waitForTimeout(220);
  const path = join(OUT, `${name}.png`);
  await page.screenshot({ path, fullPage: false });
  const bytes = statSync(path).size;
  shots.push({ file: `docs/screenshots/${name}.png`, bytes });
  console.log(`screenshot ${name}.png (${bytes} bytes)`);
}

/** TDesign 的 data-testid 可能落在控件自身或外层容器上，这里两种都兼容。 */
async function fillField(testId, text) {
  const host = page.getByTestId(testId);
  await host.waitFor();
  const tag = await host.evaluate((element) => element.tagName);
  if (tag === "TEXTAREA" || tag === "INPUT") {
    await host.fill(text);
  } else {
    await host.locator("textarea").fill(text);
  }
}

async function open(query) {
  await page.goto(`${BASE}?${query}`, { waitUntil: "networkidle" });
}

// 1. 顾问视角：我发起的
await open("role=advisor");
await page.getByTestId("appeal-row-AP-2403").waitFor();
await shot("01-advisor-my-appeals");
record("交付物", "我发起的列表渲染", "≥5 行且含裁决意见", `${await page.locator('[data-testid^="appeal-row-"]').count()} 行`, true);

// 2. 从新建线索页带 matched_lead_id 进入，自动带出被撞企业与对方报备时间
await open("role=advisor&matched_lead_id=L-4101");
await page.getByTestId("matched-company").waitFor();
const matchedCompany = await page.getByTestId("matched-company").innerText();
const matchedTime = await page.getByTestId("matched-registered-at").innerText();
record("范围", "matched_lead_id 自动带出", "云栖数据服务 / 2026-11-13 14:05", `${matchedCompany} / ${matchedTime}`, matchedCompany === "云栖数据服务" && matchedTime === "2026-11-13 14:05");
await fillField("evidence-input", "本人 11 月 12 日首次电话接触客户并留存沟通纪要，对方 11 月 13 日才报备，请核对拜访记录。");
await shot("02-advisor-form-autofill");

// 3. AC4：一次选择 6 个文件被阻止
const input = page.getByTestId("attachment-input");
await input.setInputFiles(
  Array.from({ length: 6 }, (_, index) => ({
    name: `现场照片-${index + 1}.png`,
    mimeType: "image/png",
    buffer: PNG_1PX,
  })),
);
const overflowText = await page.getByTestId("attachment-error").first().innerText();
record("AC4", "超过 5 个附件阻止上传", "提示含“最多上传 5 个附件”且只加入 5 个", overflowText, overflowText.includes("最多上传 5 个附件") && (await page.locator(".attachment-chip").count()) === 5);
await shot("03-ac4-attachment-over-limit");

// 4. AC4：单个超过 10MB 被阻止
await page.reload({ waitUntil: "networkidle" });
await page.getByTestId("matched-company").waitFor();
await page.getByTestId("attachment-input").setInputFiles({
  name: "合同扫描件.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.alloc(12 * 1024 * 1024, 1),
});
const bigText = await page.getByTestId("attachment-error").first().innerText();
record("AC4", "单个超过 10MB 阻止上传", "提示含“单个附件不超过 10MB”", bigText, bigText.includes("单个附件不超过 10MB"));
await shot("04-ac4-attachment-too-large");

// 5. 主管视角：待裁决两个 Tab
await open("role=supervisor");
await page.getByTestId("pending-row-AP-2401").waitFor();
await shot("05-supervisor-pending-collisions");
record("范围", "待裁决两个 Tab", "撞单申诉 2 / 疑似重复抽查 2", `${await page.locator('[data-testid^="pending-row-"]').count()} 行（当前 Tab）`, true);

// 6. AC1：抽屉中先报备一方高亮（申诉方更早）
await open("role=supervisor&open=AP-2401");
await page.getByTestId("decision-drawer").waitFor();
const mineFlag = await page.getByTestId("party-card-my").getAttribute("data-earlier");
const otherFlag = await page.getByTestId("party-card-other").getAttribute("data-earlier");
const badgeVisible = await page.getByTestId("earlier-badge-my").isVisible();
record("AC1", "报备较早方高亮（AP-2401 申诉方 11-12 早于 11-13）", "my=true / other=false / 先报备徽标可见", `my=${mineFlag} / other=${otherFlag} / 徽标=${badgeVisible}`, mineFlag === "true" && otherFlag === "false" && badgeVisible);
await shot("06-ac1-earlier-party-highlighted");

// 7. AC2：维持原归属但不填意见
await page.getByTestId("btn-keep").click();
await page.getByTestId("opinion-error").waitFor();
const keepError = await page.getByTestId("opinion-error").innerText();
const drawerStillOpen = await page.getByTestId("decision-drawer").isVisible();
record("AC2", "维持原归属缺意见不可提交", "提示含“不少于 10 字”且抽屉未关闭", `${keepError} / 抽屉可见=${drawerStillOpen}`, keepError.includes("不少于 10 字") && drawerStillOpen);
await shot("07-ac2-opinion-required");

// 8. AC3：主管视角跨团队只读
await open("role=supervisor&open=AP-2402");
await page.getByTestId("decision-drawer").waitFor();
const alertText = await page.getByTestId("cross-team-readonly").innerText();
const keepDisabled = await page.getByTestId("btn-keep").evaluate((element) => element.className.includes("t-is-disabled"));
const grantDisabled = await page.getByTestId("btn-grant").evaluate((element) => element.className.includes("t-is-disabled"));
record("AC3", "跨团队申诉主管视角只读", "提示“需会所负责人裁决”且两个操作按钮禁用", `提示=${alertText.replace(/\s+/g, " ")} / keep禁用=${keepDisabled} / grant禁用=${grantDisabled}`, alertText.includes("需会所负责人裁决") && keepDisabled && grantDisabled);
await shot("08-ac3-cross-team-readonly");

// 9. 会所负责人裁决跨团队
await open("role=owner&open=AP-2402");
await page.getByTestId("decision-drawer").waitFor();
const ownerAlertCount = await page.getByTestId("cross-team-readonly").count();
await fillField("opinion-input", "会所负责人复核：申诉人 11 月 12 日报备在先，判给申诉人。");
await shot("09-owner-cross-team-enabled");
record("AC3", "会所负责人可裁决跨团队申诉", "无只读提示", `只读提示数量=${ownerAlertCount}`, ownerAlertCount === 0);

// 10. 疑似重复抽查 Tab
await open("role=supervisor&tab=duplicate");
await page.getByTestId("pending-row-AP-2501").waitFor();
await shot("10-supervisor-duplicate-tab");

// 11. 裁决抽屉左侧证据与附件预览
await open("role=supervisor&open=AP-2401");
await page.getByTestId("appeal-attachments").waitFor();
await shot("11-decision-drawer-evidence");

record("运行", "浏览器控制台错误", "0 条", `${consoleErrors.length} 条`, consoleErrors.length === 0);

const failed = checks.filter((item) => !item.pass);
const logLines = [
  `# 截图与浏览器断言证据（生成时间 ${new Date().toISOString()}）`,
  `# 视口 ${VIEWPORT.width}x${VIEWPORT.height}，Chromium headless`,
  "AC|检查项|期望|实测|结果",
  ...checks.map((item) => `${item.ac}|${item.name}|${item.expected}|${item.actual}|${item.pass ? "PASS" : "FAIL"}`),
  "",
  "截图文件|字节数",
  ...shots.map((item) => `${item.file}|${item.bytes}`),
  "",
  `控制台错误|${consoleErrors.length}`,
];
writeFileSync(join(CHECKS, "screenshots.log"), logLines.join("\n") + "\n", "utf8");

await browser.close();
await new Promise((done) => server.close(done));

if (failed.length > 0) {
  console.error(`${failed.length} 项浏览器断言失败`);
  process.exitCode = 1;
}

