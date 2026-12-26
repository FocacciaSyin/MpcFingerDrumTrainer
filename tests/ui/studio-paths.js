import { expect, test } from "@playwright/test";
import { firstStepsLessons, rhythmLessons, seqBasicsLessons, tutorialLessons } from "../../wwwroot/course-plan.js";

// 每列是一個步驟；斜線前的操作不可提前通過。
export const paths = {
  "mpc-controls": ["up / down", "play / stop", "pad1 / encoder", "pad2"],
  "mpc-sound": ["pad1 / sample", "up / pad1 up", "pad1 pad1 / pad2"],
  "mpc-beat": ["pad1 / sample pad1", "pad1 pad2 / pad1 pad1", "pad1 pad1 / pad2 pad1 pad2 pad1 pad2 pad1 pad2"],
  "rhythm-beat": ["play", "pad1 / play pad1", "sample pad1"],
  "rhythm-bpm": ["play", "play 60 partial 120", "turn / seq bpm"],
  "rhythm-bars": ["play partial 2", "4 play", "seq k1"],
  "seq-events": ["pad1 / sample pad1", "seq pad1", "play", "stop"],
  "seq-loop": ["sample pad1 pad2", "seq pad1 / pad9 less", "play / record play", "kick1 kick3 snare2 / snare4", "stop play"],
  "tutorial-02": ["pad1 / pad2", "select", "minus / plus", "encoder", "plus", "encoder", "select", "pad2", "play"],
  "tutorial-03": ["pad1 / seq", "pad2 / pad1", "play", "pad2", "pad1", "stop edit pad4 play"],
  "tutorial-04": ["pad1 / pad9", "record", "pad1 / play ready pad1 / replay pad2", "stop", "play"],
};
const coords = {
  up:[.15,.2,-12], down:[.15,.2,12], sample:[.11,.33], seq:[.2,.33], select:[.8,.45],
  pad1:[.32,.76], pad2:[.44,.76], pad4:[.68,.76], pad9:[.32,.55], encoder:[.85,.56],
  plus:[.9,.65], minus:[.8,.65], play:[.9,.78], stop:[.8,.78], record:[.9,.72],
  k1:[.31,.35,-8], less:[.31,.35,8], bpm:[.41,.11], turn:[.85,.56,-8],
};
const lessons = [...firstStepsLessons, ...rhythmLessons, ...seqBasicsLessons, ...tutorialLessons];
const following = {"mpc-controls":"mpc-sound","mpc-sound":"mpc-beat","mpc-beat":"midi-setup",
  "rhythm-beat":"rhythm-bpm","rhythm-bpm":"rhythm-bars","rhythm-bars":"seq-events","seq-events":"seq-loop","seq-loop":"seq-fill"};
export const basics=firstStepsLessons.map(l=>l.id);
export const rhythm=[...rhythmLessons,...seqBasicsLessons].map(l=>l.id).filter(id=>paths[id]);
export async function playRoute(page,info,route,width,lang) {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const frame = page.locator(".studio-frame");
  const cue = page.locator(".learn-press");
  const next = page.locator(".learn-step-nav .primary").first();
  const saved = () => page.evaluate(()=>JSON.parse(localStorage.getItem("mpc-learn-v1")));
  const nav=page.locator(".learn-step-nav");
  const lcd=page.locator('[data-view="rhythm"],[data-view="sequence"]');
  async function visible() {
    for(const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled)).toBe(false);
  }
  await expect(frame).toHaveAttribute("data-front","true",{timeout:12000});
  const originalFrame=await frame.elementHandle();
  for (const lesson of route) {
    const steps=paths[lesson];
    expect(steps).toHaveLength(lessons.find(item=>item.id===lesson).steps.length);
    await test.step(lesson,async()=>runSteps(lesson,steps));
  }
  expect(errors).toEqual([]);
  async function runSteps(lesson,steps) {
  for (const [index, path] of steps.entries()) {
    await test.step(`${index+1}: ${path}`, async () => {
      if(width) {await visible();await expect(next).toBeDisabled();}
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
        } else if (/^(kick|snare)/.test(action)) {
          const box=await frame.boundingBox();
          const [x,y]=coords[action.startsWith("kick")?"pad1":"pad2"];
          const hits=["kick1","kick3","snare2","snare4"].indexOf(action)+1;
          // 第三拍後再等第二拍，確保已跨輪重播。
          await page.waitForFunction(beat=>document.querySelector('[data-view="sequence"]')?.textContent.includes(`1:${beat} ·`),
            action.at(-1),{timeout:7000});
          await page.touchscreen.tap(box.x+box.width*x,box.y+box.height*y);
          await expect(lcd).toContainText(`${hits} Hits`);
        } else if (["ready","replay"].includes(action)) {
          await page.waitForTimeout(action==="ready"?400:3400);
        } else if (!coords[action]) {
          await page.locator(".rhythm-console").getByRole("button",{name:action,exact:true}).click();
        } else {
          if(!width) await frame.scrollIntoViewIfNeeded();
          const box = await frame.boundingBox();
          const [x,y,dy] = coords[action];
          if(width && !dy && action!=="bpm") {
            await page.touchscreen.tap(box.x+box.width*x,box.y+box.height*y);
            if(action==="sample" && lesson.startsWith("seq")) await expect(page.locator('[data-view="trim"]')).toContainText("Trim");
            if(index===0 && lesson.startsWith("seq") && action.startsWith("pad") && (lesson==="seq-loop" || await next.isEnabled()))
              await expect(page.locator('[data-view="trim"]')).toContainText(`A0${action.at(-1)}`);
            if(action==="seq") await expect(lcd).toBeVisible();
            if(action==="record") await expect(lcd).toContainText("REC READY");
            if(action==="stop" && lesson.startsWith("seq")) await expect(lcd).toContainText("STOP");
            if(lesson.startsWith("mpc-") && action.startsWith("pad")) {
              const trim=page.locator('[data-view="trim"]');
              await expect(trim).toContainText(action==="pad1"?"A01 Demo Kick":"A02 Demo Snare");
              await expect(trim.locator(".learn-waveform g")).toBeVisible();
            }
            if(action==="play" && lesson==="rhythm-beat") {
              await expect(page.locator(".rhythm-grid [aria-current=true]")).toBeVisible();
              await expect(page.locator('[data-view="trim"]')).toContainText("Trim");
            } else if(action==="play" && lesson.startsWith("rhythm")) await expect(lcd).toContainText("▶");
            if(action==="pad1" && lesson==="rhythm-beat" && index===2)
              await expect(page.locator('[data-view="trim"]')).toContainText("A01");
            continue;
          }
          if (action==="bpm") {
            const session=await page.context().newCDPSession(page);
            const point=(id,x,y)=>({id,x:Math.round(box.x+box.width*x),y:Math.round(box.y+box.height*y)});
            const b1=point(0,x,y),encoder=point(1,.85,.56);
            const send=(type,...touchPoints)=>session.send("Input.dispatchTouchEvent",{type,touchPoints});
            await expect(next).toBeDisabled();
            await send("touchStart",b1);
            await expect(page.locator(".lcd-bpm")).toContainText("120.00");
            await send("touchStart",b1,encoder);
            encoder.y+=8;
            await send("touchMove",b1,encoder);
            await expect(page.locator(".lcd-bpm")).toContainText("119.00");
            await page.screenshot({path:info.outputPath("two-fingers.png")});
            await send("touchEnd",encoder);
            await send("touchEnd",b1);
            await expect(page.locator(".lcd-bpm")).toHaveCount(0);
            await expect(page.locator(".rhythm-info")).toContainText("119 BPM");
            continue;
          }
          if(width && dy) {
            const session=await page.context().newCDPSession(page);
            const point={x:Math.round(box.x+box.width*x),y:Math.round(box.y+box.height*y)};
            await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[point]});
            await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{...point,y:point.y+dy}]});
            await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
            await session.detach();
            continue;
          }
          await page.mouse.move(box.x+box.width*x,box.y+box.height*y);
          await page.mouse.down();
          if (dy) await page.mouse.move(box.x+box.width*x,box.y+box.height*y+dy);
          await page.mouse.up();
        }
      }
      if(width) {
        await expect(next).toBeEnabled({timeout:18000});
        await visible();
        await page.screenshot({path:info.outputPath(lesson,`step-${index+1}.png`)});
      } else await expect(cue).toContainText("步驟完成",{timeout:15000});
      await next.click();
      const state = await saved();
      expect(state.lesson).toBe(lesson);
      if (index===steps.length-1) expect(state.done).toContain(lesson);
      else if (lesson!=="tutorial-03") expect(state.step).toBe(index+1);
      if (route.length===1 && lesson==="mpc-controls" && index===0) {
        await page.reload();
        await expect(frame).toHaveAttribute("data-front","true",{timeout:12000});
        expect(await saved()).toEqual(state);
      }
    });
  }
  if(width) {
    const chapter=nav.locator(".primary").last();
    await expect(chapter).toBeEnabled();
    await chapter.tap();
    await expect.poll(async()=> (await saved()).lesson).toBe(following[lesson]);
    await visible();
    if(route.length>1) {
      expect(await originalFrame.evaluate(el=>el===document.querySelector(".studio-frame"))).toBe(true);
      await expect(page.locator(".learn-cue .eyebrow")).toContainText(/\b1\s*\/\s*\d+/);
    }
    await page.screenshot({path:info.outputPath(lesson,"next.png")});
  }
  }
}
