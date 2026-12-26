import { expect, test } from "@playwright/test";

for (const [width,height,lang] of [[412,680,"zh"],[375,667,"en"],[1366,768,"zh"]]) {
  test(`Blood 第 06 章全程觸控 ${width}×${height} ${lang}`, async ({page},info) => {
    test.setTimeout(90000);
    await page.setViewportSize({width,height});
    await page.addInitScript(language => {
      localStorage.setItem("mpc-language",language);
      localStorage.setItem("mpc-learn-panel","3D");
      localStorage.setItem("mpc-learn-v1",JSON.stringify({lesson:"tutorial-06",step:0}));
      window.scrolled = false;
      window.addEventListener("scroll",()=>{ if (scrollX || scrollY) window.scrolled = true; });
    },lang);
    await page.goto("/learn.html");
    const frame = page.locator(".studio-frame");
    const lcd = page.locator('[data-view="sample-record"]');
    const nav = page.locator(".learn-step-nav");
    const next = nav.locator(".primary").first();
    const state = () => page.evaluate(()=>JSON.parse(localStorage.getItem("mpc-learn-v1")));
    const session = await page.context().newCDPSession(page);
    async function press(x,y,dy=0) {
      await expect(frame).toHaveAttribute("data-front","true",{timeout:15000});
      const box = await frame.boundingBox();
      const left = Math.round(box.x+x*box.width), top = Math.round(box.y+y*box.height);
      if (!dy) return page.touchscreen.tap(left,top);
      for (const offset of [0,dy/2,dy]) {
        await session.send("Input.dispatchTouchEvent",{type:offset?"touchMove":"touchStart",touchPoints:[{x:left,y:top+offset}]});
      }
      await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    }
    async function check(index) {
      await expect.poll(async()=> (await state()).step).toBe(index);
      await expect(next).toBeDisabled();
      await expect(page.locator(".learn-support input")).not.toBeChecked();
      for (const element of [page.locator(".learn-cue"),frame,nav]) await expect(element).toBeInViewport({ratio:1});
    }
    await check(0);
    await press(.32,.66);
    await expect(next).toBeDisabled();
    await press(.8,.72);
    await expect(lcd).toContainText("Tap pad to record");
    await next.tap();
    await check(1);
    await press(.31,.35,-8);
    await expect(lcd).toContainText("Rear");
    await expect(next).toBeDisabled();
    await press(.31,.35,8);
    await expect(lcd).toContainText("Mic");
    await next.tap();
    await check(2);
    await press(.32,.66);
    await expect(lcd).toContainText("A05Recording");
    await next.tap();
    await check(3);
    await press(.44,.66);
    await expect(lcd).toContainText("A05Recording");
    await expect(next).toBeDisabled();
    await page.screenshot({path:info.outputPath(`recording-${width}.png`)});
    if (lang === "en") {
      await press(.8,.78);
      await expect(lcd).toContainText("Tap pad to record");
      await expect(next).toBeDisabled();
      await press(.32,.66);
      await expect(lcd).toContainText("A05Recording");
    }
    await press(.32,.66);
    await expect(lcd).toContainText("Tap pad to record");
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("tutorial-06");
    const chapter = nav.locator(".primary").last();
    await expect(chapter).toBeEnabled();
    await expect(chapter).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath(`finished-${width}.png`)});
    await chapter.tap();
    await expect.poll(async()=> (await state()).lesson).toBe("tutorial-07");
    await expect(frame).toHaveAttribute("data-front","true");
    await expect(lcd).toHaveCount(0);
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
    await page.screenshot({path:info.outputPath(`chapter7-${width}.png`)});
  });
}

for (const mode of ["2D", "3D"]) {
  test(`第 06 章 ${mode}：按鍵切換待錄、錄音與停止畫面`, async ({ page }, info) => {
    await page.addInitScript(value => {
      localStorage.setItem("mpc-learn-panel", value);
      localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "tutorial-06" }));
    }, mode);
    await page.goto("/learn.html");
    const lcd = page.locator('[data-view="sample-record"]');
    const frame = page.locator(".studio-frame");
    if (mode === "3D") await expect(frame).toHaveAttribute("data-front", "true", { timeout: 15000 });
    async function press(id, x, y) {
      if (mode === "2D") return page.locator(`#${id}`).click();
      const box = await frame.boundingBox();
      await page.mouse.click(box.x + x * box.width, box.y + y * box.height);
    }
    await press("sample-record", .8, .72);
    await expect(lcd).toContainText("Tap pad to record");
    await page.screenshot({ path: info.outputPath(`ready-${mode}.png`) });
    await press("pad-5", .32, .66);
    await expect(lcd).toContainText("A05Recording");
    await page.screenshot({ path: info.outputPath(`record-${mode}.png`) });
    await press("pad-5", .32, .66);
    await expect(lcd).toContainText("Tap pad to record");
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
}

test("第 02 章：轉動實際旋鈕同步移動 LCD 選取列", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "tutorial-02" })));
  await page.goto("/learn.html");
  await page.locator("#pad-2").click();
  await page.locator("#sample-select").click();
  const selected = page.locator(".learn-sim-screen [data-selected=true]");
  const previous = await selected.innerText();
  const box = await page.locator("#encoder").locator("use, circle").first().boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const radius = box.width * .4;
  await page.mouse.move(x, y - radius);
  await page.mouse.down();
  await page.mouse.move(x + radius * .4, y - radius * .92, { steps: 4 });
  await page.mouse.up();
  await expect(selected).not.toHaveText(previous);
  await expect(selected).toHaveText("Snares");
  await page.screenshot({ path: info.outputPath("encoder.png") });
  await page.locator("#encoder").click();
  await expect(selected).toHaveText("Low Snare");
});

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
