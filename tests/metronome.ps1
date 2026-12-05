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
window.played = [];
const pitches = new WeakMap();
const setPitch = AudioParam.prototype.setValueAtTime;
AudioParam.prototype.setValueAtTime = function (value, time) {
    pitches.set(this, value);
    return setPitch.call(this, value, time);
};
const start = OscillatorNode.prototype.start;
OscillatorNode.prototype.start = function (...args) {
    played.push(pitches.get(this.frequency));
    return start.apply(this, args);
};
'@
    Browser eval $trace
    Browser find role checkbox click --name "節拍聲"
    Browser find role button click --name "▶ PLAY 開始跟打"
    Browser wait --fn 'document.querySelector("#playhead").textContent.startsWith("預備 · 3")' --timeout 5000
    Browser eval 'if (played.length) throw new Error("關閉節拍聲後，預備音仍然發聲"); true;'
    Browser wait --fn '!!document.querySelector(".pad.kick.hit")' --timeout 5000
    Browser eval 'if (played.length) throw new Error("關閉節拍聲後，跟打仍然發聲"); true;'

    Browser find role checkbox click --name "示範鼓聲"
    Browser wait --fn 'played.length > 0' --timeout 4000
    Browser eval 'if (played.some(value => value >= 880)) throw new Error("示範鼓聲混入節拍聲"); true;'
    Browser find role checkbox click --name "節拍聲"
    Browser wait --fn 'played.some(value => value >= 880)' --timeout 3000
    Browser find role button click --name "■ STOP"
} finally {
    agent-browser --session $session close
}
