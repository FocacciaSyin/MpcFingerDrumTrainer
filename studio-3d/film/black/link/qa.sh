set -eu
dir=$(mktemp -d)
ffmpeg -v error -xerror -nostdin -threads 3 -i "/film/$1.mp4" -map 0:v -fps_mode passthrough -threads 3 -start_number 0 "$dir/%06d.png" -map 0:a -c:a pcm_s16le "$dir/audio.wav"
./scripts/bloodshot qa --frames "$dir" --fps 24 --audio "$dir/audio.wav" --json >"/film/$1-qa.json" || { head -c 600 "/film/$1-qa.json"; exit 1; }
head -c 600 "/film/$1-qa.json"
