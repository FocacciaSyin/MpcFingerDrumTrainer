#!/bin/sh
set -eu
cd "$(dirname "$0")"
podman run --rm --network=none -v "$PWD:/src:ro" -v "$PWD/../../wwwroot:/out" localhost/blood-web:0.0.19 -ec '
  cp /src/*.blood .
  # 原生測試使用系統連結器，只有 WASM 需要匯入瀏覽器函式。
  sed -i "/ld_flags/d" package.blood
  blood test .
  cp /src/package.blood .
  blood check .
  blood lint
  blood build . --release --emit cdylib --target wasm32-unknown-unknown -o /out/practice-effects.wasm
'
