import { defineConfig, type Plugin, type PreviewServer } from "vite";
import react from "@vitejs/plugin-react";

/**
 * CSP 响应头策略。sandbox 与 frame-ancestors 按规范只能在响应头下发
 * （MDN：sandbox 指令 "is not supported in the <meta> element"），
 * 所以由预览服务器在每个响应上带出完整策略；meta 里只保留可加载资源类指令。
 * 页面依赖会话 Cookie（credentials: "include"），因此 sandbox 必须带
 * allow-same-origin，否则文档变成不透明源、Cookie 不再随请求发送。
 */
export const CSP_HEADER =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; " +
  "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; " +
  "sandbox allow-scripts allow-forms allow-modals allow-popups allow-same-origin";

function cspHeader(): Plugin {
  const apply = (server: PreviewServer) => {
    server.middlewares.use((_req, res, next) => {
      res.setHeader("Content-Security-Policy", CSP_HEADER);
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
