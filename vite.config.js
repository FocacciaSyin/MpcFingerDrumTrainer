import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: path("./wwwroot"),
  base: "./",
  build: {
    outDir: path("./dist"),
    emptyOutDir: true,
    rollupOptions: {
      input: ["index.html", "midi-debug.html", "midi-flow.html"].map((page) => path(`./wwwroot/${page}`)),
    },
  },
});
