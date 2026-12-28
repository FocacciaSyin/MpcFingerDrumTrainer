import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
const out=process.argv[2]
const font='/usr/share/fonts/truetype/liberation/Liberation'
const text=(s,x,y,pt,mono=false,alpha='1',when='1')=>
  `drawtext=fontfile=${font}${mono?'Mono':'Sans'}-Bold.ttf:text='${s}':fontcolor=${mono?'0xff5949':'0xf1ece1'}:fontsize=${pt}:x='${x}':y='${y}':alpha='${alpha}':enable='${when}'`
const titles=[
  text('M A D E   W I T H',109,247,19,true,'clip((t-.29)*4,0,1)'),
  text('BLOOD',102,'289+19*exp(-9*max(t-.54,0))',94,false,'clip((t-.54)*5,0,1)'),
  text('+  BLOODSHOT',106,'402+18*exp(-9*max(t-1.08,0))',64,false,'clip((t-1.08)*5,0,1)')
]
const graphics=[
  text('U S B - C    /    D A T A',66,636,20,true,'clip(t*6,0,1)','lt(t,1.5)'),
  text('M P C   S A M P L E',66,595,26,false,'clip(t*6,0,1)','lt(t,1.5)'),
  text('U S B - C    /    M I D I',66,636,20,true,'clip((t-1.5)*6,0,1)','between(t,1.5,2.99)'),
  text('L A P T O P',66,595,26,false,'clip((t-1.5)*6,0,1)','between(t,1.5,2.99)'),
  text('O N E   C A B L E',76,97,18,true,'clip((t-3)*5,0,1)','gte(t,3)'),
  text('USB MIDI',73,136,54,false,'clip((t-3.15)*5,0,1)','gte(t,3)')
]
const end=[
  text('M P C    /    S A M P L E','(w-text_w)/2',246,19,true,'clip((t-1)*5,0,1)'),
  text('MPC FINGER DRUM TRAINER','(w-text_w)/2','321+16*exp(-10*max(0,t-1.13))',71,false,'clip((t-1.13)*5,0,1)')
]
const graph=`
[0:v]${titles.join(',')},fade=in:s=0:n=6,fade=out:s=85:n=10[credit];
[1:v]hqdn3d=2.4:2.1:3.2:2.5,${graphics.join(',')}[line];
[2:v]hqdn3d=2.4:2.1:3.2:2.5[push];
[3:v]scale=1280:720:out_color_matrix=bt709,setsar=1,format=yuv420p,hqdn3d=2.4:2.1:3.2:2.5,fps=24[matte];
[4:v]hqdn3d=2.4:2.1:3.2:2.5[practice];
[5:v]hqdn3d=2.4:2.1:3.2:2.5,fade=out:s=16:n=14,${end.join(',')},fade=out:s=65:n=6[title];
[credit][line][push][matte][practice][title]concat=n=6:v=1:a=0,fps=24,format=yuv420p[out]`
writeFileSync(join(out,'edit.txt'),graph)
