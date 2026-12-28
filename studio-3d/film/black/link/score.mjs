import { readFileSync,writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dir=process.argv[2]
const steps=JSON.parse(readFileSync(join(dir,'events.json')))
const rate=48000, mix=new Float32Array(28*rate*2)
const {sin,cos,exp,tanh,PI}=Math, tau=PI*2
let seed=268
function noise(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2147483648-1
}
function voice(start,duration,pan,fn){
  const offset=Math.round(rate*start)
  const n=Math.min(Math.round(rate*duration),mix.length/2-offset)
  for(let j=0;j<n;j++){
    const a=fn(j/rate)*Math.min(1,j/55,(n-j)/960)
    mix[2*(j+offset)]+=a*(1-pan)
    mix[2*(j+offset)+1]+=a*(1+pan)
  }
}
function impact(t,g,pan=0){
  voice(t,1.24,pan,x=>g*(sin(tau*(48*x+2.73*(1-exp(-32*x))))+.25*sin(tau*95*x)*exp(-9*x))*exp(-5*x))
}
function pin(t,hz,g,pan=0){
  voice(t,.62,pan,x=>g*(sin(tau*hz*x)+.31*sin(tau*hz*x*2.008))*exp(-10*x))
}
function rush(t,len,g,pan=0){
  let low=0,air=0
  voice(t,len,pan,x=>{
    low+=.062*(noise()-low)
    air+=.09*(low-air)
    return g*sin(PI*x/len)**2*(air+.074*sin(tau*(45*x+66*x*x/len)))
  })
}
// 血膜下墜、液珠脫離，低頻留給第一次插入的短響。
rush(0,2.91,.17,.15)
impact(.54,.52)
pin(1.08,217,.16,-.28)
for(const [t,hz] of [[2.69,98],[2.85,124],[3.21,71],[3.33,56]]){
  voice(t,.39,.29,x=>.37*sin(tau*(hz*x+2.8*(1-exp(-24*x))))*exp(-13*x))
}
impact(3.33,.56,.12)
for(const [frame,pan] of [[25,-.28],[61,.28]]){
  const t=4+frame/24
  rush(t-1,1,.48,pan)
  for(const delay of [0,.026]){
    voice(t+delay,.124,pan,x=>.42*(noise()+sin(tau*(delay?1950:980)*x))*exp(-107*x))
  }
  pin(t,frame===25?315:474,.22,pan)
  impact(t,.54,pan)
}
impact(7,.73)
pin(7.05,190,.14,-.17)
pin(7.16,285,.09,.25)
pin(9,384,.12,-.1)
rush(9,1.96,.34)
pin(10,512,.13,.1)
// 48 kHz 每幀 2000 個樣本；直接共用 Blood 場景的敲擊幀。
for(const {frame,pads} of [...steps.slice(0,8).map(e=>({...e,frame:e.frame-96})),...steps]){
  for(const p of pads){
    const t=15+frame/24
    if(p===1) impact(t,.88,-.1)
    else if(p===2){
      voice(t,.43,-.05,x=>(.45*sin(181*tau*x)*exp(-24*x)+.45*noise()*exp(-14*x)))
    }else if(p===4){
      voice(t,.29,.27,x=>.38*(sin(510*tau*x+1.38*sin(3880*x))+.44*noise())*exp(-32*x))
    }else{
      let prev=0,older=0
      voice(t,.76,.17,x=>{
        const n=noise(),h=n-older
        older=prev
        prev=n
        return .21*(.72*h+.42*cos(25877*x)+.36*sin(37226*x)+.26*cos(51670*x))*exp(-(p===8?6:48)*x)
      })
    }
  }
}
impact(25,.75)
pin(25,144,.14)
rush(25,2.85,.36,-.1)
pin(25.31,288,.13,.18)
pin(25.42,432,.1,-.13)
impact(26.03,.5)
for(let i=0;i<mix.length;i++) mix[i]=.65*tanh(1.51*mix[i])
assert.ok(mix.every(Number.isFinite))
assert.equal(steps.length,40)
assert.equal(steps.flatMap(e=>e.pads).length,24)
writeFileSync(join(dir,'score.f32'),new Uint8Array(mix.buffer))
