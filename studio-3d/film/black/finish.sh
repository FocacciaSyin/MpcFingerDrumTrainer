#!/bin/bash
set -eu
cd /film
font=/usr/share/fonts/truetype/liberation
ffmpeg -y -v error -i silent.mp4 -i pulse.wav -map 0:v -map 1:a -vf "
hqdn3d=2.4:2.1:3.2:2.5,
drawtext=fontfile=$font/LiberationMono-Bold.ttf:text='A K A I   /   P R O F E S S I O N A L':fontsize=15:fontcolor=0xff5345:x=112:y=274:alpha='clip((t-5.65)*4,0,1)',
drawtext=fontfile=$font/LiberationSans-Bold.ttf:text='MPC':fontsize=78:fontcolor=0xf1ece1:x=108:y='317+24*exp(-14*max(0,t-5.75))':alpha='clip((t-5.75)*5,0,1)',
drawtext=fontfile=$font/LiberationSans-Bold.ttf:text='SAMPLE':fontsize=78:fontcolor=0xf1ece1:x=108:y='395+24*exp(-14*max(0,t-6))':alpha='clip((t-6)*6,0,1)',
fade=out:s=182:n=9,format=yuv420p" -threads 4 -c:v libx264 -crf 15 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 224k -movflags +faststart aftertouch.mp4
ffmpeg -v error -xerror -i aftertouch.mp4 -f null -
ffprobe -v error -count_frames -show_entries stream=codec_name,duration,nb_read_frames,start_time,width,height,sample_rate,avg_frame_rate -of json aftertouch.mp4 | tee streams.json
jq -e '.streams | length==2 and .[0].nb_read_frames=="192" and .[1].codec_name=="aac" and all(.[]; .duration=="8.000000" and .start_time=="0.000000")' streams.json
ffmpeg -y -v error -i aftertouch.mp4 -vf "select=eq(n\,4)+eq(n\,29)+eq(n\,39)+eq(n\,58)+eq(n\,60)+eq(n\,72)+eq(n\,93)+eq(n\,96)+eq(n\,108)+eq(n\,122)+eq(n\,144)+eq(n\,172),scale=416:234,tile=3x4" -frames:v 1 board.png
ffmpeg -y -v error -i aftertouch.mp4 -vf "select=between(n\,68\,75)+between(n\,92\,99)+between(n\,141\,148),scale=288:162,tile=4x6" -frames:v 1 contact.png
ffmpeg -y -v error -i aftertouch.mp4 -ac 1 -ar 48000 -f s16le decoded.pcm
SDL_AUDIODRIVER=dummy SDL_VIDEODRIVER=dummy ffplay -autoexit -stats -sync audio aftertouch.mp4 2>play.log
