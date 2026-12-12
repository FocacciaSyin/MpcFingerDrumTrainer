import { test, expect } from "@playwright/test";

async function connect(page) {
  await page.addInitScript(() => {
    const ports = ["MPC Sample", "Keyboard"].map(name => ({ id: name, name, state: "connected", async open() {} }));
    navigator.requestMIDIAccess = async () => ({ inputs: new Map(ports.map(port => [port.name, port])) });
    window.send = (data, index = 0) => ports[index].onmidimessage({ data, timeStamp: performance.now() });
    window.levels = [];
    const start = AudioBufferSourceNode.prototype.start;
    const connect = AudioBufferSourceNode.prototype.connect;
    AudioBufferSourceNode.prototype.connect = function(output) {
      this.level = output.gain.value;
      return connect.call(this, output);
    };
    AudioBufferSourceNode.prototype.start = function(...args) {
      window.levels.push(this.level);
      return start.apply(this, args);
    };
  });
  await page.goto("/");
  await page.locator("#midi-controls summary").click();
  await page.locator("#midi-usb").click();
  await expect(page.locator("#midi-input")).toHaveValue("MPC Sample");
}

test("實機訊息分流、錄製、回聽與手動設定 Pad 對應", async ({ page }) => {
  await connect(page);
  await page.evaluate(() => window.send([0xfa]));
  await expect(page.locator("#stop")).toBeEnabled();
  await page.evaluate(() => window.send([0xfc]));
  await expect(page.locator("#stop")).toBeDisabled();
  await page.getByRole("button", { name: /自由打擊/ }).click();
  const studio = page.getByRole("dialog");
  const record = studio.getByRole("button", { name: /錄製/ });
  const stop = studio.getByRole("button", { name: /停止/ });
  await record.click();
  await stop.click();
  await expect(studio).toContainText("沒有敲擊，未取代原演奏");
  await record.click();
  await studio.getByRole("button", { name: /A01/ }).click();
  await expect(studio.locator('[data-note="36"]')).toHaveClass(/flash/);
  await studio.getByRole("button", { name: "Bank B" }).click();
  await studio.getByRole("button", { name: /B01/ }).click();
  await expect(studio.getByRole("status")).toContainText("B01");
  await expect.poll(() => page.evaluate(() => window.levels.length)).toBeGreaterThanOrEqual(2);
  await stop.click();
  await record.click();
  await page.evaluate(() => {
    window.send([0x99, 52, 60]);
    window.send([0x89, 52, 100]);
    window.send([0x99, 52, 0]);
    window.send([0x99, 127, 110]);
  });
  await expect(studio.getByRole("status")).toContainText("F12");
  await expect(studio.getByRole("status")).toContainText("2 Hits");
  await stop.click();
  await studio.getByRole("button", { name: /回聽/ }).click();
  await expect.poll(() => page.evaluate(() => window.levels.slice(-4))).toEqual(
    [60,110,60,110].map(n => Math.fround(n / 127)));
  await expect(studio.getByRole("status")).toContainText("2 Hits");
  await studio.getByRole("button", { name: "返回" }).click();
  await page.locator("#midi-input").selectOption("Keyboard");
  await page.locator("#midi-learn").click();
  await page.evaluate(() => window.send([0x92, 50, 80], 1));
  await expect(page.locator("#pads .kick")).toHaveClass(/flash/);
  await expect(page.locator("#midi-binding")).toContainText("50");
});

test("跨組錄製下載，兩種檔案在新工作階段都能跟打", async ({ page, browser }, info) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("mpc-finger-drums-v1", JSON.stringify({
    lesson: 10, challengeRounds: {10: 2}, pads: [3,4,8],
  })));
  await page.reload();
  await page.getByRole("button", { name: /自由打擊/ }).click();
  const studio = page.getByRole("dialog");
  const button = name => studio.getByRole("button", { name });
  await button(/錄製/).click();
  await button(/A01/).click();
  await button("Bank B").click();
  await button(/B01/).click();
  await button(/停止/).click();
  await studio.locator("summary").click();
  await studio.getByLabel("量化（只對齊跟打拍點）").selectOption("240");
  await studio.getByLabel("名稱").fill("Two Banks");
  await studio.locator("summary").click();
  await page.screenshot({ path: info.outputPath("recording.png") });
  for (const format of ["MIDI", "JSON"]) {
    const pending = page.waitForEvent("download");
    await button(`↓ ${format}`).click();
    const download = await pending;
    const path = info.outputPath(download.suggestedFilename());
    await download.saveAs(path);
    const other = await browser.newPage({ viewport: {width: 412, height: 680}, hasTouch: true });
    await other.goto(page.url());
    await other.getByRole("button", { name: "English" }).click();
    await other.getByRole("button", { name: /Free play/ }).click();
    const dialog = other.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "Import" })).toBeEnabled();
    const input = dialog.locator('input[type="file"]');
    await input.setInputFiles(path);
    await expect(dialog.getByRole("status")).toContainText("2 Hits");
    if (format === "JSON") await expect(dialog.locator("summary")).toContainText("1/16");
    await input.setInputFiles({name: "bad.mid", mimeType: "audio/midi", buffer: Buffer.from("MThd")});
    await expect(dialog.getByRole("status")).toContainText("Corrupt");
    if (format === "MIDI") {
      // 敲擊後改變速度，匯入失敗仍可回聽剛載入的兩次敲擊。
      const buffer = Buffer.from("4d546864000000060000000101e04d54726b0000000f0090246401ff51030927c000ff2f00", "hex");
      await input.setInputFiles({ name: "tempo.mid", mimeType: "audio/midi", buffer });
      await expect(dialog.getByRole("status")).toContainText("Use a fixed-tempo MIDI file. Your take is unchanged.");
      await other.screenshot({ path: info.outputPath("tempo-error.png") });
      await dialog.getByRole("button", { name: /Replay/ }).click();
      await expect(dialog.getByRole("status")).toContainText("PLAY");
      await expect(dialog.getByRole("status")).toContainText("2 Hits");
      await expect(dialog.getByRole("button", { name: /Replay/ })).toBeEnabled();
    }
    await dialog.getByRole("button", { name: /Practice$/ }).click();
    await other.waitForFunction(() => {
      const pad = document.querySelector('[data-note="36"].flash');
      if (!pad) return false;
      pad.click();
      return true;
    });
    await expect(dialog.getByRole("status")).toContainText("✓ 1");
    await other.screenshot({ path: info.outputPath(`practice-${format}.png`) });
    await dialog.getByRole("button", { name: /Stop/ }).click();
    await other.close();
  }
  await button(/跟打/).click();
  await button("返回").click();
  await page.reload();
  await expect(page.locator("#challenge-progress .on")).toHaveCount(2);
  await expect(page.locator("#pads .kick")).toHaveAttribute("data-pad","3");
  await expect(page.locator("#notation table")).toHaveCount(2);
  await expect(page.locator("#weeks button")).toHaveCount(12);
  await expect(page.locator("#weeks button").nth(10)).toHaveAttribute("aria-current","true");
});
