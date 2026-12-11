import { expect, test } from "@playwright/test";

test("兩小節跟打：同拍命中與錯打、停止保留、重播清空", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.getByRole("button", { name: "全螢幕練習", exact: true }).click();
  const play = page.getByRole("button", { name: "▶ PLAY", exact: true });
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
