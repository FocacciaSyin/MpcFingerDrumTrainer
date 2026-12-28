#!/bin/sh
set -eu
dir=$(realpath "$1")
cd "$(dirname "$0")"
podman run --rm --network=none --cpus 4 --user 0 \
    -v "$dir:/film" -v "$PWD:/art:ro" localhost/mpc-film:dev bash -ec '
    if [ "$1" = render ]; then
        mkdir -p target
        install /film/engine target/aftertouch
        target/aftertouch --lint --json > /film/lint.json
        time target/aftertouch --render /film/silent.mp4 --size 1280x720 --scale 1 --backend ffmpeg --no-audio
    fi
    bash /art/finish.sh
    ' bash "${2:-render}"
