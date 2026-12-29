#!/bin/sh
set -eu
cd "$(dirname "$0")"
podman run --rm --network=none --user 0 -v "$PWD:/art:ro" -v "$PWD/../../../wwwroot:/web" \
  -w /tmp localhost/mpc-film:dev sh -ec '
    cp /art/*.blood .
    blood test .
    blood check .
    blood lint
    blood build . --release -o /tmp/wear
    /tmp/wear > wear.rgb
    ffmpeg -v error -f rawvideo -pixel_format rgb24 -video_size 512x512 -i wear.rgb -frames:v 1 -q:v 3 wear.jpg
    cp wear.jpg /web/practice-wear.jpg
  '
