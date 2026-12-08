import { defineConfig, type Plugin, type PreviewServer } from "vite";
import react from "@vitejs/plugin-react";

/**
 * 安全响应头策略。
 *
 * 关于 sandbox：本页依赖会话 Cookie（fetch 带 credentials: "include"），
 * sandbox 必须带 allow-same-origin 才能维持文档的同源属性，而
 * 「sandbox + allow-same-origin」组合对同源文档几乎不产生隔离效果（浏览器会
 * 把这类文档视作普通同源文档），只在少数能力上做减法。既然收益接近于零、
 * 又容易让人误以为已经有了进程级隔离，这里**不下发 sandbox 指令**，
 * 改用严格的内容策略 + 点击劫持防护 + 类型嗅探防护这三道真正生效的控制。
 *
 * frame-ancestors 按规范只能由响应头下发（<meta> 中的 sandbox / frame-ancestors
 * 会被浏览器忽略），因此完整策略由预览服务器在每个响应上带出，meta 里只保留
 * 可加载资源类指令。
 */
export const CSP_HEADER =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; " +
  "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

/** 除 CSP 之外的安全响应头：禁止被嵌、禁止 MIME 嗅探、不向下游泄露路径。 */
export const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": CSP_HEADER,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Cross-Origin-Opener-Policy": "same-origin",
};

function cspHeader(): Plugin {
  const apply = (server: PreviewServer) => {
    server.middlewares.use((_req, res, next) => {
      for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
      next();
    });
  };
  return {
    name: "csp-header",
    configurePreviewServer: apply,
  };
}

export default defineConfig({
  plugins: [react(), cspHeader()],
  server: { port: 5195 },
  preview: { port: 4195 },
  build: { outDir: "dist", sourcemap: false },
});
