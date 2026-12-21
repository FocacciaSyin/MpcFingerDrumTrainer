import { expect, test } from "@playwright/test";

test("兩小節跟打：同拍命中與錯打、停止保留、重播清空", async ({ page }, testInfo) => {
  await page.goto("/");
  const play = page.getByRole("button", { name: /▶ PLAY/ });
  const stop = page.getByRole("button", { name: "■ STOP", exact: true });
  await play.click();

  const bars = page.locator("#hit-feedback .bar");
  await expect(bars).toHaveCount(2);
  for (const bar of await bars.all()) await expect(bar.locator(".step")).toHaveCount(8);

  // 在同一個畫面更新週期點兩顆 Pad，避免測試程序往返的時間被算成拍點誤差。
  await page.waitForFunction(() => {
    const kick = document.querySelector("button.pad.kick.hit");
    if (!kick) return false;
    kick.click();
    document.querySelector("button.pad.snare").click();
    return true;
  }, undefined, { timeout: 10000 });

  const hit = bars.locator(".step").filter({ hasText: "01 ✓" });
  await expect(hit.locator(".wrong")).toHaveText("02 ×");
  await stop.click();
  await expect(bars.locator(".current")).toHaveCount(0);
  await expect(hit.locator(".correct")).toHaveText("01 ✓");
  await page.screenshot({ path: testInfo.outputPath("practice.png") });

  await play.click();
  await expect(stop).toBeEnabled();
  await expect(bars.locator(".correct, .wrong")).toHaveCount(0);
  await stop.click();
});

test("兩小節都達標就亮燈，重新開頁後保留", async ({ page }, testInfo) => {
  await page.goto("/");
  const lights = page.locator("#practice-challenge-lights .light.on");
  await expect(lights).toHaveCount(0);
  await page.getByRole("button", { name: /▶ PLAY/ }).click();

  await page.waitForFunction(() => {
    const feedback = document.querySelector("#hit-feedback");
    if (feedback.querySelectorAll(".correct").length === 8) return true;
    const pending = feedback.querySelector(".current .chip.pending");
    if (pending) {
      const pad = Number.parseInt(pending.textContent, 10);
      document.querySelector(`button.pad.hit[data-pad="${pad}"]`)?.click();
    }
    return false;
  }, undefined, { timeout: 15000 });
  // 兩小節的八下都已命中；等這組小節走完才計入一顆燈。
  await expect(lights).toHaveCount(0);
  await expect(lights).toHaveCount(1, { timeout: 3000 });
  await page.screenshot({ path: testInfo.outputPath("two-bar-challenge.png") });
  await page.getByRole("button", { name: "■ STOP", exact: true }).click();
  await page.reload();
  await expect(lights).toHaveCount(1);
});

test("跟打課可獨立換鼓組：Pad 和示範同步，切回恢復原音色", async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    window.playedRates = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.context instanceof AudioContext) window.playedRates.push(this.playbackRate.value);
      return start.apply(this, args);
    };
  });
  await page.goto("/");

  const choose = async (index) => {
    await page.locator("#practice-course").click();
    const week = page.locator("#weeks .week").nth(Math.floor(index / 3));
    if (!(await week.evaluate((element) => element.open))) await week.locator("summary").click();
    await page.locator("#weeks button").nth(index).click();
  };
  const snare = page.getByRole("button", { name: "Pad 2，小鼓", exact: true });
  const score = page.locator("#notation");
  const originalScore = await score.textContent();
  const rates = () => page.evaluate(() => window.playedRates);
  await snare.press("Enter");
  await expect.poll(rates).toEqual([1]);

  await choose(2);
  await expect(page.getByRole("heading", { name: "加速交替敲大鼓和小鼓" })).toBeVisible();
  await expect.poll(() => score.textContent()).toBe(originalScore);
  await snare.press("Enter");
  await expect.poll(rates).toEqual([1, 1.5]);

  await page.locator("#practice-settings").click();
  await page.getByRole("checkbox", { name: "示範鼓聲" }).check();
  await page.locator("#practice-settings-dialog form button").click();
  await page.getByRole("button", { name: /▶ PLAY/ }).click();
  await expect.poll(async () => (await rates()).filter((rate) => rate === 1.5).length, { timeout: 8000 }).toBeGreaterThan(1);
  await page.screenshot({ path: testInfo.outputPath("practice-kit.png") });

  await choose(1);
  await expect(page.getByRole("button", { name: "■ STOP", exact: true })).toBeDisabled();
  await choose(0);
  await page.evaluate(() => { window.playedRates.length = 0; });
  await snare.press("Enter");
  await expect.poll(rates).toEqual([1]);
});
