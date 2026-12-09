import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const changelogPlaceholder = "<!-- 版本更新紀錄 -->";

function renderChangelog() {
  const sections = readFileSync(path("./AGENTS.md"), "utf8").replaceAll("\r\n", "\n").split(/^#{1,2} /m);
  const changelog = sections.find((section) => section.startsWith("版本更新紀錄\n"));
  const entries = changelog?.split(/^### /m).slice(1);
  if (!entries?.length) throw new Error("AGENTS.md 缺少版本更新紀錄。");

  const versions = new Set();
  const months = new Map();
  for (const entry of entries) {
    const [heading, ...lines] = entry.trimEnd().split("\n");
    const release = /^(v\d+\.\d+\.\d+)｜(\d{4}-\d{2}-\d{2})$/.exec(heading);
    const [version, date] = release?.slice(1) ?? ["unreleased"];
    if ((!release && heading !== "尚未發布") || versions.has(version)) {
      throw new Error("AGENTS.md 的版本更新紀錄標題格式錯誤或版號重複。");
    }
    versions.add(version);

    const changes = lines.filter((line) => line.trim());
    if (!changes.length || changes.some((line) => !line.startsWith("- "))) {
      throw new Error("AGENTS.md 的每個版本須有至少一項以「- 」開頭的更新。");
    }
    const items = changes.map((line) => {
      const text = line.slice(2).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      return `<li>${text}</li>`;
    });
    const releaseDate = date ? `<time datetime="${date}">${date}</time>` : "";
    const month = date?.slice(0, 7) ?? "";
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(`<article id="${version}" class="course changelog-entry">
      <header>
        <h2>${release ? version : heading}</h2>${releaseDate}
        <span class="changelog-meter" aria-hidden="true"></span>
      </header>
      <ul>${items.join("\n")}</ul>
    </article>`);
  }

  return [...months.keys()].sort().reverse().map((month, index) => {
    const [year, number] = month.split("-");
    const label = month ? `<time datetime="${month}">${year} 年 ${Number(number)} 月</time>` : "尚未發布";
    return `<details class="changelog-month"${index === 0 ? " open" : ""}>
      <summary>${label}</summary>
      <div class="changelog-month-entries">${months.get(month).join("\n")}</div>
    </details>`;
  }).join("\n");
}

export default defineConfig({
  root: path("./wwwroot"),
  base: "./",
  plugins: [{
    name: "changelog",
    transformIndexHtml(html) {
      if (html.includes(changelogPlaceholder)) {
        return html.replace(changelogPlaceholder, renderChangelog);
      }
    },
  }],
  // 本機預覽會經 Tailscale 轉送到 127.0.0.1；主機名稱檢查只適用開發伺服器，這裡放行。
  preview: { allowedHosts: true },
  build: {
    outDir: path("./dist"),
    emptyOutDir: true,
    rollupOptions: {
      input: ["index.html", "midi-debug.html", "midi-flow.html", "learn.html", "video.html", "changelog.html"].map((page) => path(`./wwwroot/${page}`)),
    },
  },
});
