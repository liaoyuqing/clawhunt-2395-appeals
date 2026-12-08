#!/usr/bin/env node
/**
 * 离线自检：不联网、不起服务、不依赖浏览器，一条命令复现验收相关的核心断言。
 * 用法（仓库根目录）：node scripts/selftest.mjs   退出码 0 表示全绿。
 * 覆盖：CSP 策略（meta 与响应头分工）、mock 种子数据确定性、核心用例离线全绿。
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fails = [];
const ok = (name, cond, detail = "") => {
  if (!cond) fails.push(name + (detail ? " — " + detail : ""));
  console.log((cond ? "PASS" : "FAIL") + "  " + name + (detail ? "  " + detail : ""));
};

// 1) CSP：meta 覆盖可加载资源类指令，frame-ancestors 必须在响应头里
const html = readFileSync(join(root, "index.html"), "utf8");
ok("meta CSP 含 default-src 'self'", /default-src 'self'/.test(html));
ok("meta CSP 不含 unsafe-eval", !/unsafe-eval/.test(html));
const vite = readFileSync(join(root, "vite.config.ts"), "utf8");
ok("响应头 CSP 含 frame-ancestors 'none'", /frame-ancestors 'none'/.test(vite));
ok("响应头 CSP 不含 unsafe-eval", !/unsafe-eval/.test(vite));
ok("不下发 sandbox 指令（allow-same-origin 的 sandbox 对同源文档无隔离收益）", !/sandbox\s+allow-/.test(vite));

// 1b) 生产部署响应头随仓库交付：客户自有云的静态站点无法自行下发响应头
const deployConf = readFileSync(join(root, "deploy/nginx-csp.conf"), "utf8");
ok("生产 CSP 配置含 frame-ancestors 'none'", /frame-ancestors 'none'/.test(deployConf));
ok("生产 CSP 配置含 nosniff", /X-Content-Type-Options\s+"nosniff"/.test(deployConf));
ok("生产 CSP 配置不含 unsafe-eval", !/unsafe-eval/.test(deployConf));
// 预览头与生产配置里的 CSP 字符串必须逐字一致（避免部署时策略漂移）
const extract = (text) => {
  const m = /Content-Security-Policy["']?\s*[:=,]?\s*"([^"]+)"/.exec(text) || /Content-Security-Policy["']?\s*[:=,]?\s*'([^']+)'/.exec(text);
  return m ? m[1] : null;
};
const viteCsp = /export const CSP_HEADER =\s*([\s\S]*?);\n/.exec(vite);
const viteStr = viteCsp ? viteCsp[1].split("+").map((s) => s.trim()).map((s) => s.replace(/^["']|["']$/g, "")).join("") : null;
ok("预览头与生产配置的 CSP 逐字一致", Boolean(viteStr) && deployConf.includes(viteStr), "csp_len=" + (viteStr ? viteStr.length : 0));

// 2) mock 种子数据是固定字面量，不随运行变化
const seed = readFileSync(join(root, "src/api/mock/seed.ts"), "utf8");
ok("mock 种子含固定线索对", /L-4101/.test(seed) && /L-3001/.test(seed));

// 3) 离线跑核心用例（vitest + jsdom，不联网、不起服务）
const out = execFileSync(
  process.execPath,
  [join(root, "node_modules", "vitest", "vitest.mjs"), "run", "--reporter=dot"],
  { cwd: root, encoding: "utf8" },
);
const passed = /Tests\s+(\d+)\s+passed/.exec(out)?.[1] ?? "0";
const failed = /Tests\s+(\d+)\s+failed/.exec(out)?.[1] ?? "0";
ok("离线用例零失败", Number(failed) === 0, "passed=" + passed + " failed=" + failed);
ok("离线用例数量达到 40 条以上", Number(passed) >= 40, "passed=" + passed);

console.log("\nSELFTEST " + (fails.length === 0 ? "OK" : "FAILED") + ": " + (fails.length === 0 ? "all checks passed" : fails.join("; ")));
process.exit(fails.length === 0 ? 0 : 1);
