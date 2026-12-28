import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import ghost from '../../../../wwwroot/lessons/lofi/01-ghost-jam.js'

const out=process.argv[2], events=[]
const browser=await chromium.launch({args:['--mute-audio']})
try {
  const page=await browser.newPage({viewport:{width:1080,height:810}})
  const shot=name=>page.screenshot({path:join(out,`${name}.png`),animations:'disabled'})
  await page.addInitScript(()=>{
    localStorage.setItem('mpc-language','en')
    window.tick=0
    Object.defineProperty(AudioContext.prototype,'currentTime',{get:()=>window.tick})
    const port={id:'mpc',type:'input',state:'connected',name:'MPC Sample',async open(){}}
    navigator.requestMIDIAccess=async()=>({inputs:new Map([[port.id,port]])})
    window.strike=pad=>port.onmidimessage({data:[0x90,35+pad,106],timeStamp:performance.now()})
  })
  for(const jam of [false,true]){
    await page.goto('http://127.0.0.1:5278/'+(jam?'?course=lofi':''))
    if(jam) await page.getByText('Ghost Jam',{exact:false}).first().waitFor()
    await page.locator('#practice-midi-chip').click()
    await page.locator('#midi-usb').waitFor()
    if(!jam) await shot('connect')
    await page.locator('#midi-usb').click()
    await page.waitForSelector('#practice-midi-chip[data-state=connected]',{state:'attached',timeout:4000})
    if(!jam) await shot('paired')
    await page.keyboard.press('Escape')
    if(!jam) await shot('ready')
    await page.locator('#play').click({timeout:4000})
    await page.waitForSelector('#play:disabled')
    for(let i=0;i<(jam?32:8);i++){
      const time=jam?i*.1875:i*.5
      const pads=jam?ghost.defaultPads.filter((_,lane)=>ghost.bars[i>>4][lane].includes(i%16)).sort():i%2?[]:[1+i/2%2]
      await page.waitForFunction(()=>!document.querySelector('.pad.flash'))
      await page.evaluate(t=>window.tick=t,.08+(jam?3:4)+time)
      await page.waitForFunction(({pads,step})=>document.querySelector(`.grid-step.now[data-step="${step}"]`) &&
        [...document.querySelectorAll('.pad.hit')].map(p=>Number(p.dataset.pad)).sort().join()===pads.join(),
        {pads,step:jam?i%16:i*2},{timeout:3000})
      if(pads.length) await shot(`cue${events.length}`)
      await page.evaluate(pads=>pads.forEach(window.strike),pads)
      const ok=await page.locator('#hit-feedback .current .correct').allTextContents()
      assert.deepEqual(ok.map(s=>parseInt(s)).sort(),pads)
      await shot(`step${events.length}`)
      events.push({frame:Math.round(time*24)+(jam?96:0),pads})
    }
  }
  assert.equal(events.flatMap(e=>e.pads).length,24)
  writeFileSync(join(out,'events.json'),JSON.stringify(events))
  console.log('40 步；24 次 MIDI 輸入均判定正確。')
} finally {await browser.close()}
