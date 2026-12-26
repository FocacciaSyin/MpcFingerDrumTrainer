import { expect, test } from "@playwright/test";
import { interactiveLessons } from "../../wwwroot/lesson-controls.js";

test("3D 主機首次載入後，跨課與跨章節沿用同一份文件", async ({ page }) => {
  let requests = 0;
  page.on("request", request => {
    if (request.url().includes("mpc-studio.html")) requests++;
  });
  await page.goto("/learn.html");
  await page.locator(".studio-mode").click();
  const frame = page.locator(".studio-frame");
  await expect(frame).toHaveAttribute("data-front","true",{timeout:12000});
  await frame.evaluate(el => { window.originalPanel = el.contentWindow.mpcPanel; });
  await page.locator(".learn-ruler-ticks button").nth(1).click();
  await expect(page.locator(".learn-sim-screen")).toBeVisible();
  for (const title of [/一拍是什麼/, /一個聲音和一整段/, /幫一顆 Pad/]) {
    await page.locator(".learn-ruler-open").click();
    await page.locator("#learn-chapters").getByRole("button", { name: title }).click();
    await expect(page.locator(".learn-cue h2")).toHaveText(title);
    await expect(frame).toBeVisible();
    await expect(page.locator(".studio-loading")).toHaveCount(0);
    expect(await frame.evaluate(el => el.contentWindow.mpcPanel === window.originalPanel)).toBe(true);
  }
  expect(requests).toBe(1);
  await page.locator(".studio-mode").click();
  await expect(frame).toHaveCount(0);
});

test("轉動與縮放時 LCD 跟隨機身，回正後恢復原位", async ({ page }) => {
  await page.setViewportSize({width:1366,height:768});
  await page.goto("/learn.html");
  await page.locator(".studio-mode").click();
  const frame = page.locator(".studio-frame");
  const screen = page.locator(".learn-sim-screen");
  await expect(frame).toHaveAttribute("data-front","true",{timeout:12000});
  const start = await screen.boundingBox();
  const box = await frame.boundingBox();
  await page.mouse.move(box.x+box.width*.5,box.y+box.height*.9);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.5+65,box.y+box.height*.9-85,{steps:5});
  await page.mouse.up();
  await expect(frame).toHaveAttribute("data-front","false");
  await expect(screen).toBeVisible();
  const rotated = await screen.boundingBox();
  expect(Math.abs(rotated.x-start.x)).toBeGreaterThan(20);
  await page.mouse.wheel(0,220);
  await expect.poll(async ()=>(await screen.boundingBox()).width).toBeLessThan(rotated.width*.95);
  await page.locator(".learn-ruler-open").click();
  await page.locator("#learn-chapters").getByRole("button", { name: /幫一顆 Pad/ }).click();
  await expect(frame).toHaveAttribute("data-front","false");
  await page.locator(".learn-ruler-open").click();
  await page.locator("#learn-chapters").getByRole("button", { name: /基本操作/ }).click();
  await page.locator(".studio-home").click();
  await expect(frame).toHaveAttribute("data-front","true");
  expect((await screen.boundingBox()).x).toBeCloseTo(start.x,0);
});

const actions = {
  "mpc-controls": ["volume"],
  "mpc-sound": ["sample", "pad1"],
  "mpc-beat": ["sample", "pad2"],
  "rhythm-beat": ["play", "pad1", "stop"],
  "rhythm-bpm": ["bpm"],
  "rhythm-bars": ["k1"],
  "seq-events": ["sample", "pad1", "seq", "pad1", "play", "stop"],
  "seq-loop": ["sample", "pad1", "seq", "pad9", "k1", "record"],
  "tutorial-01": ["volume", "play", "stop", "sample", "pad1", "pad2", "pad9"],
  "tutorial-02": ["pad2", "select", "encoder", "select"],
  "tutorial-03": ["seq", "pad1", "play", "pad2", "stop"],
  "tutorial-04": ["seq", "pad9", "record", "play", "pad1", "pad2", "stop"],
};
const points = {
  volume:[.15,.2], sample:[.11,.33], seq:[.2,.33], select:[.8,.45],
  pad1:[.32,.76], pad2:[.44,.76], pad9:[.32,.55], encoder:[.85,.56],
  play:[.9,.78], stop:[.8,.78], record:[.9,.72], k1:[.31,.35], bpm:[.41,.11],
};

for (const lesson of interactiveLessons) test(`3D 課程操作 ${lesson}`, async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const step = {"tutorial-01":1, "rhythm-bpm":2, "rhythm-bars":1}[lesson] ?? 0;
  await page.addInitScript(({lesson,step}) => {
    localStorage.setItem("mpc-learn-panel", "3D");
    localStorage.setItem("mpc-learn-v1", JSON.stringify({lesson,step}));
  }, {lesson,step});
  await page.goto("/learn.html");
  const frame = page.locator(".studio-frame");
  await expect(frame).toHaveAttribute("data-front","true",{timeout:12000});
  const screen = page.locator(".learn-sim-screen");
  const playing = page.locator("#play");
  for (const [index, action] of actions[lesson].entries()) {
    const box = await frame.boundingBox();
    const [x,y] = points[action];
    await page.mouse.move(box.x+box.width*x,box.y+box.height*y);
    await page.mouse.down();
    if (action === "volume" || action === "k1") {
      await page.mouse.move(box.x+box.width*x,box.y+box.height*y+(lesson==="mpc-controls"?12:-12));
    }
    if (action === "bpm") {
      await expect(page.locator(".lcd-bpm")).toBeVisible();
      // 第一指保持 B1，第二個輸入在 ENCODER 上滾動。
      await frame.evaluate(({contentWindow: win}) => {
        win.document.querySelector("canvas").dispatchEvent(new win.WheelEvent("wheel", {
          clientX: win.innerWidth*.85, clientY: win.innerHeight*.56, deltaY: -80,
        }));
      });
    }
    await page.mouse.up();
    if (!index && ["mpc-controls","mpc-sound","tutorial-02","tutorial-03"].includes(lesson))
      await expect(page.locator(".learn-press")).toContainText("步驟完成");
    if (action === "play" || action === "stop") await expect(playing).toHaveAttribute("aria-pressed",String(action==="play"));
    if (action === "select") await expect(screen).toHaveAttribute("data-view",index===1?"browser":"trim");
    if (action === "record") {
      if (lesson === "tutorial-04") await expect(screen.locator('[data-transport="armed"]')).toHaveCount(1);
      else await expect(screen).toContainText("REC READY");
    }
    if (action === "bpm") {
      await expect(page.locator(".rhythm-info")).toContainText("81 BPM");
      await expect(page.locator(".lcd-bpm")).toHaveCount(0);
    }
    if (action === "k1" && lesson==="rhythm-bars") await expect(page.locator(".rhythm-info")).not.toContainText("1/1 ");
  }
  if (lesson==="tutorial-01") await expect(page.locator(".learn-step-nav .primary").first()).toBeEnabled();
  if (lesson==="tutorial-04") {
    await expect(screen).toContainText("Seq A09");
    await expect(page.locator(".learn-sim-status")).toHaveAttribute("data-recorded-hits","2");
  }
  if (lesson==="rhythm-beat") await expect(page.locator(".rhythm-console")).toContainText("PAD 1 · 1");
  expect(errors).toEqual([]);
});

test("桌面章節切換與 3D 載入失敗備援", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.route("**/mpc-studio.html*", route => route.abort());
  await page.goto("/learn.html");
  const box = await page.locator(".mp").boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(768);
  await page.locator(".learn-ruler-open").click();
  await page.locator("#learn-chapters .learn-nav button").nth(1).click();
  await expect(page.locator("#learn-chapters")).not.toBeVisible();
  await page.locator(".studio-mode").click();
  await expect(page.locator(".intro [role=status]").first()).toContainText("2D", { timeout: 16000 });
  await expect(page.locator(".studio-frame")).toHaveCount(0);
  await expect(page.locator(".mp svg").first()).toBeVisible();
});

test("3D MIDI 過濾、傳輸與事件耗時", async ({ page }) => {
  await page.goto("/learn.html");
  await page.locator(".studio-mode").click();
  await expect(page.locator(".studio-frame")).toHaveAttribute("data-front", "true", { timeout: 10000 });
  const result = await page.locator(".studio-frame").evaluate(async frame => {
    const win = frame.contentWindow;
    const events = [], times = [];
    win.addEventListener("mpc-control", event => events.push(event.detail.id));
    for (const data of [[128,36,80], [144,36,0], [248], [250], [252]]) win.mpcPanel.midi(data);
    const start = performance.now();
    for (let i = 0; i < 20; i++) {
      await new Promise(requestAnimationFrame);
      const before = performance.now();
      win.mpcPanel.midi([144,36+i,90]);
      times.push(performance.now() - before);
    }
    times.sort((a,b) => a-b);
    return { events, median: times[10], max: times[19], elapsed: performance.now()-start };
  });
  console.log("MIDI", result);
  expect(result.events).toEqual(["play", "stop", ...Array.from({length:20}, (_,i) => `pad-${i%16+1}`)]);
});

test("3D USB MIDI 課程只接受正確手勢，返回後可重新編輯", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("mpc-learn-panel", "3D");
    localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "midi-setup", step: 0 }));
  });
  await page.goto("/learn.html");
  const frame = page.locator(".studio-frame");
  await expect(frame).toHaveAttribute("data-front", "true", { timeout: 10000 });
  const box = await frame.boundingBox();
  const tap = (x,y) => frame.tap({ position: { x: box.width*x, y: box.height*y } });
  const step = () => page.evaluate(() => JSON.parse(localStorage.getItem("mpc-learn-v1")).step);
  await tap(.68,.66);
  await expect(page.locator(".learn-press")).toContainText("再試一次");
  expect(await step()).toBe(0);
  await tap(.11,.45);
  await tap(.68,.66);
  await expect.poll(step).toBe(1);
  await tap(.85,.56);
  expect(await step()).toBe(1);
  await page.mouse.move(box.x + box.width*.85, box.y + box.height*.56);
  await page.mouse.wheel(0,80);
  await expect.poll(step).toBe(2);
  await tap(.85,.56);
  await expect.poll(step).toBe(3);
  await page.locator(".learn-step-nav button").first().click();
  await expect.poll(step).toBe(2);
  await tap(.85,.56);
  await expect.poll(step).toBe(3);
});

test("3D 面板切換、觸控、MIDI 與課程進度", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    const input = { name: "MPC Sample (TEST)", id: "test", state: "connected", open: async () => {} };
    navigator.requestMIDIAccess = async () => ({ inputs: new Map([[input.id, input]]) });
    window.hit = note => input.onmidimessage({ data: [144, note, 100] });
  });
  await page.goto("/learn.html");
  const toggle = page.locator(".studio-mode");
  const frame = page.locator(".studio-frame");
  const lcd = page.locator(".learn-sim-screen");
  await expect(frame).toHaveCount(0);
  await toggle.click();
  await expect(frame).toHaveAttribute("data-front", "true", { timeout: 10000 });
  const box = await frame.boundingBox();
  await frame.tap({ position: { x: box.width * .44, y: box.height * .76 } });
  await expect(lcd).toContainText("A02");
  await page.locator(".studio-midi summary").click();
  await page.locator("#midi-usb").click();
  await expect(page.locator("#midi-status")).toContainText("MPC Sample");
  await page.locator(".studio-midi summary").click();
  await page.evaluate(() => window.hit(36));
  await expect(lcd).toContainText("A01");
  await expect(page.locator(".learn-step-nav .primary").first()).toBeDisabled();
  const volume = await frame.boundingBox();
  await page.mouse.move(volume.x+volume.width*.15,volume.y+volume.height*.2);
  await page.mouse.down();
  await page.mouse.move(volume.x+volume.width*.15,volume.y+volume.height*.2+12);
  await page.mouse.up();
  await page.locator(".learn-step-nav .primary").first().click();
  const progress = () => page.evaluate(() => localStorage.getItem("mpc-learn-v1"));
  const saved = await progress();
  expect(saved).toBeTruthy();
  await toggle.click();
  await expect(frame).toHaveCount(0);
  await expect(lcd).toBeVisible();
  expect(await progress()).toBe(saved);
  await toggle.click();
  await page.reload();
  await expect(frame).toHaveAttribute("data-front", "true", { timeout: 10000 });
  expect(await progress()).toBe(saved);
  expect(errors).toEqual([]);
});
