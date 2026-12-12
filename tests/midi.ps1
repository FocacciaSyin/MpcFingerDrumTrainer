param([string]$Url = "http://127.0.0.1:5278/")

$ErrorActionPreference = "Stop"
$session = "mpc-midi-$([Guid]::NewGuid().ToString('N').Substring(0, 8))"

function Browser {
    agent-browser --session $session @args
    if ($LASTEXITCODE -ne 0) { throw "agent-browser $($args[0]) failed" }
}

$mock = @'
window.mpc = {
    id: "test-mpc", name: "MPC Sample (測試)", state: "connected", type: "input",
    open: async () => {},
};
window.midiAccess = { inputs: new Map([[mpc.id, mpc]]) };
Object.defineProperty(navigator, "requestMIDIAccess", { value: async () => midiAccess });
window.sendMidi = (...data) => mpc.onmidimessage({ data: Uint8Array.from(data), timeStamp: window.midiTimeStamp ?? 123.45 });
'@

try {
    Browser open $Url
    Browser eval $mock
    Browser find text "MIDI 實機連動" click
    Browser find role button click --name "連接 USB MIDI"
    Browser wait --fn 'document.querySelector("#midi-status").textContent.startsWith("已連接")' --timeout 3000
    Browser wait --fn 'document.querySelector("#midi-manual").hidden && document.querySelector("#midi-status").textContent.includes("Pad 已自動對應")' --timeout 3000
    Browser eval 'sendMidi(0xf8); sendMidi(0xfb); if (document.querySelector("#play").disabled) throw new Error("時鐘或 Continue 不應啟動練習"); sendMidi(0xfa);'
    Browser wait --fn 'document.querySelector("#stop").disabled === false && document.querySelector("#playhead").textContent.startsWith("預備")' --timeout 3000
    Browser wait --fn 'document.querySelector("#playhead").textContent.startsWith("預備 · 2")' --timeout 3000
    Browser eval 'sendMidi(0xfa); if (!document.querySelector("#playhead").textContent.startsWith("預備 · 2")) throw new Error("重複 Start 不應重置拍點"); sendMidi(0xfc); sendMidi(0xfc);'
    Browser wait --fn '!document.querySelector("#play").disabled && document.querySelector("#stop").disabled && document.querySelector("#playhead").textContent === "準備跟打"' --timeout 3000
    Browser eval 'window.midiTimeStamp = performance.now(); sendMidi(0xfa); sendMidi(0x90, 36, 100);'
    Browser wait --fn 'document.querySelector("#playhead").textContent.startsWith("預備") && document.querySelector("#hit-feedback").textContent.includes("待四拍")' --timeout 3000
    Browser wait --fn '(() => { if (document.querySelector("#playhead").textContent !== "第 1 小節 · 1") return false; window.midiTimeStamp = performance.now(); sendMidi(0x90, 37, 100); return true; })()' --timeout 6000
    Browser eval 'const feedback = document.querySelector("#hit-feedback").textContent; if (!feedback.includes("打錯 Pad；應打 Pad 01")) throw new Error(feedback); sendMidi(0xfc); delete window.midiTimeStamp;'
    Browser eval 'async () => {
      const state = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, "state");
      const resume = AudioContext.prototype.resume;
      let release;
      try {
        Object.defineProperty(BaseAudioContext.prototype, "state", { configurable: true, get: () => "suspended" });
        AudioContext.prototype.resume = () => new Promise(resolve => { release = resolve; });
        sendMidi(0xfa);
        if (!release) throw new Error("未進入等待音訊路徑");
        sendMidi(0xfc);
      } finally {
        Object.defineProperty(BaseAudioContext.prototype, "state", state);
        AudioContext.prototype.resume = resume;
        release?.();
      }
      await Promise.resolve();
      if (document.querySelector("#play").disabled) throw new Error("STOP 後，不應延遲啟動");
    }'
    Browser eval '{ sendMidi(0x90, 37, 127); const pad = document.querySelector("[data-pad=\"2\"]"); const glow = pad.getAnimations().find(a => a.id === "midi-hit"); glow.currentTime = 30; if (getComputedStyle(pad).backgroundColor !== "rgb(18, 97, 72)" || getComputedStyle(pad).backgroundImage !== "none") throw new Error("Pad 02 沒有整塊亮起"); }'
    Browser eval 'for (const [note, bank, pad] of [[36,"A",1],[51,"A",16],[52,"B",1],[60,"B",9],[67,"B",16],[68,"C",1],[83,"C",16],[84,"D",1],[99,"D",16],[100,"E",1],[115,"E",16],[116,"F",1],[127,"F",12],[0,"F",13],[3,"F",16],[4,"G",1],[19,"G",16],[20,"H",1],[35,"H",16]]) { sendMidi(0x90, note, 100); if (document.querySelector("#midi-bank").textContent !== `BANK ${bank}` || !document.querySelector("#midi-hit").textContent.includes(`Pad ${String(pad).padStart(2,"0")}`) || !document.querySelector(`[data-pad="${pad}"]`).getAnimations().some(a => a.id === "midi-hit")) throw new Error(`Note ${note} 未對應 Bank ${bank} Pad ${pad}`); }'
    Browser eval 'const before = document.querySelector("#midi-hit").textContent; sendMidi(0xf8); sendMidi(0x80, 36, 99); sendMidi(0x90, 36, 0); if (document.querySelector("#midi-hit").textContent !== before) throw new Error("不應接受時鐘或放開事件");'
    Browser eval 'mpc.name = "其他 MIDI 裝置";'
    Browser find role button click --name "連接 USB MIDI"
    Browser find role button click --name "用下一次敲擊設定對應"
    Browser eval 'sendMidi(0x91, 36, 100); const pad = document.querySelector(".pad.kick"); if (!pad.getAnimations().some(a => a.id === "midi-hit")) throw new Error("大鼓未亮燈"); true;'
    Browser reload
    Browser eval $mock
    Browser eval 'mpc.name = "其他 MIDI 裝置";'
    Browser find text "MIDI 實機連動" click
    Browser find role button click --name "連接 USB MIDI"
    Browser wait --fn 'document.querySelector("#midi-binding").textContent.includes("通道 2 · Note 36")' --timeout 3000
    Browser wait --fn '!document.querySelector("#midi-learn").disabled' --timeout 3000
    Browser eval 'sendMidi(0x90, 36, 100); if (document.querySelector("#midi-hit").textContent.includes("大鼓")) throw new Error("鼓聲配對不應套用到其他通道"); sendMidi(0x91, 36, 100); if (!document.querySelector("#midi-hit").textContent.includes("大鼓")) throw new Error("重新載入後未能配對");'
    Browser eval 'mpc.state = "disconnected"; midiAccess.onstatechange({ port: mpc }); if (!document.querySelector("#midi-learn").disabled || mpc.onmidimessage !== null) throw new Error("拔除後未清理");'
    Browser find role link click --name "開啟 MIDI Debug Mode"
    Browser eval $mock
    Browser find role button click --name "連接 USB MIDI"
    Browser wait --fn 'document.querySelector("#midi-status").textContent.startsWith("已連接")' --timeout 3000
    Browser eval 'sendMidi(0x91, 36, 100); sendMidi(0x81, 36, 0); sendMidi(0xb2, 74, 64); sendMidi(0xf8); const rows = Array.from(document.querySelector("#midi-log").rows, row => Array.from(row.cells, cell => cell.textContent).join("|")); if (JSON.stringify(rows) !== JSON.stringify(["123.45|—|Timing Clock (0xF8)|—|—|F8","123.45|3|Control Change (0xB2)|CC 74|64|B2 4A 40","123.45|2|Note Off (0x81)|Note 36|0|81 24 00","123.45|2|Note On (0x91)|Note 36|100|91 24 64"])) throw new Error(rows.join("\n"));'
    Browser eval 'for(let i = 0; i < 205; i++) sendMidi(0xf8); if (document.querySelector("#midi-log").rows.length !== 200) throw new Error("紀錄上限不符");'
    Browser find role button click --name "清除紀錄"
    Browser wait --fn 'document.querySelector("#midi-log").rows.length === 0' --timeout 3000
} finally {
    agent-browser --session $session close
}
