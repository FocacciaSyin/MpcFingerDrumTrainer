#!/bin/sh
set -eu
dir=$(realpath "$1")
cd "$(dirname "$0")"
podman run --rm --network=none --cpus 4 --user 0 \
    -v "$dir:/film" -v "$PWD:/art:ro" localhost/mpc-film:dev bash -ec '
    cp /art/aftertouch.blood src/examples/flagship/
    ./scripts/bloodshot verify aftertouch
    cp target/aftertouch /film/engine
    target/aftertouch --stills /film/key --at f0,f23,f35,f36,f58,f60,f72,f93,f96,f116,f144,f191 --size 384x216 --scale 1
    ffmpeg -y -v error -pattern_type glob -i "/film/key/*.png" -vf tile=3x4 -frames:v 1 /film/key.png
    '
