set -eu
cd /film
ffmpeg -y -v error -i flow.mp4 -i wire.mp4 -i lesson.mp4 -framerate 2 -i matte/%d.png \
    -i play.mp4 -i end.mp4 -filter_complex_script edit.txt -map '[out]' -threads 5 \
    -c:v libx264 -crf 15 -preset fast -colorspace bt709 -color_trc bt709 -color_primaries bt709 -video_track_timescale 12288 extra.mp4
ffmpeg -v error -y -i /art/aftertouch.mp4 -an -c:v copy intro.mp4
cat >cut.txt <<'EOF'
file 'intro.mp4'
duration 8
file 'extra.mp4'
EOF
ffmpeg -v error -y -f concat -i cut.txt -i /art/aftertouch.mp4 -f f32le -ar 48000 -ac 2 -i score.f32 \
    -filter_complex '[1:a]atrim=end_sample=384000,volume=1-0.48*exp(-110*(t-1.91)*(t-1.91)):eval=frame[a];[a][2:a]concat=n=2:v=0:a=1[sound]' -map 0:v -map '[sound]' \
    -c:v copy -c:a aac -b:a 224k -metadata title='AFTERTOUCH / MPC Finger Drum Trainer' -movflags +faststart Aftertouch-Link.mp4
ffmpeg -v error -xerror -y -i Aftertouch-Link.mp4 -map 0:a -f f32le link-decoded.f32 -map 0:v -f null -
ffprobe -v error -count_frames -show_entries stream=codec_name,duration,nb_read_frames,width,height,channels -of json Aftertouch-Link.mp4 | tee link.json
jq -e '.streams | length==2 and .[0].nb_read_frames=="864" and .[1].channels==2 and all(.[]; .duration=="36.000000")' link.json
ffmpeg -v error -y -i Aftertouch-Link.mp4 -vf 'select=eq(n\,26)+eq(n\,93)+eq(n\,171)+eq(n\,235)+eq(n\,266)+eq(n\,302)+eq(n\,315)+eq(n\,350)+eq(n\,390)+eq(n\,444)+eq(n\,476)+eq(n\,505)+eq(n\,532)+eq(n\,552)+eq(n\,576)+eq(n\,648)+eq(n\,752)+eq(n\,788)+eq(n\,799)+eq(n\,840),scale=416:234,tile=4x5' -frames:v 1 board.png
ffmpeg -v error -y -i Aftertouch-Link.mp4 -vf 'select=between(n\,311\,315)+between(n\,347\,351)+between(n\,646\,650)+between(n\,786\,790),scale=352:198,tile=5x4' -frames:v 1 contact.png
ffmpeg -v error -y -i /art/aftertouch.mp4 -i Aftertouch-Link.mp4 -filter_complex '[1:v]trim=end_frame=192[v];[0:v][v]ssim=stats_file=intro-ssim.log:shortest=1' -f null -
awk '{split($5,a,":");if(a[2]!=1)exit 1} END {print NR,"frames";if(NR!=192)exit 1}' intro-ssim.log
ffmpeg -v error -y -ss 19 -i Aftertouch-Link.mp4 -framerate 2 -i matte/%d.png -filter_complex '[0:v]trim=end_frame=96,crop=800:600:240:30[a];[1:v]scale=1280:720:out_color_matrix=bt709,format=yuv420p,crop=800:600:240:30,fps=24[b];[a][b]ssim=stats_file=matte.log:shortest=1' -f null -
awk '{split($2,a,":");if(NR==1 || a[2]<m)m=a[2]} END {print NR,"frames, min Y SSIM",m;exit !(NR==96 && m>0.96)}' matte.log
ffmpeg -v error -y -ss 23 -i Aftertouch-Link.mp4 -t 10 -vf 'crop=640:520:320:200' -pix_fmt rgb24 -f rawvideo hand.rgb
ffmpeg -hide_banner -i Aftertouch-Link.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -14
