import { expect, test } from "@playwright/test";

// 正式練習頁的音效列（#practice-atlas）與說明（#practice-guide）都應能開啟圖鑑。
// 共用音量與 AudioContext 由 trainer.js 的 withPreviewAudio 提供，元件不自行建立音訊環境。
const catalog = [
  { id: 1, zh: "大鼓", en: "Kick", look: "鼓皮、鼓身與調音螺絲" },
  { id: 808, zh: "808 低音", en: "808 Bass", look: "完整鼓機機身" },
  { id: 2, zh: "小鼓", en: "Snare", look: "鼓皮與底下的響弦" },
  { id: 21, zh: "拍手聲", en: "Clap", look: "觸發拍手聲的 Pad" },
  { id: 5, zh: "閉鈸", en: "Closed Hi-hat", look: "貼合" },
  { id: 22, zh: "開鈸", en: "Open Hi-hat", look: "拉開間距" },
  { id: 6, zh: "節奏鈸", en: "Ride", look: "厚鈸與中央鈸帽" },
  { id: 23, zh: "碎音鈸", en: "Crash", look: "薄鈸與外緣" },
  { id: 24, zh: "通鼓", en: "Tom", look: "圓筒鼓身" },
  { id: 25, zh: "鼓邊重擊", en: "Rimshot", look: "鼓框上的紅點是擊點" },
  { id: 26, zh: "沙鈴", en: "Shaker", look: "筒身內的沙粒" },
];

const storageKey = "mpc-finger-drums-v1";

function item(dialog, id) {
  return dialog.locator(`.sound-atlas-item[data-sound="${id}"]`);
}

async function openPractice(page, { saved, language } = {}) {
  if (saved) {
    await page.addInitScript(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)),
      { key: storageKey, value: saved });
  }
  if (language) {
    await page.addInitScript((tag) => localStorage.setItem("mpc-language", tag), language);
  }
  await page.goto("/");
  await expect(page.locator("#pads button").first()).toBeVisible();
}

async function openSettings(page) {
  await page.locator("#practice-settings").click();
  const dialog = page.locator("#practice-settings-dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

async function openFromSoundRow(page) {
  await openSettings(page);
  const entry = page.locator("#practice-atlas");
  await expect(entry).toHaveText("音色圖鑑");
  await entry.click();
  const dialog = page.getByRole("dialog", { name: "音色圖鑑" });
  await expect(dialog).toBeVisible();
  return { entry, dialog };
}

function spyAudio() {
  window.__atlas = { contexts: 0, starts: [], stops: [], nextId: 0 };
  const Original = window.AudioContext;
  window.AudioContext = new Proxy(Original, {
    construct(target, args) {
      window.__atlas.contexts += 1;
      return new target(...args);
    },
  });
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (destination, ...rest) {
    if (this instanceof AudioBufferSourceNode) {
      this.__atlasTarget = destination instanceof AudioDestinationNode ? "destination" : "node";
    }
    return connect.call(this, destination, ...rest);
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    this.__atlasId ??= ++window.__atlas.nextId;
    window.__atlas.starts.push({ id: this.__atlasId, at: performance.now(), duration: this.buffer?.duration ?? 0, target: this.__atlasTarget });
    return start.apply(this, args);
  };
  const stop = AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.stop = function (...args) {
    this.__atlasId ??= ++window.__atlas.nextId;
    window.__atlas.stops.push({ id: this.__atlasId, at: performance.now(), duration: this.buffer?.duration ?? 0 });
    return stop.apply(this, args);
  };
}

function trackAtlasListeners() {
  window.__atlasListeners = [];
  const add = EventTarget.prototype.addEventListener;
  const remove = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (type === "pagehide" || type === "visibilitychange") {
      window.__atlasListeners.push({ type, listener, target: this, active: true });
    }
    return add.call(this, type, listener, options);
  };
  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    const entry = window.__atlasListeners.find((item) =>
      item.active && item.type === type && item.listener === listener && item.target === this);
    if (entry) entry.active = false;
    return remove.call(this, type, listener, options);
  };
}

test("音效列開啟：11 項雙語目錄、縮圖、逐項放大與試聽", async ({ page }, testInfo) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await openPractice(page);
  const { dialog } = await openFromSoundRow(page);
  await page.screenshot({ path: testInfo.outputPath("sound-atlas-list.png") });

  await expect(dialog.locator(".sound-atlas-item")).toHaveCount(11);
  for (const { id, zh, en, look } of catalog) {
    const row = item(dialog, id);
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(zh);
    await expect(row).toContainText(en);
    await expect(row.locator("svg")).toBeVisible();
    await expect(row.locator("small")).not.toBeEmpty();

    await row.locator(".sound-atlas-zoom").click();
    const detail = dialog.locator(".sound-atlas-detail");
    await expect(dialog.getByRole("heading", { name: `${zh} · ${en}` })).toBeVisible();
    await expect(detail.locator("svg")).toBeVisible();
    await expect(detail).toContainText(look);
    const play = detail.locator(".sound-atlas-play");
    await play.click();
    await expect(play).toHaveAttribute("aria-pressed", "true");
    await play.click();
    await expect(play).toHaveAttribute("aria-pressed", "false");
    if (id === 808) await page.screenshot({ path: testInfo.outputPath("sound-atlas-detail.png") });
    await page.keyboard.press("Escape");
    await expect(detail).toBeHidden();
  }

  // 808 完整機身與四色步進鍵；開閉鈸以鈸片間距區分。
  const drum808 = item(dialog, 808).locator("svg");
  await expect.poll(() => drum808.textContent()).toContain("TR-808");
  const colors = await item(dialog, 808).locator("svg rect").evaluateAll((rects) => [...new Set(
    rects.map((rect) => rect.getAttribute("fill"))
      .filter((fill) => ["#e64c31", "#ed8c34", "#f6cb52", "#eee9cf"].includes(fill)),
  )]);
  expect(colors).toHaveLength(4);
  const closedArt = await item(dialog, 5).locator("svg").innerHTML();
  const openArt = await item(dialog, 22).locator("svg").innerHTML();
  expect(closedArt).toContain("translate(0 4)");
  expect(openArt).toContain("translate(0 31)");

  expect(errors).toEqual([]);
});

test("設定面板開啟圖鑑，關閉後回到面板內的入口", async ({ page }) => {
  await openPractice(page);
  const settingsDialog = await openSettings(page);
  const entry = page.locator("#practice-atlas");
  await expect(entry).toHaveText("音色圖鑑");
  await entry.click();
  const dialog = page.getByRole("dialog", { name: "音色圖鑑" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".sound-atlas-item")).toHaveCount(11);

  await dialog.getByRole("button", { name: "關閉圖鑑" }).click();
  await expect(dialog).toBeHidden();
  await expect(entry).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(settingsDialog).toBeHidden();
});

test("從列表底部放大沙鈴：鍵盤開關、捲動與焦點復原、兩次 Escape", async ({ page }) => {
  await openPractice(page);
  await openSettings(page);
  const entry = page.locator("#practice-atlas");
  await entry.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "音色圖鑑" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "關閉圖鑑" })).toBeFocused();

  // 鍵盤放大第一項，再按 Escape 回列表。
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("heading", { name: "大鼓 · Kick" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog.locator(".sound-atlas-list")).toBeVisible();

  const list = dialog.locator(".sound-atlas-list");
  await list.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  const shaker = dialog.getByRole("button", { name: "放大 沙鈴 Shaker" });
  await shaker.scrollIntoViewIfNeeded();
  const scrollTop = await list.evaluate((element) => element.scrollTop);
  expect(scrollTop).toBeGreaterThan(100);

  await shaker.click();
  await expect(dialog.getByRole("heading", { name: "沙鈴 · Shaker" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog.locator(".sound-atlas-detail")).toBeHidden();
  await expect(shaker).toBeFocused();
  await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBe(scrollTop);

  // 焦點留在圖鑑內；Tab 走到瀏覽器介面時也不能落到背景頁面。
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => {
      const active = document.activeElement;
      if (!active || active === document.body) return "browser";
      return active.closest("dialog") ? "dialog" : "background";
    });
    expect(focused).not.toBe("background");
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(entry).toBeFocused();
});

test("試聽共用既有輸出：808 尾音、切換停舊聲、關閉停聲且不新建 AudioContext", async ({ page }) => {
  await page.addInitScript(spyAudio);
  await openPractice(page);
  const { dialog } = await openFromSoundRow(page);
  const eight = item(dialog, 808).locator(".sound-atlas-listen");
  const kick = item(dialog, 1).locator(".sound-atlas-listen");

  await eight.click();
  await expect(eight).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.evaluate(() => window.__atlas.starts.length)).toBe(1);
  const contexts = await page.evaluate(() => window.__atlas.contexts);
  expect(contexts).toBeLessThanOrEqual(1);

  // 808 還在響時切換大鼓，上一聲必須停止。
  await kick.click();
  await expect(kick).toHaveClass(/is-playing/);
  await expect(eight).not.toHaveClass(/is-playing/);
  await expect.poll(() => page.evaluate(() => window.__atlas.starts.length)).toBe(2);
  const starts = await page.evaluate(() => window.__atlas.starts);
  const stops = await page.evaluate(() => window.__atlas.stops);
  expect(starts).toHaveLength(2);
  expect(starts[0].duration).toBeGreaterThan(starts[1].duration * 2);
  expect(stops.length).toBeGreaterThanOrEqual(1);
  expect(starts.every(({ target }) => target === "node")).toBe(true);
  // 切換不會再建第二個 AudioContext。
  expect(await page.evaluate(() => window.__atlas.contexts)).toBe(contexts);

  // 關閉圖鑑時停止目前試聽。
  await eight.click();
  await expect(eight).toHaveClass(/is-playing/);
  const stopsBeforeClose = await page.evaluate(() => window.__atlas.stops.length);
  await dialog.getByRole("button", { name: "關閉圖鑑" }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__atlas.stops.length)).toBeGreaterThan(stopsBeforeClose);
  expect(await page.evaluate(() => window.__atlas.contexts)).toBe(contexts);
});

test("播放中開啟圖鑑：停止跟打、返回不重播，選課速度音效配置與燈數保留", async ({ page }, testInfo) => {
  await page.addInitScript(spyAudio);
  const saved = {
    lesson: 4,
    completed: [0],
    pads: [7, 2, 1],
    challengeRounds: [0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
  };
  await openPractice(page, { saved });
  const title = await page.locator("#lesson-title").innerText();
  const lights = page.locator("#practice-challenge-lights .light.on");
  await expect(lights).toHaveCount(2);

  const settingsDialog = await openSettings(page);
  await page.locator("#tempo").fill("75");
  await page.locator("#tempo").blur();
  await page.locator("#volume").evaluate((element) => {
    element.value = "55";
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.locator("#demo").check();
  await page.locator("#mapping-fields").evaluate((element) => { element.closest("details").open = true; });
  await page.locator("#mapping-fields select").first().selectOption("5");
  const savedBefore = await page.evaluate((key) => localStorage.getItem(key), storageKey);
  await settingsDialog.locator("form button").click();

  await page.locator("#play").click();
  await expect(page.locator("#stop")).toBeEnabled();
  const contexts = await page.evaluate(() => window.__atlas.contexts);

  await openSettings(page);
  const entry = page.locator("#practice-atlas");
  await entry.click();
  const dialog = page.getByRole("dialog", { name: "音色圖鑑" });
  await expect(dialog).toBeVisible();
  await expect(page.locator("#stop")).toBeDisabled();

  // 從放大層試聽 808，再返回列表試聽大鼓。
  await dialog.getByRole("button", { name: "放大 808 低音 808 Bass" }).click();
  const play = dialog.locator(".sound-atlas-detail .sound-atlas-play");
  await play.click();
  await expect(play).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(dialog.locator(".sound-atlas-detail")).toBeHidden();
  const eight = item(dialog, 808).locator(".sound-atlas-listen");
  await eight.click();
  await expect(eight).toHaveClass(/is-playing/);

  await dialog.getByRole("button", { name: "關閉圖鑑" }).click();
  await expect(dialog).toBeHidden();
  await expect(entry).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath("sound-atlas-after-play.png") });

  // 跟打保持停止，不會自動重播。
  await expect(page.locator("#stop")).toBeDisabled();
  await expect(page.locator("#play")).toBeEnabled();
  await expect(page.locator("#hit-feedback .correct, #hit-feedback .wrong")).toHaveCount(0);

  // 選課、速度、音量、音效選項、Pad 對應與已累積燈數都保留。
  await expect(page.locator("#lesson-title")).toHaveText(title);
  await expect(page.locator("#tempo")).toHaveValue("75");
  await expect(page.locator("#volume")).toHaveValue("55");
  await expect(page.locator("#demo")).toBeChecked();
  await expect(page.locator("#click")).toBeChecked();
  await expect(page.locator("#mapping-fields select").first()).toHaveValue("5");
  await expect(lights).toHaveCount(2);
  expect(await page.evaluate((key) => localStorage.getItem(key), storageKey)).toBe(savedBefore);

  // 圖鑑試聽不建立新的音訊環境，且聲音只接到既有輸出節點。
  expect(await page.evaluate(() => window.__atlas.contexts)).toBe(contexts);
  await expect.poll(() => page.evaluate(() => window.__atlas.starts.some(({ duration }) => duration > 1))).toBe(true);
  const starts = await page.evaluate(() => window.__atlas.starts);
  expect(starts.every(({ target }) => target === "node")).toBe(true);
});

test("英文介面：音效列入口、雙語名稱與英文用途", async ({ page }) => {
  await openPractice(page, { language: "en" });
  await page.locator("#practice-settings").click();
  const entry = page.locator("#practice-atlas");
  await expect(entry).toHaveText("Sound atlas");
  await entry.click();
  const dialog = page.getByRole("dialog", { name: "Sound atlas" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Close atlas" })).toBeVisible();

  const kick = item(dialog, 1);
  await expect(kick).toContainText("Kick");
  await expect(kick).toContainText("大鼓");
  await expect(kick).toContainText("Try beats 1 and 3");
  await expect(dialog.getByText("Previews are synthesized in this site for illustration", { exact: false })).toBeVisible();

  await dialog.getByRole("button", { name: "Enlarge 808 低音 808 Bass" }).click();
  const detail = dialog.locator(".sound-atlas-detail");
  await expect(dialog.getByRole("heading", { name: "808 低音 · 808 Bass" })).toBeVisible();
  await expect(detail).toContainText("Its long tail lets the bass follow the chords");
  await expect(detail).toContainText("What to look for");
  await dialog.getByRole("button", { name: "Back to atlas" }).click();
  await expect(dialog.locator(".sound-atlas-list")).toBeVisible();
});

test("快速連點只保留最後一項試聽，關閉後不留舊聲", async ({ page }) => {
  await page.addInitScript(spyAudio);
  await openPractice(page);
  const { dialog } = await openFromSoundRow(page);

  // 同一個工作排程連點兩項：延遲回呼較晚到時，不能接在切換後才發聲。
  await page.evaluate(() => {
    document.querySelector('.sound-atlas-item[data-sound="1"] .sound-atlas-listen').click();
    document.querySelector('.sound-atlas-item[data-sound="808"] .sound-atlas-listen').click();
  });
  await page.waitForTimeout(500);
  const live = await page.evaluate(() => {
    const { starts, stops } = window.__atlas;
    return starts.filter((start) => !stops.some((stop) => stop.id === start.id)).map(({ duration }) => duration);
  });
  expect(live).toHaveLength(1);
  expect(live[0]).toBeGreaterThan(1);

  await dialog.getByRole("button", { name: "關閉圖鑑" }).click();
  await expect(dialog).toBeHidden();
  await page.waitForTimeout(300);
  const stillLive = await page.evaluate(() => {
    const { starts, stops } = window.__atlas;
    return starts.filter((start) => !stops.some((stop) => stop.id === start.id)).length;
  });
  expect(stillLive).toBe(0);
});

test("頁面隱藏或離開時停止試聽，卸載後移除監聽", async ({ page }) => {
  await page.addInitScript(spyAudio);
  await page.addInitScript(trackAtlasListeners);
  await openPractice(page);
  const activeListeners = () => page.evaluate(() =>
    window.__atlasListeners.filter(({ active }) => active).length);
  const baseline = await activeListeners();

  const { dialog } = await openFromSoundRow(page);
  await expect.poll(activeListeners).toBe(baseline + 2);

  const eight = item(dialog, 808).locator(".sound-atlas-listen");
  await eight.click();
  await expect.poll(() => page.evaluate(() => window.__atlas.starts.length)).toBe(1);
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect(eight).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => page.evaluate(() => window.__atlas.stops.length)).toBeGreaterThanOrEqual(1);

  // 同一個工作排程先試聽、再切到背景：延遲回呼不能再補發聲音。
  await page.evaluate(() => {
    document.querySelector('.sound-atlas-item[data-sound="808"] .sound-atlas-listen').click();
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(eight).toHaveAttribute("aria-pressed", "false");
  await page.waitForTimeout(400);
  const live = await page.evaluate(() => {
    const { starts, stops } = window.__atlas;
    return starts.filter((start) => !stops.some((stop) => stop.id === start.id));
  });
  expect(live).toHaveLength(0);

  await dialog.getByRole("button", { name: "關閉圖鑑" }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(activeListeners).toBe(baseline);
});

test("音訊啟動失敗不持續顯示播放中", async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    window.AudioContext = new Proxy(Original, {
      construct() {
        throw new DOMException("Audio blocked", "NotAllowedError");
      },
    });
  });
  await openPractice(page);
  const { dialog } = await openFromSoundRow(page);

  const kick = item(dialog, 1).locator(".sound-atlas-listen");
  await kick.click();
  await expect(kick).toHaveAttribute("aria-pressed", "false");
  await expect(kick).not.toHaveClass(/is-playing/);

  await dialog.getByRole("button", { name: "放大 808 低音 808 Bass" }).click();
  const play = dialog.locator(".sound-atlas-detail .sound-atlas-play");
  await play.click();
  await expect(play).toHaveAttribute("aria-pressed", "false");
  await expect(play).not.toHaveClass(/is-playing/);
});
