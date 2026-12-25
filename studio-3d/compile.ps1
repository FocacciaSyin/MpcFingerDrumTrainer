$ErrorActionPreference = 'Stop'
podman build -q -t localhost/blood-web:0.0.19 $PSScriptRoot
if ($LASTEXITCODE) { exit $LASTEXITCODE }
# 在容器的 Linux 檔案系統編譯 Blood WASM，避免 Windows 掛載權限問題。
podman run --rm -v "${PSScriptRoot}:/model" -v mpc-model-cache:/workspace/.blood localhost/blood-web:0.0.19 -ec 'cp /model/workspace.blood /model/package.lock .; cp -r /model/core /model/web .; blood pkg fetch; blood build web --emit cdylib --target wasm32-unknown-unknown -o /model/mpc.wasm'
exit $LASTEXITCODE
