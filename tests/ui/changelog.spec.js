import { expect, test } from "@playwright/test";

test("更新紀錄：細節顯示在對應頁面和功能摘要下", async ({ page }, testInfo) => {
  await page.goto("/changelog.html#v0.7.20");
  const release = page.locator('[id="v0.7.20"]');
  await expect(release).toHaveAttribute("open");

  const practice = release.locator(".changelog-group").filter({ has: page.getByRole("heading", { name: "練習頁", exact: true }) });
  const kit = practice.locator(":scope > ul > li").filter({ hasText: "課程鼓組" });
  await expect(kit.locator(":scope > .changelog-details > li")).toHaveText("網頁 Pad 與示範鼓聲一起換，其他課音色不變。");
  await page.screenshot({ path: testInfo.outputPath("changelog-hierarchy.png") });

  await page.goto("/changelog.html#v0.7.19");
  const older = page.locator('[id="v0.7.19"]');
  await expect(older.getByText("USB MIDI 設定：", { exact: true })).toBeVisible();
  await expect(older.locator(".changelog-details")).toHaveCount(0);
});
