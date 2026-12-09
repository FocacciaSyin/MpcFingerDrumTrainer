param([string]$Url = "http://127.0.0.1:5278/")

$ErrorActionPreference = "Stop"
$session = "mpc-metronome-$([Guid]::NewGuid().ToString('N').Substring(0, 8))"

function Browser {
    agent-browser --session $session @args
    if ($LASTEXITCODE -ne 0) { throw "agent-browser $($args[0]) failed" }
}

try {
    Browser open $Url
    $trace = @'
window.played = 0;
const start = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.context instanceof AudioContext) played++;
    return start.apply(this, args);
};
window.cues = () => {
    const entries = JSON.parse(localStorage.getItem("mpc-diagnostics-v1") ?? "[]");
    const run = entries.findLast(({ event }) => event === "play");
    return entries.filter(({ event, runId }) => event === "audio-cue" && runId === run?.runId);
};
'@
    Browser eval $trace
    Browser find role checkbox click --name "節拍聲"
    Browser find role button click --name "▶ PLAY 開始跟打"
    Browser wait --fn 'document.querySelector("#playhead").textContent.startsWith("預備 · 3")' --timeout 5000
    Browser eval 'if (played) throw new Error("關閉節拍聲後，預備音仍然發聲"); true;'
    Browser wait --fn '!!document.querySelector(".pad.kick.hit")' --timeout 5000
    Browser eval 'if (played) throw new Error("關閉節拍聲後，跟打仍然發聲"); true;'

    Browser find role checkbox click --name "示範鼓聲"
    Browser wait --fn 'played > 0 && cues().some(cue => cue.source === "demo")' --timeout 4000
    Browser eval 'if (cues().some(cue => cue.source === "metronome")) throw new Error("示範鼓聲混入節拍聲"); true;'
    Browser find role checkbox click --name "節拍聲"
    Browser wait --fn 'cues().some(cue => cue.source === "metronome")' --timeout 3000
    Browser find role button click --name "■ STOP"
} finally {
    agent-browser --session $session close
}
