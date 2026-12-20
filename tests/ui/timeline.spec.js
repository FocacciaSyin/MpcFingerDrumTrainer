import { test, expect } from "@playwright/test";

async function load(page, events, last = 1, first = 1, speed = 100) {
  await page.goto("/");
  await page.locator("#practice-settings").click();
  await page.getByRole("dialog", { name: /練習設定|Practice settings/ }).getByRole("button", { name: /自由打擊|Free play/ }).click();
  const studio = page.locator(".studio");
  await studio.locator("input[type=file]").setInputFiles({
    name: "beat.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({
      version: 1, take: { bpm: 120, duration: last * 2000, events: events.map(([ms,n]) => [ms,n,10,100]) },
      settings: { name: "Beat", first, last, speed, grid: 0, mapping: {} },
    })),
  });
  return studio;
}

test("原始總覽定位第 128 節，量化和瀏覽不改原始連打", async ({page}) => {
  const studio = await load(page, [[0,36],[254000,52],[254040,52]], 128);
  const overview = studio.locator(".roll-overview");
  await overview.locator("summary").click();
  await studio.getByLabel("瀏覽小節").fill("128");
  await expect(overview).toContainText("B01 · 254040 ms");
  await expect(overview).toContainText("1–128");
  await studio.getByText("只練此節").click();
  await studio.locator(".studio-options summary").click();
  await studio.getByLabel(/量化（/).selectOption("240");
  await expect(overview.locator("li")).toHaveCount(2);
  await expect(overview).toContainText("128–128");
  await studio.getByText("動態譜").click();
  await expect(studio.locator(".roll header")).toContainText("1 個目標");
  await studio.getByRole("button",{name:/跟打/}).click();
  await expect(studio.getByRole("status")).toContainText("#2");
  await expect(studio.locator(".roll header")).toContainText("128");
  await studio.getByRole("button",{name:/停止/}).click();
  await overview.locator("summary").click();
  await studio.getByLabel("瀏覽小節").fill("127");
  await expect(overview).toContainText("休止");
  await studio.getByText("只練此節").click();
  await expect(studio.getByRole("button",{name:/跟打/})).toBeDisabled();
});

test("半速第 3 至 5 節每節四秒，空節與循環保留", async ({page}) => {
  const studio = await load(page, [[4000,36],[8000,37]], 5, 3, 50);
  await studio.getByText("動態譜").click();
  await studio.getByRole("button",{name:/跟打/}).click();
  const header = studio.locator(".roll header");
  const start = Date.now();
  await expect(header).toContainText("第 3 小節");
  for (const [i,bar] of [4,5,3].entries()) {
    await expect(header).toContainText(`第 ${bar} 小節`,{timeout:6000});
    expect(Math.abs(Date.now()-start-4300-4000*i)).toBeLessThan(1200);
    if (bar === 4) {
      await expect(studio.locator(".roll-grid")).toContainText("休止");
      const cursor = () => studio.locator(".roll-grid").evaluate(node => parseFloat(node.style.getPropertyValue("--cursor")));
      const from = await cursor();
      await expect.poll(cursor).toBeGreaterThan(from+5);
    }
  }
  await studio.getByRole("button",{name:/停止/}).click();
  await expect(studio.locator(".roll-grid.running")).toHaveCount(0);
});

test("跨空節選段與第 51 擊明細", async ({page}) => {
  const studio = await load(page, Array.from({length:51},(_,i) => [2000+i*10,36]),5);
  const overview = studio.locator(".roll-overview");
  await overview.locator("summary").click();
  await studio.getByLabel("瀏覽小節").fill("2");
  await overview.getByText("→").click();
  await expect(overview.locator("li")).toHaveText("A01 · 2500 ms");
  await overview.getByText("設為起點").click();
  await studio.getByLabel("瀏覽小節").fill("4");
  await overview.getByText("設為終點").click();
  await expect(studio.locator(".studio-options summary")).toContainText("2–4");
});

// 原生事件時間戳不隨測試時鐘暫停，讓敲擊也使用同一條時間軸。
async function pressAtClock(roll, note) {
  await roll.locator(`.roll-pads [data-note="${note}"]`).evaluate(node => {
    const event = new MouseEvent("click",{bubbles:true});
    Object.defineProperty(event,"timeStamp",{value:performance.now()});
    node.dispatchEvent(event);
  });
}

for (const last of [1,2]) {
  test(`第 ${last} 節交界的尾擊結果`, async ({page},info) => {
    await page.clock.install({time:new Date("2026-01-01T00:00:00Z")});
    const studio = await load(page, [[500,36],[540,36],[1950,36]], last);
    await studio.getByText("動態譜").click();
    await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
    await studio.getByRole("button",{name:/↻/}).click();
    const roll = studio.locator(".roll");
    await page.clock.runFor(750);
    await expect(roll.locator(".now")).toHaveCount(1);
    await roll.locator("summary").click();
    await page.clock.runFor(1600);
    if (last === 1) await pressAtClock(roll, 36);
    await page.clock.runFor(250);
    if (last === 1) {
      await expect(roll.locator(".roll-previous")).toContainText("✓ A01 · 1950 ms");
      await expect(roll.locator(".roll-previous")).toContainText("✓ 1 · × 0 · 漏 2");
    } else {
      await expect(roll.locator("header")).toContainText("第 2 小節");
      await expect(roll).toContainText("– A01 · 1950 ms");
    }
    await roll.locator("details").scrollIntoViewIfNeeded();
    await page.screenshot({path:info.outputPath(`tail-${last}.png`)});
  });
}

for (const [width,height] of [[412,680],[375,667]]) {
  for (const lang of ["zh","en"]) {
    test(`整小節三列同屏 ${width} ${lang}`, async ({page},info) => {
      await page.setViewportSize({width,height});
      await page.clock.install({time:new Date("2026-01-01T00:00:00Z")});
      if (lang === "en") await page.addInitScript(() => localStorage.setItem("mpc-language","en"));
      const studio = await load(page, [[500,36],[500,52],[540,36],[1000,37]]);
      await studio.getByRole("button",{name:/動態譜|Live score/}).click();
      const roll = studio.locator(".roll");
      await expect(roll.locator(".roll-pads button")).toHaveCount(3);
      const marks = roll.locator("i");
      await expect(marks).toHaveCount(4);
      expect((await marks.first().boundingBox()).x).toBe((await marks.last().boundingBox()).x);
      await expect(marks.first()).toHaveAttribute("style",/25%/);
      for (const selector of [".roll header",".roll-grid",".roll-pads",".rec + button"]) {
        await expect(studio.locator(selector)).toBeInViewport({ratio:0.99});
      }
      await page.screenshot({path:info.outputPath(`score-${width}-${lang}.png`)});
      await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
      await studio.getByRole("button",{name:/↻/}).click();
      await page.clock.runFor(750);
      await expect(roll.locator(".now")).toHaveCount(2);
      await pressAtClock(roll,36);
      await pressAtClock(roll,37);
      await page.clock.runFor(500);
      await expect(roll.locator(".correct")).toHaveCount(1);
      await expect(roll.locator(".wrong")).toHaveCount(1);
      await expect(roll.locator(".missed")).toHaveCount(2);
      await expect(studio.getByRole("status")).toContainText(/✓ 1\s+× 1\s+(漏|Miss) 2/);
      await page.screenshot({path:info.outputPath(`live-${width}-${lang}.png`)});
      for (const selector of [".roll header",".roll-grid",".roll-pads",".rec + button"]) {
        await expect(studio.locator(selector)).toBeInViewport({ratio:0.99});
      }
      await page.clock.runFor(1100);
      await expect(studio.getByRole("status")).toContainText("#2");
      await expect(roll.locator(".correct,.wrong,.missed")).toHaveCount(0);
      await studio.getByRole("button",{name:/■/}).click();
      await roll.locator("summary").click();
      await expect(roll.locator("li")).toHaveCount(4);
      await expect(roll).toContainText("540 ms");
      await studio.getByRole("button",{name:/半小節譜|Half bar/}).click();
      await expect(studio.locator(".beat-score")).toBeVisible();
    });
  }
}
