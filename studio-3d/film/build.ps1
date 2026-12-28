$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$root = Resolve-Path "$PSScriptRoot/../../.."
$dir = New-Item -Type Directory -Force "$env:TEMP/opencode/film-build"
if ((git -C "$root/Bloodshot" rev-parse HEAD) -ne 'e8994a264df4c63363489a00187d869a36f1b81b' -or
    (git -C "$root/Blood" rev-parse HEAD) -ne (Get-Content "$root/Bloodshot/scripts/BLOOD_SHA")) {
    throw '請核對 mpc-film 指定的兩個官方版本'
}
function Download($url, $name, $digest) {
    $path = Join-Path $dir $name
    if (!(Test-Path $path)) { Invoke-WebRequest $url -OutFile $path }
    if ((Get-FileHash $path).Hash -ne $digest) { throw "$name 校驗失敗" }
}
$archive = 'blood-0.0.23-linux-x86_64.tar.gz'
Download "https://github.com/anomalyco/blood/releases/download/v0.0.23/$archive" $archive '22BC7B4896607DFC0D69DAB91DB54416B94367B81646E77D12054F682866EC9A'
Download 'https://github.com/gfx-rs/wgpu-native/releases/download/v29.0.1.1/wgpu-linux-x86_64-release.zip' 'wgpu.zip' '95A4D90C071005A98D03EAB348BEAA6B07E16EB00D1DCDB9F8348F75EB97EC5A'
git -C "$root/Bloodshot" archive -o "$dir/shot.tar" HEAD
git -C "$root/Blood" archive -o "$dir/pkg.tar" HEAD pkg
Copy-Item "$PSScriptRoot/Containerfile" $dir
wsl -d podman-machine-default --cd $dir.FullName --exec podman build --pull=never -t localhost/mpc-film:dev .
