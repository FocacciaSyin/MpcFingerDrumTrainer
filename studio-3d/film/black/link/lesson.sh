set -eu
target/link --render /film/lesson.mp4 --from f120 --to f168 --size 1280x720 --scale 1 --backend ffmpeg --no-audio >/film/lesson.log 2>&1 || { tail -10 /film/lesson.log; exit 1; }
tail -1 /film/lesson.log
