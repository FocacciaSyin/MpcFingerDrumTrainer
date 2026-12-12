import { mkdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

// 可重跑的全站排版截圖與量測。預設六尺寸、雙語；留基準時用環境變數縮小範圍。
const sizes = (process.env.LAYOUT_SIZES || "375x667,390x844,412x680,412x820,768x1024,1440x900")
  .split(",").map((size) => size.split("x").map(Number)).map(([width, height]) => ({ width, height }));
const languages = (process.env.LAYOUT_LANGS || "zh,en").split(",");
const outDir = process.env.LAYOUT_DIR || "obj/layout-after";
const languageTag = { zh: "zh-TW", en: "en" };

const pages = [
  // 練習進出：專注畫面另存一張，離開後確認回到一般頁且 Pad 仍在。
  { name: "practice", path: "/", ready: "#pads button", fullPage: true, shots: [{
    suffix: "focus",
    action: async (page, shot) => {
      const toggle = page.locator("#practice-fullscreen");
      // 專注入口只在手機與觸控尺寸出現；桌面沒有這個按鈕。
      if (!await toggle.isVisible()) return;
      await toggle.click();
      await expect(page.locator(".machine.practice-focus")).toHaveCount(1);
      await expect(page.locator("#pads .pad").first()).toBeVisible();
      expect((await measure(page)).help, "專注模式過關條件").toEqual([]);
      await shot("focus");
      // 專注模式的過關條件收在說明對話框，也要 44 高且置中。
      const guide = page.locator("#practice-guide");
      if (await guide.isVisible()) {
        await guide.click();
        await expect(page.locator("#practice-guide-dialog")).toBeVisible();
        expect((await measure(page)).help, "專注說明過關條件").toEqual([]);
        await shot("focus-guide");
        // 用對話框的關閉鍵收起來；按 Escape 會同時結束專注模式。
        await page.locator("#practice-guide-dialog .practice-settings-header button").click();
        await expect(page.locator("#practice-guide-dialog")).not.toBeVisible();
      }
      await toggle.click();
      await expect(page.locator(".machine.practice-focus")).toHaveCount(0);
      await expect(page.locator("#pads .pad").first()).toBeVisible();
    },
  }] },
  // 自由打擊留一份含演奏的畫面，練習設定與檔案操作才會出現。以 JSON 匯入，避免依賴音訊時鐘。
  { name: "free-play", path: "/", ready: "#pads button", open: async (page) => {
    await page.getByRole("button", { name: /自由打擊|Free play/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: /錄製|Record/ })).toBeEnabled();
    const take = {
      version: 1,
      take: { bpm: 80, duration: 2000, events: [[0, 36, 1, 100], [500, 38, 1, 100]] },
      settings: { name: "Layout", mapping: {}, first: 1, last: 1, grid: 960, speed: 100 },
    };
    await dialog.locator('input[type="file"]').setInputFiles({
      name: "layout.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(take)),
    });
    await expect(dialog.locator(".studio-options summary")).toBeVisible();
  } },
  // 真錄製：先匯入再從捲動底部重錄，確認 REC、擊數與所有必要控制同屏。
  { name: "free-play-record", path: "/", ready: "#pads button", open: async (page) => {
    await page.getByRole("button", { name: /自由打擊|Free play/ }).click();
    const studio = page.getByRole("dialog");
    await expect(studio.getByRole("button", { name: /錄製|Record/ })).toBeEnabled();
    const take = {
      version: 1,
      take: { bpm: 120, duration: 2000, events: [[0, 36, 1, 100], [500, 38, 1, 100]] },
      settings: { name: "Layout", mapping: {}, first: 1, last: 1, grid: 240, speed: 100 },
    };
    await studio.locator('input[type="file"]').setInputFiles({
      name: "layout.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(take)),
    });
    await expect(studio.locator(".studio-options summary")).toBeVisible();
    await studio.evaluate((element) => element.scrollTo({ top: element.scrollHeight }));
    page.once("dialog", (dialog) => dialog.accept());
    await studio.getByRole("button", { name: /錄製|Record/ }).click();
    await studio.locator('[data-note="36"]').click();
    await expect(studio.locator(".studio-screen")).toContainText(/REC/);
    await expect(studio.locator(".studio-screen")).toContainText(/1 Hits/);
    expect(await studio.evaluate(element => element.scrollTop)).toBe(0);
  } },
  { name: "learn", path: "/learn.html", ready: ".learn-press", init: (page) =>
    // 語言共用同一個 context 儲存；先清掉上一個語言切到的課，才是預設的 MIDI 設定課。
    page.addInitScript(() => localStorage.removeItem("mpc-learn-v1")) },
  // 教學換步與換課：每一步都截圖，換課後回到第一步。
  { name: "learn-tutorial", path: "/learn.html", ready: ".learn-press", init: (page) =>
    page.addInitScript(() => localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "tutorial-03", step: 0 }))),
  shots: [
    { suffix: "next-step", action: async (page, shot) => {
      const cue = page.locator(".learn-press");
      const primary = page.locator(".learn-step-nav .primary");
      const before = await cue.innerText();
      // 這一步要先依提示敲 SEQ 才算完成，完成後才能換步。
      if (await primary.isDisabled()) await page.getByRole("button", { name: "SEQ", exact: true }).click();
      await expect(primary).toBeEnabled();
      await primary.click();
      await expect(cue).not.toHaveText(before);
      await shot("next-step");
    } },
    { suffix: "next-chapter", action: async (page, shot) => {
      const title = page.locator(".learn-cue h2");
      const before = await title.innerText();
      // 手機用右側章節尺，平板與桌面用上方課綱。
      const ruler = page.locator(".learn-ruler-ticks button").nth(1);
      if (await ruler.isVisible()) await ruler.click();
      else await page.locator(".learn-desktop-nav button").nth(1).click();
      await expect(title).not.toHaveText(before);
      await shot("next-chapter");
    } },
    { suffix: "chapters", action: async (page, shot) => {
      const open = page.locator(".learn-ruler-open");
      if (!await open.isVisible()) return;
      await open.click();
      await expect(page.locator("#learn-chapters")).toBeVisible();
      await shot("chapters");
      await page.keyboard.press("Escape");
    } },
  ] },
  { name: "midi-debug", path: "/midi-debug.html", ready: "#midi-log", fullPage: true,
    // 模擬長裝置名稱與兩列訊息，確認名稱與原始位元組不會被切掉。
    init: (page) => page.addInitScript(() => {
      const ports = [{
        id: "layout-long", name: "MPC Sample Studio Controller · MIDI Port 1",
        state: "connected", async open() {},
      }];
      navigator.requestMIDIAccess = async () => ({ inputs: new Map(ports.map((port) => [port.id, port])) });
      window.layoutMidi = (data) => ports[0].onmidimessage({ data, timeStamp: performance.now() });
    }),
    open: async (page) => {
      await page.locator("#midi-usb").click();
      await expect(page.locator("#midi-status")).toContainText("MPC Sample Studio");
      await page.evaluate(() => {
        window.layoutMidi([0x99, 36, 100]);
        window.layoutMidi([0xf0, 0x7e, 0x00, 0x06, 0x02, 0x41, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0xf7]);
      });
      await expect(page.locator("#midi-log tr")).toHaveCount(2);
    } },
  { name: "changelog", path: "/changelog.html", ready: ".changelog-entry", fullPage: true },
];

// 面板外的獨立操作鍵；鼓譜、Pad 與機身面板另有其固定比例。
const touchTargets = [
  ".learn-link", ".changelog-link", "[data-language-switch] button", ".repo-link",
  ".studio-open", ".learn-actions button", ".learn-nav button", ".learn-details summary",
  ".mapping summary", ".week summary", ".week button",
  ".changelog-entry > summary", ".changelog-group h3 a",
];

// 共用尺度：手機字級 24/18/16/15/14/13 與行高 1.3/1.4/1.6/1.4/1.5/1.5，主要 48、一般 44。
// 面板印字（LCD、Pad、鼓譜、Bank 名稱）與專注模式不在這組檢查內。
const scale = {
  practice: [
    ["main h1", 24, 1.3], [".exercise h2", 18, 1.4], [".intro > p", 16, 1.6],
    [".week button", 15, 1.4], [".mapping p", 14, 1.5], [".intro .eyebrow", 13, 1.5],
    ["#play", null, null, 48], [".week summary", null, null, 44],
  ],
  "free-play": [
    [".studio h2", 18, 1.4], [".studio-actions button", 15, 1.4], [".studio p", 14, 1.5],
    [".studio-actions .rec", null, null, 48], [".studio-actions button:not(.rec)", null, null, 44],
    [".studio-banks button", null, null, 44, 44],
  ],
  "free-play-record": [
    [".studio h2", 18, 1.4], [".studio-actions button", 15, 1.4],
    [".studio-actions .rec", null, null, 48], [".studio-actions button:not(.rec)", null, null, 44],
    [".studio-banks button", null, null, 44, 44],
  ],
  learn: [
    [".learn .intro-top h1", 18, 1.4], [".learn-block h3", 18, 1.4], [".learn-block ol", 16, 1.6],
    [".learn-step-nav button", 15, 1.4], [".learn-midi-hint", 14, 1.5], [".learn-progress", 13, 1.5],
  ],
  "learn-tutorial": [
    [".learn-cue h2", 18, 1.4], [".learn-cue .learn-expect", 14, 1.5],
    [".learn-step-nav button", 15, 1.4, 44],
  ],
  "midi-debug": [
    ["main h1", 24, 1.3], [".intro > p", 16, 1.6], [".midi-actions button", 15, 1.4],
    [".eyebrow", 13, 1.5], [".midi-log th", 13, 1.5], [".midi-actions button", 15, 1.4, 44],
  ],
  changelog: [
    ["main h1", 24, 1.3], [".changelog-group h3", 18, 1.4], [".changelog-group > ul", 16, 1.6],
    [".changelog-entry > summary", 15, 1.4], [".changelog-meta", 13, 1.5], [".changelog-entry h2", 18, 1.4],
  ],
};

// 一般正文；行高需達字級 1.5 倍。機身印字與鼓譜數字另計。
const bodyCopy = [
  ".intro > p", ".exercise p:not(.eyebrow)", "#hit-feedback",
  ".learn-goal", ".learn-expect", ".learn-details p", ".learn-block ol",
  ".changelog-group > ul", ".changelog-details",
];

function measureScale(page, entries) {
  if (!entries?.length) return Promise.resolve([]);
  return page.evaluate((entries) => entries.map(([selector, size, ratio, minHeight, minWidth]) => {
    const element = document.querySelector(selector);
    if (!element) return { selector, problem: "missing" };
    const style = getComputedStyle(element);
    const font = Number.parseFloat(style.fontSize);
    const rect = element.getBoundingClientRect();
    const problems = [];
    if (size && Math.abs(font - size) > 0.6) problems.push(`字級 ${font.toFixed(2)}px，預期 ${size}px`);
    if (ratio) {
      const actual = Number.parseFloat(style.lineHeight) / font;
      if (Math.abs(actual - ratio) > 0.03) problems.push(`行高 ${actual.toFixed(2)}，預期 ${ratio}`);
    }
    if (minHeight && rect.height < minHeight) problems.push(`高 ${Math.round(rect.height)}px，預期 ≥${minHeight}px`);
    if (minWidth && rect.width < minWidth) problems.push(`寬 ${Math.round(rect.width)}px，預期 ≥${minWidth}px`);
    return problems.length ? { selector, problem: problems.join("、") } : null;
  }).filter(Boolean), entries);
}

function measureBanks(page) {
  return page.evaluate(() => {
    const buttons = [...document.querySelectorAll(".studio-banks button")];
    if (!buttons.length) return null;
    const tops = [...new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top)))];
    const perRow = tops.map((top) =>
      buttons.filter((button) => Math.round(button.getBoundingClientRect().top) === top).length);
    return {
      rows: tops.length,
      perRow,
      minWidth: Math.min(...buttons.map((button) => Math.round(button.getBoundingClientRect().width))),
      summary: document.querySelector(".studio-options summary")
        ? Math.round(document.querySelector(".studio-options summary").getBoundingClientRect().height)
        : null,
    };
  });
}

function measure(page) {
  return page.evaluate(({ touchTargets, bodyCopy }) => {
    const root = document.documentElement;
    const overflow = root.scrollWidth - root.clientWidth;
    const shown = (element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden";
    };
    const smallTargets = [];
    for (const selector of touchTargets) {
      for (const element of document.querySelectorAll(selector)) {
        if (!shown(element)) continue;
        const { width, height } = element.getBoundingClientRect();
        if (width < 44 || height < 44) {
          smallTargets.push(`${selector} ${Math.round(width)}×${Math.round(height)}`);
        }
      }
    }
    const tightCopy = [];
    for (const selector of bodyCopy) {
      for (const element of document.querySelectorAll(selector)) {
        if (!shown(element) || !element.textContent.trim()) continue;
        const style = getComputedStyle(element);
        const size = Number.parseFloat(style.fontSize);
        const ratio = Number.parseFloat(style.lineHeight) / size;
        if (!(ratio >= 1.5)) tightCopy.push(`${selector} ${size}px/${ratio.toFixed(2)}`);
      }
    }
    // 過關條件：一般頁與專注說明都要 44 高且文字垂直置中。
    const help = [];
    for (const summary of document.querySelectorAll(".challenge-help summary")) {
      if (!shown(summary)) continue;
      const rect = summary.getBoundingClientRect();
      if (rect.height < 44) help.push(`高度 ${Math.round(rect.height)}px`);
      const range = document.createRange();
      range.selectNodeContents(summary);
      const text = range.getBoundingClientRect();
      const offset = Math.abs((rect.top + rect.bottom - text.top - text.bottom) / 2);
      if (text.height && offset > 4) help.push(`文字偏移 ${offset.toFixed(1)}px`);
    }
    // 實機教學：本步提示、完整面板與換步按鈕需同屏。
    const cue = document.querySelector(".learn-cue");
    const nav = document.querySelector(".learn-step-nav");
    const seek = (element) => element ? ({
      top: Math.round(element.getBoundingClientRect().top),
      bottom: Math.round(element.getBoundingClientRect().bottom),
    }) : null;
    const studio = document.querySelector(".studio[open]");
    const box = (selector) => {
      const element = studio?.querySelector(selector);
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return { top: Math.round(rect.top), bottom: Math.round(rect.bottom),
        width: Math.round(rect.width), height: Math.round(rect.height) };
    };
    const pads = studio ? [...studio.querySelectorAll(".pads .pad")] : [];
    const studioSameScreen = studio ? {
      dialog: seek(studio),
      back: box("header button"),
      connect: box(".studio-midi button"),
      header: box("header"),
      midi: box(".studio-midi"),
      bpm: box("header input[type=number]"),
      screen: box(".studio-screen"),
      banks: box(".studio-banks"),
      pads: box(".pads"),
      record: box(".studio-actions .rec"),
      stop: box(".studio-actions button:not(.rec)"),
      padCount: pads.length,
      padMinWidth: Math.min(...pads.map((pad) => Math.round(pad.getBoundingClientRect().width))),
      padMinHeight: Math.min(...pads.map((pad) => Math.round(pad.getBoundingClientRect().height))),
    } : null;
    return {
      overflow,
      viewport: { width: root.clientWidth, height: root.clientHeight },
      smallTargets: [...new Set(smallTargets)],
      tightCopy: [...new Set(tightCopy)],
      help,
      learnCue: seek(cue),
      learnNav: seek(nav),
      panelBottom: seek(document.querySelector(".learn-stage .mp"))?.bottom ?? null,
      studioSameScreen,
    };
  }, { touchTargets, bodyCopy });
}

test("全站排版截圖與雙語量測", async ({ browser }, testInfo) => {
  test.setTimeout(600000);
  mkdirSync(outDir, { recursive: true });
  const report = [];
  for (const { width, height } of sizes) {
    const context = await browser.newContext({
      viewport: { width, height }, hasTouch: width < 1024, deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    for (const lang of languages) {
      await context.addInitScript((tag) => localStorage.setItem("mpc-language", tag), languageTag[lang]);
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      for (const spec of pages) {
        console.log(`capture ${width}x${height}-${lang}-${spec.name}`);
        if (spec.init) await spec.init(page);
        await page.goto(spec.path);
        await page.locator(spec.ready).first().waitFor({ state: "attached" });
        if (spec.open) await spec.open(page);
        const name = `${outDir}/${width}x${height}-${lang}-${spec.name}.png`;
        await page.screenshot({ path: name, fullPage: Boolean(spec.fullPage) });
        const metrics = await measure(page);
        // 共用尺度以手機直式為基準；平板與桌面標題另有放大值。
        const phone = width <= 620 && height >= width;
        const scaleProblems = phone ? await measureScale(page, scale[spec.name]) : [];
        const banks = spec.name.startsWith("free-play") && phone ? await measureBanks(page) : null;
        report.push({ page: spec.name, size: `${width}x${height}`, lang, ...metrics, scale: scaleProblems, banks });
        for (const shot of spec.shots ?? []) {
          console.log(`capture ${width}x${height}-${lang}-${spec.name}-${shot.suffix}`);
          await shot.action(page, (suffix) =>
            page.screenshot({ path: `${outDir}/${width}x${height}-${lang}-${spec.name}-${suffix}.png` }));
        }
        if (spec.open) await page.keyboard.press("Escape");
      }
      await page.close();
    }
    await context.close();
  }
  testInfo.attach("measurements.json", { body: JSON.stringify(report, null, 2), contentType: "application/json" });
  // 同屏換步只適用直式手機版面；平板與桌面自然捲動。
  const portraitPhone = (entry) => entry.viewport.width <= 760 && entry.viewport.height >= entry.viewport.width;
  // Bank：412 以上 A–H 一列；較窄固定 4+4，且每鍵至少 44 寬、練習設定列至少 44 高。
  const bankProblem = ({ banks, viewport }) => {
    if (!banks) return false;
    const expectRows = viewport.width >= 407 ? 1 : 2;
    const expectPerRow = expectRows === 1 ? 8 : 4;
    return banks.rows !== expectRows || banks.perRow.some((count) => count !== expectPerRow) ||
      banks.minWidth < 44 || (banks.summary !== null && banks.summary < 44);
  };
  // 錄製工作區在直式手機不可把連線、BPM、擊數、16 格或錄停推到視窗外。
  const sameScreenProblems = (entry) => {
    if (entry.page !== "free-play-record" || !portraitPhone(entry)) return [];
    const screen = entry.studioSameScreen;
    const required = ["header", "back", "connect", "midi", "bpm", "screen", "banks", "pads", "record", "stop"];
    const problems = required.filter((name) => {
      const box = screen?.[name];
      return !box || box.top < Math.max(0, screen.dialog.top) ||
        box.bottom > Math.min(entry.viewport.height, screen.dialog.bottom);
    });
    for (const name of ["record", "stop", "back", "connect"]) {
      const box = screen?.[name];
      if (box && (box.width < 44 || box.height < 44)) problems.push(`${name}-size`);
    }
    if (screen?.padCount !== 16) problems.push("pad-count");
    if (screen && (screen.padMinWidth < 44 || screen.padMinHeight < 44)) problems.push("pad-size");
    return problems;
  };
  const failures = report.filter((entry) =>
    entry.overflow > 1 || entry.smallTargets.length || entry.tightCopy.length || entry.scale.length ||
    entry.help.length || bankProblem(entry) || sameScreenProblems(entry).length ||
    (entry.page.startsWith("learn") && portraitPhone(entry) &&
      (entry.learnCue?.top < 0 || entry.learnNav?.bottom > entry.viewport.height)));
  if (failures.length) console.log(JSON.stringify(failures, null, 2));
  expect(failures, "排版量測").toEqual([]);
});
