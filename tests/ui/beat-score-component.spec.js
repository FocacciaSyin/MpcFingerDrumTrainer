import { test, expect } from "@playwright/test";
import { projectScore } from "../../wwwroot/beat-score.js";

// 直接在開發伺服器掛載共用元件，驗證實際 DOM 呈現。
async function mount(page, score) {
  await page.goto("/");
  await page.evaluate(async (score) => {
    const React = (await import("/@id/react")).default;
    const { createRoot } = (await import("/@id/react-dom/client")).default;
    const { BeatScore } = await import("/beat-score.jsx");
    document.body.replaceChildren();
    const host = document.createElement("div");
    host.id = "beat-score-test";
    host.style.width = "380px";
    host.style.padding = "8px";
    host.style.background = "#dfe4e6";
    document.body.append(host);
    window.beatScoreRender = (next) => window.beatScoreRoot.render(React.createElement(BeatScore, { score: next }));
    window.beatScoreRoot = createRoot(host);
    window.beatScoreRender(score);
  }, score);
}

const cells = (page) => page.locator(".beat-score-row:not(.is-beats)").first().locator(".beat-score-cell");
const rows = (page) => page.locator(".beat-score-row:not(.is-beats)");

test("雙手同拍：右手兩音合併、左手同格，三列同步高亮", async ({ page }, info) => {
  await mount(page, projectScore({ tick: 0, division: 4, targets: [
    { tick: 0, label: "B05", hand: "right" },
    { tick: 0, label: "B06", hand: "right" },
    { tick: 0, label: "A01", hand: "left" },
  ] }));
  await expect(rows(page)).toHaveCount(2);
  const right = rows(page).nth(0);
  const left = rows(page).nth(1);
  await expect(right.locator(".beat-score-hand")).toHaveText("右手");
  await expect(left.locator(".beat-score-hand")).toHaveText("左手");
  await expect(right.locator(".beat-score-cell").first()).toHaveClass(/now/);
  await expect(left.locator(".beat-score-cell").first()).toHaveClass(/now/);
  await expect(page.locator(".is-beats .beat-score-cell").first()).toHaveClass(/now/);
  await expect(right.locator(".beat-score-note")).toHaveCount(1);
  await expect(right.locator(".beat-score-chord-note")).toHaveCount(2);
  await expect(right.locator(".beat-score-chord-note").nth(0)).toHaveText("B05");
  await expect(right.locator(".beat-score-chord-note").nth(1)).toHaveText("B06");
  await expect(right.locator(".beat-score-cell").first()).toHaveAttribute("aria-label", /B05＋B06（同時）/);
  await expect(left.locator(".beat-score-cell").first()).toContainText("A01");
  await page.screenshot({ path: info.outputPath("hands.png") });
});

test("同格以 tick 區分同時與依序", async ({ page }, info) => {
  await mount(page, projectScore({ tick: 0, division: 4, targets: [
    { tick: 0, label: "A01" }, { tick: 0, label: "B01" },
    { tick: 240, label: "A02" }, { tick: 255, label: "B02" },
  ] }));
  const chord = cells(page).nth(0);
  const order = cells(page).nth(1);
  await expect(chord.locator(".beat-score-note")).toHaveCount(1);
  await expect(chord.locator(".beat-score-chord-note")).toHaveCount(2);
  await expect(chord.locator(".beat-score-chord-note").nth(0)).toHaveText("A01");
  await expect(chord.locator(".beat-score-chord-note").nth(1)).toHaveText("B01");
  await expect(chord).toHaveAttribute("aria-label", /同時/);
  await expect(order.locator(".beat-score-note")).toHaveCount(2);
  await expect(order.locator(".beat-score-order")).toHaveCount(2);
  await expect(order).toHaveAttribute("aria-label", /依序/);
  await expect(order).not.toContainText("＋");
  await page.screenshot({ path: info.outputPath("order.png") });
});

test("超量剩餘數不覆蓋音符", async ({ page }, info) => {
  await mount(page, projectScore({ tick: 0, division: 4, targets: [
    { tick: 0, label: "A01" }, { tick: 0, label: "B01" }, { tick: 0, label: "C01" },
  ] }));
  const cell = cells(page).first();
  const more = cell.locator(".beat-score-more");
  await expect(more).toHaveText("+1");
  const boxes = await cell.evaluate((element) => {
    const box = (node) => {
      const rect = node.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
    };
    return {
      more: box(element.querySelector(".beat-score-more")),
      notes: [...element.querySelectorAll(".beat-score-note")].map(box),
    };
  });
  for (const note of boxes.notes) {
    const overlap = boxes.more.left < note.right && boxes.more.right > note.left
      && boxes.more.top < note.bottom && boxes.more.bottom > note.top;
    expect(overlap).toBe(false);
  }
  await expect(more).toBeVisible();
  await page.screenshot({ path: info.outputPath("overflow.png") });
});

test("說明列出當前半小節全部目標與時間，開啟後不隨播放換格", async ({ page }, info) => {
  const first = projectScore({ tick: 0, division: 4, targets: [
    { tick: 0, label: "A01" },
    { tick: 8, label: "B01" },
  ] });
  const next = projectScore({ tick: 1920, division: 4, targets: [{ tick: 1920, label: "B02" }] });
  await mount(page, first);
  await page.locator(".beat-score-details summary").click();
  const details = page.locator(".beat-score-details");
  await expect(details).toContainText("A01");
  await expect(details).toContainText("B01");
  await expect(details).toContainText("前半");
  await expect(details).toContainText("1/2 依序");
  await page.screenshot({ path: info.outputPath("details-frozen.png") });

  await page.evaluate((score) => window.beatScoreRender(score), next);
  await expect(page.locator(".beat-score-table")).toContainText("B02");
  await expect(details).toContainText("A01");
  await expect(details).not.toContainText("B02");
  await expect(details).toContainText("前半");

  await page.locator(".beat-score-details summary").click();
  await page.locator(".beat-score-details summary").click();
  await expect(details).toContainText("B02");
  await expect(details).toContainText("後半");
});

test("內建手別鼓譜不插入說明列，自訂或超量才顯示且可觸控", async ({ page }) => {
  await mount(page, projectScore({ tick: 0, division: 2, targets: [
    { tick: 0, label: "05", hand: "right" },
    { tick: 0, label: "01", hand: "left" },
  ] }));
  await expect(page.locator(".beat-score-details")).toHaveCount(0);

  await page.evaluate((score) => window.beatScoreRender(score), projectScore({ tick: 0, division: 4,
    targets: [{ tick: 0, label: "A01" }] }));
  const details = page.locator(".beat-score-details");
  await expect(details).toHaveCount(1);
  const box = await details.locator("summary").boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  await details.locator("summary").click();
  await expect(details).toContainText("A01");

  // 有手別但超量時仍需查看全部目標。
  await page.evaluate((score) => window.beatScoreRender(score), projectScore({ tick: 0, division: 4, targets: [
    { tick: 0, label: "B05", hand: "right" },
    { tick: 0, label: "B06", hand: "right" },
    { tick: 0, label: "B07", hand: "right" },
  ] }));
  await expect(details).toHaveCount(1);
});

test("英文拍點列以 Beat 顯示且不換行", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("mpc-language", "en"));
  await mount(page, projectScore({ tick: 0, division: 4, targets: [] }));
  const hand = page.locator(".is-beats .beat-score-hand");
  await expect(hand).toHaveText("Beat");
  const box = await hand.boundingBox();
  expect(box.height).toBeLessThan(24);
  expect(await hand.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath("english-hand.png") });
});

test("說明列表依 tick 對照標示同組多次敲擊", async ({ page }) => {
  const targets = Array.from({ length: 5 }, (_, index) => ({ tick: index * 8, label: `A0${index + 1}` }));
  await mount(page, projectScore({ tick: 0, division: 4, targets }));
  await page.locator(".beat-score-details summary").click();
  const details = page.locator(".beat-score-details");
  for (let order = 1; order <= 5; order++) await expect(details).toContainText(`${order}/5 依序`);
  await expect(details).toContainText("另有 3 個");
  await expect(details.locator("li")).toHaveCount(5);
});

test("無手別顯示中性位置列，混用時另立一列", async ({ page }) => {
  await mount(page, projectScore({ tick: 0, division: 4, targets: [{ tick: 0, label: "A01" }] }));
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).locator(".beat-score-hand")).toHaveText("位置");
  await expect(page.locator(".beat-score")).not.toContainText("右手");

  await page.evaluate((score) => window.beatScoreRender(score), projectScore({ tick: 0, division: 4, targets: [
    { tick: 0, label: "A01" },
    { tick: 0, label: "B05", hand: "right" },
  ] }));
  await expect(rows(page)).toHaveCount(3);
  await expect(rows(page).nth(0).locator(".beat-score-hand")).toHaveText("右手");
  await expect(rows(page).nth(1).locator(".beat-score-hand")).toHaveText("左手");
  await expect(rows(page).nth(2).locator(".beat-score-hand")).toHaveText("位置");
  await expect(rows(page).nth(2)).toContainText("A01");
  await expect(rows(page).nth(0)).not.toContainText("A01");
});
