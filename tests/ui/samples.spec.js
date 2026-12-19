import { expect, test } from "@playwright/test";

test("第 02 章：找小鼓、載入 PAD 2，再敲一下確認音色", async ({ page }, testInfo) => {
  await page.goto("/learn.html");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const screen = page.locator("#learn-machine .learn-sim-screen");
  const cue = page.locator(".learn-press");
  const next = button("下一步");
  const encoder = button("ENCODER");
  const selected = screen.locator("[data-selected=true]");

  await page.locator(".learn-ruler-open").click();
  await page.locator("#learn-chapters").getByText("02 幫一顆 Pad 換個聲音").click();
  await button("PAD 2").click();
  await expect(screen).toContainText("A02 Demo Snare");
  await next.click();
  await button("SAMPLE SELECT").click();
  await next.click();
  await expect(cue).toContainText("找到 Snares");
  await expect(screen).toHaveAttribute("data-view", "browser");

  await encoder.press("ArrowRight");
  await expect(selected).toHaveText("Snares");
  await next.click();
  await encoder.click();
  await expect(selected).toHaveText("Low Snare");

  await next.click();
  await button("+").click();
  await expect(selected).toHaveText("Bright Snare");
  await next.click();
  await encoder.click();
  await expect(page.getByRole("status")).toContainText("已載入 PAD 2：Bright Snare");

  await next.click();
  await button("SAMPLE SELECT").click();
  await next.click();
  await button("PAD 2").click();
  await expect(screen).toHaveAttribute("data-view", "trim");
  await expect(screen).toContainText("A02 Bright Snare");
  await page.screenshot({ path: testInfo.outputPath("samples-pad-2.png") });
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  await expect(screen).toContainText("A02 Demo Snare");
  await expect(page.locator("#learn-machine #b1")).not.toHaveAttribute("role", "button");
});
