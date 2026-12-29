import { expect, test } from "@playwright/test";

// 新版單屏跟打練習：首屏不捲動、16 格鼓譜、四小節切換、練習範圍與寬版雙欄。
test.use({ viewport: { width: 412, height: 680 } });
test.setTimeout(90000);

const play = (page) => page.locator("#play");
const stop = (page) => page.locator("#stop");

test("Boom Bap 六章逐節預覽、局部練習與跨系列進度", async ({ page }, info) => {
  await page.goto("/");
  await page.locator("#practice-course").click();
  await page.locator("#tab-basic").press("End");
  await expect(page.locator("#tab-boom-bap")).toBeFocused();
  await expect(page.locator("#weeks button")).toHaveCount(6);
  await page.screenshot({ path: info.outputPath("boom-list.png") });
  const bars = page.locator("#practice-bar-tabs button");
  for (const [i, count] of [2, 2, 4, 2, 4, 4].entries()) {
    if (i) await page.locator("#practice-course").click();
    await page.locator("#weeks button").nth(i).click();
    await expect(page.locator("#lesson-title")).toHaveText(`Pattern ${i + 1}`);
    await expect(bars).toHaveCount(count);
    for (let bar = 0; bar < count; bar++) {
      await bars.nth(bar).click();
      await expect(bars.nth(bar)).toHaveAttribute("aria-selected", "true");
      await expect(page.locator("#practice-grid .hit").first()).toBeVisible();
    }
    await expect(page.locator("#play")).toBeInViewport();
    const source = page.locator("#lesson-display #chapter-link");
    await expect(source).toBeInViewport();
    await expect(source).toContainText("Janaé E. · 6 Easy Boom Bap Drum Patterns");
    await expect(source).toHaveAttribute("target", "_blank");
    await expect(source).toHaveAttribute("href", `https://youtu.be/-lZxNa63SFM?t=${[19, 58, 110, 157, 196, 230][i]}`);
    await page.locator("#lesson-info").click();
    if (!i) await page.screenshot({ path: info.outputPath("boom-info.png") });
    await closeDialog(page.locator("#lesson-info-dialog"));
  }
  await expect(page.locator('.grid-step.hit[data-sound="snare"]')).toHaveCount(3);
  await page.screenshot({ path: info.outputPath("boom-bars.png") });
  await page.locator("#practice-range-open").click();
  await page.locator('#practice-range-list [data-start="3"]').click();
  const settings = await openSettings(page);
  await settings.locator("#groove").uncheck();
  await settings.locator("#demo").check();
  await closeDialog(settings);
  await play(page).click();
  await expect(page.locator("#pads .hit").first()).toBeVisible();
  await expect(bars.last()).toHaveAttribute("aria-selected", "true");
  await stop(page).click();
  await page.reload();
  await expect(page.locator("#lesson-title")).toHaveText("Pattern 6");
  await page.setViewportSize({ width: 1210, height: 686 });
  await bars.last().click();
  await page.screenshot({ path: info.outputPath("boom-desktop.png") });
  await page.locator("#practice-course").click();
  await page.locator("#tab-lofi").click();
  await expect(page.locator("#weeks button")).toHaveCount(10);
});

for (const [index, length] of [32, 32, 64, 32, 64, 64].entries()) {
  test(`Boom Bap ${index + 1} 原始律動示範、跟打和進度`, async ({ page }) => {
    await page.goto(`/?course=boom-bap&pick=pattern-${index + 1}`);
    const settings = await openSettings(page);
    await settings.locator("#demo").check();
    await expect(settings.locator("#groove")).toBeChecked();
    await closeDialog(settings);
    const sequence = await playLoop(page, length);
    if (index === 0) {
      expect(sequence[14].pads).toEqual([3]);
      expect(sequence[30].pads).toEqual([]);
      expect(sequence[31].pads).toEqual([1]);
    }
    if (index === 3) {
      expect(sequence[28].pads).toEqual([2, 3]);
      const cues = await page.evaluate(() => JSON.parse(localStorage.getItem("mpc-diagnostics-v1"))
        .filter(entry => entry.event === "audio-cue" && entry.position === 44));
      const click = cues.find(entry => entry.source === "metronome");
      const drums = cues.filter(entry => entry.source === "demo");
      expect(drums.map(entry => click.scheduledAudioMs - entry.scheduledAudioMs)).toEqual([96, 96]);
    }
    if (index === 5) {
      expect(sequence[48].pads).toEqual([3]);
      expect(sequence[61].pads).toEqual([2]);
      expect(sequence[62].pads).toEqual([2]);
    }
  });
}

test("Ghost Jam 五軌：兩小節、同敲、最後一格與回到原課", async ({ page }, info) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("mpc-finger-drums-v1")) {
      localStorage.setItem("mpc-finger-drums-v1", JSON.stringify({ lesson: 1, challengeRounds: [0, 2] }));
    }
  });
  await page.goto("/");
  await page.locator("#practice-course").click();
  await page.locator("#tab-lofi").click();
  await page.locator("#weeks button").filter({ hasText: "Ghost Jam" }).click();
  await expect(page.locator("#lesson-title")).toHaveText("Ghost Jam");
  await expect(page.locator("#practice-bar-tabs button")).toHaveCount(2);
  await expect(page.locator("#practice-grid .grid-step")).toHaveCount(80);
  await expect(page.locator("#practice-grid .hit")).toHaveCount(10);
  await expect(page.locator("#pads button")).toHaveCount(5);
  const settings = await openSettings(page);
  await page.locator("#demo").check();
  await closeDialog(settings);
  await page.locator('#pads [data-pad="8"]').click();
  await expect(page.locator("#pads .flash")).toHaveCount(0);
  expect((await noPageScroll(page)).scrollHeight).toBeLessThanOrEqual(680);
  await page.screenshot({ path: info.outputPath("lofi.png") });
  const sequence = await playLoop(page, 32);
  expect(sequence[23].pads).toEqual([1, 4]);
  expect(sequence[31].pads).toEqual([8]);
  expect(sequence[32].pads).toEqual([1, 3]);
  await page.locator('#practice-bar-tabs [data-bar="1"]').click();
  await page.screenshot({ path: info.outputPath("lofi2.png") });
  await page.setViewportSize({ width: 1210, height: 686 });
  await page.screenshot({ path: info.outputPath("lofi-desktop.png") });
  expect(await page.locator("#practice-info-card").evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await page.locator("#lesson-info").click();
  await expect(page.locator("#lofi-fingers > div").filter({ hasText: "08" })).toContainText("右中指");
  await page.screenshot({ path: info.outputPath("lofi-course.png") });
  await closeDialog(page.locator("#lesson-info-dialog"));
  await page.locator("#practice-course").click();
  await page.locator("#tab-basic").click();
  await page.locator("#weeks summary").first().click();
  await page.locator("#weeks button").nth(1).click();
  await expect(page.locator("#practice-grid .grid-step")).toHaveCount(48);
  await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(2);
});

for (const [title, pattern, pads = [1, 2, 3, 4], bars = 4] of [
  ["Affection Groove", [
    [1, 4, 8, 11, 17, 27, 33, 36, 40, 43, 49, 56, 57, 59],
    [5, 13, 21, 29, 37, 45, 53, 61],
    Array.from({ length: 32 }, (_, i) => 2 * i + 1).filter(n => n !== 31 && n !== 63),
    [31, 63],
  ]],
  ["Straight and Swung", [
    [1, 17, 33, 49],
    [9, 25, 41, 57],
    [1, 4, 6, 12, 14, 17, 20, 22, 28, 30, 33, 36, 38, 44, 46, 49, 52, 54, 60],
    [62],
  ]],
  ["Jazz Hat", [
    [1, 4, 8, 11, 17, 20, 24, 27, 33, 36, 40, 43, 49, 52, 56, 59],
    [5, 10, 13, 21, 26, 29, 37, 42, 45, 53, 58, 61],
    Array.from({ length: 32 }, (_, i) => 2 * i + 1).filter(n => n % 16 !== 15),
    [15, 31, 47],
    [63],
  ], [1, 2, 3, 4, 8]],
  ["Modulating 6/8", [
    [1, 17, 22, 33, 49, 52, 55],
    [9, 25, 41, 57],
    [1, 4, 6, 9, 12, 14, 20, 25, 28, 30, 33, 36, 38, 41, 44, 46, 49, 52, 55, 57, 60, 62],
    [],
  ]],
  ["Slow Jam", [
    [1, 9, 12, 17, 25, 26, 28],
    [5, 13, 21, 29],
    Array.from({ length: 31 }, (_, i) => i + 1),
    [32],
  ], [1, 2, 3, 4], 2],
  ["ABAC", [
    [1, 3, 11, 17, 27, 33, 35, 43, 49, 59, 62, 64],
    [5, 13, 21, 29, 37, 45, 53, 61],
    Array.from({ length: 31 }, (_, i) => 2 * i + 1),
    [63],
  ]],
  ["Dilla Beat", [
    [1, 16, 17, 28],
    [5, 13, 21, 29],
    [1, 4, 5, 8, 9, 12, 13, 16, 17, 20, 21, 24, 25, 28, 29],
    [32],
  ], [1, 2, 3, 4], 2],
  ["Soul Vibe", [
    [1, 3, 8, 9, 11, 17, 19, 24, 25, 27],
    [5, 13, 21, 26, 29],
    [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29],
    [31],
  ], [1, 2, 3, 4], 2],
  ["Quarter Pocket", [
    [1, 12, 16, 17, 28],
    [5, 13, 21, 29],
    [1, 8, 9, 16, 17, 24, 25],
    [32],
  ], [1, 2, 3, 4], 2],
]) {
  test(`${title} ${bars === 4 ? "四" : "兩"}小節基本與變化`, async ({ page }, info) => {
    await checkLofiBars(page, info, title, pattern, pads, bars);
  });
}

async function checkLofiBars(page, info, title, pattern, pads, bars) {
  await page.goto("/?course=lofi");
  await page.locator("#practice-course").click();
  await page.locator("#weeks button").filter({ hasText: title }).click();
  await expect(page.locator("#pads button")).toHaveCount(pads.length);
  await expect(page.locator("#practice-grid .grid-step")).toHaveCount(16 * pads.length);
  const settings = await openSettings(page);
  await page.locator("#demo").check();
  await closeDialog(settings);
  await expect(page.locator("#practice-bar-tabs button")).toHaveCount(bars);
  const sequence = await playLoop(page, bars * 16);
  for (const [index, steps] of pattern.entries()) {
    const pad = pads[index];
    expect(sequence.slice(0, -1).filter(f => f.pads.includes(pad)).map(f => f.index + 1)).toEqual(steps);
  }
  for (const bar of bars === 2 ? [0, 1] : [1, 3]) {
    await page.locator(`#practice-bar-tabs [data-bar="${bar}"]`).click();
    if (title === "Modulating 6/8") {
      const accents = page.locator("#practice-grid .col-label.accent");
      expect(await accents.evaluateAll(labels => labels.map(el => Number(el.dataset.step) + 1))).toEqual(bar === 3 ? [1, 4, 7] : []);
    }
    await page.screenshot({ path: info.outputPath(`bar-${bar + 1}.png`) });
  }
  if (title === "Straight and Swung") {
    await page.locator("#lesson-info").click();
    const tip = page.locator("#practice-guide-tip");
    await expect(tip).toContainText("OPEN 是開放腳踏鈸");
    await tip.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath("open-tip.png") });
    await closeDialog(page.locator("#lesson-info-dialog"));
  }
  await page.locator("#practice-course").click();
  await page.locator("#weeks button").filter({ hasText: "Ghost Jam" }).click();
  await expect(page.locator("#pads button")).toHaveCount(5);
  await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(0);
}

async function playLoop(page, length) {
  await play(page).click();
  const sequence = await page.evaluate(async length => {
    const frames = [];
    const end = performance.now() + 22000;
    while (performance.now() < end && frames.length <= length) {
      await new Promise(requestAnimationFrame);
      const pads = [...document.querySelectorAll("#pads .hit")].map(p => Number(p.dataset.pad)).sort();
      if (!frames.length && !pads.length) continue;
      const bar = document.querySelector('#practice-bar-tabs [aria-selected="true"]').dataset.bar;
      const column = document.querySelector(".practice-grid .col-label.now")?.dataset.step;
      const index = Number(bar) * 16 + Number(column);
      if (frames.at(-1)?.index !== index) {
        frames.push({ index, pads });
        for (const button of document.querySelectorAll("#pads button.hit")) button.click();
      }
    }
    return frames;
  }, length);
  expect(sequence.map(frame => frame.index)).toEqual(Array.from({ length: length + 1 }, (_, i) => i % length));
  await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(1);
  await stop(page).click();
  await page.reload();
  await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(1);
  return sequence;
}

test("Ghost Jam 舊預設更新，保留燈號與自訂配置", async ({ page }) => {
  await page.goto("/");
  for (const pads of [[1, 2, 7, 5, 6], [1, 2, 7, 9, 6]]) {
    await page.evaluate(pads => localStorage.setItem("mpc-finger-drums-lofi-v1",
      JSON.stringify({ pads, challengeRounds: [2] })), pads);
    await page.goto("/?course=lofi");
    await expect(page.locator("#pads .openHat")).toHaveAttribute("data-pad", pads[3] === 5 ? "8" : "9");
    await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(2);
  }
  const dialog = await openSettings(page);
  await dialog.locator(".mapping summary").first().click();
  await page.locator("#apply-mobile-pads").click();
  await closeDialog(dialog);
  await page.reload();
  await expect(page.locator("#pads .openHat")).toHaveAttribute("data-pad", "8");
  await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(2);
});

test("移除已選的 Lofi 課後仍保留各課進度", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("mpc-finger-drums-lofi-v1", JSON.stringify({
    lesson: "removed", byId: { removed: { completed: true }, "ghost-jam": { rounds: 2 } },
  })));
  await page.goto("/?course=lofi");
  await page.locator("#practice-course").click();
  await page.locator("#weeks button").filter({ hasText: "Ghost Jam" }).click();
  await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(2);
  const dialog = await openSettings(page);
  await dialog.locator(".mapping summary").first().click();
  await page.locator("#apply-mobile-pads").click();
  await closeDialog(dialog);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("mpc-finger-drums-lofi-v1")));
  expect(saved.lesson).toBe("ghost-jam");
  expect(saved.byId.removed.completed).toBe(true);
  expect(saved.byId["ghost-jam"].rounds).toBe(2);
});

async function openSettings(page) {
  await page.locator("#practice-settings").click();
  const dialog = page.locator("#practice-settings-dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}
async function closeDialog(dialog) {
  await dialog.locator("form button").click();
  await expect(dialog).toBeHidden();
}
async function chooseLesson(page, index) {
  await page.locator("#practice-course").click();
  const dialog = page.locator("#practice-course-dialog");
  await expect(dialog).toBeVisible();
  const week = page.locator("#weeks .week").nth(Math.floor(index / 3));
  if (!(await week.evaluate((element) => element.open))) await week.locator("summary").click();
  await page.locator("#weeks button").nth(index).click();
  await expect(dialog).toBeHidden();
}
async function setTempo(page, value) {
  const dialog = await openSettings(page);
  await page.locator("#tempo").fill(String(value));
  await page.locator("#tempo").blur();
  await closeDialog(dialog);
}
async function currentBar(page) {
  return page.evaluate(() => [...document.querySelectorAll("#practice-bar-tabs button")]
    .findIndex((button) => button.getAttribute("aria-selected") === "true"));
}
async function noPageScroll(page) {
  return page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
  }));
}

test("412×680 首屏：Pad、16 格鼓譜、四小節與播放列同屏不捲動", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.locator("#pads .pad")).toHaveCount(16);
  const size = await noPageScroll(page);
  expect(size.scrollHeight).toBeLessThanOrEqual(size.innerHeight);
  expect(size.scrollWidth).toBeLessThanOrEqual(size.innerWidth);
  for (const selector of ["#pads", "#practice-grid", "#practice-bar-tabs", "#practice-range-open", "#play", "#stop"]) {
    const box = await page.locator(selector).boundingBox();
    expect(box, selector).not.toBeNull();
    expect(box.y + box.height, selector).toBeLessThanOrEqual(680);
  }
  await expect(page.locator("#practice-bar-tabs button")).toHaveCount(4);
  await expect(page.locator("#practice-grid .lane-label[data-pad-label]")).toHaveCount(3);
  await expect(page.locator("#practice-grid .col-label")).toHaveCount(16);
  await expect(page.locator("#practice-grid .lane-label").nth(1)).toContainText("HI-HAT");
  await expect(page.locator("#pads .pad.kick")).toBeVisible();
  await page.screenshot({ path: info.outputPath("practice-single.png") });
});

test("次要功能收在覆蓋式面板，開關不讓主畫面捲動", async ({ page }, info) => {
  await page.goto("/");
  for (const [button, dialog] of [
    ["#practice-midi-chip", "#practice-connection-dialog"],
    ["#practice-course", "#practice-course-dialog"],
    ["#practice-settings", "#practice-settings-dialog"],
    ["#practice-range-open", "#practice-range-dialog"],
    ["#practice-challenge-help", "#practice-challenge-dialog"],
  ]) {
    await page.locator(button).click();
    await expect(page.locator(dialog)).toBeVisible();
    const size = await noPageScroll(page);
    expect(size.scrollHeight).toBeLessThanOrEqual(size.innerHeight);
    // 所有覆蓋面板下方都要留白，不貼齊視窗底部。
    const sheetBottom = await page.locator(dialog).evaluate((element) => element.getBoundingClientRect().bottom);
    expect(sheetBottom).toBeLessThanOrEqual(680 - 16 + 0.5);
    await page.keyboard.press("Escape");
    await expect(page.locator(dialog)).toBeHidden();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  }
  await page.locator("#practice-midi-chip").click();
  await expect(page.locator("#practice-connection-dialog")).toContainText("連接 USB MIDI");
  await page.screenshot({ path: info.outputPath("practice-connection.png") });
});

test("第 04 課同一拍兩顆：鼓譜同欄兩列，亮框同時亮兩顆 Pad", async ({ page }, info) => {
  await page.goto("/");
  await chooseLesson(page, 3);
  await expect(page.locator("#lesson-title")).toContainText("每拍加上 Hi-hat");
  // 第 1 拍的欄位同時有 KICK 與 HI-HAT。
  const firstBeat = await page.locator('#practice-grid .grid-step.hit[data-step="0"]').evaluateAll((cells) => cells.map((cell) => cell.dataset.sound));
  expect(new Set(firstBeat)).toEqual(new Set(["hat", "kick"]));
  await page.locator("#practice-bar-tabs button").nth(1).click();
  await expect(page.locator("#practice-barhint")).toContainText("小節 1～4");
  await setTempo(page, 140);
  await play(page).click();
  // 預備拍結束後第 1 個八分音符會同時亮兩顆 Pad。
  await expect.poll(async () => page.evaluate(() => [...document.querySelectorAll("#pads .pad.hit")].map((pad) => pad.dataset.pad).sort()), { timeout: 6000 })
    .toEqual(["1", "7"]);
  await expect(page.locator("#practice-now-target")).toContainText("＋");
  await page.screenshot({ path: info.outputPath("practice-two-pads.png") });
  await stop(page).click();
});

test("播放自動跨小節；第 11 課第 4 小節顯示過門", async ({ page }) => {
  await page.goto("/");
  await chooseLesson(page, 10);
  await expect(page.locator("#practice-bar-tabs button").nth(3)).toContainText("過門");
  await expect(page.locator("#practice-barhint")).toContainText("小節 4");
  await setTempo(page, 140);
  await play(page).click();
  await expect.poll(() => currentBar(page), { timeout: 5000 }).toBe(1);
  await stop(page).click();
  await page.locator("#practice-bar-tabs button").nth(3).click();
  await expect(page.locator("#practice-barhint")).toContainText("4&");
  const fillCells = await page.locator('#practice-grid .grid-step.hit[data-step="12"]').evaluateAll((cells) => cells.map((cell) => cell.dataset.sound));
  expect(fillCells).toContain("snare");
});

test("練習範圍：只練小節 2–3 並在範圍內循環", async ({ page }, info) => {
  await page.goto("/");
  await setTempo(page, 140);
  await page.locator("#practice-range-open").click();
  const rangeDialog = page.locator("#practice-range-dialog");
  await rangeDialog.locator("#range-start-plus").click();
  await rangeDialog.locator("#range-end-minus").click();
  await expect(rangeDialog.locator("#range-summary")).toContainText("小節 2–3");
  await rangeDialog.locator("#range-apply").click();
  await expect(page.locator("#practice-range-open")).toHaveText("範圍 2–3");
  await expect(page.locator("#practice-bar-tabs button").nth(0)).toHaveAttribute("data-outside", "true");
  await expect(page.locator("#practice-bar-tabs button").nth(3)).toHaveAttribute("data-outside", "true");
  await play(page).click();
  const second = page.locator("#practice-bar-tabs button").nth(1);
  await second.focus();
  for (const bar of [1, 2, 1]) {
    await expect.poll(() => currentBar(page), { timeout: 6000 }).toBe(bar);
    await expect(second).toBeFocused();
  }
  await stop(page).click();
  await page.screenshot({ path: info.outputPath("practice-range.png") });
});

test("1440×900 寬版：左右雙欄不捲動，右欄有鼓譜與 Pad 摘要", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const size = await noPageScroll(page);
  expect(size.scrollHeight).toBeLessThanOrEqual(size.innerHeight);
  expect(size.scrollWidth).toBeLessThanOrEqual(size.innerWidth);
  const pads = await page.locator("#pads").boundingBox();
  const grid = await page.locator("#practice-grid").boundingBox();
  expect(grid.x).toBeGreaterThan(pads.x + pads.width);
  await expect(page.locator("#practice-info-card")).toBeVisible();
  await expect(page.locator("#practice-pad-summary .padrow")).toHaveCount(2);
  await expect(page.locator("#practice-now-card")).toBeVisible();
  await page.screenshot({ path: info.outputPath("practice-wide.png") });
});

test("375×667 與 1024×768 也不需捲動", async ({ page }) => {
  for (const [width, height] of [[375, 667], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.locator("#pads .pad")).toHaveCount(16);
    const size = await noPageScroll(page);
    expect(size.scrollHeight).toBeLessThanOrEqual(size.innerHeight);
    expect(size.scrollWidth).toBeLessThanOrEqual(size.innerWidth);
    await expect(page.locator("#play")).toBeVisible();
  }
});

test("短高度寬版 1210×686：播放列並排、Pad 摘要與提示不裁切", async ({ page }, info) => {
  await page.setViewportSize({ width: 1210, height: 686 });
  await page.addInitScript(() => localStorage.setItem("mpc-finger-drums-v1",
    JSON.stringify({ lesson: 7, pads: [1, 2, 7], completed: [0, 1], challengeRounds: [5, 5] })));
  await page.goto("/");
  await expect(page.locator("#lesson-title")).toContainText("2&");
  const layout = await page.evaluate(() => {
    const box = (selector) => {
      const element = document.querySelector(selector);
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, scrollHeight: element.scrollHeight, clientHeight: element.clientHeight };
    };
    return {
      root: { height: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth },
      inner: { height: innerHeight, width: innerWidth },
      machine: box(".practice-machine"),
      info: box("#practice-info-card"),
      lastRow: box("#practice-pad-summary .padrow:last-child"),
      tip: box("#practice-info-card .tip"),
      stop: box("#stop"),
      play: box("#play"),
      transportDisplay: getComputedStyle(document.querySelector(".practice-transport")).display,
    };
  });
  expect(layout.root.height).toBeLessThanOrEqual(layout.inner.height);
  expect(layout.root.width).toBeLessThanOrEqual(layout.inner.width);
  expect(layout.transportDisplay).toBe("flex");
  expect(Math.abs(layout.stop.top - layout.play.top)).toBeLessThan(1);
  expect(layout.info.bottom).toBeLessThanOrEqual(layout.machine.bottom + 1);
  expect(layout.lastRow.bottom).toBeLessThanOrEqual(layout.info.bottom + 1);
  expect(layout.tip.bottom).toBeLessThanOrEqual(layout.info.bottom + 1);
  expect(layout.info.scrollHeight).toBeLessThanOrEqual(layout.info.clientHeight + 1);
  await page.screenshot({ path: info.outputPath("practice-short-wide.png") });
});

test("選課面板：分頁瀏覽不換課，跨系列選課保留進度，GitHub 只在首頁", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("mpc-finger-drums-v1",
    JSON.stringify({ lesson: 7, pads: [1, 2, 7], completed: [0, 1], challengeRounds: [5, 5] })));
  await page.goto("/");
  await expect(page.locator(".repo-link")).toHaveAttribute("href", "https://github.com/FocacciaSyin/MpcFingerDrumTrainer");
  await expect(page.locator(".repo-link")).toHaveAttribute("target", "_blank");
  await page.screenshot({ path: info.outputPath("root.png") });
  await page.locator("#practice-course").click();
  const dialog = page.locator("#practice-course-dialog");
  await expect(dialog.locator("#complete, .challenge, #practice-guide-tip")).toHaveCount(0);
  await expect(dialog.locator("details[open]")).toHaveCount(1);
  await expect(dialog.locator("#progress-label")).toContainText("2 / 12");
  await expect.poll(() => page.evaluate(() => {
    const body = document.querySelector("#practice-course-dialog .practice-sheet-body").getBoundingClientRect();
    const rect = document.querySelector("#weeks button[aria-current='true']").getBoundingClientRect();
    return rect.top >= body.top - 1 && rect.bottom <= body.bottom + 1;
  })).toBe(true);
  await page.screenshot({ path: info.outputPath("practice-course-redesign.png") });
  await page.locator("#tab-basic").press("ArrowRight");
  await expect(page.locator("#weeks button")).toHaveCount(10);
  await page.screenshot({ path: info.outputPath("lofi-list.png") });
  await closeDialog(dialog);
  await expect(page.locator("#lesson-number")).toContainText("08");
  await page.locator("#practice-course").click();
  await expect(page.locator("#tab-basic")).toHaveAttribute("aria-selected", "true");
  await page.locator("#tab-lofi").click();
  await page.locator("#weeks button").filter({ hasText: "Quarter Pocket" }).click();
  await expect(page.locator("#lesson-title")).toHaveText("Quarter Pocket");
  await expect(page.locator(".repo-link")).toHaveCount(0);
  await page.locator("#lesson-info").click();
  await page.screenshot({ path: info.outputPath("info.png") });
  await closeDialog(page.locator("#lesson-info-dialog"));
  const settings = await openSettings(page);
  await settings.locator("#complete").check();
  await closeDialog(settings);
  await page.reload();
  await expect(page.locator("#lesson-title")).toHaveText("Quarter Pocket");
  await page.locator("#practice-course").click();
  await expect(page.locator("#progress-label")).toContainText("1 / 10");
  await expect(page.locator("#weeks [aria-current=true]")).toBeInViewport();
  await page.locator("#tab-basic").click();
  await expect(page.locator("#progress-label")).toContainText("2 / 12");
  await page.setViewportSize({ width: 1210, height: 686 });
  await page.locator("#weeks summary").first().click();
  await page.screenshot({ path: info.outputPath("desktop.png") });
});

test("逐堂選取四週及 Lofi 全部課程", async ({ page }) => {
  for (const [url, count] of [["/", 12], ["/?course=lofi", 10]]) {
    await page.goto(url);
    for (let index = 0; index < count; index++) {
      await page.locator("#practice-course").click();
      const lesson = page.locator("#weeks button").nth(index);
      if (url === "/" && !await lesson.isVisible()) {
        await page.locator("#weeks summary").nth(Math.floor(index / 3)).click();
      }
      const title = await lesson.locator("span").nth(1).innerText();
      await lesson.click();
      await expect(page.locator("#lesson-title")).toHaveText(title);
      await expect(page.locator("#practice-course-dialog")).toBeHidden();
    }
  }
});

test("連線失敗時主畫面顯示短狀態且不與相鄰按鈕重疊", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "requestMIDIAccess", {
      configurable: true,
      value: async () => ({ inputs: new Map(), onstatechange: null }),
    });
  });
  await page.goto("/");
  await page.locator("#practice-midi-chip").click();
  await page.locator("#midi-usb").click();
  const chip = page.locator("#practice-midi-chip");
  await expect(chip).toHaveAttribute("data-state", "error");
  await expect(page.locator("#practice-midi-chip-text")).toHaveText("找不到 MIDI");
  await expect(chip).toHaveAttribute("title", /找不到 MIDI 輸入。請確認/);
  const fits = await page.evaluate(() => {
    const text = document.querySelector("#practice-midi-chip-text");
    const chipRect = document.querySelector("#practice-midi-chip").getBoundingClientRect();
    const courseRect = document.querySelector("#practice-course").getBoundingClientRect();
    return text.scrollWidth <= chipRect.width && chipRect.right <= courseRect.left;
  });
  expect(fits).toBe(true);
});

test("播放游標依八分音符步進，單格走完整個小節", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("mpc-finger-drums-v1",
    JSON.stringify({ lesson: 7, pads: [1, 2, 7], completed: [], challengeRounds: [] })));
  await page.goto("/");
  await expect(page.locator("#lesson-title")).toContainText("2&");
  await page.locator("#play").click();
  const samples = await page.evaluate(async () => {
    const seen = new Set();
    const grouped = [];
    const end = performance.now() + 9000;
    while (performance.now() < end) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const now = [...document.querySelectorAll("#practice-grid .grid-step.now")].map((cell) => Number(cell.dataset.step));
      if (!now.length) continue;
      now.forEach((step) => seen.add(step));
      grouped.push([...new Set(now)].sort((a, b) => a - b).join(","));
    }
    return { seen: [...seen].sort((a, b) => a - b), grouped };
  });
  expect(samples.seen).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
  // 游標一次只亮單一欄，且落在八分音符落拍欄。
  expect(samples.grouped.every((group) => /^\d+$/.test(group) && Number(group) % 2 === 0)).toBe(true);
  await page.locator("#stop").click();
  await page.screenshot({ path: info.outputPath("practice-playhead-grid.png") });
});

test("主畫面顯示過關燈號與驚嘆號說明", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("mpc-finger-drums-v1",
    JSON.stringify({ lesson: 7, pads: [1, 2, 7], completed: [], challengeRounds: [2, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0] })));
  await page.goto("/");
  const mini = page.locator("#practice-challenge-lights");
  await expect(mini.locator(".light")).toHaveCount(3);
  await expect(mini.locator(".light.on")).toHaveCount(2);
  await expect(mini).toHaveAttribute("aria-label", /2 \/ 3/);
  await expect(page.locator("#practice-challenge-help")).toHaveText("!");
  const box = await page.locator("#practice-challenge-mini").boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(412);
  expect(box.y + box.height).toBeLessThanOrEqual(680);
  await page.locator("#practice-challenge-help").click();
  const dialog = page.locator("#practice-challenge-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("過關條件");
  await expect(dialog).toContainText("累積達標：2 / 3 輪");
  await expect(dialog).toContainText("每輪 2 小節，每小節準確率都達 90%");
  await page.screenshot({ path: info.outputPath("practice-challenge-help.png") });
  await page.keyboard.press("Escape");
});

test("主畫面保留操作教學入口，點擊可開啟實機教學頁", async ({ page }, info) => {
  await page.goto("/");
  const link = page.locator(".practice-learn-link");
  await expect(link).toBeVisible();
  await expect(link).toHaveText("操作教學");
  const box = await link.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(412);
  await page.screenshot({ path: info.outputPath("practice-learn-entry.png") });
  await link.click();
  await expect(page).toHaveURL(/\/learn\.html$/);
  await expect(page.locator("h1").first()).toBeVisible();
});

test("英文介面：小節、範圍與提示使用英文", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript(() => localStorage.setItem("mpc-language", "en"));
  await page.goto("/");
  await expect(page.locator("#pads .pad")).toHaveCount(16);
  expect((await page.locator("#pads .pad").first().boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.locator("#practice-bar-tabs button").first()).toContainText("Bar 1");
  await expect(page.locator("#practice-range-open")).toContainText("Range");
  await expect(page.locator("#practice-barhint")).toContainText("Bars 1–4");
});
