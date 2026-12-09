param([string]$Url = "http://127.0.0.1:5278/")

$ErrorActionPreference = "Stop"
$session = "mpc-fullscreen-$([Guid]::NewGuid().ToString('N').Substring(0, 8))"

function Browser {
    agent-browser --session $session @args
    if ($LASTEXITCODE -ne 0) { throw "agent-browser $($args[0]) failed" }
}

try {
    Browser open about:blank
    Browser set viewport 375 667
    Browser open $Url
    Browser find role button click --name "全螢幕練習" --exact
    Browser wait ".practice-focus" --timeout 5000
    $spacing = @'
const toolbar = document.querySelector(".practice-focus .practice-toolbar");
const exitButton = document.getElementById("practice-fullscreen");
const dividerTop = toolbar.getBoundingClientRect().bottom - parseFloat(getComputedStyle(toolbar).borderBottomWidth);
const gap = dividerTop - exitButton.getBoundingClientRect().bottom;
if (gap < 4) throw new Error(`退出全螢幕按鈕與分隔線只隔 ${gap}px`);
true;
'@
    Browser eval -b ([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($spacing)))
    Browser find role button click --name "退出全螢幕" --exact
    Browser wait --fn '!document.querySelector(".practice-focus")' --timeout 5000
} finally {
    agent-browser --session $session close
}
