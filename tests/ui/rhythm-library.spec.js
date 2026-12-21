import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// 「我的節奏庫」從正式入口驗收：錄製、保存、重新開頁載入、跟打、刪除與失敗保護。
const library = studio => studio.locator(".rhythm-library");

async function openStudio(page) {
  await page.goto("/");
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: "練習設定" }).getByRole("button", { name: /自由打擊/ }).click();
  const studio = page.getByRole("dialog");
  await expect(studio.getByRole("button", { name: /錄製/ })).toBeEnabled();
  await expect(studio.locator(".rhythm-library")).toHaveCount(1);
  return studio;
}

async function recordHits(studio, notes) {
  await studio.getByRole("button", { name: /錄製/ }).click();
  let bank = "A";
  for (const { bank: next, pad } of notes) {
    if (next !== bank) {
      await studio.getByRole("button", { name: `Bank ${next}` }).click();
      bank = next;
    }
    await studio.getByRole("button", { name: new RegExp(`^${next}${String(pad).padStart(2, "0")}`) }).click();
  }
  await studio.getByRole("button", { name: /停止/ }).click();
}

const recordTwoBanks = studio => recordHits(studio, [
  { bank: "A", pad: 1 },
  { bank: "B", pad: 1 },
]);

async function answerReplace(page, action, accept) {
  const pending = page.waitForEvent("dialog");
  const done = action();
  const prompt = await pending;
  expect(prompt.message()).toContain("尚未保存");
  if (accept) await prompt.accept();
  else await prompt.dismiss();
  await done;
}

const acceptReplace = (page, action) => answerReplace(page, action, true);
const cancelReplace = (page, action) => answerReplace(page, action, false);

function saveForm(studio) {
  return library(studio).locator(".rhythm-save-form");
}

async function saveAs(studio, name) {
  const shelf = library(studio);
  await shelf.getByRole("button", { name: "保存", exact: true }).click();
  await saveForm(studio).getByLabel("名稱").fill(name);
  await saveForm(studio).getByRole("button", { name: "保存副本" }).click();
  await expect(shelf.locator(".rhythm-status")).toContainText(`已保存「${name}」`);
}

async function downloadJson(page, studio, path) {
  const pending = page.waitForEvent("download");
  await studio.getByRole("button", { name: "↓ JSON" }).click();
  const download = await pending;
  await download.saveAs(path);
  return JSON.parse(readFileSync(path, "utf8"));
}

const scrollTop = studio => studio.evaluate(element => element.scrollTo({ top: 0 }));

async function practiceOnce(page, studio) {
  await studio.getByRole("button", { name: /跟打/ }).click();
  await page.waitForFunction(() => {
    const pad = document.querySelector('.studio [data-note="36"].flash');
    if (!pad) return false;
    pad.click();
    return true;
  });
  await expect(studio.getByRole("status")).toContainText("✓ 1");
  await studio.getByRole("button", { name: /停止/ }).click();
}

async function dbCounts(page) {
  return page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("mpc-rhythm-library", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const count = store => new Promise((resolve, reject) => {
      const request = db.transaction(store, "readonly").objectStore(store).count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const counts = { entries: await count("entries"), takes: await count("takes") };
    db.close();
    return counts;
  });
}

async function corruptSavedTake(page, name) {
  await page.evaluate(async (targetName) => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("mpc-rhythm-library", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const rows = await new Promise((resolve, reject) => {
      const request = db.transaction("entries", "readonly").objectStore("entries").getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const id = rows.filter((entry) => entry.name === targetName)
      .sort((a, b) => b.savedAt - a.savedAt)[0].id;
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(["entries", "takes"], "readwrite");
      transaction.objectStore("entries").put({ ...rows[0], id: "bad", name: {} });
      transaction.objectStore("takes").put("{broken", id);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  }, name);
}

test("保存同名副本、重開後載入跟打、取消或確認刪除，返回第 11 課保留進度", async ({ page }, info) => {
  // 只在第一次載入設定第 11 課；之後 reload 不得把它重寫回初始值。
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("mpc-finger-drums-v1", JSON.stringify({
    lesson: 10, challengeRounds: { 10: 2 }, pads: [1, 2, 5],
  })));
  await page.reload();
  const studio = await openStudio(page);
  const shelf = library(studio);

  await shelf.getByRole("button", { name: "保存", exact: true }).click();
  await saveForm(studio).getByRole("button", { name: "保存副本" }).click();
  await expect(shelf.getByRole("alert")).toContainText("尚無敲擊");
  await saveForm(studio).getByRole("button", { name: "取消" }).click();

  await recordTwoBanks(studio);
  await studio.locator(".studio-options summary").click();
  await expect(studio.locator(".roll-overview summary")).toContainText("2 Hits");
  await studio.getByLabel("量化（只對齊跟打拍點）").selectOption("240");
  await saveAs(studio, "過門");
  // 保存本身不應改動演奏與練習設定；前後下載的 JSON 需完全一致。
  const before = await downloadJson(page, studio, info.outputPath("rhythm-before.json"));
  await saveAs(studio, "過門");
  const after = await downloadJson(page, studio, info.outputPath("rhythm-after.json"));
  expect(after).toEqual(before);

  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  const items = shelf.locator(".rhythm-item");
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText("過門");
  await expect(items.first()).toContainText("80 BPM");
  await expect(items.first()).toContainText("2 擊");
  // entries store 的索引資料要能對應列表與檔名。
  const entries = await page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("mpc-rhythm-library", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const rows = await new Promise((resolve, reject) => {
      const request = db.transaction("entries", "readonly").objectStore("entries").getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return rows;
  });
  expect(entries).toHaveLength(2);
  for (const entry of entries) {
    expect(typeof entry.id).toBe("string");
    expect(entry.name).toBe("過門");
    expect(typeof entry.savedAt).toBe("number");
    expect(entry.bpm).toBe(80);
    expect(entry.hits).toBe(2);
  }
  await page.screenshot({ path: info.outputPath("rhythm-library.png"), fullPage: true });

  await page.reload();
  const again = await openStudio(page);
  const reopened = library(again);
  await reopened.getByRole("button", { name: "我的節奏庫" }).click();
  await expect(reopened.locator(".rhythm-item")).toHaveCount(2);
  await reopened.locator(".rhythm-item").first().getByRole("button", { name: "載入" }).click();
  await expect(reopened.locator(".rhythm-status")).toContainText("已載入「過門」");
  await expect(again.locator(".roll-overview summary")).toContainText("2 Hits");
  await expect(again.locator(".studio-screen")).toContainText("2 Hits");
  await expect(again.locator(".studio-screen b")).not.toHaveText(/REC|PLAY|↻/);
  await expect(again.getByRole("button", { name: /回聽/ })).toBeEnabled();
  await expect(again.locator(".studio-options summary")).toContainText("1/16");
  expect(await downloadJson(page, again, info.outputPath("restored.json"))).toEqual(after);
  await page.screenshot({ path: info.outputPath("rhythm-loaded.png") });

  await practiceOnce(page, again);
  await page.screenshot({ path: info.outputPath("rhythm-practice.png") });

  await reopened.getByRole("button", { name: "我的節奏庫" }).click();
  const loaded = reopened.locator(".rhythm-item", { hasText: "目前" });
  await expect(loaded).toHaveCount(1);
  await loaded.getByRole("button", { name: "刪除", exact: true }).click();
  await loaded.getByRole("button", { name: "取消", exact: true }).click();
  await expect(reopened.locator(".rhythm-item")).toHaveCount(2);
  await loaded.getByRole("button", { name: "刪除", exact: true }).click();
  await loaded.getByRole("button", { name: "確認刪除" }).click();
  await expect(reopened.locator(".rhythm-item")).toHaveCount(1);
  // 刪掉目前副本後，演奏仍在但標為未保存；載入其他副本要先確認。
  await cancelReplace(page, () => reopened.locator(".rhythm-item").first()
    .getByRole("button", { name: "載入" }).click());
  await expect(again.locator(".studio-screen")).toContainText("2 Hits");

  const pending = page.waitForEvent("download");
  await again.getByRole("button", { name: "↓ MIDI" }).click();
  await pending;

  await page.reload();
  await expect(page.locator("#weeks button").nth(10)).toHaveAttribute("aria-current", "true");
  await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(2);
  await page.screenshot({ path: info.outputPath("lesson-11-kept.png"), fullPage: true });
  const last = await openStudio(page);
  await library(last).getByRole("button", { name: "我的節奏庫" }).click();
  await expect(library(last).locator(".rhythm-item")).toHaveCount(1);
});

test("刪除目前副本期間禁止重錄與匯入，完成後保護未保存的演奏", async ({ page }, info) => {
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  await saveAs(studio, "保留演奏");
  const shelf = library(studio);
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await shelf.getByRole("button", { name: "刪除", exact: true }).click();
  // 延後交易完成通知，讓使用者有時間離開並重開工作區。
  await page.evaluate(() => {
    const remove = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.delete = function(key) {
      const result = remove.call(this, key);
      if (this.name === "takes") {
        this.transaction.addEventListener("complete", event => {
          event.stopImmediatePropagation();
          window.finishDelete = () => this.transaction.oncomplete(event);
        }, { once: true });
      }
      return result;
    };
  });
  await shelf.getByRole("button", { name: "確認刪除" }).click();
  await page.waitForFunction(() => Boolean(window.finishDelete));
  const record = studio.getByRole("button", { name: /錄製/ });
  const importFile = studio.getByRole("button", { name: "匯入" });
  await expect(record).toBeDisabled();
  await expect(importFile).toBeDisabled();
  await studio.getByRole("button", { name: "返回" }).click();
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: "練習設定" }).getByRole("button", { name: /自由打擊/ }).click();
  await expect(record).toBeDisabled();
  await expect(importFile).toBeDisabled();
  await page.evaluate(() => window.finishDelete());
  await expect(importFile).toBeEnabled();
  await cancelReplace(page, () => record.click());
  await expect(shelf.locator(".rhythm-status")).toContainText("目前變更尚未保存");
  await shelf.locator(".rhythm-status").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "obj/hardware-first-shots/delete-protected.png" });
  const file = await downloadJson(page, studio, info.outputPath("after-delete.json"));
  expect(file.take.events.map(row => row[1])).toEqual([36, 52]);
});

test("刪除途中失敗會回滾，保留目前副本並解除重錄與匯入鎖定", async ({ page }) => {
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  await saveAs(studio, "保留副本");
  const shelf = library(studio);
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await shelf.getByRole("button", { name: "刪除", exact: true }).click();
  await page.evaluate(() => {
    const remove = IDBObjectStore.prototype.delete;
    IDBObjectStore.prototype.delete = function(key) {
      if (this.name === "takes") throw new Error("storage");
      return remove.call(this, key);
    };
  });
  await shelf.getByRole("button", { name: "確認刪除" }).click();
  await expect(shelf.getByRole("alert")).toContainText("無法存取");
  await expect(shelf.locator(".rhythm-current")).toHaveCount(1);
  expect(await dbCounts(page)).toEqual({ entries: 1, takes: 1 });
  await expect(studio.getByRole("button", { name: "匯入" })).toBeEnabled();
  await studio.getByRole("button", { name: /錄製/ }).click();
  await expect(studio.getByRole("status")).toContainText("REC");
});

test("名稱限制與舊 JSON 音色對應往返", async ({ page }, info) => {
  const studio = await openStudio(page);
  const shelf = library(studio);
  const old = {
    version: 1,
    take: { bpm: 90, duration: 1200, events: [[0, 36, 1, 100], [600, 38, 1, 90]] },
    settings: { name: "舊檔", mapping: { 38: "low-snare" }, first: 1, last: 1, grid: 0, speed: 100 },
  };
  await studio.locator('input[type="file"]').setInputFiles({
    name: "old.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(old)),
  });
  await expect(studio.locator(".studio-screen")).toContainText("2 Hits");

  await shelf.getByRole("button", { name: "保存", exact: true }).click();
  const form = saveForm(studio);
  await form.getByLabel("名稱").fill("   ");
  await form.getByRole("button", { name: "保存副本" }).click();
  await expect(shelf.getByRole("alert")).toContainText("請輸入名稱");
  const longName = "字".repeat(80);
  await form.getByLabel("名稱").fill(`${longName}多`);
  await expect(form.getByLabel("名稱")).toHaveValue(`${longName}多`);
  await form.getByRole("button", { name: "保存副本" }).click();
  await expect(shelf.getByRole("alert")).toContainText("最多 80");
  await form.getByLabel("名稱").fill(longName);
  await form.getByRole("button", { name: "保存副本" }).click();
  await expect(shelf.locator(".rhythm-status")).toContainText(`已保存「${longName}」`);

  await page.reload();
  const again = await openStudio(page);
  const reopened = library(again);
  await reopened.getByRole("button", { name: "我的節奏庫" }).click();
  await reopened.locator(".rhythm-item").first().getByRole("button", { name: "載入" }).click();
  await expect(reopened.locator(".rhythm-status")).toContainText(`已載入「${longName}」`);
  await expect(again.locator(".studio-screen")).toContainText("2 Hits");
  await page.screenshot({ path: info.outputPath("rhythm-old-mapping.png") });

  const file = await downloadJson(page, again, info.outputPath("rhythm-old.json"));
  expect(file.settings.name).toBe(longName);
  expect(file.settings.mapping).toEqual({ 38: "low-snare" });
  expect(file.take.events).toHaveLength(2);
});

test("取消未保存的載入與重錄會保留目前演奏", async ({ page }, info) => {
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  await saveAs(studio, "保留");
  // 已保存的內容可直接重錄；新錄製本身才成為未保存演奏。
  await studio.getByRole("button", { name: /錄製/ }).click();
  await studio.getByRole("button", { name: /^A01/ }).click();
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(studio.locator(".studio-screen")).toContainText("1 Hits");

  const shelf = library(studio);
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await cancelReplace(page, () => shelf.locator(".rhythm-item").first().getByRole("button", { name: "載入" }).click());
  await expect(studio.locator(".studio-screen")).toContainText("1 Hits");
  await expect(shelf).not.toContainText("已載入");

  await cancelReplace(page, () => studio.getByRole("button", { name: /錄製/ }).click());
  await expect(studio.getByRole("button", { name: /錄製/ })).toBeEnabled();
  await expect(studio.locator(".studio-screen")).toContainText("1 Hits");

  const file = await downloadJson(page, studio, info.outputPath("rhythm-cancel.json"));
  expect(file.take.events).toHaveLength(1);
  await page.screenshot({ path: info.outputPath("rhythm-cancel.png") });
});

test("匯入中鎖住列表，離開後遲到的檔案不覆蓋新錄製", async ({ page }, info) => {
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  await saveAs(studio, "原始");
  const original = await downloadJson(page, studio, info.outputPath("original.json"));
  await library(studio).getByRole("button", { name: "我的節奏庫" }).click();
  const load = library(studio).getByRole("button", { name: "載入" });
  await expect(load).toBeEnabled();
  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function() {
      const bytes = await read.call(this);
      await new Promise(resolve => { window.finishRead = resolve; });
      return bytes;
    };
  });
  await studio.locator('input[type="file"]').setInputFiles({
    name: "slow.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(original)),
  });
  await page.waitForFunction(() => Boolean(window.finishRead));
  await expect(load).toBeDisabled();
  await studio.getByRole("button", { name: "返回" }).click();
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: "練習設定" }).getByRole("button", { name: /自由打擊/ }).click();
  await recordHits(studio, [{ bank: "A", pad: 1 }]);
  await page.evaluate(() => window.finishRead());
  await expect(studio.getByRole("status")).toContainText("1 Hits");
});

test("本機儲存遭拒時仍可下載與練習", async ({ page }, info) => {
  await page.addInitScript(() => {
    Object.defineProperty(window.indexedDB, "open", {
      configurable: true,
      value() { throw new DOMException("denied", "SecurityError"); },
    });
  });
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  const shelf = library(studio);
  await shelf.getByRole("button", { name: "保存", exact: true }).click();
  await saveForm(studio).getByLabel("名稱").fill("拒絕");
  await saveForm(studio).getByRole("button", { name: "保存副本" }).click();
  await expect(shelf.getByRole("alert")).toContainText("無法存取這個瀏覽器的本機儲存");
  await page.screenshot({ path: info.outputPath("rhythm-denied.png") });

  const file = await downloadJson(page, studio, info.outputPath("rhythm-denied.json"));
  expect(file.take.events).toHaveLength(2);
  await practiceOnce(page, studio);
});

test("空間不足會回滾整筆保存，之後仍可下載與練習", async ({ page }, info) => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) {
      if (this.name === "entries") throw new DOMException("quota", "QuotaExceededError");
      return put.apply(this, args);
    };
  });
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  const shelf = library(studio);
  await shelf.getByRole("button", { name: "保存", exact: true }).click();
  await saveForm(studio).getByLabel("名稱").fill("太滿");
  await saveForm(studio).getByRole("button", { name: "保存副本" }).click();
  await expect(shelf.getByRole("alert")).toContainText("儲存空間不足");
  await expect.poll(() => dbCounts(page)).toEqual({ entries: 0, takes: 0 });
  await page.screenshot({ path: info.outputPath("rhythm-quota.png") });

  await saveForm(studio).getByRole("button", { name: "取消" }).click();
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await expect(shelf.locator(".rhythm-item")).toHaveCount(0);
  await expect(shelf).toContainText("還沒有保存的節奏");

  const file = await downloadJson(page, studio, info.outputPath("rhythm-quota.json"));
  expect(file.take.events).toHaveLength(2);
  await practiceOnce(page, studio);
});

test("損壞副本載入失敗時保留目前演奏，仍可下載與練習", async ({ page }, info) => {
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  await saveAs(studio, "好副本");
  await saveAs(studio, "另一副本");
  // 已保存的內容可直接重錄，新的 1 擊才是待驗證的目前演奏。
  await studio.getByRole("button", { name: /錄製/ }).click();
  await studio.getByRole("button", { name: /^A01/ }).click();
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(studio.locator(".studio-screen")).toContainText("1 Hits");
  await corruptSavedTake(page, "另一副本");

  const shelf = library(studio);
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await expect(shelf.locator(".rhythm-item")).toHaveCount(2);
  await expect(shelf.getByRole("alert")).toContainText("已略過損壞");
  await acceptReplace(page, () => shelf.locator(".rhythm-item", { hasText: "另一副本" })
    .getByRole("button", { name: "載入" }).click());
  await expect(shelf.getByRole("alert")).toContainText("無法載入");
  await expect(studio.locator(".studio-screen")).toContainText("1 Hits");
  await shelf.getByRole("alert").scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("rhythm-corrupt.png") });

  const file = await downloadJson(page, studio, info.outputPath("rhythm-corrupt.json"));
  expect(file.take.events).toHaveLength(1);
  await practiceOnce(page, studio);

  // 損壞那一筆不影響另一筆正常副本。
  await acceptReplace(page, () => shelf.locator(".rhythm-item", { hasText: "好副本" })
    .getByRole("button", { name: "載入" }).click());
  await expect(shelf.locator(".rhythm-status")).toContainText("已載入「好副本」");
  await expect(studio.locator(".studio-screen")).toContainText("2 Hits");
});

test("模擬 MIDI 錄製→保存→重開載入→循環下載→第 11 課重開核對", async ({ page }, info) => {
  await page.addInitScript(() => {
    const port = { id: "MPC", name: "MPC Sample", type: "input", state: "connected", async open() {} };
    navigator.requestMIDIAccess = async () => ({ inputs: new Map([[port.id, port]]) });
    window.midiSend = (data) => port.onmidimessage?.({ data, timeStamp: performance.now() });
  });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("mpc-finger-drums-v1", JSON.stringify({
    lesson: 10, challengeRounds: { 10: 2 }, pads: [1, 2, 5],
  })));
  await page.reload();
  const studio = await openStudio(page);
  await studio.getByRole("button", { name: "連接 USB MIDI" }).click();
  await expect(studio).toContainText("已連接：MPC Sample");
  await studio.getByRole("button", { name: /錄製/ }).click();
  await page.evaluate(() => {
    window.midiSend([0x99, 36, 60]);
    window.midiSend([0x99, 52, 110]);
  });
  await expect(studio.locator(".studio-screen")).toContainText("2 Hits");
  await studio.getByRole("button", { name: /停止/ }).click();
  await saveAs(studio, "MIDI 整合");
  await studio.getByRole("button", { name: "返回" }).click();

  await page.reload();
  const reopened = await openStudio(page);
  await library(reopened).getByRole("button", { name: "我的節奏庫" }).click();
  await library(reopened).locator(".rhythm-item").first().getByRole("button", { name: "載入" }).click();
  await expect(library(reopened).locator(".rhythm-status")).toContainText("已載入「MIDI 整合」");
  await practiceOnce(page, reopened);
  await page.screenshot({ path: info.outputPath("rhythm-midi-integration.png") });
  for (const format of ["MIDI", "JSON"]) {
    const pending = page.waitForEvent("download");
    await reopened.getByRole("button", { name: `↓ ${format}` }).click();
    await pending;
  }
  await reopened.getByRole("button", { name: "返回" }).click();

  await page.reload();
  await expect(page.locator("#weeks button").nth(10)).toHaveAttribute("aria-current", "true");
  await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(2);
  const last = await openStudio(page);
  await library(last).getByRole("button", { name: "我的節奏庫" }).click();
  await expect(library(last).locator(".rhythm-item")).toHaveCount(1);
  await expect(library(last).locator(".rhythm-item").first()).toContainText("MIDI 整合");
});

async function slowSave(page) {
  await page.addInitScript(() => {
    const open = indexedDB.open.bind(indexedDB);
    window.indexedDB.open = (...args) => new Proxy(open(...args), {
      set(target, property, value) {
        if (property === "onsuccess") {
          target[property] = event => setTimeout(() => value.call(target, event), 3000);
        } else target[property] = value;
        return true;
      },
      get(target, property) {
        const value = target[property];
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  });
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  const shelf = library(studio);
  await shelf.getByRole("button", { name: "保存", exact: true }).click();
  await saveForm(studio).getByLabel("名稱").fill("慢存");
  await saveForm(studio).getByRole("button", { name: "保存副本" }).click();
  return studio;
}

test("動態跟打中保存完成仍能繼續判定", async ({ page }, info) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const studio = await slowSave(page);
  await studio.getByText("動態譜").click();
  await studio.getByRole("button",{name:/跟打/}).click();
  const status = library(studio).locator(".rhythm-status");
  await expect(status).not.toContainText("已保存「慢存」");
  await expect(status).toContainText("已保存「慢存」", {timeout:8000});
  expect(errors).toEqual([]);
  await page.waitForFunction(() => {
    const row = document.querySelector(".roll-line:has(.now)");
    if (!row) return false;
    const name = row.querySelector("b").textContent;
    [...document.querySelectorAll(".roll-pads button")].find(button => button.textContent === name).click();
    return true;
  });
  await expect(studio.locator(".roll .correct")).toHaveCount(1);
  await expect(studio.getByRole("status")).toContainText("✓ 1");
  await page.screenshot({path:info.outputPath("saved-during-practice.png")});
});

test("保存中修改量化會區分舊快照與目前變更", async ({ page }) => {
  const studio = await slowSave(page);
  const shelf = library(studio);
  const status = shelf.locator(".rhythm-status");
  await studio.locator(".studio-options summary").click();
  const grid = studio.getByLabel("量化（只對齊跟打拍點）");
  const original = await grid.inputValue();
  await grid.selectOption("240");
  await expect(status).toContainText("先前版本。目前變更尚未保存", { timeout: 8000 });
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await acceptReplace(page, () => shelf.getByRole("button", { name: "載入" }).click());
  await expect(grid).toHaveValue(original);
  await expect(status).toContainText("已載入");
  await grid.selectOption("240");
  await expect(status).toHaveText("目前變更尚未保存。");
});

test("過期的非同步保存不會把新錄製標成已保存", async ({ page }, info) => {
  const studio = await slowSave(page);
  const shelf = library(studio);

  await acceptReplace(page, () => studio.getByRole("button", { name: /錄製/ }).click());
  await studio.getByRole("button", { name: /^A01/ }).click();
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(studio.locator(".studio-screen")).toContainText("1 Hits");

  // 慢速保存完成後只建立副本，不把目前的新錄製標成已保存。
  await expect.poll(() => dbCounts(page), { timeout: 8000 }).toEqual({ entries: 1, takes: 1 });
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await expect(shelf.locator(".rhythm-item")).toHaveCount(1);
  await expect(shelf.locator(".rhythm-current")).toHaveCount(0);
  await cancelReplace(page, () => shelf.locator(".rhythm-item").first().getByRole("button", { name: "載入" }).click());
  await expect(studio.locator(".studio-screen")).toContainText("1 Hits");
  await page.screenshot({ path: info.outputPath("rhythm-stale-save.png") });
});

test("慢速載入遇到取消重錄或關閉工作區都不會覆寫", async ({ page }) => {
  await page.addInitScript(() => {
    window.slowTakes = false;
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function(...args) {
      const request = get.apply(this, args);
      if (!window.slowTakes || this.name !== "takes") return request;
      return new Proxy(request, {
        set(target, property, value) {
          if (property === "onsuccess") {
            target[property] = event => setTimeout(() => value.call(target, event), 3000);
          } else target[property] = value;
          return true;
        },
        get(target, property) {
          const value = target[property];
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    };
  });
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  await saveAs(studio, "慢載");
  await studio.locator(".studio-options summary").click();
  await studio.getByLabel("量化（只對齊跟打拍點）").selectOption("240");
  await studio.locator(".studio-options summary").click();
  await page.evaluate(() => { window.slowTakes = true; });

  const shelf = library(studio);
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await acceptReplace(page, () => shelf.locator(".rhythm-item").first().getByRole("button", { name: "載入" }).click());
  // 載入途中改設定後重錄再取消，不能回頭授權那次慢速載入。
  await studio.locator(".studio-options summary").click();
  await studio.getByLabel("量化（只對齊跟打拍點）").selectOption("480");
  await studio.locator(".studio-options summary").click();
  await answerReplace(page, () => studio.getByRole("button", { name: /錄製/ }).click(), false);
  await expect(studio.locator(".studio-screen")).toContainText("2 Hits");
  await expect(studio.locator(".studio-screen")).toContainText("載入已過期", { timeout: 8000 });

  // 關閉工作區後，先前開始的載入同樣失效。
  await page.evaluate(() => { window.slowTakes = true; });
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await acceptReplace(page, () => shelf.locator(".rhythm-item").first().getByRole("button", { name: "載入" }).click());
  await studio.getByRole("button", { name: "返回" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: "練習設定" }).getByRole("button", { name: /自由打擊/ }).click();
  const again = page.getByRole("dialog");
  await expect(again.locator(".studio-screen")).toContainText("2 Hits");
  await expect(again.locator(".studio-screen")).toContainText("載入已過期", { timeout: 8000 });
});

test("過期的非同步載入不會覆蓋新錄製", async ({ page }, info) => {
  await page.addInitScript(() => {
    window.slowTakes = false;
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function(...args) {
      const request = get.apply(this, args);
      if (!window.slowTakes || this.name !== "takes") return request;
      return new Proxy(request, {
        set(target, property, value) {
          if (property === "onsuccess") {
            target[property] = event => setTimeout(() => value.call(target, event), 3000);
          } else target[property] = value;
          return true;
        },
        get(target, property) {
          const value = target[property];
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    };
  });
  const studio = await openStudio(page);
  await recordTwoBanks(studio);
  await saveAs(studio, "舊演奏");
  await studio.locator(".studio-options summary").click();
  await studio.getByLabel("量化（只對齊跟打拍點）").selectOption("240");
  await studio.locator(".studio-options summary").click();
  await page.evaluate(() => { window.slowTakes = true; });

  const shelf = library(studio);
  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await acceptReplace(page, () => shelf.locator(".rhythm-item").first().getByRole("button", { name: "載入" }).click());
  await acceptReplace(page, () => studio.getByRole("button", { name: /錄製/ }).click());
  await studio.getByRole("button", { name: /^A01/ }).click();
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(studio.locator(".studio-screen")).toContainText("1 Hits");

  await shelf.getByRole("button", { name: "我的節奏庫" }).click();
  await cancelReplace(page, () => shelf.getByRole("button", { name: "載入" }).click());
  await expect(studio.locator(".studio-screen")).toContainText("載入已過期", { timeout: 8000 });
  await expect(studio.locator(".studio-screen")).toContainText("1 Hits");
  await expect(shelf).not.toContainText("已載入");
  const file = await downloadJson(page, studio, info.outputPath("rhythm-stale-load.json"));
  expect(file.take.events).toHaveLength(1);
  await scrollTop(studio);
  await page.screenshot({ path: info.outputPath("rhythm-stale-load.png") });
});
