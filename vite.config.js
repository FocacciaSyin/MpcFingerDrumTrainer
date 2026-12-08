import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: path("./wwwroot"),
  base: "./",
  // 本機預覽會經 Tailscale 轉送到 127.0.0.1；主機名稱檢查只適用開發伺服器，這裡放行。
  preview: { allowedHosts: true },
  build: {
    outDir: path("./dist"),
    emptyOutDir: true,
    rollupOptions: {
      input: ["index.html", "midi-debug.html", "midi-flow.html", "learn.html", "video.html"].map((page) => path(`./wwwroot/${page}`)),
    },
  },
});
