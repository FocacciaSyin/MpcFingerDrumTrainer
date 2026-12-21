import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { writeMidi } from "../../wwwroot/practice-files.js";

async function connect(page) {
  await page.addInitScript(() => {
    const ports = ["MPC Sample", "Keyboard"].map(name => ({ id: name, name, type: "input", state: "connected", async open() {} }));
    const access = { inputs: new Map(ports.map(port => [port.name, port])) };
    navigator.requestMIDIAccess = async () => access;
    window.midiTest = {
      send(data, index = 0) {
        ports[index].onmidimessage?.({ data, timeStamp: performance.now() });
      },
      disconnect(index = 0) {
        ports[index].state = "disconnected";
        access.onstatechange?.({ port: ports[index] });
      },
      reconnect(index = 0) {
        ports[index].state = "connected";
      },
    };
    window.levels = [];
    window.cues = [];
    const start = AudioBufferSourceNode.prototype.start;
    const connect = AudioBufferSourceNode.prototype.connect;
    AudioBufferSourceNode.prototype.connect = function(output) {
      this.level = output.gain.value;
      return connect.call(this, output);
    };
    AudioBufferSourceNode.prototype.start = function(...args) {
      window.levels.push(this.level);
      if (!(this.context instanceof OfflineAudioContext)) window.cues.push({ level: this.level, at: args[0] });
      return start.apply(this, args);
    };
  });
  await page.goto("/");
}

async function openStudio(page) {
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: "練習設定" }).getByRole("button", { name: /自由打擊/ }).click();
  const studio = page.getByRole("dialog");
  await expect(studio.getByRole("button", { name: /錄製/ })).toBeEnabled();
  return studio;
}

async function acceptReplace(page, action) {
  const pending = page.waitForEvent("dialog");
  const done = action();
  const prompt = await pending;
  expect(prompt.message()).toContain("尚未保存");
  await prompt.accept();
  await done;
}

async function downloadJson(page, studio, outputPath) {
  const pending = page.waitForEvent("download");
  await studio.getByRole("button", { name: "↓ JSON" }).click();
  const download = await pending;
  await download.saveAs(outputPath);
  return JSON.parse(readFileSync(outputPath, "utf8"));
}

test("無聲錄製、MIDI 連線狀態與螢幕 Pad", async ({ page }, info) => {
  await connect(page);
  const studio = await openStudio(page);
  await expect(studio).toContainText("尚未連線");
  await studio.getByRole("button", { name: "連接 USB MIDI" }).click();
  await expect(studio).toContainText("已連接：MPC Sample");

  // 空錄製不建立演奏，也不取代任何內容。
  await studio.getByRole("button", { name: /錄製/ }).click();
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(studio).toContainText("沒有敲擊，未取代原演奏");

  // 音訊尚未啟動也能錄；預設沒有網頁敲擊聲。
  await studio.getByRole("button", { name: /錄製/ }).click();
  await studio.getByRole("button", { name: /A01/ }).click();
  await expect(studio.locator('[data-note="36"]')).toHaveClass(/flash/);
  await expect(studio.getByRole("status")).toContainText("A01");
  await expect.poll(() => page.evaluate(() => window.levels.length)).toBe(0);
  await studio.getByRole("button", { name: "Bank B" }).click();
  await studio.getByRole("button", { name: /B01/ }).click();
  await expect(studio.getByRole("status")).toContainText("B01");
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(studio.getByRole("status")).toContainText("2 Hits");
  await expect(studio.locator(".beat-score")).toBeVisible();
  await page.screenshot({ path: info.outputPath("silent-recording.png") });

  // 重錄會先確認未保存演奏；模擬 MIDI 一擊只錄一次。
  await acceptReplace(page, () => studio.getByRole("button", { name: /錄製/ }).click());
  await page.evaluate(() => {
    window.midiTest.send([0x99, 52, 60]);
    window.midiTest.send([0x89, 52, 100]);
    window.midiTest.send([0x99, 52, 0]);
    window.midiTest.send([0x99, 127, 110]);
  });
  await expect(studio.getByRole("status")).toContainText("F12");
  await expect(studio.getByRole("status")).toContainText("2 Hits");
  await studio.getByRole("button", { name: /停止/ }).click();

  // 回聽使用固定示意聲，依原始力度播放。
  await studio.getByRole("button", { name: /回聽/ }).click();
  await expect.poll(() => page.evaluate(() => window.levels.slice(-2).map(n => Math.round(n * 127))))
    .toEqual([60, 110]);
  await studio.getByRole("button", { name: /停止/ }).click();

  // 只開節拍器：依練習速度發聲，停止後不再留下排程聲音；內建課設定不變。
  await page.evaluate(() => { window.cues = []; });
  await studio.getByLabel("節拍器").check();
  await studio.getByRole("button", { name: /跟打/ }).click();
  await expect.poll(() => page.evaluate(() => window.cues.length)).toBeGreaterThan(0);
  await expect(page.locator("#click")).toBeChecked();
  await expect(page.locator("#demo")).not.toBeChecked();
  await studio.getByRole("button", { name: /停止/ }).click();
  const cues = await page.evaluate(() => window.cues.length);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.cues.length)).toBe(cues);
  await expect(studio.getByRole("status")).toContainText("2 Hits");

  // 錄製中斷線仍可停止並保留已錄敲擊；重新連接後可繼續接收。
  await acceptReplace(page, () => studio.getByRole("button", { name: /錄製/ }).click());
  await studio.getByRole("button", { name: /^B01/ }).click();
  await page.evaluate(() => window.midiTest.disconnect(0));
  await expect(studio).toContainText("找不到 MIDI 輸入");
  // 拔掉 MPC 後不得自動改錄仍連著的 Keyboard。
  await page.evaluate(() => window.midiTest.send([0x99, 36, 100], 1));
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(studio.getByRole("status")).toContainText("1 Hits");
  await page.evaluate(() => window.midiTest.reconnect(0));
  await studio.getByRole("button", { name: "連接 USB MIDI" }).click();
  await expect(studio).toContainText("已連接：MPC Sample");
  await acceptReplace(page, () => studio.getByRole("button", { name: /錄製/ }).click());
  await page.evaluate(() => window.midiTest.send([0x99, 36, 70]));
  await expect(studio.getByRole("status")).toContainText("1 Hits");
  await studio.getByRole("button", { name: /停止/ }).click();
  await studio.getByRole("button", { name: "返回" }).click();

  await page.locator("#practice-midi-chip").click();
  await expect(page.locator("#practice-connection-dialog")).toBeVisible();
  await page.locator("#midi-input").selectOption("Keyboard");
  await page.locator("#midi-learn").click();
  await page.evaluate(() => window.midiTest.send([0x92, 50, 80], 1));
  await expect(page.locator("#pads .kick")).toHaveClass(/flash/);
  await expect(page.locator("#midi-binding")).toContainText("50");
});

test("同一目標用不同 MIDI 力度跟打，判定相同", async ({ page }) => {
  await connect(page);
  const studio = await openStudio(page);
  await studio.getByRole("button", { name: "連接 USB MIDI" }).click();
  await expect(studio).toContainText("已連接：MPC Sample");
  await studio.getByRole("button", { name: /錄製/ }).click();
  await page.evaluate(() => window.midiTest.send([0x99, 36, 70]));
  await studio.getByRole("button", { name: /停止/ }).click();
  for (const velocity of [1, 127]) {
    await expect(studio.locator(".pad.flash")).toHaveCount(0);
    await studio.getByRole("button", { name: /跟打/ }).click();
    await page.waitForFunction(level => {
      if (!document.querySelector('.studio [data-note="36"].flash')) return false;
      window.midiTest.send([0x99, 36, level]);
      return true;
    }, velocity);
    await expect(studio.getByRole("status")).toContainText("✓ 1");
    await studio.getByRole("button", { name: /停止/ }).click();
  }
});

test("動態譜靜音敲擊、MIDI STOP 和返回重錄", async ({ page }) => {
  await connect(page);
  const studio = await openStudio(page);
  await studio.getByRole("button", { name: "連接 USB MIDI" }).click();
  await expect(studio).toContainText("已連接：MPC Sample");
  const send = () => page.evaluate(() => window.midiTest.send([0x99,36,90]));
  await studio.getByRole("button",{name:/錄製/}).click();
  await send();
  await studio.getByRole("button",{name:/停止/}).click();
  await studio.getByText("動態譜").click();
  for (const midi of [true,false]) {
    await expect(studio.locator(".roll-pads .flash")).toHaveCount(0);
    await studio.getByRole("button",{name:/跟打/}).click();
    await page.waitForFunction(useMidi => {
      const pad = document.querySelector(".roll-pads .flash");
      if (!pad) return false;
      if (useMidi) window.midiTest.send([0x99,36,45]);
      else pad.click();
      return true;
    }, midi);
    await expect(studio.getByRole("status")).toContainText("✓ 1");
    await page.evaluate(() => window.midiTest.send([0xfc]));
    await expect(studio.locator(".roll-grid.running")).toHaveCount(0);
  }
  expect(await page.evaluate(() => window.cues)).toEqual([]);
  await studio.getByText("半小節譜").click();
  await acceptReplace(page, () => studio.getByRole("button",{name:/錄製/}).click());
  await send();
  await expect(studio.getByRole("status")).toContainText("1 Hits");
});

test("等待音訊期間 MIDI STOP 取消回聽", async ({ page }) => {
  await connect(page);
  const studio = await openStudio(page);
  await studio.getByRole("button", { name: "連接 USB MIDI" }).click();
  await studio.getByRole("button", { name: /錄製/ }).click();
  await page.evaluate(() => window.midiTest.send([0x99, 36, 70]));
  await studio.getByRole("button", { name: /停止/ }).click();
  await page.evaluate(() => {
    const Real = AudioContext;
    window.AudioContext = class extends Real {
      get state() { return "suspended"; }
      resume() { return new Promise(resolve => { window.releaseAudio = resolve; }); }
    };
  });
  await studio.getByRole("button", { name: /回聽/ }).click();
  await page.waitForFunction(() => Boolean(window.releaseAudio));
  await expect(studio.getByRole("button", { name: /停止/ })).toBeEnabled();
  await page.evaluate(() => window.midiTest.send([0xfc]));
  await expect(studio.getByRole("button", { name: /回聽/ })).toBeEnabled();
  await page.evaluate(() => window.releaseAudio());
  await page.waitForTimeout(500);
  await expect(studio.getByRole("button", { name: /回聽/ })).toBeEnabled();
  expect(await page.evaluate(() => window.cues)).toEqual([]);
});

test("遠端敲非目前 Bank 只閃 Bank 鍵並標明實際位置", async ({ page }) => {
  await connect(page);
  const studio = await openStudio(page);
  await studio.getByRole("button", { name: "連接 USB MIDI" }).click();
  await expect(studio).toContainText("已連接：MPC Sample");
  await page.evaluate(() => window.midiTest.send([0x99, 52, 100]));
  await expect(studio.getByRole("status")).toContainText("B01");
  await expect(studio.getByRole("status")).toContainText("實際 B／檢視 A");
  await expect(studio.getByRole("button", { name: "Bank B" })).toHaveClass(/flash/);
  await expect(studio.getByRole("button", { name: "Bank A" })).toHaveAttribute("aria-pressed", "true");
  await expect(studio.locator('[data-note="36"]')).toBeVisible();
});

test("跨組錄製下載，兩種檔案在新工作階段都能跟打", async ({ page, browser }, info) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("mpc-finger-drums-v1", JSON.stringify({
    lesson: 10, challengeRounds: {10: 2}, pads: [3,4,8],
  })));
  await page.reload();
  const studio = await openStudio(page);
  const button = name => studio.getByRole("button", { name });
  await button(/錄製/).click();
  await button(/A01/).click();
  await button("Bank B").click();
  await button(/B01/).click();
  await button(/停止/).click();
  await studio.locator(".studio-options summary").click();
  await studio.getByLabel("量化（只對齊跟打拍點）").selectOption("240");
  await studio.locator(".studio-options summary").click();
  await page.screenshot({ path: info.outputPath("recording.png") });
  for (const format of ["MIDI", "JSON"]) {
    const pending = page.waitForEvent("download");
    await button(`↓ ${format}`).click();
    const download = await pending;
    const path = info.outputPath(download.suggestedFilename());
    await download.saveAs(path);
    const other = await browser.newPage({ viewport: {width: 412, height: 680}, hasTouch: true });
    await other.goto(page.url());
    await other.locator("#practice-settings").click();
    await other.getByRole("button", { name: "English" }).click();
    await other.getByRole("dialog").getByRole("button", { name: /Free play/ }).click();
    const dialog = other.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "Import" })).toBeEnabled();
    const input = dialog.locator('input[type="file"]');
    await input.setInputFiles(path);
    await expect(dialog.getByRole("status")).toContainText("2 Hits");
    if (format === "JSON") await expect(dialog.locator(".studio-options summary")).toContainText("1/16");
    await input.setInputFiles({name: "bad.mid", mimeType: "audio/midi", buffer: Buffer.from("MThd")});
    await expect(dialog.getByRole("status")).toContainText("Corrupt");
    if (format === "MIDI") {
      // 敲擊後改變速度，匯入失敗仍可回聽剛載入的兩次敲擊。
      const buffer = Buffer.from("4d546864000000060000000101e04d54726b0000000f0090246401ff51030927c000ff2f00", "hex");
      await input.setInputFiles({ name: "tempo.mid", mimeType: "audio/midi", buffer });
      await expect(dialog.getByRole("status")).toContainText("Use a fixed-tempo MIDI file. Your take is unchanged.");
      await other.screenshot({ path: info.outputPath("tempo-error.png") });
      await dialog.getByRole("button", { name: /Replay/ }).click();
      await expect(dialog.getByRole("status")).toContainText("PLAY");
      await expect(dialog.getByRole("status")).toContainText("2 Hits");
      await expect(dialog.getByRole("button", { name: /Replay/ })).toBeEnabled();
    }
    await dialog.getByRole("button", { name: /Practice$/ }).click();
    await other.waitForFunction(() => {
      const pad = document.querySelector('[data-note="36"].flash');
      if (!pad) return false;
      pad.click();
      return true;
    });
    await expect(dialog.getByRole("status")).toContainText("✓ 1");
    await other.screenshot({ path: info.outputPath(`practice-${format}.png`) });
    await dialog.getByRole("button", { name: /Stop/ }).click();
    await expect(dialog.locator(".beat-score")).toBeVisible();
    await other.close();
  }
  await button(/跟打/).click();
  await button("返回").click();
  await page.reload();
  await expect(page.locator("#practice-challenge-lights .on")).toHaveCount(2);
  await expect(page.locator("#pads .kick")).toHaveAttribute("data-pad","3");
  await expect(page.locator("#notation table")).toHaveCount(2);
  await expect(page.locator("#weeks button")).toHaveCount(12);
  await expect(page.locator("#weeks button").nth(10)).toHaveAttribute("aria-current","true");
});

test("舊 JSON 的音色對應只供往返，新錄製與 MIDI 匯入不繼承", async ({ page }, info) => {
  await page.goto("/");
  const studio = await openStudio(page);
  const input = studio.locator('input[type="file"]');
  const old = {
    version: 1,
    take: { bpm: 80, duration: 2000, events: [[0, 36, 1, 100], [500, 38, 1, 90]] },
    settings: { name: "Old", mapping: { 36: "snare" }, first: 1, last: 1, grid: 960, speed: 100 },
  };
  await input.setInputFiles({ name: "old.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(old)) });
  await expect(studio.getByRole("status")).toContainText("2 Hits");
  // 音色欄位不再顯示；舊對應只留在檔案裡。
  await expect(studio.locator(".pad strong")).toHaveCount(0);
  const roundTrip = await downloadJson(page, studio, info.outputPath("old-roundtrip.json"));
  expect(roundTrip.settings.mapping).toEqual({ 36: "snare" });

  await acceptReplace(page, () => studio.getByRole("button", { name: /錄製/ }).click());
  await studio.getByRole("button", { name: /A01/ }).click();
  await studio.getByRole("button", { name: /停止/ }).click();
  const fresh = await downloadJson(page, studio, info.outputPath("fresh.json"));
  expect(fresh.settings.mapping).toEqual({});

  await acceptReplace(page, () => input.setInputFiles({
    name: "old.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(old)),
  }));
  await expect.poll(() => studio.locator(".studio-options summary").textContent()).toContain("1/4");
  const midi = Buffer.from(writeMidi({ bpm: 120, duration: 1000, events: [
    { timeMs: 0, note: 36, channel: 10, velocity: 100 },
  ] }));
  await acceptReplace(page, () => input.setInputFiles({ name: "one.mid", mimeType: "audio/midi", buffer: midi }));
  await expect(studio.getByRole("status")).toContainText("1 Hits");
  const fromMidi = await downloadJson(page, studio, info.outputPath("from-midi.json"));
  expect(fromMidi.settings.mapping).toEqual({});
});
