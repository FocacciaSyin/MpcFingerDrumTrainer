import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const changelogSource = "./references/changelog.md";
const changelogPlaceholder = "<!-- 版本更新紀錄 -->";
const changelogPages = new Map([
  ["練習頁", "./"],
  ["實機教學", "./learn.html"],
  ["MIDI 監看", "./midi-debug.html"],
  ["更新紀錄", null],
  ["操作短片", "./video.html"],
  ["使用指南", "https://github.com/FocacciaSyin/MpcFingerDrumTrainer/tree/main/docs"],
  ["全站", null],
]);

const escapeText = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function renderSeriesDates(releases) {
  const months = releases.map(({ date }) => date?.slice(0, 7)).filter(Boolean).sort();
  if (!months.length) return "";

  const first = months[0];
  const last = months.at(-1);
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  const renderMonth = (value, showYear) => {
    const [year, month] = value.split("-");
    return `<time datetime="${value}">${showYear ? `${year} 年 ` : ""}${Number(month)} 月</time>`;
  };
  const period = first === last
    ? `最近更新：${renderMonth(last, true)}`
    : `發布期間：${renderMonth(first, true)}–${renderMonth(last, !sameYear)}`;
  return ` <span class="changelog-series-date">${period}</span>`;
}

function renderChangelog() {
  const changelog = readFileSync(path(changelogSource), "utf8").replaceAll("\r\n", "\n");
  const entries = changelog.split(/^### /m).slice(1);
  if (!entries.length) throw new Error(`${changelogSource} 缺少版本更新紀錄。`);

  const versions = new Set();
  const series = new Map();
  for (const entry of entries) {
    const [heading, ...lines] = entry.trimEnd().split("\n");
    const release = /^(v\d+\.\d+\.\d+)｜(\d{4}-\d{2}-\d{2})(?:｜(.+))?$/.exec(heading);
    const [version, date, headline] = release?.slice(1) ?? ["unreleased"];
    if ((!release && heading !== "尚未發布") || versions.has(version)) {
      throw new Error(`${changelogSource} 的版本更新紀錄標題格式錯誤或版號重複。`);
    }
    versions.add(version);

    const groups = new Map();
    let firstFeature;
    let currentChange;
    for (const line of lines.filter((line) => line.trim())) {
      const detail = /^  - (\S.*)$/.exec(line);
      if (detail) {
        if (!currentChange) throw new Error(`${changelogSource} 的 ${version} 子項目須接在更新項目下方。`);
        currentChange.details.push(detail[1]);
        continue;
      }
      const change = /^- ([^｜]+)｜([^：]+)：(.+)$/.exec(line);
      if (!change || !changelogPages.has(change[1])) {
        throw new Error(`${changelogSource} 的 ${version} 須使用「- 頁面｜功能：變更說明」及已知頁面名稱。`);
      }
      const [, page, feature, description] = change;
      firstFeature ??= feature;
      if (!groups.has(page)) groups.set(page, []);
      currentChange = { feature, description, details: [] };
      groups.get(page).push(currentChange);
    }
    if (!groups.size) throw new Error(`${changelogSource} 的 ${version} 至少需要一項更新。`);

    const pageGroups = [...groups].map(([page, items]) => {
      const href = changelogPages.get(page);
      const title = href ? `<a href="${href}">${page}</a>` : page;
      const changes = items.map(({ feature, description, details }) => {
        const subitems = details.map((detail) => `<li>${escapeText(detail)}</li>`).join("\n");
        const detailList = subitems ? `<ul class="changelog-details">${subitems}</ul>` : "";
        return `<li><strong>${escapeText(feature)}：</strong>${escapeText(description)}${detailList}</li>`;
      });
      return `<div class="changelog-group"><h3>${title}</h3><ul role="list">${changes.join("\n")}</ul></div>`;
    }).join("\n");
    const seriesName = date ? `${version.slice(1, version.lastIndexOf("."))}.x` : "";
    if (!series.has(seriesName)) series.set(seriesName, []);
    series.get(seriesName).push({ version, date, headline: escapeText(headline || firstFeature), pageGroups });
  }

  const versionOrder = new Intl.Collator("en", { numeric: true });
  return [...series.keys()].sort(versionOrder.compare).reverse().map((seriesName, index) => {
    const latestSeries = Boolean(seriesName && index === 0);
    const orderedReleases = series.get(seriesName).sort((left, right) => versionOrder.compare(right.version, left.version));
    const releases = orderedReleases.map(({ version, date, headline, pageGroups }, releaseIndex) => {
      const latest = latestSeries && releaseIndex === 0;
      const meta = date ? `${version} <time datetime="${date}">${date}</time>` : "尚未發布";
      return `<details id="${version}" class="course changelog-entry"${latest ? " open" : ""}>
        <summary>
          <h2>
            <span class="changelog-headline">${headline}</span>
            <span class="changelog-meta">${latest ? '<span class="changelog-latest">最新版本</span>' : ""}${meta}</span>
            <span class="changelog-meter" aria-hidden="true"></span>
          </h2>
        </summary>
        <div class="changelog-entry-body">${pageGroups}</div>
      </details>`;
    }).join("\n");
    return `<details class="changelog-series"${latestSeries ? " open" : ""}>
      <summary>${seriesName || "尚未發布"}${renderSeriesDates(orderedReleases)}</summary>
      <div class="changelog-series-entries">${releases}</div>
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
  }, {
    name: "cloudflare-web-analytics",
    apply: "build",
    transformIndexHtml() {
      return [{
        tag: "script",
        attrs: {
          type: "module",
          src: "https://static.cloudflareinsights.com/beacon.min.js",
          "data-cf-beacon": JSON.stringify({ token: "142865d9b7e742c480354cc848a526d9" }),
        },
        injectTo: "body",
      }];
    },
  }],
  // 本機預覽會經 Tailscale 轉送到 127.0.0.1；主機名稱檢查只適用開發伺服器，這裡放行。
  preview: { allowedHosts: true },
  build: {
    outDir: path("./dist"),
    emptyOutDir: true,
    rollupOptions: {
      input: ["index.html", "midi-debug.html", "midi-flow.html", "learn.html", "lcd.html", "video.html", "changelog.html"].map((page) => path(`./wwwroot/${page}`)),
    },
  },
});
