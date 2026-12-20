import { expect, test } from "@playwright/test";

// 音訊只在需要時取得；跟打、判定與讀譜仍走單調時鐘。
async function prepare(page, { failAudio = false } = {}) {
  await page.addInitScript((fail) => {
    window.cues = [];
    const start = AudioBufferSourceNode.prototype.start;
    const connect = AudioBufferSourceNode.prototype.connect;
    AudioBufferSourceNode.prototype.connect = function(output) {
      this.cueLevel = output.gain?.value;
      return connect.call(this, output);
    };
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (!(this.context instanceof OfflineAudioContext)) {
        window.liveAudio = this.context;
        window.cues.push({ level: this.cueLevel, at: args[0], lead: args[0] - this.context.currentTime });
      }
      return start.apply(this, args);
    };
    if (fail) {
      Object.defineProperty(window, "AudioContext", {
        configurable: true,
        value: class { constructor() { throw new Error("no audio"); } },
      });
    }
  }, failAudio);
  await page.goto("/");
}

async function openStudio(page) {
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: "練習設定" }).getByRole("button", { name: /自由打擊/ }).click();
  const studio = page.getByRole("dialog");
  await expect(studio.getByRole("button", { name: /錄製/ })).toBeEnabled();
  return studio;
}

const scrollTop = studio => studio.evaluate(element => element.scrollTo({ top: 0 }));

// 在頁面內等 flash 立即敲，避免測試程序往返造成超過判定窗口。
async function armFlashClick(page, notes) {
  await page.evaluate((targets) => {
    window.__flashClicks = 0;
    const seen = new Set();
    const root = document.querySelector(".studio");
    const observer = new MutationObserver(() => {
      for (const note of targets) {
        if (seen.has(note)) continue;
        const pad = root.querySelector(`[data-note="${note}"].flash`);
        if (!pad) continue;
        seen.add(note);
        window.__flashClicks++;
        pad.click();
      }
    });
    observer.observe(root, { attributes: true, subtree: true, attributeFilter: ["class"] });
  }, notes);
}

const flashClicks = page => page.evaluate(() => window.__flashClicks);

async function importTake(studio, take, name = "audio.json") {
  await studio.locator('input[type="file"]').setInputFiles({
    name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify({
      version: 1,
      take: { ...take, events: take.events.map((event) => [
        event.timeMs, event.note, event.channel, event.velocity,
      ]) },
      settings: { name: "Audio", mapping: {}, first: 1, last: 1, grid: 0, speed: 100 },
    })),
  });
}

test("自由打擊錄製時節拍器按 BPM 發聲，切換及停錄不留下節拍", async ({ page }, info) => {
  await prepare(page);
  const studio = await openStudio(page);
  await studio.getByLabel("BPM").fill("120");
  const click = studio.getByLabel("節拍器");
  const ticks = () => page.evaluate(() => window.cues.map(cue => cue.at));
  await click.check();
  await studio.getByRole("button", { name: /錄製/ }).click();
  await studio.locator('[data-note="36"]').click();
  await expect.poll(async () => (await ticks()).length, { timeout: 2500 }).toBeGreaterThanOrEqual(2);
  const [first, second] = await ticks();
  expect(second - first).toBeCloseTo(0.5, 1);
  await page.screenshot({ path: info.outputPath("record-click.png") });
  await click.uncheck();
  const muted = await ticks();
  await page.waitForTimeout(600);
  expect(await ticks()).toEqual(muted);
  await click.check();
  await expect.poll(async () => (await ticks()).length).toBeGreaterThan(muted.length);
  await studio.getByRole("button", { name: /停止/ }).click();
  const stopped = await ticks();
  await page.waitForTimeout(600);
  expect(await ticks()).toEqual(stopped);
  await expect(studio.getByRole("status")).toContainText("1 Hits");
});

test("靜音開始錄製後才開節拍器也能聽到拍點", async ({ page }) => {
  await prepare(page);
  const studio = await openStudio(page);
  await studio.getByRole("button", { name: /錄製/ }).click();
  await studio.getByLabel("節拍器").check();
  await expect.poll(() => page.evaluate(() => window.cues.length)).toBeGreaterThan(0);
  await studio.getByRole("button", { name: /停止/ }).click();
});

test("音訊失敗仍可靜音跟打", async ({ page }, info) => {
  await prepare(page, { failAudio: true });
  const studio = await openStudio(page);
  await studio.getByRole("button", { name: /錄製/ }).click();
  await studio.locator('[data-note="36"]').click();
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(studio.getByRole("status")).toContainText("1 Hits");
  await expect(studio.locator(".flash")).toHaveCount(0);

  await armFlashClick(page, ["36"]);
  await studio.getByRole("button", { name: /跟打/ }).click();
  await expect(studio.locator(".studio-screen")).toContainText("↻");
  await expect(studio).not.toContainText("音訊無法啟動");
  await expect.poll(() => flashClicks(page)).toBe(1);
  await expect(studio.getByRole("status")).toContainText("✓ 1");
  expect(await page.evaluate(() => window.cues.filter((cue) => cue.level !== undefined).length)).toBe(0);
  await studio.getByLabel("示範").check();
  await expect(studio).toContainText("音訊無法啟動");
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(studio.locator(".beat-score")).toBeVisible();
  await scrollTop(studio);
  await page.screenshot({ path: info.outputPath("silent-practice.png") });
});

test("音訊延遲時先靜音跟打，取得輸出後再對齊", async ({ page }) => {
  await page.addInitScript(() => {
    window.cues = [];
    const start = AudioBufferSourceNode.prototype.start;
    const connect = AudioBufferSourceNode.prototype.connect;
    AudioBufferSourceNode.prototype.connect = function(output) {
      this.cueLevel = output.gain?.value;
      return connect.call(this, output);
    };
    AudioBufferSourceNode.prototype.start = function(...args) {
      window.cues.push({ level: this.cueLevel, at: args[0] });
      return start.apply(this, args);
    };
    const Real = window.AudioContext;
    window.AudioContext = function(...args) {
      const context = new Real(...args);
      let ready = false;
      Object.defineProperty(context, "state", { configurable: true, get: () => ready ? "running" : "suspended" });
      const resume = context.resume.bind(context);
      context.resume = async () => {
        await new Promise((resolve) => setTimeout(resolve, 800));
        ready = true;
        return resume();
      };
      setTimeout(() => { ready = true; }, 800);
      return context;
    };
  });
  await page.goto("/");
  const studio = await openStudio(page);
  await importTake(studio, {
    bpm: 120, duration: 1000,
    events: [{ timeMs: 0, note: 36, channel: 1, velocity: 100 },
      { timeMs: 500, note: 37, channel: 1, velocity: 100 }],
  }, "delay.json");
  await armFlashClick(page, ["36"]);
  await studio.getByRole("button", { name: /跟打/ }).click();
  await expect(studio.locator(".studio-screen")).toContainText("↻");
  await page.waitForTimeout(150);
  // 音訊還沒好，判定與讀譜已開始，且沒有任何聲音。
  expect(await page.evaluate(() => window.cues.filter((cue) => typeof cue.level === "number").length)).toBe(0);
  await expect.poll(() => flashClicks(page)).toBe(1);
  await expect(studio.getByRole("status")).toContainText("✓ 1");
  // 輸出取得後，後續示範聲才開始對齊排程。
  await page.waitForTimeout(900);
  await studio.getByLabel("示範").check();
  await expect.poll(() => page.evaluate(() => window.cues
    .filter((cue) => typeof cue.level === "number" && Math.round(cue.level * 127) === 100).length),
    { timeout: 4000 }).toBeGreaterThan(0);
  await studio.getByRole("button", { name: /停止/ }).click();
});

test("遲到的敲擊聲在關閉開關後不補發", async ({ page }) => {
  await page.addInitScript(() => {
    window.cues = [];
    const start = AudioBufferSourceNode.prototype.start;
    const connect = AudioBufferSourceNode.prototype.connect;
    AudioBufferSourceNode.prototype.connect = function(output) {
      this.cueLevel = output.gain?.value;
      return connect.call(this, output);
    };
    AudioBufferSourceNode.prototype.start = function(...args) {
      window.cues.push({ level: this.cueLevel, at: args[0] });
      return start.apply(this, args);
    };
    const Real = window.AudioContext;
    window.AudioContext = function(...args) {
      const context = new Real(...args);
      let ready = false;
      Object.defineProperty(context, "state", { configurable: true, get: () => ready ? "running" : "suspended" });
      const resume = context.resume.bind(context);
      context.resume = async () => {
        await new Promise((resolve) => setTimeout(resolve, 800));
        ready = true;
        return resume();
      };
      setTimeout(() => { ready = true; }, 800);
      return context;
    };
  });
  await page.goto("/");
  const studio = await openStudio(page);
  await studio.getByLabel("敲擊聲").check();
  await studio.locator('[data-note="36"]').click();
  await studio.getByLabel("敲擊聲").uncheck();
  await page.waitForTimeout(1100);
  expect(await page.evaluate(() => window.cues
    .filter((cue) => typeof cue.level === "number" && Math.round(cue.level * 127) === 100).length)).toBe(0);
});

test("關閉敲擊聲會斷開已發聲的輸出", async ({ page }) => {
  await prepare(page);
  const studio = await openStudio(page);
  await page.evaluate(() => {
    const disconnect = GainNode.prototype.disconnect;
    window.disconnected = 0;
    GainNode.prototype.disconnect = function(...args) {
      if (!(this.context instanceof OfflineAudioContext) && this.gain.value === 1) window.disconnected++;
      return disconnect.apply(this, args);
    };
  });
  await studio.getByLabel("敲擊聲").check();
  await studio.locator('[data-note="36"]').click();
  await expect.poll(() => page.evaluate(() => window.cues.length)).toBeGreaterThan(0);
  const before = await page.evaluate(() => window.disconnected);
  await studio.getByLabel("敲擊聲").uncheck();
  expect(await page.evaluate(() => window.disconnected)).toBeGreaterThan(before);
});

test("回聽保留原始 40 ms 間隔與力度", async ({ page }) => {
  await prepare(page);
  const studio = await openStudio(page);
  await importTake(studio, {
    bpm: 120, duration: 1000,
    events: [{ timeMs: 0, note: 36, channel: 1, velocity: 60 },
      { timeMs: 40, note: 37, channel: 1, velocity: 110 }],
  });
  await expect(studio.getByRole("status")).toContainText("2 Hits");
  await page.evaluate(() => { window.cues = []; });
  const replayCues = () => page.evaluate(() => window.cues
    .filter((cue) => typeof cue.level === "number" &&
      [60, 110].includes(Math.round(cue.level * 127)))
    .map((cue) => ({ level: Math.round(cue.level * 127), at: cue.at })));
  await studio.getByRole("button", { name: /回聽/ }).click();
  await expect.poll(replayCues).toHaveLength(2);
  const cues = await replayCues();
  expect(cues.map((cue) => cue.level)).toEqual([60, 110]);
  expect(Math.abs((cues[1].at - cues[0].at) - 0.04)).toBeLessThan(0.02);
  await studio.getByRole("button", { name: /停止/ }).click();
});

test("音訊中斷時不排程，恢復後跟上目前節拍", async ({ page }) => {
  await prepare(page);
  const studio = await openStudio(page);
  await importTake(studio, { bpm: 240, duration: 1000,
    events: [{ timeMs: 0, note: 36, channel: 1, velocity: 80 }] });
  await studio.getByLabel("節拍器").check();
  await studio.getByRole("button", { name: /跟打/ }).click();
  await page.waitForFunction(() => window.cues.length >= 2);
  await page.evaluate(async () => {
    await window.liveAudio.suspend();
    window.cues = [];
  });
  await page.waitForTimeout(650);
  expect(await page.evaluate(() => window.cues)).toEqual([]);
  await page.evaluate(() => window.liveAudio.resume());
  await page.waitForFunction(() => window.cues.length >= 3);
  const leads = await page.evaluate(() => window.cues.map(cue => cue.lead));
  expect(Math.max(...leads)).toBeLessThan(0.12);
  await studio.getByRole("button", { name: /停止/ }).click();
});

test("節拍跨輪、停止即靜音，不同力度判定相同", async ({ page }, info) => {
  await prepare(page);
  const studio = await openStudio(page);
  await importTake(studio, {
    bpm: 240, duration: 1000,
    events: [{ timeMs: 0, note: 36, channel: 1, velocity: 30 },
      { timeMs: 0, note: 37, channel: 1, velocity: 120 }],
  }, "round.json");
  await studio.getByLabel("節拍器").check();
  await page.evaluate(() => { window.cues = []; });
  await armFlashClick(page, ["36", "37"]);
  await studio.getByRole("button", { name: /跟打/ }).click();
  await expect.poll(() => flashClicks(page)).toBe(2);
  await expect(studio.getByRole("status")).toContainText("✓ 2");
  await expect.poll(() => page.evaluate(() => window.cues.filter((cue) => cue.level === 1).length),
    { timeout: 5000 }).toBeGreaterThan(6);
  await scrollTop(studio);
  await page.screenshot({ path: info.outputPath("cross-round.png") });
  await studio.getByRole("button", { name: /停止/ }).click();
  const count = await page.evaluate(() => window.cues.filter((cue) => cue.level === 1).length);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.cues.filter((cue) => cue.level === 1).length)).toBe(count);
  const times = await page.evaluate(() => window.cues.filter((cue) => cue.level === 1)
    .map((cue) => cue.at).sort((a, b) => a - b));
  expect(times.at(-1) - times[0]).toBeGreaterThan(1);
  for (let i = 1; i < times.length; i++) {
    expect(times[i] - times[i - 1]).toBeGreaterThan(0.15);
    expect(times[i] - times[i - 1]).toBeLessThan(0.4);
  }
});
