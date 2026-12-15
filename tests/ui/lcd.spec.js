import { expect, test } from "@playwright/test";

test("Trim LCD 單頁呈現，手機與桌機等比例完整顯示", async ({ page }, testInfo) => {
  await page.goto("/lcd.html");
  const screen = page.locator('svg[aria-label="MPC Sample Trim"]');
  await expect(screen).toBeVisible();
  await expect(screen.locator("[data-part]")).toHaveCount(20);
  await expect(page.getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  for (const width of [412, 1440]) {
    await page.setViewportSize({ width, height: width === 412 ? 680 : 900 });
    await expect(screen).toBeInViewport({ ratio: 1 });
    const metrics = await screen.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return {
        ratio: box.width / box.height,
        horizontalScroll: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    expect(metrics.ratio).toBeCloseTo(328 / 248, 1);
    expect(metrics.horizontalScroll).toBe(false);
    await page.screenshot({ path: testInfo.outputPath(`trim-${width}.png`) });
  }
});
