import { expect, test } from "@playwright/test";

// D 版專注模式的驗收：八格鼓譜、四種音效組合、換譜與判定，以及圖鑑入口。
const play = (page) => page.getByRole("button", { name: "▶ PLAY", exact: true });
const stop = (page) => page.getByRole("button", { name: "■ STOP", exact: true });
const score = (page) => page.locator("#beat-score");
const badge = (page) => page.locator("#beat-score .beat-score-badge");
const leftRow = (page) => score(page).locator(".beat-score-row").nth(2);
const rightRow = (page) => score(page).locator(".beat-score-row").nth(1);

async function focusMode(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "全螢幕練習", exact: true }).click();
  await expect(page.locator(".practice-focus")).toBeVisible();
}

async function chooseLesson(page, title) {
  await page.locator("#practice-course").click();
  const dialog = page.locator("#practice-course-dialog");
  await expect(dialog).toBeVisible();
  await dialog.locator("details.week").evaluateAll((weeks) => weeks.forEach((week) => { week.open = true; }));
  await dialog.getByRole("button", { name: new RegExp(title) }).click();
  await expect(dialog).toBeHidden();
}

function padBoxes(page) {
  return page.evaluate(() => [...document.querySelectorAll(".practice-focus .pad")].map((pad) => {
    const { x, y, width, height } = pad.getBoundingClientRect();
    return [x, y, width, height].map((value) => Math.round(value * 10) / 10);
  }));
}

async function scoreBox(page) {
  const { x, y, width, height } = await score(page).boundingBox();
  return [x, y, width, height].map((value) => Math.round(value * 10) / 10);
}

function expectSameBoxes(actual, base, label) {
  expect(actual, label).toHaveLength(base.length);
  actual.forEach((box, index) => box.forEach((value, axis) => {
    expect(Math.abs(value - base[index][axis]), `${label} Pad ${index} 第 ${axis} 項`).toBeLessThanOrEqual(1);
  }));
}

// 專注模式所有可見控制：不得互相重疊、文字不得被裁掉、頁面不得水平溢出。
function auditControls(page) {
  return page.evaluate(() => {
    const shown = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
    };
    const controls = [...document.querySelectorAll(".practice-focus button, .practice-focus label:has(input), .practice-focus input[type=range]")]
      .filter(shown);
    const boxes = controls.map((element) => {
      const rect = element.getBoundingClientRect();
      return {
        name: (element.getAttribute("aria-label") || element.textContent || element.id).trim().slice(0, 24),
        x: rect.x, y: rect.y, w: rect.width, h: rect.height,
        clipped: element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1,
      };
    });
    const overlaps = [];
    for (let a = 0; a < boxes.length; a++) {
      for (let b = a + 1; b < boxes.length; b++) {
        const left = boxes[a];
        const right = boxes[b];
        if (left.x < right.x + right.w && right.x < left.x + left.w && left.y < right.y + right.h && right.y < left.y + left.h) {
          overlaps.push(`${left.name} × ${right.name}`);
        }
      }
    }
    return {
      overlaps,
      clipped: boxes.filter((box) => box.clipped).map((box) => box.name),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

test("英文 375×667：所有控制不重疊、不裁字，摘要與下一課可讀", async ({ page }, info) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript(() => localStorage.setItem("mpc-language", "en"));
  await page.goto("/");
  await page.getByRole("button", { name: "Full-screen practice", exact: true }).click();
  await expect(page.locator(".practice-focus")).toBeVisible();
  expect(await auditControls(page)).toEqual({ overlaps: [], clipped: [], overflow: 0 });
  await expect(page.locator("#practice-settings")).toBeVisible();
  await page.screenshot({ path: info.outputPath("en-375-focus.png") });

  // 未達標：英文摘要要完整落在預留高度內。
  await page.getByRole("button", { name: "▶ PLAY", exact: true }).click();
  const result = page.locator("#challenge-result");
  await expect(result).toContainText("Round missed", { timeout: 20000 });
  expect(await result.evaluate((element) => element.scrollHeight <= element.clientHeight + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath("en-375-summary.png") });

  // 真正過關：下一課文字完整、可點，換課後控制仍不重疊。
  await page.waitForFunction(() => {
    const next = document.querySelector("#challenge-next");
    if (next && !next.hidden) return true;
    const pending = document.querySelector("#hit-feedback .current .chip.pending");
    if (pending) {
      const pad = Number.parseInt(pending.textContent, 10);
      document.querySelector(`button.pad.hit[data-pad="${pad}"]`)?.click();
    }
    return false;
  }, undefined, { timeout: 120000, polling: "raf" });
  await expect(page.locator("#challenge-result")).toContainText("Challenge passed");
  expect(await result.evaluate((element) => element.scrollHeight <= element.clientHeight + 1)).toBe(true);
  const next = page.locator("#challenge-next");
  await expect(next).toBeVisible();
  expect(await next.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  expect(await auditControls(page)).toEqual({ overlaps: [], clipped: [], overflow: 0 });
  await page.screenshot({ path: info.outputPath("en-375-passed.png") });
  await next.click();
  await expect(next).toBeHidden();
  expect(await auditControls(page)).toEqual({ overlaps: [], clipped: [], overflow: 0 });
});

test("專注模式：挑戰燈與摘要在鼓譜上方，紅色主操作跟著播放狀態", async ({ page }, info) => {
  await page.goto("/");
  // 正常頁保留完整下一課課名；專注模式只換成短標籤。
  const display = (selector) => page.locator(selector).evaluate((element) => getComputedStyle(element).display);
  expect(await display("#challenge-next .next-full")).toBe("inline");
  expect(await display("#challenge-next .next-short")).toBe("none");
  await page.getByRole("button", { name: "全螢幕練習", exact: true }).click();
  await expect(page.locator(".practice-focus")).toBeVisible();
  expect(await display("#challenge-next .next-full")).toBe("none");
  expect(await display("#challenge-next .next-short")).toBe("inline");
  await expect(score(page).locator(".beat-score-row")).toHaveCount(3);
  await expect(score(page)).toContainText("拍點");
  await expect(score(page)).toContainText("右手");
  await expect(score(page)).toContainText("左手");
  await expect(badge(page)).toHaveText("第 1 小節");
  await expect(page.locator("#steps")).toBeHidden();
  await expect(page.getByRole("checkbox", { name: "節拍聲" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "示範鼓聲" })).toBeVisible();
  await expect(page.locator("#practice-atlas")).toBeVisible();
  await expect(page.locator("#practice-guide")).toBeVisible();
  await expect(page.locator("#practice-course")).toBeVisible();
  await expect(page.locator("#tempo")).toBeVisible();
  await expect(play(page)).toBeVisible();

  // 燈號與上一輪摘要必須在鼓譜上方，播放列留在最下方。
  const strip = await page.locator(".practice-focus .challenge").boundingBox();
  const scoreBox = await score(page).boundingBox();
  const pads = await page.locator(".practice-focus .pads").boundingBox();
  const transport = await page.locator(".practice-focus .transport").boundingBox();
  expect(strip.y + strip.height).toBeLessThanOrEqual(scoreBox.y + 1);
  expect(scoreBox.y + scoreBox.height).toBeLessThanOrEqual(pads.y + 1);
  expect(transport.y).toBeGreaterThan(pads.y + pads.height - 1);

  const background = (selector) => page.locator(selector).evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(await background("#play")).toBe("rgb(166, 44, 36)");
  await page.screenshot({ path: info.outputPath("focus-chinese.png") });

  // 計數拍也走第 1 小節；播放中紅色是可用的 STOP，PLAY 不可按。
  await play(page).click();
  await expect(badge(page)).toHaveText("預備");
  await expect(badge(page)).toHaveText("第 1 小節", { timeout: 8000 });
  await expect(score(page).locator(".beat-score-cell.now")).toHaveCount(3);
  await expect(stop(page)).toBeEnabled();
  await expect(play(page)).toBeDisabled();
  expect(await background("#stop")).toBe("rgb(166, 44, 36)");
  expect(await background("#play")).not.toBe("rgb(166, 44, 36)");
  await page.screenshot({ path: info.outputPath("focus-playing.png") });
  await stop(page).click();
  await expect(badge(page)).toHaveText("第 1 小節");
  expect(await background("#play")).toBe("rgb(166, 44, 36)");
});

test("英文介面：鼓譜與圖鑑入口使用英文", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mpc-language", "en"));
  await page.goto("/");
  await page.getByRole("button", { name: "Full-screen practice", exact: true }).click();
  await expect(score(page)).toContainText("Right");
  await expect(score(page)).toContainText("Left");
  await expect(badge(page)).toHaveText("Bar 1");
  await expect(page.locator("#practice-atlas")).toHaveText("Sound atlas");
  await expect(page.locator("#practice-guide")).toHaveText("Guide");
});

test("原生全螢幕與頁內模式都能進出跟打", async ({ page, browser }) => {
  await focusMode(page);
  const native = await page.evaluate(() => document.fullscreenElement === document.querySelector(".workspace"));
  test.info().annotations.push({ type: "native-fullscreen", description: String(native) });
  await play(page).click();
  await expect(stop(page)).toBeEnabled();
  await page.getByRole("button", { name: "退出全螢幕", exact: true }).click();
  await expect(page.locator(".practice-focus")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  await expect(page.getByRole("button", { name: "全螢幕練習", exact: true })).toBeVisible();

  // 瀏覽器拒絕原生全螢幕時，仍使用頁內專注版面。
  const inPage = await browser.newPage({ viewport: { width: 412, height: 680 }, hasTouch: true });
  await inPage.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error("blocked"));
  });
  await focusMode(inPage);
  await expect.poll(() => inPage.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  await play(inPage).click();
  await expect(stop(inPage)).toBeEnabled();
  await inPage.getByRole("button", { name: "退出全螢幕", exact: true }).click();
  await expect(inPage.locator(".practice-focus")).toHaveCount(0);
  await inPage.close();
});

test("頁內專注：對話框開著時 Escape 只關對話框，不退出專注", async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error("blocked"));
  });
  await focusMode(page);
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);

  // 圖鑑：放大層 → 列表 → 關閉；兩次 Escape 都留在頁內專注模式。
  await page.locator("#practice-atlas").click();
  const atlas = page.getByRole("dialog", { name: "音色圖鑑" });
  await expect(atlas).toBeVisible();
  await atlas.getByRole("button", { name: "放大 大鼓 Kick" }).click();
  await expect(atlas.getByRole("heading", { name: "大鼓 · Kick" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(atlas.locator(".sound-atlas-list")).toBeVisible();
  await expect(page.locator(".practice-focus")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(atlas).toBeHidden();
  await expect(page.locator(".practice-focus")).toBeVisible();

  // 說明與設定同樣只關自己。
  await page.locator("#practice-guide").click();
  await expect(page.locator("#practice-guide-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#practice-guide-dialog")).toBeHidden();
  await expect(page.locator(".practice-focus")).toBeVisible();

  await page.locator("#practice-settings").click();
  await expect(page.locator("#practice-settings-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#practice-settings-dialog")).toBeHidden();
  await expect(page.locator(".practice-focus")).toBeVisible();

  // 沒有對話框時，Escape 才退出專注。
  await page.keyboard.press("Escape");
  await expect(page.locator(".practice-focus")).toHaveCount(0);
});

test("音訊開不起來時，圖鑑試聽會回到未播放狀態", async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioContext = class { constructor() { throw new Error("audio blocked"); } };
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await focusMode(page);
  await page.locator("#practice-atlas").click();
  const atlas = page.getByRole("dialog", { name: "音色圖鑑" });
  const listen = atlas.getByRole("button", { name: "試聽 大鼓 Kick" });
  await listen.click();
  await expect(listen).not.toHaveClass(/is-playing/, { timeout: 3000 });
  await expect(listen).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});


test("雙手同拍：兩指同時按 01 與 07，兩顆都判打對", async ({ page }, info) => {
  await focusMode(page);
  await chooseLesson(page, "每拍加上 Hi-hat，雙手一起打");
  await expect(score(page).getByRole("cell", { name: "1 07" })).toBeVisible();
  await expect(score(page).getByRole("cell", { name: "1 01" })).toBeVisible();
  await expect(score(page).getByRole("cell", { name: "2 02" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("two-hands.png") });

  const client = await page.context().newCDPSession(page);
  await play(page).click();
  // 等同一拍亮起兩顆 Pad，再送一次兩點觸控；判定要看敲擊結果，不只亮燈。
  await page.waitForFunction(() => document.querySelectorAll(".practice-focus .pad.hit").length >= 2,
    undefined, { timeout: 12000 });
  const points = await page.evaluate(() => [1, 7].map((pad) => {
    const { x, y, width, height } = document.querySelector(`.practice-focus .pad[data-pad="${pad}"]`).getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2, id: pad };
  }));
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: points.map(({ x, y, id }) => ({ x, y, id })),
  });
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(page.locator("#hit-feedback .chip.correct")).toHaveCount(2, { timeout: 2000 });
  await expect(page.locator("#hit-feedback")).toContainText("01 ✓");
  await expect(page.locator("#hit-feedback")).toContainText("07 ✓");
  await expect(page.locator("#hit-feedback .chip.wrong, #hit-feedback .chip-note")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("two-hands-judged.png") });
  await stop(page).click();
});

test("四種音效組合：節拍聲與示範鼓聲各自開關都不中斷跟打", async ({ page }) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    window.__starts = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.__starts += 1;
      return start.apply(this, args);
    };
  });
  await focusMode(page);
  const click = page.getByRole("checkbox", { name: "節拍聲" });
  const demo = page.getByRole("checkbox", { name: "示範鼓聲" });
  const started = () => page.evaluate(() => window.__starts);
  const reset = () => page.evaluate(() => { window.__starts = 0; });

  await play(page).click();
  await page.waitForTimeout(4200); // 四拍預備結束，示範鼓聲才會出聲。
  for (const [withClick, withDemo] of [[true, true], [true, false], [false, true], [false, false]]) {
    await click.setChecked(withClick);
    await demo.setChecked(withDemo);
    await reset();
    await page.waitForTimeout(1600);
    const count = await started();
    const label = `節拍聲 ${withClick ? "開" : "關"}、示範鼓聲 ${withDemo ? "開" : "關"}`;
    if (withClick || withDemo) expect(count, label).toBeGreaterThan(0);
    else expect(count, label).toBe(0);
    await expect(stop(page), label).toBeEnabled();
    await expect(score(page).locator(".beat-score-cell.now"), label).toHaveCount(3);
  }
  await stop(page).click();
});

test("第 12 課第 3 → 4 → 1 小節：預告、過門增減與改配 Pad", async ({ page }, info) => {
  test.setTimeout(60000);
  await page.goto("/");
  // 大鼓改配 05；鼓譜與判定都要跟著目前 Pad 對應。
  await page.locator("#mapping-fields").evaluate((fields) => { fields.closest("details").open = true; });
  await page.locator("#mapping-fields select").nth(0).selectOption("5");
  await page.getByRole("button", { name: "全螢幕練習", exact: true }).click();
  await expect(page.locator(".practice-focus")).toBeVisible();
  await chooseLesson(page, "連打大鼓，第 4 小節接過門");

  await expect(leftRow(page).locator(".beat-score-cell").nth(0)).toHaveText("05");
  await expect(rightRow(page).locator(".beat-score-cell").nth(0)).toHaveText("07");
  await page.screenshot({ path: info.outputPath("lesson12-bar1.png") });

  await play(page).click();
  await expect(badge(page)).toHaveText("第 3 小節 · 下一小節過門", { timeout: 16000 });
  await expect(score(page).locator(".is-add, .is-remove")).toHaveCount(0);
  const barThree = await padBoxes(page);
  await page.screenshot({ path: info.outputPath("lesson12-bar3-preview.png") });

  await expect(badge(page)).toHaveText("第 4 小節 · 過門", { timeout: 6000 });
  await expect(leftRow(page).locator(".beat-score-cell").nth(3)).toContainText("−05");
  await expect(leftRow(page).locator(".beat-score-cell").nth(7)).toContainText("+02");
  await expect(rightRow(page).locator(".beat-score-cell").nth(7)).toContainText("−07");
  expectSameBoxes(await padBoxes(page), barThree, "第 3 → 4 小節");
  await page.screenshot({ path: info.outputPath("lesson12-bar4-fill.png") });

  await expect(badge(page)).toHaveText("第 1 小節", { timeout: 6000 });
  await expect(score(page).locator(".is-add, .is-remove")).toHaveCount(0);
  expectSameBoxes(await padBoxes(page), barThree, "第 4 → 1 小節");
  await stop(page).click();
});

test("換譜、未達標與真正過關前後，鼓譜高度與 16 顆 Pad 不變", async ({ browser }) => {
  test.setTimeout(420000);
  for (const size of [{ width: 375, height: 667 }, { width: 412, height: 680 }]) {
    const page = await browser.newPage({ viewport: size, hasTouch: true });
    await focusMode(page);
    expect(await auditControls(page), `${size.width}×${size.height} 控制`).toEqual({ overlaps: [], clipped: [], overflow: 0 });
    const base = await padBoxes(page);
    const baseScore = await scoreBox(page);

    await play(page).click();
    // 第一輪完全不敲，結果摘要要在鼓譜上方長出兩行而不能推動鼓譜與 Pad。
    await expect(page.locator("#challenge-result")).toContainText("未達標", { timeout: 20000 });
    expectSameBoxes(await padBoxes(page), base, `${size.width}×${size.height} 未達標`);
    expectSameBoxes([await scoreBox(page)], [baseScore], `${size.width}×${size.height} 未達標鼓譜`);

    // 連續打滿三輪，真正過關並出現下一課入口。
    await page.waitForFunction(() => {
      const next = document.querySelector("#challenge-next");
      if (next && !next.hidden) return true;
      const pending = document.querySelector("#hit-feedback .current .chip.pending");
      if (pending) {
        const pad = Number.parseInt(pending.textContent, 10);
        document.querySelector(`button.pad.hit[data-pad="${pad}"]`)?.click();
      }
      return false;
    }, undefined, { timeout: 120000, polling: "raf" });
    await expect(page.locator("#challenge-progress .light.on")).toHaveCount(3);
    await expect(page.locator("#challenge-next")).toBeVisible();
    expectSameBoxes(await padBoxes(page), base, `${size.width}×${size.height} 過關`);
    expectSameBoxes([await scoreBox(page)], [baseScore], `${size.width}×${size.height} 過關鼓譜`);
    expect(await auditControls(page), `${size.width}×${size.height} 過關控制`).toEqual({ overlaps: [], clipped: [], overflow: 0 });

    // 過關後下一課可讀可用，挑戰規則在說明裡。
    const next = page.locator("#challenge-next");
    const nextBox = await next.boundingBox();
    expect(Math.min(nextBox.width, nextBox.height)).toBeGreaterThanOrEqual(44);
    await page.locator("#practice-guide").click();
    const guide = page.locator("#practice-guide-dialog");
    await expect(guide.locator(".challenge-help")).toBeVisible();
    await guide.locator(".challenge-help summary").click();
    await expect(guide.locator(".challenge-rule")).toContainText("90%");
    await page.screenshot({ path: `obj/layout-after/focus-passed-guide-${size.width}x${size.height}.png` });
    await page.keyboard.press("Escape");
    await next.click();
    await expect(page.locator("#lesson-title")).not.toHaveText("大鼓與小鼓輪流打");
    await page.screenshot({ path: `obj/layout-after/focus-passed-${size.width}x${size.height}.png` });
    await page.close();
  }
});

test("英文第 4、11 課過關：三燈不縮、短標籤不壓摘要、Pad 不位移", async ({ browser }, info) => {
  test.setTimeout(900000);
  const lessons = ["Add hi-hat on every beat", "Play a fill every four bars"];
  for (const size of [{ width: 375, height: 667 }, { width: 390, height: 844 }, { width: 412, height: 680 }]) {
    const page = await browser.newPage({ viewport: size, hasTouch: true });
    await page.addInitScript(() => localStorage.setItem("mpc-language", "en"));
    await page.goto("/");
    await page.getByRole("button", { name: "Full-screen practice", exact: true }).click();
    await expect(page.locator(".practice-focus")).toBeVisible();

    for (const [index, title] of lessons.entries()) {
      await page.locator("#practice-course").click();
      const dialog = page.locator("#practice-course-dialog");
      await dialog.locator("details.week").evaluateAll((weeks) => weeks.forEach((week) => { week.open = true; }));
      await dialog.getByRole("button", { name: new RegExp(title) }).click();
      await expect(dialog).toBeHidden();

      const base = await padBoxes(page);
      await page.getByRole("button", { name: "▶ PLAY", exact: true }).click();
      await page.waitForFunction(() => {
        const next = document.querySelector("#challenge-next");
        if (next && !next.hidden) return true;
        const pending = document.querySelector("#hit-feedback .current .chip.pending");
        if (pending) {
          const pad = Number.parseInt(pending.textContent, 10);
          document.querySelector(`button.pad.hit[data-pad="${pad}"]`)?.click();
        }
        return false;
      }, undefined, { timeout: 180000, polling: "raf" });

      const next = page.locator("#challenge-next");
      await expect(next).toBeVisible();
      // 三顆燈各自保留 13 px。
      const lights = page.locator("#challenge-progress .light");
      await expect(lights).toHaveCount(3);
      for (const light of await lights.all()) {
        const box = await light.boundingBox();
        expect(box.width, `${title} 燈寬`).toBeGreaterThanOrEqual(13);
        expect(box.height, `${title} 燈高`).toBeGreaterThanOrEqual(13);
      }

      // 短標籤、完整無障礙名稱，且不與摘要重疊。
      expect((await next.innerText()).trim()).toBe("Next lesson ›");
      await expect(next).toHaveAttribute("aria-label", /^Next: .+ ›$/);
      const nextBox = await next.boundingBox();
      const resultBox = await page.locator("#challenge-result").boundingBox();
      const overlap = nextBox.x < resultBox.x + resultBox.width && resultBox.x < nextBox.x + nextBox.width &&
        nextBox.y < resultBox.y + resultBox.height && resultBox.y < nextBox.y + nextBox.height;
      expect(overlap, `${title} 下一課與摘要重疊`).toBe(false);
      expectSameBoxes(await padBoxes(page), base, `${size.width}×${size.height} ${title} 過關`);
      await page.screenshot({ path: `obj/layout-after/en-pass-${size.width}-${[4, 11][index]}.png` });
    }
    await page.close();
  }
});

test("音色圖鑑入口：先停跟打、兩次 Escape 關閉並回到原入口", async ({ page }, info) => {
  await page.addInitScript(() => {
    window.__preview = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.__preview += 1;
      return start.apply(this, args);
    };
  });
  await focusMode(page);
  await play(page).click();
  await expect(stop(page)).toBeEnabled();
  const native = await page.evaluate(() => document.fullscreenElement === document.querySelector(".workspace"));
  await page.locator("#practice-atlas").click();

  const atlas = page.getByRole("dialog", { name: "音色圖鑑" });
  await expect(atlas).toBeVisible();
  await expect(stop(page)).toBeDisabled();
  await expect(play(page)).toBeEnabled();
  await expect(atlas.getByRole("button", { name: "關閉圖鑑" })).toBeFocused();
  // 原生全螢幕不因圖鑑開關而進出。
  expect(await page.evaluate(() => document.fullscreenElement === document.querySelector(".workspace"))).toBe(native);
  await page.screenshot({ path: info.outputPath("atlas-from-sound-row.png") });

  // 試聽沿用跟打的同一個音訊輸出，圖鑑自己不出聲源就沒有增量。
  const before = await page.evaluate(() => window.__preview);
  await atlas.getByRole("button", { name: "試聽 大鼓 Kick" }).click();
  await expect.poll(() => page.evaluate(() => window.__preview)).toBeGreaterThan(before);

  await atlas.getByRole("button", { name: "放大 大鼓 Kick" }).click();
  await expect(atlas.getByRole("heading", { name: "大鼓 · Kick" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(atlas.locator(".sound-atlas-list")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(atlas).toBeHidden();
  await expect(page.locator("#practice-atlas")).toBeFocused();

  // 從跟打說明進入：圖鑑關閉後回到說明，再關說明回到練習。
  await page.locator("#practice-guide").click();
  const guide = page.locator("#practice-guide-dialog");
  await expect(guide).toBeVisible();
  await expect(guide.locator("#hit-feedback")).toContainText("小節");
  await page.locator("#practice-guide-atlas").click();
  await expect(atlas).toBeVisible();
  await page.screenshot({ path: info.outputPath("atlas-from-guide.png") });
  await page.keyboard.press("Escape");
  await expect(atlas).toBeHidden();
  await expect(page.locator("#practice-guide-atlas")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(guide).toBeHidden();
  await expect(page.locator("#practice-guide")).toBeFocused();
  await expect(page.locator(".practice-focus")).toBeVisible();
});
