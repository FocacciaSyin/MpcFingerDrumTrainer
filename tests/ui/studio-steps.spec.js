import { expect, test } from "@playwright/test";
import { firstStepsLessons, rhythmLessons, seqBasicsLessons, tutorialLessons } from "../../wwwroot/course-plan.js";

// 每列是一個步驟；斜線前的操作不可提前通過。
const paths = {
  "mpc-controls": ["up / down", "play / stop", "pad1 / encoder", "pad2"],
  "mpc-sound": ["pad1 / sample", "up / pad1 up", "pad1 pad1 / pad2"],
  "mpc-beat": ["pad1 / sample pad1", "pad1 pad2 / pad1 pad1", "pad1 pad1 / pad2 pad1 pad2 pad1 pad2 pad1 pad2"],
  "rhythm-beat": ["play", "pad1 / play pad1", "sample pad1"],
  "rhythm-bpm": ["play", "play 60 partial 120", "turn / seq bpm"],
  "rhythm-bars": ["play partial 2", "4 play", "seq k1"],
  "seq-events": ["pad1 / sample pad1", "seq pad1", "play", "stop"],
  "seq-loop": ["sample pad1 pad2", "seq pad1 / pad9 less", "play / record play", "pad1 replay pad2 nextBeat pad2", "stop play"],
  "tutorial-02": ["pad1 / pad2", "select", "minus / plus", "encoder", "plus", "encoder", "select", "pad2", "play"],
  "tutorial-03": ["pad1 / seq", "pad2 / pad1", "play", "pad2", "pad1", "stop edit pad4 play"],
  "tutorial-04": ["pad1 / pad9", "record", "pad1 / play ready pad1", "stop", "play"],
};
const coords = {
  up:[.15,.2,-12], down:[.15,.2,12], sample:[.11,.33], seq:[.2,.33], select:[.8,.45],
  pad1:[.32,.76], pad2:[.44,.76], pad4:[.68,.76], pad9:[.32,.55], encoder:[.85,.56],
  plus:[.9,.65], minus:[.8,.65], play:[.9,.78], stop:[.8,.78], record:[.9,.72],
  k1:[.31,.35,-8], less:[.31,.35,8], bpm:[.41,.11], turn:[.85,.56,-8],
};
const lessons = [...firstStepsLessons, ...rhythmLessons, ...seqBasicsLessons, ...tutorialLessons];
for (const [lesson, steps] of Object.entries(paths)) test(`逐步判定 ${lesson}`, async ({ page }) => {
  test.setTimeout(60000);
  expect(steps).toHaveLength(lessons.find(item=>item.id===lesson).steps.length);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(id => {
    if (localStorage.getItem("mpc-learn-v1")) return;
    localStorage.setItem("mpc-learn-panel","3D");
    localStorage.setItem("mpc-learn-v1",JSON.stringify({lesson:id,step:0}));
  },lesson);
  await page.goto("/learn.html");
  const frame = page.locator(".studio-frame");
  const cue = page.locator(".learn-press");
  const next = page.locator(".learn-step-nav .primary").first();
  const saved = () => page.evaluate(()=>JSON.parse(localStorage.getItem("mpc-learn-v1")));
  await expect(frame).toHaveAttribute("data-front","true",{timeout:12000});
  for (const [index, path] of steps.entries()) {
    await test.step(`${index+1}: ${path}`, async () => {
      await expect(cue).not.toContainText("步驟完成");
      for (const action of path.split(" ")) {
        if (action === "/") {
          await expect(cue).not.toContainText("步驟完成");
          await expect(next).toBeDisabled();
        } else if (action === "partial") {
          await expect(cue).toContainText("1/2",{timeout:8000});
        } else if (action === "edit") {
          const editor = page.locator("#sequence-practice");
          await editor.getByRole("combobox").selectOption("4");
          await editor.getByRole("button",{name:"大鼓 4&",exact:true}).click();
        } else if (["ready","replay","nextBeat"].includes(action)) {
          // 80 BPM 下等待錄音啟動、下一輪重播或下一個量化拍。
          await page.waitForTimeout({ready:400,replay:3400,nextBeat:800}[action]);
        } else if (!coords[action]) {
          await page.locator(".rhythm-console").getByRole("button",{name:action,exact:true}).click();
        } else {
          await frame.scrollIntoViewIfNeeded();
          const box = await frame.boundingBox();
          const [x,y,dy] = coords[action];
          await page.mouse.move(box.x+box.width*x,box.y+box.height*y);
          await page.mouse.down();
          if (dy) await page.mouse.move(box.x+box.width*x,box.y+box.height*y+dy);
          if (action==="bpm") {
            await expect(page.locator(".lcd-bpm")).toBeVisible();
            await frame.evaluate(({contentWindow:w})=>w.document.querySelector("canvas").dispatchEvent(
              new w.WheelEvent("wheel",{clientX:w.innerWidth*.85,clientY:w.innerHeight*.56,deltaY:80})));
            await expect(page.locator(".rhythm-info")).toContainText("119 BPM");
          }
          await page.mouse.up();
        }
      }
      await expect(cue).toContainText("步驟完成",{timeout:15000});
      await next.click();
      const state = await saved();
      expect(state.lesson).toBe(lesson);
      if (index===steps.length-1) expect(state.done).toContain(lesson);
      else if (lesson!=="tutorial-03") expect(state.step).toBe(index+1);
      if (lesson==="mpc-controls" && index===0) {
        await page.reload();
        await expect(frame).toHaveAttribute("data-front","true",{timeout:12000});
        expect(await saved()).toEqual(state);
      }
    });
  }
  expect(errors).toEqual([]);
});
