param([string]$Url = "http://127.0.0.1:5278/")

$ErrorActionPreference = "Stop"
$session = "mpc-lesson-nav-$([Guid]::NewGuid().ToString('N').Substring(0, 8))"

function Browser {
    agent-browser --session $session @args
    if ($LASTEXITCODE -ne 0) { throw "agent-browser $($args[0]) failed" }
}

try {
    Browser open $Url
    Browser set device "iPhone 14"
    Browser reload
    $test = @'
const display = document.querySelector("#lesson-display");
const send = (type, x, y) => display.dispatchEvent(new PointerEvent(type, {
    pointerId: 1, pointerType: "touch", isPrimary: true, clientX: x, clientY: y,
}));
const swipe = (dx, dy) => {
    send("pointerdown", 140, 150);
    send("pointerup", 140 + dx, 150 + dy);
};
const expectLesson = (number) => {
    if (document.querySelector("#lesson-number").textContent !== `LESSON ${number}`) {
        throw new Error(`應停在第 ${number} 課`);
    }
};
swipe(90, 0);
swipe(-12, 0);
swipe(-50, 100);
expectLesson("01");
send("pointerdown", 140, 150);
send("pointercancel", 125, 100);
send("pointerup", 40, 150);
expectLesson("01");
swipe(-90, 0);
expectLesson("02");
swipe(90, 0);
expectLesson("01");
for (let i = 0; i < 12; i++) swipe(-90, 0);
expectLesson("12");
if (!document.querySelector("#next-lesson").disabled || !document.querySelector("#weeks details:last-child").open) {
    throw new Error("末課箭頭或課程清單狀態錯誤");
}
true;
'@
    Browser eval $test
    Browser reload
    Browser wait --fn 'document.querySelector("#lesson-number").textContent === "LESSON 12"' --timeout 3000
    Browser find role button click --name "上一課"
    Browser wait --fn 'document.querySelector("#lesson-number").textContent === "LESSON 11"' --timeout 3000
    Browser find role button click --name "下一課"
    Browser wait --fn 'document.querySelector("#lesson-number").textContent === "LESSON 12"' --timeout 3000
    Browser open ([Uri]::new([Uri]$Url, "learn.html").AbsoluteUri)
    Browser find role button click --name "04 錄一段自己的節奏"
    $recordingBack = @'
const tick = () => new Promise(requestAnimationFrame);
const card = document.querySelector(".learn-card");
const next = () => card.querySelector(".primary");
const previous = () => card.querySelector(".learn-actions button");
const press = async (id) => {
    document.getElementById(id).dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await tick();
};
await press("pad-9");
if (next().disabled) throw new Error("未選到 PAD 9");
next().click();
await tick();
await press("seq-record");
if (next().disabled) throw new Error("未進入待錄");
next().click();
await tick();
previous().click();
await tick();
previous().click();
await tick();
if (document.getElementById("seq-record").getAttribute("aria-pressed") !== "false" || !next().disabled) {
    throw new Error("退回選段時應取消待錄，並等待重選段落");
}
await press("pad-9");
if (next().disabled) throw new Error("回到第一步後，敲 PAD 9 應解鎖下一步");
true;
'@
    Browser eval "(async () => { $recordingBack })()"
} finally {
    agent-browser --session $session close
}
