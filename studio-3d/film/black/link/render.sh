set -eu
export BLOODSHOT_TRACE=cpu
target/link --lint --json >/film/lint.json
render() {
    target/link --render "/film/$1.mp4" --from "f$2" --to "f$3" --size "$4" --scale 1 --backend ffmpeg --no-audio >"/film/$1.log" 2>&1 || { tail -10 "/film/$1.log"; exit 1; }
    tail -1 "/film/$1.log"
}
if [ "${1:-}" = scout ]; then
    render test 255 271 640x360
    SDL_AUDIODRIVER=dummy SDL_VIDEODRIVER=dummy ffplay -autoexit -v error /film/test.mp4
    ffmpeg -v error -y -i /film/test.mp4 -vf 'crop=320:210:160:150,tile=4x4' -frames:v 1 /film/test.png
else
    render wire 0 120 1280x720
    render play 168 408 1280x720
    render end 408 480 1280x720
fi
