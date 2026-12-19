import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 412, height: 680 } });

async function open(page, name) {
  await page.locator(".learn-ruler-open").click();
  await page.locator("#learn-chapters").getByRole("button",{name}).click();
}

test.beforeEach(async ({page}) => {
  await page.addInitScript(() => {
    window.hits = 0;
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (this.context instanceof AudioContext) window.hits++;
      return play.apply(this,args);
    };
  });
  await page.goto("/learn.html");
});

test("逐課控制：停播直接試音、雙指與換課", async ({page}, info) => {
  const hits = () => page.evaluate(()=>window.hits);
  const panel = page.locator(".learn-sim-panel");
  const pads = panel.locator('[data-sim-control^="pad-"]');
  await expect(pads).toHaveCount(2);
  await open(page,/設定聲音/);
  await expect(pads).toHaveCount(16);
  await panel.locator("#main-volume").press("ArrowUp");
  await expect(panel.locator("#main-volume")).toHaveAttribute("aria-valuenow","40");
  await panel.locator("#seq").click();
  await expect(panel.locator("#seq")).not.toHaveAttribute("tabindex","0");
  for(let i=1;i<=16;i++) await panel.locator(`#pad-${i}`).click();
  await expect.poll(hits).toBe(16);
  await page.locator(".learn-step-nav .primary").click();
  await expect(panel.locator("#pad-1")).toHaveClass(/is-lit/);
  await expect(pads).toHaveCount(16);
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now()+3000));
  for (const i of [1,2]) await panel.locator(`#pad-${i}`).dispatchEvent("pointerdown", {
    button:0,pointerId:i,pointerType:"touch",isPrimary:i===1
  });
  await expect(panel.locator("[data-sim-flash]")).toHaveCount(2);
  await expect.poll(hits).toBe(18);
  await page.screenshot({path:info.outputPath("pads.png")});
  await page.clock.runFor(150);
  await expect(panel.locator("[data-sim-flash]")).toHaveCount(0);
  await open(page,/01 Beat/);
  await expect(pads).toHaveCount(1);
  await panel.locator("#pad-2").click();
  await panel.locator("#pad-1").press("Enter");
  await page.locator(".rhythm-row").getByText(/PAD 1/).click();
  await expect.poll(hits).toBe(20);
  await expect(page.locator(".rhythm-row")).toContainText("PAD 1 · 2");
});

test("官方 01 停播能直接試音，SEQ 基礎同鍵可切換功能", async ({page})=>{
  await open(page,/01 先播一段/);
  await page.locator(".learn-step-nav .primary").click();
  await page.locator("#pad-16").click();
  await expect.poll(()=>page.evaluate(()=>window.hits)).toBe(1);
  await open(page,/先聽聽：一個聲音/);
  await page.locator("#pad-1").click();
  await expect.poll(()=>page.evaluate(()=>window.hits)).toBe(2);
  await page.locator("#seq").click();
  await page.locator("#pad-1").click();
  await expect(page.locator("#pad-1")).toHaveAttribute("data-sequence-light","queued");
  await expect(page.locator(".learn-sim-screen")).toContainText("SEQ 01");
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  await expect(page.locator("#sample")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-sequence-light]")).toHaveCount(0);
  await page.locator("#seq").click();
  await page.locator("#sample").click();
  await page.locator("#pad-1").click();
  await expect.poll(()=>page.evaluate(()=>window.hits)).toBe(3);
});

test("試音失敗可見提示，重試能發聲", async ({page}) => {
  await open(page,/01 Beat/);
  await page.evaluate(()=>{
    const resume = AudioContext.prototype.resume;
    AudioContext.prototype.resume = function() {
      AudioContext.prototype.resume = resume;
      return Promise.reject(new Error("offline"));
    };
  });
  await page.locator("#pad-1").click();
  await expect(page.locator(".learn-sim-panel [role=status]")).toBeVisible();
  await page.locator("#pad-1").click();
  await expect.poll(()=>page.evaluate(()=>window.hits)).toBe(1);
});

test("官方 04 選段、待錄、雙音錄製、停止與回聽", async ({page},info) => {
  await open(page,/04 錄一段自己的節奏/);
  const key = id => page.locator(`#learn-machine #${id}`);
  const next = page.locator(".learn-step-nav .primary").first();
  await key("pad-9").click();
  await next.click();
  await key("seq-record").click();
  await next.click();
  await key("play").click();
  await expect.poll(()=>page.evaluate(()=>window.hits)).toBeGreaterThan(0);
  await key("pad-1").click();
  await key("pad-2").click();
  await expect(page.locator(".learn-sim-screen")).toContainText("2 Hits");
  await next.click();
  await key("stop").click();
  await next.click();
  await key("play").click();
  await expect(next).toBeEnabled();
  await expect(page.locator(".learn-sim-screen")).toContainText("2 Hits");
  await page.screenshot({path:info.outputPath("replay.png")});
});

test("B1 按住才可調速，失焦清除按住狀態", async ({page})=>{
  await open(page,/02 BPM/);
  const lcd = page.locator(".lcd-bpm");
  await page.locator("#b1").focus();
  await page.keyboard.down("Space");
  await page.keyboard.press("ArrowRight");
  await expect(lcd).toContainText("81.00");
  await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
  await expect(lcd).toHaveCount(0);
  await page.keyboard.up("Space");
  await page.locator("#encoder").press("ArrowRight");
  await expect(page.locator(".rhythm-info")).toContainText("81 BPM");
});

test("K1 與網頁共用八種長度，停播可調整", async ({page},info) => {
  await open(page,/03 Bars/);
  const knob = page.locator("#k1");
  for (const count of [1,2,4,8,16,32,64,128]) {
    await expect(knob).toHaveAttribute("aria-valuenow",String(count));
    await expect(page.locator(".rhythm-lcd")).toContainText(`${count} Bar`);
    await knob.press("ArrowUp");
  }
  await page.locator(".rhythm-lcd").click();
  await page.screenshot({path:info.outputPath("bars.png")});
  await knob.press("Home");
  await page.locator("#play").click();
  await expect(page.locator(".rhythm-row")).toContainText("停止");
  await page.locator("#stop").click();
  await expect(page.locator(".rhythm-row")).toContainText("播放");
});

test("共用權限表：允許鍵、禁用鍵與換步紅框", async ({ page }) => {
  const panel = page.locator(".learn-sim-panel");
  const simIds = () => panel.locator("[data-sim-control]").evaluateAll((els) => els.map((el) => el.id).sort());
  const hits = () => page.evaluate(() => window.hits);
  const allPads = Array.from({ length: 16 }, (_, index) => `pad-${index + 1}`);

  expect(await simIds()).toEqual(["encoder", "fader", "main-volume", "pad-1", "pad-2", "play", "stop"]);
  await expect(panel.locator("#seq")).not.toHaveAttribute("role", /.+/);
  await expect(panel.locator("#seq")).not.toHaveAttribute("tabindex", /.+/);
  await panel.locator("#seq").dispatchEvent("click");
  await expect.poll(hits).toBe(0);

  await open(page, /設定聲音/);
  const soundIds = ["main-volume", "fader", ...allPads, "sample"].sort();
  expect(await simIds()).toEqual(soundIds);
  await expect(panel.locator("#sample")).toHaveClass(/is-lit/);
  await expect(panel.locator("#seq")).not.toHaveAttribute("role", /.+/);
  await panel.locator("#main-volume").press("ArrowUp");
  await expect(panel.locator("#main-volume")).toHaveAttribute("aria-valuenow", "40");

  await page.locator(".learn-step-nav .primary").click();
  await expect(panel.locator("#pad-1")).toHaveClass(/is-lit/);
  await expect(panel.locator("#sample")).not.toHaveClass(/is-lit/);
  expect(await simIds()).toEqual(soundIds);
  await panel.locator("#pad-16").click();
  await expect.poll(hits).toBe(1);

  await page.getByRole("button", { name: "上一步" }).click();
  await expect(panel.locator("#sample")).toHaveClass(/is-lit/);
  expect(await simIds()).toEqual(soundIds);
  await panel.locator("#main-volume").press("ArrowDown");
  await expect(panel.locator("#main-volume")).toHaveAttribute("aria-valuenow", "35");

  await open(page, /01 Beat/);
  expect(await simIds()).toEqual(["pad-1", "play", "sample", "stop"]);
  for (const id of ["pad-2", "seq", "seq-record"]) {
    await expect(panel.locator(`#${id}`)).not.toHaveAttribute("role", /.+/);
    await expect(panel.locator(`#${id}`)).not.toHaveAttribute("tabindex", /.+/);
    await panel.locator(`#${id}`).dispatchEvent("click");
    await panel.locator(`#${id}`).dispatchEvent("pointerdown", { button: 0, pointerId: 3, pointerType: "touch" });
    await panel.locator(`#${id}`).dispatchEvent("keydown", { key: " ", bubbles: true });
  }
  await expect.poll(hits).toBe(1);
  await expect(panel.locator("[data-sim-flash]")).toHaveCount(0);
  await expect(panel.locator("#seq")).toHaveAttribute("aria-pressed", "false");
});

test("未知課程只呈現對照圖，沒有互動面板或鍵盤焦點", async ({ page }, info) => {
  await page.route(/\/course-plan\.js(?:\?.*)?$/, async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const extra = {
      id: "unknown-lesson",
      officialTitle: "Unknown",
      title: "未知課程",
      goal: "只供對照。",
      guideUrl: "https://www.akaipro.com/guides/mpc-sample/tutorial.htm",
      steps: [{ press: "看面板", expect: "只有對照圖。", targets: ["pad-1"] }],
      check: "能對照按鍵位置。",
    };
    await route.fulfill({ response, body: `${source}\nfirstStepsLessons.push(${JSON.stringify(extra)});\n` });
  });
  await page.reload();
  await open(page, /未知課程/);
  await expect(page.locator(".learn-press")).toContainText("看面板");
  await expect(page.locator(".learn-reference-panel")).toBeVisible();
  await expect(page.locator(".learn-sim-panel")).toHaveCount(0);
  await expect(page.locator(".learn-panel-actions")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("unknown.png") });
  await expect(page.locator(".learn-stage .mp [role='button'], .learn-stage .mp [role='slider'], .learn-stage .mp [tabindex], .learn-stage .mp [data-sim-control]")).toHaveCount(0);
});

test("統一輸入、取消、失焦與離頁清除按住狀態", async ({ page }) => {
  const hits = () => page.evaluate(() => window.hits);
  const panel = page.locator(".learn-sim-panel");

  await open(page, /設定聲音/);
  await panel.locator("#pad-1").click();
  await panel.locator("#pad-2").dispatchEvent("pointerdown", { button: 0, pointerId: 11, pointerType: "touch", isPrimary: true });
  await panel.locator("#pad-2").dispatchEvent("pointerup", { button: 0, pointerId: 11, pointerType: "touch", isPrimary: true });
  await panel.locator("#pad-3").press("Enter");
  await panel.locator("#pad-4").press(" ");
  await expect.poll(hits).toBe(4);
  const volume = panel.locator("#main-volume");
  const { x, y, width, height } = await volume.locator("use, circle").first().boundingBox();
  const finger = { button: 0, pointerId: 12, pointerType: "touch" };
  await volume.dispatchEvent("pointerdown", { ...finger, clientX: x + width / 2, clientY: y });
  await panel.locator("#pad-1").click();
  await volume.dispatchEvent("pointermove", { ...finger, clientX: x + width, clientY: y + height / 2 });
  await expect(volume).not.toHaveAttribute("aria-valuenow", "35");
  await volume.dispatchEvent("pointerup", finger);

  const fader = panel.locator("#fader");
  await fader.focus();
  await fader.press("ArrowDown");
  await expect(fader).toHaveAttribute("aria-valuenow", "-3");
  await fader.press("Home");
  await expect(fader).toHaveAttribute("aria-valuenow", "-75");

  await open(page, /02 BPM/);
  const b1 = page.locator("#b1");
  await b1.dispatchEvent("pointerdown", { button: 0, pointerId: 21, pointerType: "touch", isPrimary: true });
  await expect(page.locator(".lcd-bpm")).toBeVisible();
  await b1.dispatchEvent("pointercancel", { pointerId: 21, pointerType: "touch" });
  await expect(page.locator(".lcd-bpm")).toHaveCount(0);
  await b1.dispatchEvent("pointerdown", { button: 0, pointerId: 22, pointerType: "touch", isPrimary: true });
  await expect(page.locator(".lcd-bpm")).toBeVisible();
  await b1.dispatchEvent("pointerup", { pointerId: 22, pointerType: "touch" });
  await expect(page.locator(".lcd-bpm")).toHaveCount(0);
  await b1.dispatchEvent("pointerdown", { button: 0, pointerId: 23, pointerType: "touch", isPrimary: true });
  await expect(page.locator(".lcd-bpm")).toBeVisible();
  await b1.dispatchEvent("lostpointercapture", { pointerId: 23, pointerType: "touch" });
  await expect(page.locator(".lcd-bpm")).toHaveCount(0);

  await b1.focus();
  await page.keyboard.down("Space");
  await expect(page.locator(".lcd-bpm")).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(page.locator(".lcd-bpm")).toHaveCount(0);
  await page.keyboard.up("Space");

  await page.locator(".rhythm-console").getByRole("button", { name: "播放", exact: true }).click();
  await expect(page.locator(".rhythm-console").getByRole("button", { name: "停止", exact: true })).toBeVisible();
  await b1.focus();
  await page.keyboard.down("Space");
  await expect(page.locator(".lcd-bpm")).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  await expect(page.locator(".lcd-bpm")).toHaveCount(0);
  await expect(page.locator(".rhythm-console").getByRole("button", { name: "播放", exact: true })).toBeVisible();
  await page.keyboard.up("Space");
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await expect(page.locator(".lcd-bpm")).toHaveCount(0);
});

test("換課與離頁清理播放與排隊，保留完成進度", async ({ page }) => {
  const hits = () => page.evaluate(() => window.hits);
  const panel = page.locator(".learn-sim-panel");

  await open(page, /開始敲打/);
  const next = page.locator(".learn-step-nav .primary");
  await next.click();
  await next.click();
  await page.getByRole("button", { name: "完成本章" }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("mpc-learn-v1")).done)).toContain("mpc-beat");

  await open(page, /03 讓下一段節奏接上來/);
  const button = (name) => page.getByRole("button", { name, exact: true });
  for (const control of ["SEQ", "PAD 1", "PLAY"]) {
    await button(control).click();
    await next.click();
  }
  await button("PAD 2").click();
  await expect(panel.locator("#pad-2")).toHaveAttribute("data-sequence-light", "queued");
  await expect(panel.locator("#play")).toHaveAttribute("aria-pressed", "true");
  const before = await hits();
  await expect.poll(hits).toBeGreaterThan(before);

  await open(page, /01 先播一段/);
  await expect(panel.locator("#play")).toHaveAttribute("aria-pressed", "false");
  const stopped = await hits();
  await page.waitForTimeout(250);
  expect(await hits()).toBe(stopped);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("mpc-learn-v1")).done)).toContain("mpc-beat");

  await open(page, /03 讓下一段節奏接上來/);
  await expect(panel.locator("[data-sequence-light='active']")).toHaveCount(0);
  await expect(panel.locator("#play")).toHaveAttribute("aria-pressed", "false");
  await panel.locator("#play").click();
  await expect(panel.locator("#play")).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await expect(panel.locator("#play")).toHaveAttribute("aria-pressed", "false");
  await expect(panel.locator("[data-sequence-light='active']")).toHaveCount(0);
  const hidden = await hits();
  await page.waitForTimeout(250);
  expect(await hits()).toBe(hidden);
});

test("BPM 與 Bars 共用數值且互不改動", async ({ page }) => {
  await open(page, /02 BPM/);
  const info = page.locator(".rhythm-info");
  const lcd = page.locator(".rhythm-lcd");
  const panel = page.locator(".learn-sim-panel");
  const click = (name) => page.locator(".rhythm-console").getByRole("button", { name, exact: true }).click();

  await expect(info).toContainText("80 BPM");
  await expect(lcd).toContainText("1 Bar");
  expect(await panel.locator("#k1").getAttribute("data-sim-control")).toBeNull();
  await click("60");
  await expect(info).toContainText("60 BPM");
  await expect(lcd).toContainText("1 Bar");

  await panel.locator("#b1").focus();
  await page.keyboard.down("Space");
  await expect(page.locator(".lcd-bpm")).toContainText("60.00");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".lcd-bpm")).toContainText("61.00");
  await expect(info).toContainText("61 BPM");
  await page.keyboard.up("Space");
  await expect(page.locator(".lcd-bpm")).toHaveCount(0);
  await panel.locator("#encoder").press("ArrowRight");
  await expect(info).toContainText("61 BPM");
  await expect(lcd).toContainText("1 Bar");
  await panel.locator("#encoder").focus();
  await panel.locator("#b1").dispatchEvent("pointerdown", { button: 0, pointerId: 31, pointerType: "touch", isPrimary: true });
  await expect(page.locator(".lcd-bpm")).toContainText("61.00");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".lcd-bpm")).toContainText("62.00");
  await expect(info).toContainText("62 BPM");
  await panel.locator("#b1").dispatchEvent("pointerup", { pointerId: 31, pointerType: "touch" });
  await expect(page.locator(".lcd-bpm")).toHaveCount(0);

  await open(page, /03 Bars/);
  const knob = page.locator("#k1");
  await expect(info).toContainText("80 BPM");
  await expect(knob).toHaveAttribute("aria-valuenow", "1");
  expect(await panel.locator("#b1").getAttribute("data-sim-control")).toBeNull();
  expect(await panel.locator("#encoder").getAttribute("data-sim-control")).toBeNull();
  await click("4");
  await expect(lcd).toContainText("4 Bars");
  await knob.press("ArrowUp");
  await expect(lcd).toContainText("8 Bars");
  await expect(info).toContainText("80 BPM");

  const face = await knob.evaluate((el) => {
    const rect = (el.querySelector("use, circle") ?? el).getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, r: Math.min(rect.width, rect.height) * 0.3 };
  });
  await page.mouse.move(face.x, face.y - face.r);
  await page.mouse.down();
  await page.mouse.move(face.x + face.r, face.y);
  await page.mouse.up();
  await expect(knob).toHaveAttribute("aria-valuenow", "128");
  await expect(lcd).toContainText("128 Bars");
  await expect(info).toContainText("80 BPM");
});

test("SEQ 02 空段、K1、待錄、分輪疊錄、停止與回聽", async ({ page }, info) => {
  const hits = () => page.evaluate(() => window.hits);
  const panel = page.locator(".learn-sim-panel");
  const screen = page.locator(".learn-sim-screen");
  const allPads = Array.from({ length: 16 }, (_, index) => `pad-${index + 1}`);

  await open(page, /先錄兩下大鼓/);
  const simIds = await panel.locator("[data-sim-control]").evaluateAll((els) => els.map((el) => el.id).sort());
  expect(simIds).toEqual(["k1", "sample", "seq", "seq-record", ...allPads, "stop", "play"].sort());
  const knob = panel.locator("#k1");
  await expect(knob).toHaveAttribute("aria-valuenow", "1");

  await panel.locator("#pad-1").click();
  await expect.poll(hits).toBe(1);
  await panel.locator("#seq").click();
  await expect(screen).toContainText("SEQ 01");
  await panel.locator("#pad-2").click();
  await expect(screen).toContainText("SEQ 02");
  await expect.poll(hits).toBe(1);
  await panel.locator("#pad-9").click();
  await expect(screen).toContainText("SEQ 09");
  await expect(screen).toContainText("1 Bar");
  await expect.poll(hits).toBe(1);

  await knob.focus();
  await knob.press("ArrowUp");
  await expect(knob).toHaveAttribute("aria-valuenow", "2");
  await expect(screen).toContainText("2 Bars");
  await expect.poll(hits).toBe(1);
  await panel.locator("#pad-2").click();
  await expect(screen).toContainText("1 Bar");
  await panel.locator("#play").click();
  await expect.poll(hits).toBeGreaterThan(1);
  await panel.locator("#stop").click();
  await panel.locator("#pad-9").click();
  await expect(screen).toContainText("2 Bars");
  const beforeSample = await hits();
  await knob.press("Home");
  await expect(knob).toHaveAttribute("aria-valuenow", "1");
  await expect(screen).toContainText("1 Bar");

  await panel.locator("#sample").click();
  await panel.locator("#pad-3").click();
  await expect.poll(hits).toBe(beforeSample + 1);
  await panel.locator("#seq").click();
  await expect(screen).toContainText("SEQ 09");

  await panel.locator("#seq-record").click();
  await expect(panel.locator("#seq-record")).toHaveAttribute("aria-pressed", "true");
  await expect(screen).toContainText("REC READY");
  await expect(panel.locator("[data-sample-seq]")).toHaveCount(2);
  await panel.locator("#play").click();
  await expect.poll(hits).toBeGreaterThan(beforeSample + 1);
  await expect(screen).toContainText("REC");
  await page.waitForTimeout(150);
  await panel.locator("#pad-1").click();
  await expect(screen).toContainText("1 Hits");
  await page.waitForTimeout(3100);
  await panel.locator("#pad-2").click();
  await expect(screen).toContainText("2 Hits");
  await page.screenshot({ path: info.outputPath("seq-loop-record.png") });

  await panel.locator("#stop").click();
  await expect(screen).toContainText("STOP");
  await expect(panel.locator("#seq-record")).toHaveAttribute("aria-pressed", "false");
  await expect(panel.locator("[data-sample-seq]")).toHaveCount(0);
  await expect(screen).toContainText("2 Hits");
  const beforeSelect = await hits();
  await panel.locator("#pad-9").click();
  await expect.poll(hits).toBe(beforeSelect);
  await expect(screen).toContainText("2 Hits");

  await panel.locator("#play").click();
  await expect(screen).toContainText("PLAY");
  await expect.poll(hits).toBeGreaterThan(beforeSelect);
  await expect(screen).toContainText("2 Hits");
  await panel.locator("#pad-1").click();
  await expect(screen).toContainText("2 Hits");
  await panel.locator("#stop").click();
  await expect(screen).toContainText("STOP");
  await open(page, /換個結尾/);
  const preview = page.getByRole("button", { name: /試聽 A 段 · PAD 9/ });
  const beforePreview = await hits();
  await preview.click();
  await expect.poll(hits).toBeGreaterThan(beforePreview);
  await page.screenshot({ path: info.outputPath("sequence-handoff.png") });
  await open(page, /先錄兩下大鼓/);
  await expect(panel.locator("#play")).toHaveAttribute("aria-pressed", "false");
  await panel.locator("#seq").click();
  await panel.locator("#pad-9").click();
  await expect(screen).toContainText("2 Hits");

  // 縮短小節數後重選段落仍維持所選長度，已錄音符不遺失。
  await knob.focus();
  await knob.press("ArrowUp");
  await expect(screen).toContainText("2 Bars");
  await knob.press("ArrowDown");
  await panel.locator("#pad-2").click();
  await panel.locator("#pad-9").click();
  await expect(knob).toHaveAttribute("aria-valuenow", "1");
  await expect(screen).toContainText("1 Bar");
  await expect(screen).toContainText("2 Hits");
  await knob.press("ArrowUp");
  await expect(screen).toContainText("2 Bars");
  await expect(screen).toContainText("2 Hits");
});

test("tutorial-03 離頁返回保留該步的段落與 Pad", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "tutorial-03", step: "switchMain" }));
  });
  await page.goto("/learn.html");
  const panel = page.locator(".learn-sim-panel");
  await expect(panel.locator("#seq")).toHaveAttribute("aria-pressed", "true");
  await expect(panel.locator("#pad-2")).toHaveAttribute("data-sequence-light", "queued");
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  await expect(panel.locator("#seq")).toHaveAttribute("aria-pressed", "true");
  await expect(panel.locator("#pad-2")).toHaveAttribute("data-sequence-light", "queued");
  await expect(page.locator(".learn-sim-screen")).toContainText("SEQ 02");
});

test("SEQ 03 沒有作品時可直接試聽示範", async ({ page }, info) => {
  await open(page, /換個結尾/);
  await page.getByRole("button", { name: /試聽 A 段 · 示範/ }).click();
  await expect.poll(() => page.evaluate(() => window.hits)).toBeGreaterThan(0);
  await page.getByRole("button", { name: /停止 A 段/ }).click();
  await page.screenshot({ path: info.outputPath("sequence-demo.png") });
  const controls = page.locator(".learn-fill");
  const button = name => controls.getByRole("button", { name, exact: true });
  const next = page.locator(".learn-step-nav .primary");
  await next.click();
  await button("複製 A → B").click();
  await next.click();
  await button("B").click();
  await button("待錄 B").click();
  await button("試聽 B 段").click();
  await expect(controls.locator(".fill-beat")).toHaveText("第 4 拍");
  await button("大鼓").click();
  await expect(button("大鼓 ✓")).toBeVisible();
  await button("停止 B 段").click();
  await next.click();
  await button("A").click();
  await button("試聽 A 段 · 示範").click();
  // 等音訊真的開始，否則立刻按 B 只會切段，不會排隊。
  await expect(button("停止 A 段 · 示範")).toBeVisible();
  await button("B").click();
  await expect(button("B 排隊")).toBeVisible();
  await page.screenshot({ path: info.outputPath("fill-queued.png") });
  await expect(button("停止 B 段")).toBeVisible();
  await next.click();
  await button("A").click();
  await expect(button("A 排隊")).toBeVisible();
  await expect(button("停止 A 段 · 示範")).toBeVisible();
  await button("停止 A 段 · 示範").click();
});
