set -eu
mkdir -p /tmp/flow /tmp/frames
cp /art/link/flow/*.blood /tmp/flow
cd /tmp/flow
blood test .
blood check .
blood lint
blood build . --release -o /tmp/stream
if [ "${1:-}" = render ]; then
    seq 0 95 | xargs -P 7 -I@ bash -ec '/tmp/stream @ > /tmp/frames/@.rgb'
    for i in {0..95}; do cat "/tmp/frames/$i.rgb"; done | ffmpeg -y -v error -f rawvideo -pixel_format rgb24 -video_size 1280x720 -framerate 24 -i - -vf 'scale=out_color_matrix=bt709,format=yuv420p' -c:v libx264 -crf 11 /film/flow.mp4
else
    for i in 26 52 68 75; do /tmp/stream "$i"; done | ffmpeg -y -v error -f rawvideo -pixel_format rgb24 -video_size 1280x720 -i - -vf scale=640:360,tile=2x2 -frames:v 1 /film/flow.png
fi
