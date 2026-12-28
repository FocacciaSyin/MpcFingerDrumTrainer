param([Parameter(Mandatory)][string]$Dir)
$ErrorActionPreference = 'Stop'
$audio = [IO.File]::ReadAllBytes((Join-Path $Dir 'decoded.pcm'))
$events = (Get-Content "$PSScriptRoot/aftertouch.blood" -Raw) -split 'priv fn hits\(\)' | Select-Object -Last 1
$frames = @(36) + @([regex]::Matches(($events -split 'priv fn draw_shot')[0],'\((\d+),\d+\)') | ForEach-Object { [int]$_.Groups[1].Value })
if ($frames.Count -ne 17 -or $audio.Length -lt 768000) { throw '音軌或事件表不完整' }
foreach ($frame in $frames) {
    $energy = foreach ($offset in -1,0) {
        $sum = 0.0
        $start = $frame*2000 + $offset*960
        for ($i = $start; $i -lt $start+960; $i++) {
            $value = [BitConverter]::ToInt16($audio,2*$i)/32768.0
            $sum += $value*$value
        }
        [math]::Round(10*[math]::Log10(1e-12+$sum/960),1)
    }
    "f${frame}: $($energy[0]) -> $($energy[1]) dBFS"
    if ($energy[1] -lt -45 -or $energy[1] -lt $energy[0]+2) { throw "請檢查第 $frame 幀" }
}
