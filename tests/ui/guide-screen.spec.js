import { expect, test } from "@playwright/test";
import { basics, rhythm, playRoute } from "./studio-paths.js";

async function watchLayout(page) {
  await page.addInitScript(()=>{
    window.layout=[];
    window.captureLayout=()=>{
      const {lesson,step=0}=JSON.parse(localStorage.getItem("mpc-learn-v1"));
      const issues=[];
      const root=document.documentElement;
      if(root.scrollWidth>innerWidth+1) issues.push("page-x");
      if(scrollX || scrollY || window.scrolled) issues.push("scroll");
      for(const selector of [".learn-cue",".studio-frame",".learn-step-nav",".learn-press",".learn-step-nav .primary"]) {
        const el=document.querySelector(selector);
        if(!el) {issues.push(selector);continue;}
        const r=el.getBoundingClientRect();
        if(r.left<-.5 || r.right>innerWidth+.5 || el.scrollWidth>el.clientWidth+1) issues.push(selector+"-x");
        if(r.top<-.5 || r.bottom>innerHeight+.5 || el.scrollHeight>el.clientHeight+1) issues.push(selector+"-y");
      }
      const lcd=document.querySelector(".learn-sim-screen[data-view],.rhythm-lcd[data-view],.learn-reference-screen[data-view]");
      const number=Number(document.querySelector(".learn-cue .eyebrow")?.textContent.match(/(\d+)\s*\//)?.[1]);
      window.layout.push({lesson,step:number || step,lcd:lcd?.dataset.view,issues});
    };
    document.addEventListener("click",e=>{
      if (e.target.closest(".learn-step-nav .primary")) window.captureLayout();
    },true);
  });
}

async function checkLayout(page,frame) {
  expect(await frame.evaluate(el=>el===document.querySelector(".studio-frame"))).toBe(true);
  const rows=await page.evaluate(()=>window.layout);
  console.log(JSON.stringify(rows.map(r=>[r.lesson,r.step,r.lcd])));
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.filter(r=>r.issues.length)).toEqual([]);
  expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
}

async function openGuide(page, width, height, lang, lesson, step) {
  test.setTimeout(90000);
  await page.setViewportSize({width,height});
  await page.addInitScript(({lang,lesson,step}) => {
    localStorage.setItem("mpc-language",lang);
    localStorage.setItem("mpc-learn-panel","3D");
    localStorage.setItem("mpc-learn-v1",JSON.stringify({lesson,step}));
    window.scrolled = false;
    window.addEventListener("scroll",()=>{ if (scrollY || scrollX) window.scrolled = true; });
  },{lang,lesson,step});
  await page.goto("/learn.html");
  const frame = page.locator(".studio-frame");
  const nav = page.locator(".learn-step-nav");
  const next = nav.locator(".primary").first();
  const session = await page.context().newCDPSession(page);
  const state = () => page.evaluate(()=>JSON.parse(localStorage.getItem("mpc-learn-v1")));
  async function touch(x,y,dy=0) {
    await expect(frame).toHaveAttribute("data-front","true",{timeout:15000});
    const box = await frame.boundingBox();
    const left = Math.round(box.x+x*box.width), top = Math.round(box.y+y*box.height);
    if (!dy) return page.touchscreen.tap(left,top);
    await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:left,y:top}]});
    await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:left,y:top+dy}]});
    await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  }
  return {frame,nav,next,state,touch};
}

async function copyToPad(page,frame,next,info,width,xPad=.44,yPad=.76) {
  const session = await page.context().newCDPSession(page);
  const box = await frame.boundingBox();
  const points = [[.11,.45],[.11,.78],[xPad,yPad]].map(([x,y],id)=>({
    id, x:Math.round(box.x+box.width*x), y:Math.round(box.y+box.height*y)
  }));
  const fingers = (type,count) => session.send("Input.dispatchTouchEvent",{type,touchPoints:type === "touchEnd" ? [points[count]] : points.slice(0,count)});
  for (const n of [1,2,3]) await fingers("touchStart",n);
  await fingers("touchEnd",2);
  await expect(next).toBeDisabled();
  await page.screenshot({path:info.outputPath(`copy-${width}.png`)});
  await fingers("touchEnd",1);
  await expect(next).toBeDisabled();
  await fingers("touchEnd",0);
}

for (const [width,height,lang] of [[412,680,"zh"],[375,667,"en"],[1366,768,"zh"]]) {
  test(`Blood 連續入門02 → 03 → 04 → 05 ${width} ${lang}`, async ({page},info) => {
    await monitorSound(page);
    await runRoute(page,info,official());
  });
  function official() {
    return [["tutorial-02",replaceSound],["tutorial-03",switchSequence],
      ["tutorial-04",recordBeat],["tutorial-05",projectMenu]];
  }
  async function monitorSound(page) {
    await page.addInitScript(()=>{
      window.drums=[];
      window.rates=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args) {
        if (this.context instanceof AudioContext) window.rates.push(this.playbackRate.value);
        if (this.context instanceof AudioContext && [.19,.13].includes(args[2])) window.drums.push(args[2]);
        return start.apply(this,args);
      };
    });
  }

  async function runRoute(page,info,route,guide) {
    if(!guide) {
      guide=await openGuide(page,width,height,lang,route[0][0],0);
      test.setTimeout(90000*route.length);
    }
    const frame=await guide.frame.elementHandle();
    for (const [lesson,run] of route) {
      await test.step(lesson,async()=>{
        expect((await guide.state()).lesson).toBe(lesson);
        await expect(page.locator(".learn-cue .eyebrow")).toContainText(/\b1\s*\/\s*\d+/);
        await run(page,{outputPath:(...parts)=>info.outputPath(lesson,...parts)},guide);
        expect(await frame.evaluate(el=>el===document.querySelector(".studio-frame"))).toBe(true);
      });
    }
  }

  async function recordBeat(page,info,{frame,nav,next,state,touch}) {
    const lcd=page.locator('[data-view="sequence"]');
    const mode=value=>expect(lcd.locator(`[data-transport="${value}"]`)).toHaveCount(1);
    const hits=n=>expect(page.locator(".learn-sim-status")).toHaveAttribute("data-recorded-hits",String(n));
    const shot=name=>page.screenshot({path:info.outputPath("04",`${name}-${width}.png`)});
    async function check(step) {
      await expect.poll(async()=> (await state()).step ?? 0).toBe(step);
      await expect(next).toBeDisabled();
      await expect(page.locator(".learn-sequence-progress input")).not.toBeChecked();
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    }
    await touch(.32,.76);
    await check(0);
    await touch(.32,.55);
    await expect(lcd).toContainText("Seq A09");
    await expect(lcd).toContainText("1 Bar");
    await expect(lcd).toContainText("Q 1/4");
    await mode("stop");
    await hits(0);
    await next.tap();
    await check(1);
    await touch(.9,.72);
    await mode("armed");
    await shot("armed");
    await next.tap();
    await check(2);
    await touch(.32,.76);
    await hits(0);
    await expect(next).toBeDisabled();
    await touch(.9,.78);
    await mode("record");
    await lcd.locator('[data-beat="2"]').waitFor({state:"attached",timeout:8000});
    await touch(.32,.76);
    await hits(1);
    await expect(next).toBeDisabled();
    await page.evaluate(()=>{window.drums=[];});
    await expect.poll(()=>page.evaluate(()=>window.drums.includes(.19)),{timeout:8000}).toBe(true);
    await touch(.44,.76);
    await hits(2);
    await shot("overdub");
    await next.tap();
    await check(3);
    await touch(.8,.78);
    await mode("stop");
    await hits(2);
    await next.tap();
    await check(4);
    await page.evaluate(()=>{window.drums=[];});
    await touch(.9,.78);
    await mode("play");
    await expect(next).toBeDisabled();
    await expect(next).toBeEnabled({timeout:8000});
    await expect(lcd).toContainText("Seq A09");
    expect(await page.evaluate(()=>window.drums)).toEqual(expect.arrayContaining([.19,.13]));
    await hits(2);
    await shot("replay");
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("tutorial-04");
    await expect(nav).toBeInViewport({ratio:1});
    await shot("done");
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("tutorial-05");
    await expect(nav).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
  }

  async function switchSequence(page,info,{frame,nav,next,state,touch}) {
    const lcd=page.locator('[data-view="sequence"]');
    const pad=n=>touch(n===1?.32:.44,.76);
    const shot=name=>page.screenshot({path:info.outputPath("03",`${name}-${width}.png`)});
    async function check(key) {
      await expect(next).toBeDisabled();
      if (key) await expect.poll(async()=> (await state()).step).toBe(key);
      await expect(page.locator(".learn-sequence-progress input")).not.toBeChecked();
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    }
    await check();
    await pad(1);
    await expect(next).toBeDisabled();
    await touch(.2,.33);
    await expect(lcd).toContainText("Seq A01");
    await expect(lcd.locator('[data-transport="stop"]')).toHaveCount(1);
    await next.tap();
    await check("selectMain");
    await pad(2);
    await expect(lcd).toContainText("Seq A02");
    await expect(next).toBeDisabled();
    await pad(1);
    await expect(lcd).toContainText("Seq A01");
    await shot("selected");
    await next.tap();
    await check("playMain");
    await touch(.9,.78);
    await expect(lcd.locator('[data-transport="play"]')).toHaveCount(1);
    await next.tap();
    for (const [key,target] of [["switchFill",2],["switchMain",1]]) {
      await check(key);
      await lcd.locator('[data-beat="2"]').waitFor({state:"attached",timeout:8000});
      await pad(target);
      await expect(page.locator(`#pad-${target}`)).toHaveAttribute("data-sequence-light","queued");
      await expect(lcd).toContainText(`Seq A0${3-target}`);
      await expect(next).toBeDisabled();
      await expect(lcd).toContainText(`Seq A0${target}`);
      await expect(page.locator(`#pad-${target}`)).toHaveAttribute("data-sequence-light","active");
      await shot(`playing${target}`);
      await next.tap();
    }
    await check("playEdit");
    await touch(.8,.78);
    await expect(lcd.locator('[data-transport="stop"]')).toHaveCount(1);
    const editor=page.locator("#sequence-practice");
    await expect(editor).toBeInViewport({ratio:1});
    const cell=editor.locator("tbody tr").first().getByRole("button").last();
    await expect(cell).toHaveAttribute("aria-pressed","false");
    await cell.tap();
    await expect(cell).toHaveAttribute("aria-pressed","true");
    await expect(next).toBeDisabled();
    await pad(2);
    await expect(lcd).toContainText("Seq A02");
    await touch(.9,.78);
    await expect(next).toBeEnabled({timeout:8000});
    await shot("edit");
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("tutorial-03");
    await expect(nav).toBeInViewport({ratio:1});
    await shot("done");
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("tutorial-04");
    await expect(nav).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
  }

  async function replaceSound(page,info,{frame,nav,next,state,touch}) {
    const lcd=page.locator(".learn-sim-screen");
    const row=lcd.locator("[data-selected=true]");
    const wave=lcd.locator(".learn-waveform g path").first();
    const encoder=dy=>touch(.85,.56,dy);
    const shot=name=>page.screenshot({path:info.outputPath(`${name}-${width}.png`)});
    async function check(step) {
      await expect.poll(async()=> (await state()).step ?? 0).toBe(step);
      await expect(next).toBeDisabled();
      await expect(page.locator(".learn-support input")).not.toBeChecked();
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    }
    await check(0);
    await touch(.44,.76);
    await expect(lcd).toContainText("A02 Demo Snare");
    const before=await wave.getAttribute("transform");
    await next.tap();
    await check(1);
    await touch(.8,.45);
    await expect(lcd).toContainText("Internal");
    await expect(row).toHaveText("Kicks");
    await next.tap();
    await check(2);
    await encoder(-8);
    await expect(row).toHaveText("Snares");
    await expect(next).toBeEnabled();
    await encoder(-8);
    await expect(row).toHaveText("Hi-hats");
    await expect(next).toBeDisabled();
    await expect(page.locator(".learn-press")).not.toContainText(/步驟完成|Step complete/i);
    await encoder(8);
    await expect(row).toHaveText("Snares");
    await shot("folder");
    await next.tap();
    await check(3);
    await encoder();
    await expect(row).toHaveText("Low Snare");
    await next.tap();
    await check(4);
    await encoder();
    await expect(row).toHaveAttribute("data-loaded","false");
    await touch(.59,.11);
    await encoder(-8);
    await expect(row).toHaveText("Bright Snare");
    await expect(next).toBeDisabled();
    await touch(.59,.11);
    await encoder(8);
    await encoder(-8);
    await expect(row).toHaveText("Bright Snare");
    await expect.poll(()=>page.evaluate(()=>window.rates.at(-1))).toBe(1.5);
    await next.tap();
    await check(5);
    await expect(row).toHaveAttribute("data-loaded","false");
    await encoder();
    await expect(row).toHaveAttribute("data-loaded","true");
    await shot("loaded");
    await next.tap();
    await check(6);
    await touch(.8,.45);
    await expect(lcd).toContainText("A02 Bright Snare");
    await next.tap();
    await check(7);
    await page.evaluate(()=>{window.rates=[];});
    await touch(.44,.76);
    await expect.poll(()=>page.evaluate(()=>window.rates)).toEqual([1.5]);
    await expect(wave).not.toHaveAttribute("transform",before);
    await shot("pad");
    await next.tap();
    await check(8);
    await page.evaluate(()=>{window.rates=[];});
    await touch(.9,.78);
    await expect.poll(()=>page.evaluate(()=>window.rates.filter(rate=>rate===1.5).length),{timeout:9000}).toBeGreaterThanOrEqual(2);
    await touch(.8,.78);
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("tutorial-02");
    await expect(nav).toBeInViewport({ratio:1});
    await shot("done");
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("tutorial-03");
    await expect(nav).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
  }
  test(`Blood 連續入門00 MIDI → 01 ${width} ${lang}`, async ({page},info) => {
    await watchLayout(page);
    await runRoute(page,info,[["midi-setup",midiSetup],["tutorial-01",intro]]);
    const rows=await page.evaluate(()=>window.layout.filter(r=>r.lesson==="midi-setup"));
    expect([...new Set(rows.map(r=>r.step))]).toEqual(Array.from({length:13},(_,i)=>i+1));
    expect(rows.filter(r=>r.issues.length)).toEqual([]);
  });
  async function midiSetup(page,info,{frame,nav,next,state,touch}) {
    const selected=page.locator(".guide-display [data-selected=true]");
    const encoder=dy=>touch(.85,.56,dy);
    async function locked(step) {
      await expect.poll(async()=> (await state()).step ?? 0).toBe(step);
      await expect(next).toBeDisabled();
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
      await page.evaluate(()=>window.captureLayout());
    }
    await touch(.68,.66);
    await locked(0);
    await touch(.11,.45);
    await touch(.68,.66);
    await locked(1);
    await expect(selected).toContainText("External");
    await encoder(-8);
    await expect(selected).toContainText("MIDI In Channel");
    await encoder();
    await locked(1);
    for (const [start,dy,name,value] of [[1,8,"MIDI Port","USB"],[5,-24,"Pad MIDI Out","Always"],[9,-12,"MIDI Sync Out","Midi Clock"]]) {
      await encoder(dy);
      await expect(selected).toContainText(name);
      await locked(start+1);
      await encoder();
      await locked(start+2);
      if (start===5) {
        await encoder(8);
        await expect(selected).toContainText("Never");
        await locked(7);
      }
      await encoder(-8);
      await expect(selected).toContainText(value);
      await locked(start+3);
      await encoder();
      if (start<9) await locked(start+4);
    }
    await expect(next).toBeEnabled();
    await page.screenshot({path:info.outputPath(`midi-${width}.png`)});
    await next.tap();
    await expect.poll(async()=> (await state()).lesson).toBe("tutorial-01");
    await expect(nav).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
  }

  async function intro(page,info,{frame,nav,next,state,touch}) {
    const lcd=page.locator('[data-view="trim"]');
    async function advance(step) {
      await next.tap();
      await expect.poll(async()=> (await state()).step).toBe(step);
      await expect(next).toBeDisabled();
      await expect(page.locator(".learn-support input")).not.toBeChecked();
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    }
    await expect(frame).toHaveAttribute("data-front","false",{timeout:15000});
    await expect(frame).toHaveAttribute("aria-busy","false",{timeout:15000});
    await page.screenshot({path:info.outputPath(`power-${width}.png`)});
    await advance(1);
    await touch(.15,.2,5);
    await expect(next).toBeDisabled();
    await touch(.15,.2,-12);
    await expect(next).toBeEnabled();
    await expect(page.locator("#main-volume")).not.toHaveAttribute("aria-valuenow","35");
    await page.screenshot({path:info.outputPath(`volume-${width}.png`)});
    await advance(2);
    await touch(.9,.78);
    await expect(page.locator("#play")).toHaveAttribute("aria-pressed","true");
    await expect(next).toBeEnabled({timeout:9000});
    await advance(3);
    await touch(.8,.78);
    await expect(page.locator("#play")).toHaveAttribute("aria-pressed","false");
    await advance(4);
    await touch(.11,.33);
    await expect(lcd).toContainText("A01");
    await advance(5);
    const wave=lcd.locator(".learn-waveform g path").first();
    await touch(.32,.76);
    const first=await wave.getAttribute("d");
    await touch(.32,.76);
    await expect(next).toBeDisabled();
    await touch(.44,.76);
    await expect(lcd).toContainText("A02");
    await expect(wave).not.toHaveAttribute("d",first);
    await expect(next).toBeEnabled();
    await page.screenshot({path:info.outputPath(`pad-${width}.png`)});
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("tutorial-01");
    await expect(nav).toBeInViewport({ratio:1});
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("tutorial-02");
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
  }

  async function arrange(page,info,{frame,nav,next,state,touch}) {
    const pad=n=>touch([0,.32,.44,.56][n],.76);
    const b3=()=>touch(.59,.11);
    const shot=name=>page.screenshot({path:info.outputPath(`${name}-${width}.png`)});
    async function check(step) {
      await expect.poll(async()=> (await state()).step ?? 0).toBe(step);
      await expect(next).toBeDisabled();
      await expect(page.locator(".learn-support input")).not.toBeChecked();
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    }
    await pad(2);
    await check(0);
    await copyToPad(page,frame,next,info,width,.56);
    await pad(3);
    await expect(page.locator('[data-view="sequence"]')).toContainText("Seq A03");
    const session=await page.context().newCDPSession(page);
    const box=await frame.boundingBox();
    const [shift,seq]=[[.11,.45],[.2,.33]].map(([x,y],id)=>({id,x:box.x+x*box.width,y:box.y+y*box.height}));
    const send=(type,...touchPoints)=>session.send("Input.dispatchTouchEvent",{type,touchPoints});
    await send("touchStart",shift);
    await send("touchStart",shift,seq);
    await send("touchEnd",seq);
    await send("touchEnd",shift);
    const edit=page.locator('[data-view="step-edit"]');
    await expect(edit).toContainText("Seq A03");
    await b3();
    await expect(next).toBeDisabled();
    await touch(.85,.56,-43);
    const selected=edit.locator("[data-selected=true]");
    await expect(selected).toContainText("002:04:000");
    await expect(selected).toContainText("Pad A02");
    await shot("edit");
    await b3();
    await expect(edit).not.toContainText("002:04:000");
    await next.tap();
    await check(1);
    await touch(.11,.45);
    await touch(.68,.55);
    const song=page.locator('[data-view="song"]');
    await expect(song).toContainText("Insert");
    await next.tap();
    await check(2);
    for (const n of [1,2,3,3,1]) {await pad(n); await b3();}
    await touch(.9,.78);
    await expect(next).toBeDisabled();
    await touch(.85,.56,13);
    await expect(song.locator("[data-selected=true]")).toContainText("Seq A03");
    await touch(.50,.11);
    await touch(.85,.56,8);
    await pad(2);
    await b3();
    await expect(song.locator("g text:first-of-type")).toHaveText(["Seq A01","Seq A02","Seq A02","Seq A03","Seq A01"]);
    await shot("song");
    await touch(.9,.78);
    await expect(song.locator("[data-selected=true]")).toContainText("Seq A01");
    await expect(next).toBeDisabled();
    await expect(next).toBeEnabled({timeout:32000});
    await shot("played");
    await next.tap();
    await check(3);
    const b1=()=>touch(.41,.11), b2=()=>touch(.50,.11);
    await b1();
    await expect(song).toContainText("Export");
    await touch(.8,.78);
    await b1();
    const menu=page.locator('[data-view="export"]');
    await expect(menu).toContainText("Mixdown");
    await shot("export");
    await b2();
    const name=page.locator('[data-view="name"]');
    await expect(name).toContainText("Song");
    await b1();
    await expect(menu).toBeVisible();
    await b2();
    await touch(.85,.56,-8);
    await expect(name).toContainText("Tong");
    await touch(.85,.56);
    await touch(.85,.56,-8);
    await expect(name).toContainText("Tpng");
    await shot("name");
    await b3();
    await expect(page.locator('[data-view="saved"]')).toContainText("Saved as Tpng");
    await shot("saved");
    await expect(song).toBeVisible();
    await expect(next).toBeDisabled();
    await touch(.9,.78);
    await expect(next).toBeDisabled();
    await expect(next).toBeEnabled({timeout:30000});
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("i06");
    await expect(nav).toBeInViewport({ratio:1});
    await shot("done");
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
  }

  async function layer(page,info,{frame,nav,next,state,touch}) {
    const lcd = page.locator('[data-view="sequence"]');
    const transport = mode=>expect(lcd.locator(`[data-transport="${mode}"]`)).toHaveCount(1);
    const a = ()=>touch(.32,.76), b = ()=>touch(.44,.76), rec = ()=>touch(.9,.72);
    async function check(step) {
      await expect.poll(async()=> (await state()).step ?? 0).toBe(step);
      await expect(next).toBeDisabled();
      await expect(page.locator(".learn-support input")).not.toBeChecked();
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    }
    await b();
    await check(0);
    await a();
    await copyToPad(page,frame,next,info,width);
    await expect(next).toBeDisabled();
    await b();
    await expect(lcd).toContainText("Seq A02");
    await next.tap();
    await check(1);
    await rec();
    await transport("armed");
    await touch(.9,.78);
    await transport("record");
    // 按 LCD 前半拍落點錄音，讓下一課可核對實錄的小鼓位置。
    async function hitOnBeat(position,x) {
      const box=await frame.boundingBox();
      await page.waitForFunction(value=>
        document.querySelector('[data-transport="record"]')?.textContent.includes(value),
        position,{timeout:9000});
      await page.touchscreen.tap(box.x+box.width*x,box.y+box.height*.76);
    }
    await hitOnBeat("001 . 02000",.32);
    await expect(next).toBeDisabled();
    await expect(next).toBeEnabled({timeout:9000});
    await next.tap();
    await check(2);
    await transport("record");
    await hitOnBeat("002 . 04000",.44);
    await page.screenshot({path:info.outputPath(`record-${width}.png`)});
    await rec();
    await transport("play");
    await expect(next).toBeDisabled();
    await page.evaluate(()=>{window.played=[];});
    // 停錄後等 B 重播兩種鼓聲，再切回原始 A。
    await expect.poll(()=>page.evaluate(()=>window.played.some(([,d])=>d===.19)
      && window.played.some(([,d])=>d===.13)),{timeout:8000}).toBe(true);
    await a();
    await expect(lcd).toContainText("Seq A01",{timeout:8000});
    await transport("play");
    await page.evaluate(()=>{window.played=[];});
    await expect.poll(()=>page.evaluate(()=>window.played.length),{timeout:8000}).toBeGreaterThanOrEqual(5);
    expect(await page.evaluate(()=>window.played.every(([,duration])=>duration===1))).toBe(true);
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("overdub");
    await expect(nav).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath(`done-${width}.png`)});
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("i06");
    await expect(lcd).toContainText("Seq A01");
    await expect(nav).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
    await page.screenshot({path:info.outputPath(`song-${width}.png`)});
  }

  test(`Blood 連續製作 i03 → i05 → 疊鼓 → i06 ${width} ${lang}`, async ({page},info) => {
    await monitorSong(page);
    await runRoute(page,info,production());
  });
  function production() {
    return [["i03",variation],["i05",slice],["overdub",layer],["i06",arrange]];
  }
  async function monitorSong(page) {
    await page.addInitScript(()=>{
      window.slices=[];
      window.drums=[];
      window.played=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if ([.19,.13].includes(args[2])) window.drums.push(args[2]);
        if (this.context instanceof AudioContext) window.played.push([args[1],args[2]]);
        if (args[2]===1) window.slices.push(args[1]);
        return start.apply(this,args);
      };
    });
  }

  async function slice(page,info,{frame,nav,next,state,touch}) {
    const trim = page.locator('[data-view="trim"]');
    const browser = page.locator('[data-view="browser"]');
    const selected = browser.locator('[data-selected=true]');
    const chop = page.locator('[data-view="chop"]');
    const shot = name=>page.screenshot({path:info.outputPath(`${name}-${width}.png`)});
    async function visible() {
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
      await expect(page.locator(".learn-support input")).not.toBeChecked();
    }
    await touch(.8,.45);
    await expect(browser).toHaveCount(0);
    await visible();
    await touch(.11,.33);
    await expect(trim).toContainText("A01");
    await touch(.44,.55);
    await expect(trim).toContainText("A10");
    await touch(.8,.45);
    await expect(selected).toContainText("Snares");
    await touch(.85,.56,8);
    await expect(selected).toContainText("Phrases");
    await touch(.85,.56);
    await expect(selected).toContainText("Four Colors 120.wav");
    await expect(next).toBeDisabled();
    await touch(.85,.56);
    await expect(selected.locator("text")).toHaveAttribute("fill","#36b2ff");
    await shot("loaded");
    await touch(.8,.45);
    await expect(trim).toContainText("A10Four Colors 120");
    await expect(next).toBeDisabled();
    await touch(.44,.55);
    await next.tap();
    await visible();
    await expect(next).toBeDisabled();
    await touch(.8,.33);
    await expect(chop).toContainText("Chop Type");
    await touch(.69,.35,8);
    await expect(chop).toContainText("Regions 4");
    await shot("regions");
    await touch(.68,.76);
    await expect(next).toBeDisabled();
    for (const n of [1,2,3,4,1,3,2,4]) {
      await expect(next).toBeDisabled();
      await touch([0,.32,.44,.56,.68][n],.76);
      await expect(chop.locator('[data-part="levels"]')).toHaveText(String(n));
      if (n === 3) await shot("slice3");
    }
    await expect(next).toBeEnabled();
    await shot("reordered");
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(2);
    await visible();
    await expect(next).toBeDisabled();
    for (let i=0;i<4;i++) {
      await touch([.32,.44,.56,.68][i],.76);
      await touch(.11,.45);
      await expect(chop).toContainText("Extract");
      await touch(.41,.11);
      await expect(page.locator('[data-view="extract"]')).toContainText(`Pad A0${i+4}`);
      if (!i) await shot("extract");
      await expect(next).toBeDisabled();
    }
    await touch(.8,.33);
    await expect(trim).toContainText("Four Colors");
    await next.tap();
    await visible();
    await touch(.2,.33);
    await touch(.32,.76);
    await touch(.9,.72);
    const seq=page.locator('[data-view="sequence"]');
    await expect(seq.locator('[data-transport="armed"]')).toHaveCount(1);
    const box=await frame.boundingBox();
    await touch(.9,.78);
    for (const [i,x,y] of [[0,.68,.76],[1,.44,.66],[2,.32,.66],[3,.56,.66]]) {
      await page.waitForFunction(text=>document.querySelector('[data-transport="record"]')?.textContent.includes(text),
        `00${i<2?1:2} . 0${i%2?3:1}`,{timeout:6000});
      await page.touchscreen.tap(box.x+box.width*x,box.y+box.height*y);
    }
    await touch(.8,.78);
    await expect(next).toBeDisabled();
    await page.evaluate(()=>{window.slices=[];});
    await touch(.9,.78);
    await expect.poll(()=>page.evaluate(()=>window.slices.slice(0,4)),{timeout:8000}).toEqual([0,2,1,3]);
    await expect(next).toBeEnabled();
    await shot("replay");
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("i05");
    await visible();
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("overdub");
    await shot("next");
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
  }

  async function variation(page,info,{frame,nav,next,state,touch}) {
    const lcd = page.locator('[data-view="sequence"]');
    const popup = lcd.locator('[data-popup="bpm"]');
    await touch(.32,.55);
    await expect(lcd).toHaveCount(0);
    await expect(next).toBeDisabled();
    await expect(page.locator(".learn-support input")).not.toBeChecked();
    await touch(.2,.33);
    await expect(lcd).toContainText("Seq A01");
    await touch(.32,.76);
    await expect(next).toBeDisabled();
    await touch(.32,.55);
    await expect(lcd).toContainText("Seq A09");
    await next.tap();
    await expect(next).toBeDisabled();
    await expect(lcd).toContainText("2 Bars");
    await touch(.31,.35,-8);
    await expect(lcd).toContainText("4 Bars");
    await touch(.85,.56,-8);
    await expect(lcd).toContainText("9000");
    await expect(next).toBeDisabled();
    const session = await page.context().newCDPSession(page);
    const box = await frame.boundingBox();
    const point = (id,x,y)=>({id,x:Math.round(box.x+x*box.width),y:Math.round(box.y+y*box.height)});
    const b1 = point(0,.41,.11), encoder = point(1,.85,.56);
    const send = (type,...touchPoints)=>session.send("Input.dispatchTouchEvent",{type,touchPoints});
    await send("touchStart",b1);
    await expect(popup).toContainText("90.00");
    await send("touchStart",b1,encoder);
    encoder.y -= 8;
    await send("touchMove",b1,encoder);
    await expect(popup).toContainText("91.00");
    await send("touchEnd",encoder);
    await expect(next).toBeDisabled();
    await page.screenshot({path:info.outputPath(`bpm-${width}.png`)});
    await send("touchEnd",b1);
    await expect(popup).toHaveCount(0);
    await expect(lcd).toContainText("9100");
    await expect(next).toBeEnabled();
    await touch(.31,.35,-8);
    await expect(lcd).toContainText("8 Bars");
    await expect(next).toBeDisabled();
    await touch(.31,.35,8);
    await expect(lcd).toContainText("4 Bars");
    await expect(next).toBeEnabled();
    for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath(`bars-${width}.png`)});
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(2);
    const count = lcd.locator("[data-count-in]");
    await expect(count).toHaveText("1234");
    await touch(.68,.76);
    await expect(next).toBeDisabled();
    for (const on of [true,false,true]) {
      await touch(.11,.45);
      await touch(.68,.76);
      await expect(count).toHaveAttribute("fill",on ? "#da164d" : "#808080");
      await expect(next).toBeEnabled({enabled:on});
      for (const text of ["Seq A09","9100","4 Bars"]) await expect(lcd).toContainText(text);
    }
    for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath(`count-${width}.png`)});
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(3);
    await expect(next).toBeDisabled();
    const transport=mode=>expect(lcd.locator(`[data-transport="${mode}"]`)).toHaveCount(1);
    await touch(.9,.72);
    await transport("armed");
    await touch(.44,.76);
    await touch(.9,.78);
    const countdown=page.locator('[data-view="count-in"]');
    await expect(countdown).toHaveText("1");
    await touch(.44,.76);
    await expect(countdown).toHaveText("3");
    await page.screenshot({path:info.outputPath("countdown.png")});
    await transport("record");
    await touch(.32,.76);
    await expect.poll(()=>page.evaluate(()=>window.drums.includes(.19))).toBe(true);
    await page.evaluate(()=>{window.drums=[];});
    for (const text of ["Seq A09","9100","4 Bars","002 .","003 .","004 ."]) await expect(lcd).toContainText(text);
    await expect(next).toBeDisabled();
    await page.screenshot({path:info.outputPath("four.png")});
    await expect(next).toBeEnabled();
    await expect.poll(()=>page.evaluate(()=>window.drums)).toEqual([.19]);
    await touch(.44,.76);
    await touch(.8,.78);
    await transport("stop");
    for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(4);
    await expect(next).toBeDisabled();
    await touch(.32,.55);
    await copyToPad(page,frame,next,info,width,.44,.55);
    await expect(next).toBeEnabled();
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(5);
    await expect(next).toBeDisabled();
    await touch(.44,.55);
    await expect(lcd).toContainText("Seq A10");
    await touch(.9,.72);
    await transport("armed");
    await touch(.9,.78);
    await transport("record");
    await expect(lcd).toContainText("002 .");
    await touch(.44,.76);
    await touch(.8,.78);
    await transport("stop");
    await touch(.32,.55);
    await expect(lcd).toContainText("Seq A09");
    await page.evaluate(()=>{window.drums=[];});
    await touch(.9,.78);
    await transport("play");
    await touch(.44,.55);
    await expect(lcd).toContainText("Seq A09");
    await expect(lcd).toContainText("004 .",{timeout:12000});
    const original=await page.evaluate(()=>window.drums);
    expect(original).toEqual([.19,.13]);
    await expect(lcd).toContainText("Seq A10");
    await expect(next).toBeDisabled();
    await expect.poll(()=>page.evaluate(()=>window.drums),{timeout:7000}).toEqual([...original,...original,.13]);
    await expect(next).toBeEnabled({timeout:12000});
    await page.screenshot({path:info.outputPath("compare.png")});
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("i03");
    for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath("done.png")});
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("i05");
    for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath("next-chapter.png")});
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
  }

  test(`Blood 連續過門 → i01 → i02 Project ${width} ${lang}`, async ({page},info) => {
    await runRoute(page,info,[["seq-fill",fill],["i01",bank],["i02",kit]]);
  });

  async function kit(page,info,{frame,nav,next,state,touch}) {
    const selected = page.locator('[data-view="project"] [data-selected=true]');
    await touch(.68,.45);
    await expect(selected).toHaveCount(0);
    await expect(next).toBeDisabled();
    await expect(page.locator(".learn-support input")).not.toBeChecked();
    await touch(.11,.45);
    await touch(.68,.45);
    await expect(selected).toContainText("Load Project");
    await expect(next).toBeEnabled();
    await touch(.85,.56,-8);
    await expect(selected).toContainText("Save Project");
    await expect(next).toBeDisabled();
    await page.screenshot({path:info.outputPath(`save-${width}.png`)});
    await touch(.85,.56,8);
    await expect(selected).toContainText("Load Project");
    await expect(next).toBeEnabled();
    await page.screenshot({path:info.outputPath(`load-${width}.png`)});
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(1);
    await expect(selected).toContainText("Load Project");
    for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
    await page.screenshot({path:info.outputPath(`kits-entry-${width}.png`)});
    await touch(.85,.56);
    const folder=page.locator('[data-view="projects"] [data-selected=true]');
    await expect(folder).toContainText("Demos");
    await touch(.59,.11);
    await expect(next).toBeDisabled();
    await touch(.85,.56,-8);
    await expect(folder).toContainText("Kits");
    await touch(.85,.56);
    const kit=page.locator('[data-view="kits"]');
    await expect(kit).toContainText("Load Kit");
    await touch(.85,.56);
    await expect(next).toBeDisabled();
    await touch(.59,.11);
    await expect(kit.locator('text[fill="#36b2ff"]')).toContainText("Deep Kit");
    await page.screenshot({path:info.outputPath("loaded.png")});
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(2);
    await page.evaluate(()=>{
      window.kitRates=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.context instanceof AudioContext) window.kitRates.push(Number(this.playbackRate.value.toFixed(2)));
        return start.apply(this,args);
      };
    });
    await touch(.11,.33);
    const trim=page.locator('[data-view="trim"]');
    await touch(.32,.76);
    await expect(trim).toContainText("Deep Kick");
    await touch(.32,.76);
    await expect(next).toBeDisabled();
    await touch(.44,.76);
    await expect(trim).toContainText("Bright Snare");
    await expect.poll(()=>page.evaluate(()=>window.kitRates)).toEqual([.7,.7,1.5]);
    await expect(next).toBeEnabled();
    await page.screenshot({path:info.outputPath("snare.png")});
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(3);
    const encoder=dy=>touch(.85,.56,dy);
    const name=page.locator('[data-view="projectName"]');
    await touch(.11,.45);
    await touch(.68,.45);
    await expect(selected).toContainText("Load Project");
    await encoder(-8);
    await expect(selected).toContainText("Save Project");
    await encoder();
    await expect(name).toContainText("Internal");
    await encoder(-8);
    await expect(name).toContainText("Qroject");
    await touch(.59,.11);
    await expect(next).toBeDisabled();
    await encoder(8);
    await expect(name).toContainText("Project");
    await touch(.41,.11);
    await expect(next).toBeDisabled();
    await encoder();
    await encoder(-8);
    await encoder();
    await encoder(-8);
    await expect(name).toContainText("Qsoject");
    await page.screenshot({path:info.outputPath("name.png")});
    await touch(.41,.11);
    await expect(next).toBeEnabled();
    await next.tap();
    await expect(selected).toContainText("Save Project");
    await encoder(8);
    await encoder();
    await encoder(-8);
    await expect(folder).toContainText("Kits");
    await expect(next).toBeDisabled();
    await encoder(-8);
    await expect(folder).toContainText("User");
    await expect(next).toBeEnabled();
    await encoder(8);
    await expect(next).toBeDisabled();
    await encoder(-8);
    await expect(next).toBeEnabled();
    await page.screenshot({path:info.outputPath("user.png")});
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("i02");
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("i03");
    await page.screenshot({path:info.outputPath("next.png")});
    for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled)).toBe(false);
  }

  async function bank(page,info,{frame,nav,next,state,touch}) {
    const lcd = page.locator('[data-view="trim"]');
    const shot = name => page.screenshot({path:info.outputPath("i01",`${name}-${width}.png`)});
    async function check(step) {
      await expect.poll(async()=> (await state()).step ?? 0).toBe(step);
      await expect(next).toBeDisabled();
      await expect(page.locator(".learn-support input")).not.toBeChecked();
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    }
    await touch(.8,.78);
    await check(0);
    await touch(.9,.78);
    await expect(page.locator('[data-transport="play"] [data-beat="2"]')).toHaveCount(1);
    await shot("play");
    await next.tap();
    await check(1);
    await touch(.8,.78);
    await expect(page.locator('[data-transport="stop"] [data-beat="1"]')).toHaveCount(1);
    await next.tap();
    await check(2);
    await touch(.11,.33);
    await expect(lcd).toContainText("A01Demo Kick");
    await next.tap();
    await check(3);
    await touch(.32,.76);
    const wave = lcd.locator('path[transform^="scale"]').first();
    const kick = await wave.getAttribute("d");
    await shot("bank-a");
    await touch(.2,.45);
    await expect.poll(()=>frame.evaluate(el=>el.contentWindow.mpcPanel.bank)).toBe("B");
    await expect(next).toBeDisabled();
    await touch(.44,.76);
    await expect(next).toBeDisabled();
    await touch(.32,.76);
    await expect(lcd).toContainText("B01Demo Snare");
    await expect(wave).not.toHaveAttribute("d",kick);
    await expect(next).toBeEnabled();
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("i01");
    await expect(nav).toBeInViewport({ratio:1});
    await shot("bank-b");
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("i02");
    await expect(nav).toBeInViewport({ratio:1});
    await expect(lcd).toHaveCount(0);
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
    await shot("next");
  }

  async function fill(page,info,{frame,nav,next,state,touch}) {
    const lcd = page.locator('[data-view="sequence"]');
    const padA = () => touch(.32,.76);
    const padB = () => touch(.44,.76);
    const play = () => touch(.9,.78);
    const stop = () => touch(.8,.78);
    const seq = () => touch(.2,.33);
    async function check(index) {
      await expect.poll(async()=> (await state()).step ?? 0).toBe(index);
      await expect(next).toBeDisabled();
      await expect(page.locator(".learn-support input")).not.toBeChecked();
      for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    }
    await expect(frame).toHaveAttribute("data-front","true",{timeout:15000});
    await check(0);
    await padA();
    await expect(next).toBeDisabled();
    await stop();
    await seq();
    await padA();
    await expect(lcd).toContainText("Seq A01");
    await next.tap();
    await check(1);
    await padB();
    await expect(next).toBeDisabled();
    await copyToPad(page,frame,next,info,width);
    await expect(next).toBeEnabled();
    await next.tap();
    await check(2);
    await padB();
    await expect(lcd).toContainText("Seq A02");
    await touch(.9,.72);
    await expect(lcd.locator("[data-transport=armed]")).toHaveCount(1);
    await play();
    await expect(lcd.locator("[data-transport=record]")).toHaveCount(1);
    await lcd.locator("[data-beat='4']").waitFor({state:"attached"});
    await padA();
    await page.screenshot({path:info.outputPath(`record-${width}.png`)});
    await stop();
    await expect(next).toBeEnabled();
    await next.tap();
    await check(3);
    await seq();
    await padA();
    await play();
    await lcd.locator("[data-beat='2']").waitFor({state:"attached"});
    await padB();
    await expect(lcd).toContainText("Seq A01");
    await expect(next).toBeDisabled();
    await page.screenshot({path:info.outputPath(`queued-${width}.png`)});
    await expect(lcd).toContainText("Seq A02");
    await next.tap();
    await check(4);
    await padA();
    await expect(next).toBeDisabled();
    await expect(lcd).toContainText("Seq A01");
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("seq-fill");
    await expect(nav).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath(`done-${width}.png`)});
    await nav.locator(".primary").last().tap();
    await expect.poll(async()=> (await state()).lesson).toBe("i01");
    await expect(frame).toHaveAttribute("data-front","true");
    await expect(nav).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
    await page.screenshot({path:info.outputPath(`next-${width}.png`)});
  }

  async function projectMenu(page,info,{frame,nav,next,state,touch}) {
    const lcd = page.locator(".learn-sim-screen");
    const selected = lcd.locator('[data-selected="true"]');
    async function check(index) {
      await expect.poll(async()=> (await state()).step ?? 0).toBe(index);
      await expect(next).toBeDisabled();
      await expect(page.locator(".learn-support input")).not.toBeChecked();
      for (const item of [frame,nav,page.locator(".learn-cue")]) await expect(item).toBeInViewport({ratio:1});
    }
    await touch(.68,.45);
    await check(0);
    await expect(lcd).toHaveCount(0);
    await touch(.11,.45);
    await touch(.68,.45);
    await expect(selected).toContainText("Load Project");
    await next.tap();
    await check(1);
    await touch(.85,.56,-14);
    await expect(selected).toContainText("New Project");
    await expect(next).toBeDisabled();
    await touch(.85,.56,8);
    await expect(selected).toContainText("Save Project");
    await expect(next).toBeEnabled();
    await page.screenshot({path:info.outputPath(`save-${width}.png`)});
    await next.tap();
    await check(2);
    await touch(.85,.56,-8);
    await expect(selected).toContainText("New Project");
    await expect(next).toBeDisabled();
    await touch(.85,.56);
    await expect(lcd).toContainText("Clear everything?");
    await expect(next).toBeEnabled();
    await touch(.41,.11);
    await expect(next).toBeDisabled();
    await touch(.85,.56);
    await next.tap();
    await check(3);
    await expect(lcd).toContainText("Clear everything?");
    await page.screenshot({path:info.outputPath(`confirm-${width}.png`)});
    await touch(.41,.11);
    await expect(selected).toContainText("New Project");
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("tutorial-05");
    const chapter = nav.locator(".primary").last();
    await expect(chapter).toBeEnabled();
    await expect(nav).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath(`cancel-${width}.png`)});
    await chapter.tap();
    await expect.poll(async()=> (await state()).lesson).toBe("tutorial-06");
    await expect(frame).toHaveAttribute("data-front","true");
    await expect(lcd).toHaveCount(0);
    await expect(next).toBeDisabled();
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
    await page.screenshot({path:info.outputPath(`chapter6-${width}.png`)});
  }

  test(`Blood 跨組 基本操作到 Vinyl ${width} ${lang}`, async ({page},info) => {
    await watchLayout(page);
    await monitorSound(page);
    const guide=await openGuide(page,width,height,lang,basics[0],0);
    test.setTimeout(900000);
    const frame=await guide.frame.elementHandle();
    await playRoute(page,info,basics,width,lang);
    await runRoute(page,info,[["midi-setup",midiSetup],["tutorial-01",intro],...official()],guide);
    await sampleRoute(page,info,guide,width);
    await vinyl(page,info,guide);
    await checkLayout(page,frame);
  });

  test(`Blood 跨組 Flex 到組歌 ${width} ${lang}`, async ({page},info) => {
    await watchLayout(page);
    await monitorSong(page);
    const guide=await openGuide(page,width,height,lang,"tutorial-08",4);
    test.setTimeout(1200000);
    const frame=await guide.frame.elementHandle();
    await flex(page,info,guide);
    await playRoute(page,info,rhythm,width,lang);
    await runRoute(page,info,[["seq-fill",fill],["i01",bank],["i02",kit],...production()],guide);
    await checkLayout(page,frame);
  });

  test(`Blood Phaser → Vinyl SEQ ${width} ${lang}`, async ({page},info) => {
    await vinyl(page,info,await openGuide(page,width,height,lang,"tutorial-08",0));
  });
  async function vinyl(page,info,{frame,nav,next,state,touch}) {
    await page.evaluate(() => {
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function(...args) {
        if (this.context instanceof AudioContext) window.lfo = this;
        return start.apply(this,args);
      };
    });
    await playPhaser(page,info,frame,next,async()=> (await state()).step);
    await expect(page.locator('[data-view="trim"]')).toBeVisible();
    await touch(.2,.33);
    await expect(next).toBeDisabled();
    await touch(.2,.39);
    const popup=page.locator('[data-popup="vinyl"]');
    await expect(popup).toContainText("Vinyl Emulator");
    await page.screenshot({path:info.outputPath("popup.png")});
    await expect(popup).toHaveCount(0);
    await expect(next).toBeDisabled();
    await touch(.2,.33);
    const lcd=page.locator('[data-view="sequence"]');
    await expect(lcd).toContainText("Seq A01");
    await expect(lcd.locator('[data-transport="stop"]')).toContainText("845");
    await expect(lcd.locator('[data-fx="vinyl"]')).toContainText("ToneCracklePitch");
    for(const item of [frame,nav,page.locator(".learn-cue")]) await expect(item).toBeInViewport({ratio:1});
    await expect(next).toBeEnabled();
    await page.screenshot({path:info.outputPath("seq.png")});
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(3);
    expect(await page.evaluate(()=>window.scrolled)).toBe(false);
  }

  test(`Blood FX SELECT 與 Flex Beat 觸控換章 ${width} ${lang}`, async ({page},info) => {
    await flex(page,info,await openGuide(page,width,height,lang,"tutorial-08",4));
  });
  async function flex(page,info,{frame,nav,next,state,touch}) {
    const lcd = page.locator('[data-view="flex"]');
    await expect(next).toBeDisabled();
    await expect(page.locator(".learn-support input")).not.toBeChecked();
    const menu = page.locator('[data-view="select"]');
    const selected = menu.locator('[data-selected="true"]');
    await touch(.2,.39);
    await expect(menu).toHaveCount(0);
    await expect(next).toBeDisabled();
    await touch(.11,.45);
    await touch(.2,.39);
    await expect(selected).toContainText("LP Filter");
    await expect(next).toBeDisabled();
    await page.screenshot({path:info.outputPath(`fx-menu-${width}.png`)});
    await touch(.9,.65);
    await expect(selected).toContainText("BP Filter");
    await expect(next).toBeDisabled();
    await touch(.85,.56,-8);
    await expect(selected).toContainText("Bus Compressor");
    await expect(next).toBeDisabled();
    await touch(.85,.56,8);
    await expect(selected).toContainText("BP Filter");
    await expect(menu.locator("svg > text").first()).toHaveText("LP Filter");
    await expect(next).toBeEnabled();
    await touch(.85,.56,8);
    await expect(selected).toContainText("LP Filter");
    await expect(next).toBeDisabled();
    await touch(.85,.56,-8);
    await expect(selected).toContainText("BP Filter");
    for (const item of [frame,nav,page.locator(".learn-cue")]) await expect(item).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath(`fx-browse-${width}.png`)});
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(5);
    await expect(next).toBeDisabled();
    await touch(.11,.45);
    await touch(.11,.39);
    await expect(lcd).toContainText("Empty");
    await touch(.44,.76);
    await expect(lcd).toContainText("Empty");
    await touch(.9,.78);
    await expect(lcd.locator("[data-beat]")).not.toHaveAttribute("data-beat","0");
    await touch(.44,.76);
    await expect(lcd).toContainText("Snare Repeat");
    await expect(lcd).toContainText("Empty");
    await expect(next).toBeDisabled();
    await touch(.31,.35,-12);
    await expect(lcd).toContainText("Loop");
    await touch(.44,.76);
    await expect(lcd).toContainText("Snare Repeat");
    await expect(next).toBeDisabled();
    const mix = lcd.locator('[data-parameter="Mix"]');
    const before = await mix.getAttribute("d");
    await touch(.69,.35,-12);
    await expect(mix).not.toHaveAttribute("d",before);
    await expect(next).toBeEnabled();
    await page.screenshot({path:info.outputPath(`repeat-${width}.png`)});
    await next.tap();
    await expect.poll(async()=> (await state()).step).toBe(6);
    await expect(next).toBeDisabled();
    await expect(lcd).toContainText("Snare Repeat");
    await touch(.32,.76);
    await expect(lcd).toContainText("Empty");
    await next.tap();
    await expect.poll(async()=> (await state()).done).toContain("tutorial-08");
    const chapter = nav.locator(".primary").last();
    await expect(chapter).toBeEnabled();
    for (const item of [frame,nav,page.locator(".learn-cue")]) await expect(item).toBeInViewport({ratio:1});
    await page.screenshot({path:info.outputPath(`empty-${width}.png`)});
    await chapter.tap();
    await expect.poll(async()=> (await state()).lesson).toBe("rhythm-beat");
    await expect(frame).toHaveAttribute("data-front","true");
    await expect(nav).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
    await page.screenshot({path:info.outputPath(`rhythm-${width}.png`)});
  }
}

async function playPhaser(page,info,frame,next,step) {
  async function visible() {
    for (const item of [frame,page.locator(".learn-step-nav"),page.locator(".learn-cue")])
      await expect(item).toBeInViewport({ratio:1});
  }
  async function point(x,y) {
    await expect(frame).toHaveAttribute("data-front","true",{timeout:15000});
    const box = await frame.boundingBox();
    return [box.x+x*box.width,box.y+y*box.height];
  }
  await expect(next).toBeDisabled();
  await page.touchscreen.tap(...await point(.9,.78));
  await expect(next).toBeDisabled();
  await page.touchscreen.tap(...await point(.11,.39));
  const amount = page.locator('[data-parameter="Phaser"]');
  await expect(amount).toHaveAttribute("width","0");
  await visible();
  await page.screenshot({path:info.outputPath("pad-fx.png")});
  await next.tap();
  await expect.poll(step).toBe(1);
  await expect(next).toBeDisabled();
  await page.touchscreen.tap(...await point(.9,.78));
  await expect.poll(()=>page.evaluate(()=>window.lfo?.context.state)).toBe("running");
  const session = await page.context().newCDPSession(page);
  const touch = (type,x,y) => session.send("Input.dispatchTouchEvent", {
    type, touchPoints: type === "touchEnd" ? [] : [{x:Math.round(x),y:Math.round(y)}],
  });
  const [x,y] = await point(.68,.76);
  await touch("touchStart",x,y);
  await expect(amount).toHaveAttribute("width","59");
  await touch("touchMove",x,y+20);
  await expect(amount).toHaveAttribute("width","35");
  await touch("touchMove",x,y-15);
  await expect(amount).toHaveAttribute("width","75");
  await page.screenshot({path:info.outputPath("fx-held.png")});
  await touch("touchEnd");
  await expect(amount).toHaveAttribute("width","0");
  for (const [i,name] of ["Feedback","Speed","Range"].entries()) {
    await expect(next).toBeDisabled();
    const bar = page.locator(`[data-parameter="${name}"]`);
    const before = await bar.getAttribute("d");
    const [left,top] = await point([.31,.50,.69][i],.35);
    await touch("touchStart",left,top);
    await touch("touchMove",left,top-12);
    await touch("touchEnd");
    await expect(bar).not.toHaveAttribute("d",before);
  }
  await expect(next).toBeEnabled();
  await visible();
  await page.screenshot({path:info.outputPath("fx-ready.png")});
  await next.tap();
  await expect.poll(step).toBe(2);
  expect(await page.evaluate(()=>window.scrolled)).toBe(false);
}

for (const [width,height,lang] of [[412,680,"zh"],[375,667,"en"],[1366,768,"zh"]]) {
test(`Blood 連續取樣 06 → 07 裁切、循環與 Pad Tune ${width}`, async ({ page }, info) => {
  const guide=await openGuide(page,width,height,lang,"tutorial-06",0);
  test.setTimeout(180000);
  await sampleRoute(page,info,guide,width);
});
}
async function sampleRoute(page,info,{frame,nav,next,touch,state},width) {
  await page.evaluate(() => {
    window.pitch=[];
    window.hits = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (this.loop) {
        window.loopSource = this;
        window.loopEnded = false;
        this.addEventListener("ended", () => { window.loopEnded = true; });
      }
      if (args.length === 3) {
        window.hits.push(args);
        window.pitch.push(this.playbackRate.value);
      }
      return start.apply(this,args);
    };
  });
  const original=await frame.elementHandle();
  const recording=page.locator('[data-view="sample-record"]');
  for(const [index,[x,y,dy,text]] of [
    [.8,.72,0,"Tap pad to record"],[.31,.35,8,"Mic"],
    [.32,.66,0,"A05Recording"],[.32,.66,0,"Tap pad to record"]
  ].entries()) {
    await visible();
    await expect(next).toBeDisabled();
    if(index===1) {
      await touch(.31,.35,-8);
      await expect(recording).toContainText("Rear");
      await expect(next).toBeDisabled();
    }
    await touch(x,y,dy);
    await expect(recording).toContainText(text);
    await expect(next).toBeEnabled();
    await page.screenshot({path:info.outputPath(`record-${index+1}.png`)});
    await next.tap();
  }
  await expect.poll(async()=> (await state()).done).toContain("tutorial-06");
  await visible();
  await nav.locator(".primary").last().tap();
  await expect.poll(async()=> (await state()).lesson).toBe("tutorial-07");
  await expect(recording).toHaveCount(0);
  expect(await original.evaluate(el=>el===document.querySelector(".studio-frame"))).toBe(true);
  const lcd = page.locator('[data-view="trim"]');
  const step = async () => (await state()).step;
  async function visible() {
    for (const el of [frame,nav,page.locator(".learn-cue")]) await expect(el).toBeInViewport({ratio:1});
    await expect(page.locator(".learn-support input:checked")).toHaveCount(0);
  }
  await expect(frame).toHaveAttribute("data-front","true",{timeout:15000});
  await visible();
  await expect(next).toBeDisabled();
  await touch(.44,.76);
  await expect(next).toBeDisabled();
  await touch(.11,.33);
  await expect(lcd).toContainText("A01");
  await expect(next).toBeDisabled();
  await touch(.44,.76);
  await expect(lcd).toContainText("A02");
  await expect(lcd.locator('[data-part="left"] path[fill="#ffbb00"]')).toHaveAttribute("d",/^M.+Z$/);
  await expect(next).toBeEnabled();
  await next.tap();
  await expect.poll(step).toBe(1);
  await expect(next).toBeDisabled();
  const markers = lcd.locator('[data-part="left"] path[stroke="white"]');
  await visible();
  await touch(.31,.35,-12);
  await expect(markers.first()).not.toHaveAttribute("d","M0 0v49");
  await expect(next).toBeDisabled();
  await touch(.50,.35,12);
  await expect(markers.last()).not.toHaveAttribute("d","M292 0v49");
  await expect(next).toBeEnabled();
  await page.screenshot({path:info.outputPath("trim.png")});
  await next.tap();
  await expect.poll(step).toBe(2);
  await visible();
  await expect(next).toBeDisabled();
  await touch(.32,.76);
  await expect(lcd).toContainText("A01");
  await expect(next).toBeDisabled();
  await touch(.44,.76);
  await expect(next).toBeEnabled();
  const hits = await page.evaluate(()=>window.hits);
  expect(hits.at(-1)[1]).toBeGreaterThan(hits[0][1]);
  expect(hits.at(-1)[2]).toBeLessThan(hits[0][2]);
  await next.tap();
  await expect.poll(step).toBe(3);
  expect(await page.evaluate(()=>window.scrolled)).toBe(false);
  await page.screenshot({path:info.outputPath("after-trim.png")});
  await visible();
  const icon = lcd.locator('[data-part="frame"] rect[fill="#36b2ff"]');
  await expect(next).toBeDisabled();
  await touch(.8,.39);
  await expect(icon).toHaveCount(1);
  await touch(.8,.39);
  await expect(icon).toHaveCount(0);
  await expect(next).toBeDisabled();
  await touch(.8,.39);
  await touch(.44,.76);
  await expect.poll(()=>page.evaluate(()=>window.loopSource?.loop)).toBe(true);
  const [,offset,duration] = hits.at(-1);
  const bounds = await page.evaluate(()=>[window.loopSource.loopStart,window.loopSource.loopEnd]);
  expect(bounds[0]).toBeCloseTo(offset,5);
  expect(bounds[1]).toBeCloseTo(offset+duration,5);
  await expect(next).toBeDisabled();
  await page.screenshot({path:info.outputPath("loop-on.png")});
  expect(await page.evaluate(()=>window.loopEnded)).toBe(false);
  await touch(.44,.76);
  await expect.poll(()=>page.evaluate(()=>window.loopEnded)).toBe(true);
  await expect(icon).toHaveCount(1);
  await expect(next).toBeDisabled();
  await touch(.8,.39);
  await expect(icon).toHaveCount(0);
  await expect(next).toBeEnabled();
  await page.screenshot({path:info.outputPath("loop-off.png")});
  await next.tap();
  await expect.poll(step).toBe(4);
  await visible();
  await touch(.11,.45);
  await touch(.32,.55);
  const fader=page.locator('[data-view="fader"]');
  const selected=fader.locator("[data-selected=true]");
  await expect(selected).toContainText("Pad Volume");
  await expect(fader.getByText("Pad Volume",{exact:true})).toHaveAttribute("fill","#36b2ff");
  await page.screenshot({path:info.outputPath("fader.png")});
  await touch(.85,.56,-8);
  await expect(selected).toContainText("Pad Pan");
  await touch(.85,.56);
  await expect(next).toBeDisabled();
  await touch(.85,.56,-8);
  await expect(selected).toContainText("Pad Tune");
  await visible();
  await page.screenshot({path:info.outputPath("browse-tune.png")});
  await expect(next).toBeDisabled();
  await touch(.85,.56);
  const tune=fader.getByText("Pad Tune",{exact:true});
  await expect(tune).toHaveAttribute("fill","#36b2ff");
  await expect(fader.getByText("Pad Volume",{exact:true})).toHaveAttribute("fill","white");
  await next.tap();
  await expect.poll(step).toBe(5);
  await visible();
  await expect(next).toBeDisabled();
  await page.evaluate(()=>{window.pitch=[];});
  await touch(.44,.76);
  await expect.poll(()=>page.evaluate(()=>window.pitch)).toEqual([1]);
  await touch(.44,.76);
  await expect(next).toBeDisabled();
  await touch(.15,.62,-12);
  await expect(tune).toHaveAttribute("fill","#36b2ff");
  await touch(.32,.76);
  await expect(next).toBeDisabled();
  await touch(.44,.76);
  await expect.poll(()=>page.evaluate(()=>window.pitch.at(-1))).toBeGreaterThan(1);
  expect(await page.evaluate(()=>window.hits.at(-1).slice(1))).toEqual([offset,duration]);
  await expect(next).toBeEnabled();
  await page.screenshot({path:info.outputPath("tuned.png")});
  await touch(.15,.59,24);
  await touch(.44,.76);
  await expect.poll(()=>page.evaluate(()=>window.pitch.at(-1))).toBeLessThan(1);
  await expect(tune).toHaveAttribute("fill","#36b2ff");
  await next.tap();
  await expect.poll(async()=> (await state()).done).toContain("tutorial-07");
  await visible();
  await page.screenshot({path:info.outputPath("done.png")});
  await nav.locator(".primary").last().tap();
  await expect.poll(async()=> (await state()).lesson).toBe("tutorial-08");
  await visible();
  expect(await page.evaluate(()=>window.scrolled || !!scrollY || !!scrollX)).toBe(false);
}

test("Blood 實際拖轉：MIDI 設定、取樣來源和 Phaser 參數", async ({ page }, info) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    localStorage.setItem("mpc-learn-panel", "3D");
    localStorage.setItem("mpc-learn-v1", JSON.stringify({lesson:"midi-setup",step:0}));
  });
  await page.goto("/learn.html");
  const frame = page.locator(".studio-frame");
  await expect(frame).toHaveAttribute("data-front", "true", {timeout:15000});
  async function move(x,y,dy=0,steps=1) {
    const box = await frame.boundingBox();
    const left = box.x + box.width*x, top = box.y + box.height*y;
    if (!dy) return page.touchscreen.tap(left,top);
    await page.mouse.move(left,top);
    await page.mouse.down();
    await page.mouse.move(left,top+dy,{steps});
    await page.mouse.up();
  }
  async function chapter(name) {
    await page.locator(".learn-ruler-open").click();
    await page.locator("#learn-chapters").getByRole("button",{name}).click();
    await expect(frame).toHaveAttribute("data-front","true");
  }
  await move(.11,.45);
  await move(.68,.66);
  const port = page.locator(".guide-display [data-selected=true]");
  await expect(port).toContainText("External");
  const step = () => page.evaluate(() => JSON.parse(localStorage.getItem("mpc-learn-v1")).step);
  await move(.85,.56,-8);
  await expect(port).toContainText("MIDI In Channel");
  expect(await step()).toBe(1);
  await move(.85,.56,8);
  await expect.poll(step).toBe(2);
  await move(.85,.56);
  await move(.85,.56,-8);
  await expect(port).toContainText("USB");
  await move(.85,.56);
  await expect.poll(step).toBe(5);
  for (const [distance, name, value, start] of [[24,"Pad MIDI Out","Always",5],[12,"MIDI Sync Out","Midi Clock",9]]) {
    await move(.85,.56,-distance);
    await expect(port).toContainText(name);
    await expect.poll(step).toBe(start+1);
    await move(.85,.56);
    await expect.poll(step).toBe(start+2);
    if (start === 5) {
      await move(.85,.56,8);
      await expect(port).toContainText("Never");
      expect(await step()).toBe(7);
    }
    await move(.85,.56,-8);
    await expect(port).toContainText(value);
    await expect.poll(step).toBe(start+3);
    await move(.85,.56);
    if (start === 5) await expect.poll(step).toBe(9);
  }
  await expect(page.locator(".learn-press")).toContainText("手勢完成");
  await page.screenshot({path:info.outputPath("midi.png")});
  await chapter(/用內建麥克風/);
  await move(.8,.72);
  const record = page.locator('[data-view="sample-record"]');
  await move(.31,.35,-8,4);
  await expect(record).toContainText("Rear");
  await expect(record).not.toContainText("Rear L");
  await move(.31,.35,8,4);
  await expect(record).toContainText("Mic");
  await chapter(/用效果器/);
  await move(.11,.39);
  for (const [index,name] of ["Feedback","Speed","Range"].entries()) {
    const bar = page.locator(`[data-parameter="${name}"]`);
    const before = await bar.getAttribute("d");
    await move([.31,.50,.69][index],.35,-12,4);
    await expect(bar).not.toHaveAttribute("d",before);
    if (name === "Speed") {
      await move(.50,.35,12,4);
      await expect(bar).toHaveAttribute("d",before);
    }
  }
  await page.screenshot({path:info.outputPath("phaser.png")});
  expect(await page.evaluate(()=>scrollY)).toBe(0);
});

for (const mode of ["3D", "2D"]) {
  test(`${mode} 官方入門與實機演練：組合鍵、選單、確認與效果畫面`, async ({ page }, info) => {
    test.setTimeout(60000);
    await page.addInitScript(value => {
      localStorage.setItem("mpc-learn-panel", value);
      localStorage.setItem("mpc-learn-v1", JSON.stringify({ lesson: "tutorial-05" }));
    }, mode);
    await page.goto("/learn.html");
    const lcd = page.locator(".learn-sim-screen");
    const frame = page.locator(".studio-frame");
    const coords = { "pad-16":[.68,.45], "pad-9":[.32,.55], "pad-fx":[.11,.39],
      "knob-fx":[.2,.39], encoder:[.85,.56], b1:[.41,.11], plus:[.9,.65] };
    async function press(id, shift = false) {
      if (mode === "2D") {
        if (shift) await page.locator("#shift").click();
        await page.locator(`#${id}`).click();
      } else {
        await expect(frame).toHaveAttribute("data-front", "true", { timeout: 15000 });
        const box = await frame.boundingBox();
        const [x, y] = coords[id];
        if (shift) await page.touchscreen.tap(box.x + .11 * box.width, box.y + .45 * box.height);
        await page.touchscreen.tap(box.x + x * box.width, box.y + y * box.height);
      }
    }
    async function chapter(name) {
      await page.locator(".learn-ruler-open").click();
      await page.locator("#learn-chapters").getByRole("button", { name }).click();
      await expect(lcd).toHaveCount(0);
    }
    async function turnTwoRows(name) {
      if (mode === "2D") {
        const face = await page.locator("#encoder").locator("use, circle").first().boundingBox();
        const x = face.x + face.width / 2, y = face.y + face.height / 2, r = face.width * .4;
        await page.mouse.move(x, y - r);
        await page.mouse.down();
        await page.mouse.move(x + r * .72, y - r * .69, { steps: 5 });
        await page.mouse.up();
      } else {
        const box = await frame.boundingBox();
        const x = box.x + .85 * box.width, y = box.y + .56 * box.height;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x, y - 14, { steps: 4 });
        await page.mouse.up();
      }
      await expect(lcd.locator("[data-selected=true]")).toContainText(name);
    }
    await press("pad-16", true);
    await expect(lcd.locator("[data-selected=true]")).toContainText("Load Project");
    await turnTwoRows("New Project");
    await page.screenshot({ path: info.outputPath(`project-${mode}.png`) });
    await press("encoder");
    await expect(lcd).toContainText("Clear everything?");
    await page.screenshot({ path: info.outputPath(`confirm-${mode}.png`) });
    await press("b1");
    await expect(lcd).toHaveAttribute("data-view", "project");
    await chapter(/剪出拍手聲/);
    await press("pad-9", true);
    await expect(lcd.locator("[data-selected=true]")).toContainText("Pad Volume");
    await turnTwoRows("Pad Tune");
    await page.screenshot({ path: info.outputPath(`fader-${mode}.png`) });
    await chapter(/用效果器/);
    await press("pad-fx");
    await expect(lcd).toContainText("Phaser");
    await page.screenshot({ path: info.outputPath(`fx-${mode}.png`) });
    await press("knob-fx", true);
    await expect(lcd).toContainText("LP Filter");
    for (const [id, name, direction] of [["k1","Frequency",-1],["k2","Resonance",1]]) {
      const bar = lcd.locator(`[data-parameter="${name}"]`);
      const before = await bar.getAttribute("d");
      if (mode === "2D") {
        await page.locator(`#${id}`).press(direction < 0 ? "ArrowLeft" : "ArrowRight");
      } else {
        const box = await frame.boundingBox();
        const x = box.x + box.width * (id === "k1" ? .31 : .50), y = box.y + box.height * .35;
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x,y - direction * 16,{steps:4});
        await page.mouse.up();
      }
      await expect(bar).not.toHaveAttribute("d",before);
    }
    await page.screenshot({ path: info.outputPath(`filter-${mode}.png`) });
    await press("plus");
    await expect(lcd.locator("[data-selected=true]")).toContainText("BP Filter");
    await press("pad-fx", true);
    await expect(lcd).toContainText("Empty");
    await page.screenshot({ path: info.outputPath(`flex-${mode}.png`) });
    await chapter(/換一整組鼓聲/);
    await press("pad-16", true);
    await expect(lcd).toHaveAttribute("data-view", "project");
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
}
