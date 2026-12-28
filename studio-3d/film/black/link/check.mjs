import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const dir=process.argv[2],grooves=process.argv[3]==='grooves'
const file=name=>readFileSync(join(dir,name))
const video=grooves?'Three-Grooves':'Aftertouch-Link'
const duration=grooves?24:36
const samples=name=>{
  const b=file(name+'.f32')
  return new Float32Array(b.buffer,b.byteOffset,b.length/4)
}
const audio=samples(grooves?'grooves-decoded':'link-decoded')
const master=samples(grooves?'grooves':'score')
assert.ok(Math.abs(audio.length-duration*96000)<2048)
const events=JSON.parse(file('events.json')).filter(e=>e.pads.length)
const frames=grooves?JSON.parse(file('beats.json')):[121,157,264,288,312,336,...events.map(e=>360+e.frame)]
assert.equal(frames.length,grooves?48:26)
let min=1
for(const frame of frames){
  const begin=frame*4000
  let xx=0,xy=0,yy=0
  for(let i=begin;i<begin+4000;i++){
    const x=master[i],y=audio[i+(grooves?0:768000)]
    xx+=x*x
    xy+=x*y
    yy+=y*y
  }
  const corr=xy/Math.sqrt(xx*yy)
  assert.ok(corr>.84 && xx>1,`聲音 f${frame}: ${corr}`)
  min=Math.min(min,corr)
}
console.log(`${frames.length} 組聲音，最低相關係數 ${min.toFixed(4)}`)
if(grooves){
  const bars=file('bars.rgb')
  assert.equal(bars.length,576*624*18*3)
  let next=0
  for(const lengths of [[3,3,3,3],[4,2,4,2],[3,2,4,3]]){
    for(let step=0;step<64;step++){
      for(let n=0;n<lengths[step%4];n++){
        const f=next++
        for(let i=0;i<16;i++){
          const offset=((f*18+9)*624+i*39+14)*3
          assert.equal(bars[offset]-bars[offset+1]>80,i===step%16,`指示燈 ${f} / ${i}`)
        }
      }
    }
  }
  assert.equal(next,576)
  console.log('576 幀節奏燈位置正確')
}else{
  const rgb=file('hand.rgb')
  assert.equal(rgb.length,240*640*520*3)
  let checked=0
  for(const {frame,pads} of events){
    for(const p of pads){
      const u=frame/240
      const col=(p-1)%4
      // 同一攝影機的前、右、上向量，投影到裁切後的 Pad 區域。
      const dx=.36-.72*u,dy=1.467-.5*u,z=3.09-.48*u
      const h=Math.hypot(dx,dy),l=Math.hypot(h,z)
      const px=-.377+.249*col,py=-.341+(p===8?.258:0)
      const along=(px*dx+py*dy)/h
      const scale=1650/(l+(along*h-.023*z)/l)
      const x=320+scale*(px*dy-py*dx)/h
      const y=160-scale*(along*z+.023*h)/l
      let count=0
      for(let j=Math.max(0,Math.round(y)-51);j<Math.min(520,Math.round(y)+51);j++){
        for(let i=Math.max(0,Math.round(x)-54);i<Math.min(640,Math.round(x)+54);i++){
          const k=((frame*520+j)*640+i)*3
          if(rgb[k]>203 && rgb[k]-rgb[k+1]>56 && rgb[k+1]>70) count++
        }
      }
      console.log(`f${frame} Pad ${p} 紅光 ${count}`)
      assert.ok(count>200)
      checked++
    }
  }
  assert.equal(checked,24)
}
async function play(browser,name,seconds){
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  await page.goto(pathToFileURL(join(dir,name+'.mp4')).href)
  const player=page.locator('video')
  await player.evaluate(async v=>{v.controls=false; v.currentTime=0; await v.play()})
  await page.waitForFunction(()=>document.querySelector('video').ended,null,{timeout:(seconds+20)*1000})
  const info=await player.evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,v.error?.code??0])
  assert.deepEqual(info,[1280,720,seconds,0])
  console.log(name,'Edge 正常速播放完畢',info)
}
const browser=await chromium.launch({channel:'msedge',args:['--mute-audio']})
try {
  await Promise.all([play(browser,video,duration),!grooves && play(browser,'USB-Lesson',15)])
} finally {await browser.close()}
