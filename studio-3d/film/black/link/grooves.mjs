import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const dir=process.argv[2], rate=48000
const save=(name,value)=>writeFileSync(join(dir,name),value)
const original=readFileSync(new URL('../aftertouch.blood',import.meta.url),'utf8').split('priv fn hits()')[1].split('priv fn draw_shot')[0]
const hits=[...original.matchAll(/\((\d+),(\d+)\)/g)].map(m=>[Number(m[1]),Number(m[2])])
assert.equal(hits.length,16)
const {sin,exp,tanh,PI}=Math, tau=PI*2
const mix=new Float32Array(24*rate*2)
let seed=613
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2147483648-1
}
function sound(frame,length,pan,gain,fn){
  const start=frame===0?1440:Math.round(frame*2000)
  const n=Math.min(mix.length/2-start,Math.round(length*rate))
  for(let i=0;i<n;i++){
    const a=gain*fn(i/rate)*Math.min(1,i/45,(n-i)/530)
    mix[2*(start+i)]+=a*(1-pan)
    mix[2*(start+i)+1]+=a*(1+pan)
  }
}
function kick(f,g=.76){
  sound(f,.39,0,g,t=>exp(-10*t)*(sin(tau*(54*t+2.3*(1-exp(-49*t))))+.33*random()*exp(-145*t)))
}
function clap(f,g=.3){
  for(const dt of [0,.009,.019]){
    let low=0
    sound(f+dt*24,.24,dt*14-.14,g*(dt===0?1:.68),t=>{
      const x=random()
      low+=.41*(x-low)
      return (x-low+.27*sin(tau*197*t))*exp(-21*t)
    })
  }
}
function hat(f,open,pan,g){
  let last=0
  sound(f,open?.39:.14,pan,g,t=>{
    const x=random(),d=x-last
    last=x
    return (d+.35*sin(34800*t)*sin(26144*t))*exp(-(open?13:57)*t)
  })
}
function wood(f,hz,pan,g){
  sound(f,.24,pan,g,t=>exp(-29*t)*(sin(tau*hz*t+1.7*exp(-84*t)*sin(4150*t))+.38*sin(tau*hz*1.6*t)))
}
function bass(f,n,g){
  const hz=440*2**((n-69)/12)
  sound(f,.29,0,g,t=>exp(-11*t)*(sin(tau*hz*t)+.48*sin(2*tau*hz*t)+.12*sin(3*tau*hz*t)))
}
function mallet(f,n,pan,g){
  const hz=440*2**((n-69)/12)
  sound(f,.5,pan,g,t=>exp(-9*t)*(sin(tau*hz*t)+.56*exp(-29*t)*sin(tau*hz*3.013*t)))
  sound(f+3,.24,-pan,g*.16,t=>exp(-17*t)*sin(tau*hz*t))
}
const names=['SKIP STEP','POCKET SWING','SIDE TO SIDE']
const tags=['3 + 3 + 2','SWUNG SIXTEENTHS','CALL  /  RESPONSE']
const anchors=[],filters=[],frames=[]
const font='/usr/share/fonts/truetype/liberation/Liberation'
function txt(text,x,y,size,from,to,mono=false){
  filters.push(`drawtext=fontfile=${font}${mono?'Mono':'Sans'}-Bold.ttf:text='${text}':fontcolor=${mono?'0xff6252':'0xf1ece1'}:fontsize=${size}:x=${x}:y=${y}:enable='between(n,${from},${to})'`)
}
function rect(x,y,w,h,color,from,to){
  filters.push(`drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${color}:t=fill:enable='between(n,${from},${to})'`)
}
for(let k=0;k<3;k++){
  const start=192*k
  // 每個十六分音符三格。只移動落在弱拍的起音幀，保留運鏡的速度。
  const shift=f=>k===1 && f%6===3?1:k===2 && f%12===6?-1:0
  const map=f=>f+shift(f)
  for(let f=0;f<192;f++) frames.push(f)
  for(const [frame,pad] of hits){
    const f=start+map(frame)
    anchors.push(f)
    if(shift(frame)>0) frames[f-1]=frame-1
    frames[f]=frame
    const pan=k===2?(frame%24<12?-.57:.57):(pad%4-1.5)*.14
    wood(f,330+pad*43,pan,.24)
  }
  for(let bar=0;bar<4;bar++){
    const time=i=>start+48*bar+map(3*i)
    const root=[38,43,36,41][bar]
    const feet=[[[0,6,10],[0,3,8,14]],[[0,7,10],[0,5,8,11]],[[0,3,10],[0,6,9,14]]][k][bar%2]
    for(const i of feet) kick(time(i),i===0?.78:.62)
    for(const i of [4,12]) clap(time(i),.38)
    if(k===1) for(const i of [3,9,15]) clap(time(i),.12)
    for(let i=0;i<16;i++){
      if(i%2 && k!==1 && i!==7 && i!==13) continue
      hat(time(i),i===14 && bar%2===0,i%4<2?-.22:.22,i%2?.056:i%4?.132:.077)
    }
    for(const i of [[0,3,6,8,11,14],[0,5,7,10,13],[0,3,7,10,14]][k]){
      bass(time(i),root+(i===7?7:i===14?12:0),i===0?.29:.25)
    }
    const phrase=[
      [[0,24],[3,31],[6,34],[11,29],[14,31]],
      [[2,31],[5,36],[7,34],[10,29],[13,31]],
      [[0,24],[2,31],[5,34],[8,36],[11,31],[13,29]]
    ][k]
    for(const [i,n] of phrase){
      const pan=k===2?(i<8?-.54:.54):.19*sin(i)
      if(bar===3 && i>11) continue
      mallet(time(i),root+n+(bar%2?12:0),pan,.135)
      if(k===2) wood(time(i),i<8?635:933,pan,.16)
    }
    if(bar===3) for(const i of [12,13,14]) wood(time(i),410+90*(i-12),.3*(i-13),.19)
  }
  rect(0,648,1280,72,'0x030408@0.93',start,start+191)
  txt(`0${k+1}`,48,671,24,start,start+191,true)
  txt(names[k],106,669,26,start,start+191)
  txt('120 BPM',1122,675,17,start,start+191,true)
  txt('A F T E R T O U C H',91,259,17,start+140,start+191,true)
  txt(names[k],88,297,k===1?54:60,start+140,start+191)
  txt(tags[k],92,390,21,start+140,start+191,true)
  for(let i=0;i<16;i++){
    const x=430+39*i
    rect(x,678,29,10,i%4?'0x393c40':'0x9c9c98',start,start+191)
    for(let j=0;j<4;j++){
      const f=start+48*j
      rect(x,674,29,18,'0xff5345',f+map(i*3),f+map((i+1)*3)-1)
    }
  }
}
assert.equal(frames.length,576)
assert.ok(anchors.every(f=>hits.some(([i])=>i===frames[f])))
for(let i=0;i<mix.length;i++) mix[i]=.74*tanh(1.39*mix[i])*Math.max(0,Math.min(1,(mix.length-i-2880)/11000))
assert.ok(mix.every(Number.isFinite))
save('grooves.f32',new Uint8Array(mix.buffer))
save('beats.json',JSON.stringify(anchors))
save('frames.txt',frames.map(f=>`file 'tiles/${f}.png'`).join('\n'))
save('grooves.vf',filters.join(',\n'))
