import { expect, test } from "@playwright/test";
import { rhythmLessons, tutorialLessons } from "../../wwwroot/course-plan.js";

for (const lang of ["zh", "en"]) {
  test(`官方入門從錄節奏接續到實機效果器 ${lang}`, async ({ page }, info) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.addInitScript(language => {
      localStorage.setItem("mpc-language", language);
      localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "tutorial-04", done: ["tutorial-04"] }));
    }, lang);
    await page.goto("/learn.html");
    const nav = page.locator(".learn-step-nav");
    for (const lesson of tutorialLessons.slice(4)) {
      const next = nav.getByText(lang === "zh" ? "下一章" : "Next chapter");
      await expect(next).toBeInViewport({ ratio: .99 });
      await next.click();
      for (const [index, step] of lesson.steps.entries()) {
        await expect(page.locator('.learn-hint-pill[data-kind="hardware"]')).toBeVisible();
        for (const id of step.targets) await expect(page.locator(`.mp #${id}.is-lit`)).toBeVisible();
        await expect(nav).toBeInViewport({ ratio: .99 });
        if (!index) await page.screenshot({ path: info.outputPath(`${lesson.id}-${lang}.png`) });
        await nav.locator(".primary").first().click();
      }
    }
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("mpc-learn-v1")).done)).toEqual(tutorialLessons.slice(3).map(item => item.id));
    const nextGroup = nav.getByText(lang === "zh" ? "下一章" : "Next chapter");
    await expect(nextGroup).toBeInViewport({ ratio: .99 });
    await nextGroup.tap();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mpc-learn-v1")).lesson)).toBe(rhythmLessons[0].id);
    await expect(nav).toBeInViewport({ ratio: .99 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test(`正背面同時顯示時可直接換章 ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.addInitScript(language => {
      localStorage.setItem("mpc-language", language);
      localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "i02", step: 3 }));
    }, lang);
    await page.goto("/learn.html");
    const nav = page.locator(".learn-step-nav");
    await nav.locator(".primary").click();
    await expect(page.locator("#power")).toBeInViewport({ ratio: .99 });
    await expect(nav).toBeInViewport({ ratio: .99 });
    await nav.locator(".primary").click();
    await expect(nav).toBeInViewport({ ratio: .99 });
    await nav.getByText(lang === "zh" ? "下一章" : "Next chapter").click();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test(`切片練習不捲動就能完成本章並切到疊鼓 ${lang}`, async ({ page }, info) => {
    await page.addInitScript(language => {
      localStorage.setItem("mpc-language", language);
      localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "i05", step: 0 }));
    }, lang);
    await page.goto("/learn.html");
    const nav = page.locator(".learn-step-nav");
    for (let step = 0; step < 4; step++) {
      await expect(page.locator(".learn-cue")).toBeInViewport({ ratio: .99 });
      await expect(page.locator(".mp")).toBeInViewport({ ratio: .99 });
      await expect(nav).toBeInViewport({ ratio: .99 });
      await nav.locator(".primary").click();
    }
    const next = nav.getByText(lang === "zh" ? "下一章" : "Next chapter");
    await expect(next).toBeInViewport({ ratio: .99 });
    await page.screenshot({ path: info.outputPath(`slice-${lang}.png`) });
    await next.click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("mpc-learn-v1")).lesson)).toBe("overdub");
    await expect(nav).toBeInViewport({ ratio: .99 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test(`MPC 入門與 SEQ 基礎直式操作 ${lang}`, async ({ page }, info) => {
    await page.setViewportSize({width:412,height:680});
    await page.addInitScript(language => localStorage.setItem("mpc-language", language), lang);
    await page.goto("/learn.html");
    const english = lang === "en";
    const nav = page.locator(".learn-step-nav");
    await expect(page.locator(".learn-cue h2")).toContainText(english ? "Basics:" : "基本操作");
    for (const [chapter, count] of [4,3,3,4,5,5].entries()) {
      for (let step = 1; step <= count; step++) {
        for (const selector of [".learn-cue .learn-expect",".learn-reference-panel",".learn-step-nav",".learn-ruler-open"]) {
          await expect(page.locator(selector)).toBeInViewport({ratio:0.99,timeout:1500});
        }
        if (step === 3) await page.screenshot({path:info.outputPath(`lesson-${chapter+1}-${lang}.png`)});
        await nav.locator(".primary").click();
      }
      if (chapter === 2) {
        const next = nav.getByText(english ? "Next chapter" : "下一章");
        await expect(next).toBeInViewport();
        await page.screenshot({path:info.outputPath(`basics-done-${lang}.png`)});
        await page.reload();
        await next.click();
        await expect(page.locator(".learn-cue h2")).toContainText("USB MIDI");
        await page.screenshot({path:info.outputPath(`after-basics-${lang}.png`)});
        await page.locator(".learn-ruler-open").click();
        const menu = page.locator("#learn-chapters");
        await expect(menu.getByRole("navigation", {name: english ? /official tutorial/ : /跟著官方入門/}).getByRole("button")).toHaveCount(8);
        await menu.getByRole("button", {name: english ? /One sound or a section/ : /一個聲音和一整段/}).click();
      } else if (chapter < 5) await nav.getByText(english ? "Next chapter" : "下一章").click();
    }
    await page.reload();
    await expect(page.locator(".learn-press")).toContainText(english ? "Queue A" : "敲 A 排隊");
    await expect(nav.locator(".primary")).toBeDisabled();
  });
}

test("插入教學步驟後，舊進度仍回到過門，雙語提示和亮框跟著步驟", async ({ page }, testInfo) => {
  // 只插入一列課程資料，模擬新版課綱；正式課程不受影響。
  await page.route(/\/course-plan\.js(?:\?.*)?$/, async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    await route.fulfill({ response, body: `${source}
      const testSteps = tutorialLessons.find(({ id }) => id === "tutorial-03").steps;
      testSteps.splice(testSteps.findIndex(({ sequenceCheck }) => sequenceCheck === "switchMain"), 0, {
        press: "聽一輪過門", expect: "過門會循環播放。",
        en: { press: "Listen to the fill", expect: "The fill loops." },
        id: "listenFill", targets: ["play"], resumePad: 2,
      });
    ` });
  });
  await page.addInitScript(() => {
    if (!localStorage.getItem("mpc-learn-v1")) {
      localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "tutorial-03", step: 4 }));
      localStorage.setItem("mpc-language", "en");
    }
  });
  await page.goto("/learn.html");

  const cue = page.locator(".learn-press");
  const panel = page.locator("#learn-machine");
  const screen = panel.locator(".learn-sim-screen");
  await expect(cue).toContainText("Tap PAD 1 during the fill to queue the main beat");
  await expect(screen).toContainText("SEQ 02");
  await expect(panel.locator(".is-lit")).toHaveAttribute("id", "pad-1");

  await page.getByRole("button", { name: "Previous step", exact: true }).click();
  await expect(cue).toContainText("Listen to the fill");
  await expect(panel.locator(".is-lit")).toHaveAttribute("id", "play");
  await page.getByRole("button", { name: "繁體中文", exact: true }).click();
  await expect(cue).toContainText("聽一輪過門");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Next step", exact: true }).click();
  await expect(cue).toContainText("Tap PAD 1 during the fill to queue the main beat");
  await page.reload();
  await expect(cue).toContainText("Tap PAD 1 during the fill to queue the main beat");
  await expect(screen).toContainText("SEQ 02");
  await page.screenshot({ path: testInfo.outputPath("sequence-resume.png") });
});

test("改譜：留白段的 4& 加大鼓，切段後保留並播出", async ({ page }, testInfo) => {
  await page.goto("/learn.html");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.locator(".learn-ruler-open").click();
  await page.locator("#learn-chapters").getByText("03 讓下一段節奏接上來").click();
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
