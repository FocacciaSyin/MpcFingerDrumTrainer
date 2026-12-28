set -eu
cd /film
if [ ! -f /tmp/tiles/191.png ]; then
    mkdir -p /tmp/tiles
    ffmpeg -v error -y -threads 3 -i original-plate.mp4 -vf hqdn3d=2.4:2.1:3.2:2.5 -start_number 0 -threads 3 /tmp/tiles/%d.png
fi
cp frames.txt /tmp/frames.txt
ffmpeg -v error -y -r 24 -f concat -i /tmp/frames.txt -f f32le -ar 48000 -ac 2 -i grooves.f32 \
    -filter_script:v grooves.vf -threads 4 -pix_fmt yuv420p -c:v libx264 -crf 15 -preset fast \
    -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 224k -movflags +faststart \
    -metadata title='AFTERTOUCH / Three Grooves' Three-Grooves.mp4
ffmpeg -v error -y -i Three-Grooves.mp4 -vf "select=eq(mod(n\,192)\,25)+eq(mod(n\,192)\,72)+eq(mod(n\,192)\,157),scale=480:270,tile=3x3" -frames:v 1 grooves.png
ffmpeg -v error -y -i Three-Grooves.mp4 -map 0:a -f f32le grooves-decoded.f32 -map 0:v -f null -
ffmpeg -hide_banner -i Three-Grooves.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -14
ffprobe -v error -count_frames -show_entries stream=codec_name,duration,nb_read_frames,width,height,channels -of json Three-Grooves.mp4 | tee grooves.json
jq -e '.streams | length==2 and .[0].nb_read_frames=="576" and .[1].channels==2 and all(.[]; .duration=="24.000000")' grooves.json
