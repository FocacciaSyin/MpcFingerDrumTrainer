import { expect, test } from "@playwright/test";

// 新版單屏跟打練習：首屏不捲動、16 格鼓譜、四小節切換、練習範圍與寬版雙欄。
test.use({ viewport: { width: 412, height: 680 } });
test.setTimeout(90000);

const play = (page) => page.locator("#play");
const stop = (page) => page.locator("#stop");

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
  ]) {
    await page.locator(button).click();
    await expect(page.locator(dialog)).toBeVisible();
    const size = await noPageScroll(page);
    expect(size.scrollHeight).toBeLessThanOrEqual(size.innerHeight);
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
  // 一段完整循環（預備 8 拍 + 小節 2、3 各 8 拍）後仍只在第 2、3 小節之間。
  await page.waitForTimeout(5600);
  const bars = await page.evaluate(() => [...document.querySelectorAll("#practice-bar-tabs button")]
    .filter((button) => button.getAttribute("aria-selected") === "true")
    .map((button) => Number(button.dataset.bar)));
  expect(bars.every((bar) => bar === 1 || bar === 2)).toBe(true);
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

test("英文介面：小節、範圍與提示使用英文", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mpc-language", "en"));
  await page.goto("/");
  await expect(page.locator("#practice-bar-tabs button").first()).toContainText("Bar 1");
  await expect(page.locator("#practice-range-open")).toContainText("Range");
  await expect(page.locator("#practice-barhint")).toContainText("Bars 1–4");
});
