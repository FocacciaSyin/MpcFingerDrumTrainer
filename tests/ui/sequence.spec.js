import { expect, test } from "@playwright/test";

test("改譜：留白段的 4& 加大鼓，切段後保留並播出", async ({ page }, testInfo) => {
  await page.goto("/learn.html");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("03 讓下一段節奏接上來").click();
  for (const control of ["SEQ", "PAD 1", "PLAY", "PAD 2", "PAD 1"]) {
    await button(control).click();
    await button("下一步").click();
  }
  await button("STOP").click();

  const editor = page.locator("#sequence-practice");
  const select = editor.getByRole("combobox");
  const cell = editor.getByRole("button", { name: "大鼓 4&", exact: true });
  await select.selectOption("4");
  await expect(cell).toHaveAttribute("aria-pressed", "false");
  await cell.click();
  await select.selectOption("2");
  await expect(cell).toHaveAttribute("aria-pressed", "false");
  await select.selectOption("4");
  await expect(cell).toHaveAttribute("aria-pressed", "true");

  await button("PAD 4").click();
  // 留白段的第一個音是大鼓；用它的取樣與音訊時鐘比對原本無聲的最後半拍。
  await page.evaluate(() => {
    const notes = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, ...rest) {
      if (this.context instanceof AudioContext) notes.push({ when, offset, buffer: this.buffer });
      return start.call(this, when, offset, ...rest);
    };
    window.editedKickPlayed = () => {
      const first = notes[0];
      const next = first && notes.find((note) => note.when > first.when);
      if (!next) return false;
      const target = first.when + 7 * (next.when - first.when);
      return notes.some((note) => Math.abs(note.when - target) < 0.015 &&
        note.buffer === first.buffer && note.offset === first.offset);
    };
  });
  await button("PLAY").click();
  await expect(editor.locator("[data-beat-current=true]")).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => window.editedKickPlayed())).toBe(true);
  await expect(page.locator(".learn-step-nav .primary")).toBeEnabled();
  await page.getByRole("link", { name: "一小節變奏練習", exact: true }).click();
  await page.screenshot({ path: testInfo.outputPath("sequence.png") });
  await button("STOP").click();
});
