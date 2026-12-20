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
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: "練習設定" }).getByRole("button", { name: /自由打擊/ }).click();
  const studio = page.getByRole("dialog");
  await studio.locator('input[type="file"]').setInputFiles({
    name: "score.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(studio.getByRole("status")).toContainText("4 Hits");
  // 匯入後先顯示所選首窗，不必播放就能讀譜。
  const sheet = studio.locator(".beat-score");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".beat-score-row")).toHaveCount(2);
  await expect(sheet).toContainText("前半");
  await sheet.locator("summary").click();
  await expect(sheet.locator("details[open]")).toHaveCount(1);
  await studio.locator(".studio-options summary").click();
  await studio.getByLabel("量化（只對齊跟打拍點）").selectOption("240");
  await expect(sheet.locator("details[open]")).toHaveCount(0);
  await studio.getByLabel("量化（只對齊跟打拍點）").selectOption("0");
  await studio.locator(".studio-options summary").click();
  await expect(sheet.getByRole("cell", { name: "1 A01＋B01（同時）" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("beat-score-preview.png") });

  await studio.getByRole("button", { name: /跟打/ }).click();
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

  // 停止跟打後回到預覽，仍可讀譜。
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("前半");
});

test("第一擊前的前置休止保留在預覽與跟打開頭", async ({ page }, info) => {
  await page.goto("/");
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: "練習設定" }).getByRole("button", { name: /自由打擊/ }).click();
  const studio = page.getByRole("dialog");
  const project = {
    version: 1,
    take: {
      bpm: 120, duration: 2000,
      events: [[1200, 36, 10, 100]],
    },
    settings: { name: "Lead", mapping: {}, first: 1, last: 1, grid: 0, speed: 100 },
  };
  await studio.locator('input[type="file"]').setInputFiles({
    name: "lead.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(studio.getByRole("status")).toContainText("1 Hits");
  const sheet = studio.locator(".beat-score");
  await expect(sheet).toContainText("前半");
  await expect(sheet.locator(".beat-score-rest")).toHaveCount(8);

  await studio.getByRole("button", { name: /跟打/ }).click();
  await expect(sheet).toContainText("前半");
  await expect(sheet).toContainText("後半", { timeout: 5000 });
  await studio.getByRole("button", { name: /停止/ }).click();
  await expect(sheet).toContainText("前半");
  await studio.evaluate((element) => element.scrollTo({ top: 0 }));
  await page.screenshot({ path: info.outputPath("beat-score-lead-in.png") });
});

test("全休止的所選範圍顯示休止並提示改選", async ({ page }, info) => {
  await page.goto("/");
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: "練習設定" }).getByRole("button", { name: /自由打擊/ }).click();
  const studio = page.getByRole("dialog");
  const project = {
    version: 1,
    take: {
      bpm: 120, duration: 4000,
      events: [[0, 36, 10, 100]],
    },
    settings: { name: "Rest", mapping: {}, first: 2, last: 2, grid: 0, speed: 100 },
  };
  await studio.locator('input[type="file"]').setInputFiles({
    name: "rest.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(project)),
  });
  await expect(studio.getByRole("status")).toContainText("1 Hits");
  const sheet = studio.locator(".beat-score");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".beat-score-rest")).toHaveCount(8);
  await expect(studio).toContainText("這段沒有敲擊。請改選其他小節。");
  await page.screenshot({ path: info.outputPath("beat-score-rest.png") });
});
