import { test, expect } from "@playwright/test";

// 120 BPM、兩小節：同時敲 A01/B01，第三拍兩個相差 8 ms 的未量化連打。
const project = {
  version: 1,
  take: {
    bpm: 120, duration: 8000,
    events: [
      [0, 36, 10, 100],
      [0, 52, 10, 100],
      [1000, 37, 10, 100],
      [1008, 38, 10, 100],
    ],
  },
  settings: { name: "Score", mapping: {}, first: 1, last: 4, grid: 0, speed: 100 },
};

test("自訂跟打以半小節八格顯示跨 Bank 與未量化連打", async ({ page }, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: /自由打擊/ }).click();
  const studio = page.getByRole("dialog");
  await studio.locator('input[type="file"]').setInputFiles({
    name: "score.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(studio.getByRole("status")).toContainText("4 Hits");
  await studio.getByRole("button", { name: /跟打/ }).click();

  const sheet = studio.locator(".beat-score");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".beat-score-row")).toHaveCount(2);
  await expect(sheet).toContainText("前半");
  await expect(sheet.getByRole("cell", { name: "1 A01＋B01（同時）" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("beat-score-first.png") });

  // 開啟說明後凍結在當下半小節；播放換格時列表不跟著跳。
  await sheet.locator("summary").click();
  const details = sheet.locator(".beat-score-details");
  await expect(details).toContainText("A01");
  await expect(details).toContainText("同時");
  await page.screenshot({ path: info.outputPath("beat-score-details.png") });

  // 進入第三拍後換成後半視窗，兩筆相距 8 ms 的事件仍在同一格且保留先後。
  await expect(sheet).toContainText("後半", { timeout: 8000 });
  await expect(sheet.getByRole("cell", { name: "3 1:A02 2:A03（依序）" })).toBeVisible();
  await expect(details).toContainText("前半");
  await expect(details).not.toContainText("A02");
  await page.screenshot({ path: info.outputPath("beat-score-second.png") });

  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(sheet).toHaveCount(0);
});
