import { test, expect } from "@playwright/test";

for (const lang of ["zh","en"]) {
  test(`rhythm mobile ${lang}`, async ({page},info) => {
    await page.setViewportSize({width:412,height:680});
    await page.addInitScript(l => localStorage.setItem("mpc-language",l),lang);
    await page.goto("/learn.html");
    const demo = page.locator(".rhythm-console");
    for (const [i,name] of ["Beat","BPM","Bars"].entries()) {
      await selectLesson(page,new RegExp(`0${i+1} ${name}`));
      for (let step=0;step<3;step++) {
        if (name==="BPM" && step===2) {
          await page.locator(".rhythm-lcd").click();
          await page.locator("#b1").focus();
          await page.keyboard.down("Space");
          await expect(page.locator(".lcd-bpm")).toBeVisible();
          await page.screenshot({path:info.outputPath("bpm-popup.png")});
          await page.keyboard.up("Space");
          await expect(page.locator(".lcd-bpm")).toHaveCount(0);
          await page.locator(".rhythm-lcd").click();
        }
        await demo.getByText(lang==="en"?"Play":"播放",{exact:true}).click();
        await expect(demo.locator('[aria-current=true]')).toHaveCount(1);
        if (name==="Beat") {
          await page.getByRole("button",{name:"PAD 1",exact:true}).click();
          await expect(demo).toContainText(`PAD 1 · ${step+1}`);
        }
        await page.screenshot({path:info.outputPath(`${name}-${step}.png`)});
        for (const selector of [".learn-cue",".learn-reference-panel",".rhythm-console",".learn-step-nav",".learn-ruler-open"]) {
          await expect(page.locator(selector)).toBeInViewport({ratio:0.99,timeout:900});
        }
        if(step<2) await page.locator(".learn-step-nav .primary").click();
      }
    }
  });
}

test("實際鼓聲排程、兩輪拍點、改速與末拍留白", async ({page},info) => {
  await page.setViewportSize({width:412,height:680});
  await page.clock.install({time:new Date("2026-01-01T00:00:00Z")});
  await page.addInitScript(() => {
    window.notes = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(time,...args) {
      if (this.context instanceof AudioContext) window.notes.push(time);
      return start.call(this,time,...args);
    };
    Object.defineProperty(AudioContext.prototype,"currentTime",{get:()=>performance.now()/1000});
  });
  await page.goto("/learn.html");
  await selectLesson(page,/01 Beat/);
  await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
  const demo = page.locator(".rhythm-console");
  const button = name => demo.getByRole("button",{name,exact:true});
  const notes = () => page.evaluate(()=>window.notes);
  async function play(name) {
    await page.evaluate(()=>window.notes.length=0);
    await button(name).click();
    await expect.poll(async ()=>(await notes()).length).toBe(1);
  }
  await play("播放");
  await page.clock.runFor(80);
  for (let i=0;i<8;i++) {
    await expect(demo.locator('[aria-current=true]')).toHaveText(`${1+i%4} ${i%2?"–":"●"}`);
    if (!(i%2)) await page.locator("#pad-1").click();
    await page.clock.runFor(750);
  }
  expect((await notes()).length).toBe(13);
  await selectLesson(page,/02 BPM/);
  for (const bpm of [80,60,120]) {
    await play(bpm===80?"播放":String(bpm));
    await page.clock.runFor(240000/bpm+80);
    const times = await notes();
    expect(times.length).toBe(5);
    expect(times[4]-times[0]).toBeCloseTo(240/bpm);
  }
  await selectLesson(page,/03 Bars/);
  for (const bars of [1,2,4]) {
    await play(bars===1?"播放":String(bars));
    await page.clock.runFor(bars*3000-400);
    if (bars===4) {
      await expect(demo.locator('[aria-current=true]')).toHaveText("4 空");
      await page.screenshot({path:info.outputPath("rest.png")});
    }
    await page.clock.runFor(480);
    const times = await notes();
    expect(times.length).toBe(bars===4?16:bars*4+1);
    expect(times.at(-1)-times[0]).toBeCloseTo(bars*3);
    await expect(demo).toContainText(`小節 1/${bars}`);
  }
  await button("停止").click();
  await button("2").click();
  await page.clock.runFor(1000);
  expect((await notes()).length).toBe(16);
  await play("播放");
  await page.clock.runFor(4000);
  await button("停止").click();
  const lcd = page.locator(".lcd-position");
  await expect(lcd).toContainText("002 . 02");
  const frozen = await lcd.innerText();
  const progress = () => page.locator(".lcd-progress").evaluate(el=>parseFloat(el.style.width));
  const held = await progress();
  expect(held).toBeGreaterThan(65);
  expect(held).toBeLessThan(67);
  await page.clock.runFor(900);
  expect(await progress()).toBe(held);
  expect(await lcd.innerText()).toBe(frozen);
  await page.locator(".rhythm-lcd").click();
  await page.screenshot({path:info.outputPath("stopped.png")});
  await play("播放");
  await expect(lcd).toContainText("001 . 01");
  await expect(lcd.locator("small")).toHaveText("000");
  await page.screenshot({path:info.outputPath("restart.png")});
  expect(await progress()).toBe(0);
  await page.evaluate(()=> {
    window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}));
    window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true}));
  });
  await page.clock.runFor(1000);
  await expect(button("播放")).toBeVisible();
  expect(await notes()).toHaveLength(1);
});

test("載入途中切步不重播，無聲仍可停止",async ({page})=>{
  await page.addInitScript(()=>{
    AudioContext.prototype.resume = () => new Promise(resolve=>window.resumeTest=resolve);
  });
  await page.goto("/learn.html");
  await selectLesson(page,/01 Beat/);
  const demo = page.locator(".rhythm-console");
  await demo.getByText("播放").click();
  await page.locator(".learn-step-nav .primary").click();
  await page.evaluate(()=>{
    window.resumeTest();
    AudioContext.prototype.resume = () => Promise.reject(new Error("offline"));
  });
  await expect(demo.getByText("播放")).toBeVisible();
  await demo.getByText("播放").click();
  await expect(demo.getByRole("status")).toContainText("無聲");
  await demo.getByText("停止").click();
  await expect(demo.locator('[aria-current=true]')).toHaveCount(0);
});

async function selectLesson(page, name) {
  await page.locator(".learn-ruler-open").click();
  await page.locator("#learn-chapters").getByRole("button", {name}).click();
}

test("新增官方入門後，24 課保留既有課程與節奏課進度", async ({page}) => {
  await page.setViewportSize({width:412,height:680});
  await page.goto("/learn.html");
  await expect(page.locator("#learn-chapters nav button")).toHaveCount(24);
  const next = page.locator(".learn-step-nav .primary");
  await next.click();
  const prior = await page.locator(".learn-press").innerText();
  await selectLesson(page,/Beat｜/);
  for (let i=0;i<3;i++) await next.click();
  await page.reload();
  await expect(page.locator(".learn-step-nav .primary").first()).toBeDisabled();
  await selectLesson(page,/基本操作/);
  await expect(page.locator(".learn-press")).toHaveText(prior);
});
