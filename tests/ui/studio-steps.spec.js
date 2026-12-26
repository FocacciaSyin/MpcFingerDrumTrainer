import { test } from "@playwright/test";
import { basics, rhythm, paths, playRoute } from "./studio-paths.js";

for (const route of [basics,rhythm,...Object.keys(paths).map(id=>[id])])
for (const [width,height,lang] of route[0].startsWith("tutorial-") ? [[0,0,"zh"]] : [[412,680,"zh"],[375,667,"en"],[1366,768,"zh"]])
test(`${route.length>1?"連續換章":"逐步判定"} ${route.join(" → ")} ${width} ${lang}`, async ({page},info) => {
  test.setTimeout(100000*route.length);
  if (width) await page.setViewportSize({width,height});
  await page.addInitScript(([id,language]) => {
    window.scrolled=false;
    window.addEventListener("scroll",()=>{if(scrollX || scrollY) window.scrolled=true;});
    localStorage.setItem("mpc-language",language);
    if (localStorage.getItem("mpc-learn-v1")) return;
    localStorage.setItem("mpc-learn-panel","3D");
    localStorage.setItem("mpc-learn-v1",JSON.stringify({lesson:id,step:0}));
  },[route[0],lang]);
  await page.goto("/learn.html");
  await playRoute(page,info,route,width,lang);
});
