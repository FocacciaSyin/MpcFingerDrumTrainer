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
