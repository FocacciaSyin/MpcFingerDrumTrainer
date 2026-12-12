# Akai MPC Sample：USB MIDI 與手指鼓練習站

查證日期：2026-12-05。設定依官方文件；實機訊息另見 [MIDI 測試紀錄](../troubleshooting/midi-debug-test-log.md)。手機橋接未實測。

## USB MIDI 直連

1. 用可傳資料的 USB-C 線把 MPC Sample 接到電腦。在 MPC 用 **SHIFT + Pad 8** 設 `MIDI Port = USB`、`Pad MIDI Out = Always`。
2. 在連接 MPC 的電腦用 Chrome 或 Edge 開啟[練習站](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)，展開「MIDI 實機連動」，按「連接 USB MIDI」並允許存取。若有多個輸入，選 `MPC Sample`。
3. 敲實機 Pad。網站自動對應 Bank 和 Pad，亮起對應位置並顯示通道、音符與力度。要用實機 PLAY／STOP 控制跟打，請把 `MIDI Sync Out` 設為 `Midi Clock`。
4. 內建課若要改亮燈位置，展開「設定 Pad 對應」選擇大鼓、小鼓和 Hi-hat；使用其他 MIDI 裝置時，先選鼓聲再按「用下一次敲擊設定對應」。自由打擊不需要選音色或設定對應，只依音符顯示 Bank／Pad。
5. 按「開啟 MIDI 監看」，在「MIDI 監看」頁按「連接 USB MIDI」。敲 Pad，確認「音符開啟」的通道、音符和力度。

找不到輸入裝置時，先確認 USB-C 線能傳資料、`MIDI Port` 設為 `USB`。未取得權限時，到網站設定允許 MIDI 後重新連接。無法使用 Web MIDI 時，請在接著 MPC 的電腦用 Chrome 或 Edge 開啟本站。

### 實機 Pad Bank A 對照

依實機測試與回報，以下是 Pad Bank A 已確認的對照：

| 實體 Pad | MIDI Note |
| --- | --- |
| 01 | 36 |
| 02 | 37 |
| 16 | 51 |

### 實機 Pad Bank B 對照

| 實體 Pad | MIDI Note |
| --- | --- |
| 01 | 52 |
| 16 | 67 |

### 實機 Pad Bank C–H 對照

| Bank | 實體 Pad | MIDI Note |
| --- | --- | --- |
| C | 01 | 68 |
| D | 01（按前後文解讀） | 84 |
| E | 01（按前後文解讀） | 100 |
| F | 01（按前後文解讀） | 116 |
| G | 01（按前後文解讀） | 4 |
| H | 01（按前後文解讀） | 20 |

網站收到敲擊後，依各 Bank 的首顆與連號規律顯示 Bank、亮起實體 Pad 位置。A（36–51）、B（52–67）、C（68–83）、D（84–99）、E（100–115）、F（116–127、0–3）、G（4–19）、H（20–35）。A/B 末顆已確認；未量到的 Pad 為推算值，包括 F 的 Pad 13–16 回繞到 0–3。

自由錄製以音符為準，A01 和 B01 分別為 36 和 52。F12 → F13（127 → 0）是推算的邊界；程式測試只能驗證換算，實機驗證請在 MIDI 監看頁逐一敲擊比對。螢幕切 Bank 只換檢視；敲到其他 Bank 時不跳頁，只閃對應 Bank 鍵並顯示實際位置。

### 自由打擊的連線與聲音

- 自由打擊沿用練習頁同一個 MIDI 接收器；工作區顯示連線狀態與重新連接入口。拔掉 MPC 會保留原選擇並顯示斷線，不會自動改錄其他 MIDI 裝置。
- 節拍器、網頁敲擊聲與示範聲各自開關，預設全關；網頁敲擊與回聽都是固定示意聲，不代表實機音色，回聽仍依原始力度。
- 停止錄製、匯入或停止跟打後直接讀譜；第一擊前的前置休止會保留。跟打只看時間與位置，不分左右手。
- 舊 JSON 的 `mapping` 只保留往返，不套用到顯示或發聲；新錄製與 MIDI 匯入會清空。完整操作見[自由打擊與跟打](free-play.md)，本機保存見[我的節奏庫](rhythm-library.md)。

### Free play: connection and sound

- Free play reuses the same MIDI receiver as the practice page and shows its connection status and reconnect entry. Unplugging the MPC keeps the original selection; it never switches to another MIDI input automatically.
- Click, web hit sound and demo have independent switches and start off. The web hit sound and Replay use a fixed cue, not the hardware sound; Replay keeps the original velocities.
- The score preview appears after recording, importing or stopping practice, including lead-in rests before the first hit. Practice judges time and position only, not hands.
- Legacy JSON `mapping` is kept for round-trips only and is not used for display or sound. New recordings and MIDI imports clear it. See [Free play and practice](free-play.md) and [My rhythm library](rhythm-library.md).

## 實作前的查證

Akai 明確記載 USB MIDI 與 Pad 輸出開關；正常演奏時預期收到 MIDI Note On。手冊沒有列出 USB 訊息格式或各 Pad 的音符表，因此 Pad 對照以實測與連號規律為準。

## MPC Sample 的設定及證據

[Akai 官方下載頁][akai-downloads]列出 **v1.4.0 Rev A PDF**、**v1.3 線上版**及 **PC Driver v1.0.1**。以 [v1.4 手冊][akai-guide]第 16 頁（USB-C 接電腦或行動裝置可收送 MIDI）與第 61 頁（MIDI Configuration）為準；[v1.3 線上版也有相同的基本 MIDI 設定][akai-midi]。

1. 用可傳資料的 USB 線把 MPC Sample 直接接到電腦並開機。
2. 在 MPC 按住 **SHIFT** 再按 **Pad 8 – MIDI CONFIG**，將 **MIDI Port** 設成 **USB**；`External` 選的是機背 3.5 mm TRS MIDI 端口。
3. 把 **Pad MIDI Out** 設成 **Always**，先用正常 Pad 演奏畫面、停掉序列和 Note Repeat 做基準測試。手冊列出的選項是 `Never / Always / Empty`，沒有在設定表詳列 `Empty` 的觸發條件；測試已有鼓音的 Pad 時選 `Always`。不用改 `Pad MIDI In` 或 `MIDI Sync Out` 才能送敲擊。
4. **MIDI Out Channel** 可選 **1–16**；測試可明確設成 **1**，這是測試設定，官方設定表未標明出廠預設。查閱的 Akai 手冊與 KB 未公布各 Pad、各 bank 的 MIDI note number 表或重映射規則，不能用其他 MPC 型號的對照表，也不能把網頁的「Pad 1–16」當成 MIDI note number。

**Note On 的證據範圍：** Akai 手冊直接證實可從 Pad 走 USB 送 MIDI；[MIDI Association 的 MIDI 1.0 訊息表][midi-spec]定義演奏起音為 `Note On`（`0x9n`，隨後為 note number、velocity）。這是預期應看到的事件，並非 Akai 公布的 Pad 封包表或本次的實機擷取。手冊第 33 頁的 **Note On / One Shot** 是取樣播放長度設定：按住才繼續播放，或放開後仍播完。它不是第 61 頁的 MIDI 輸出開關。

**模式與韌體：** [Akai FAQ][akai-faq]說 MPC Sample 不支援作為 **MPC 3 Software** 的控制器；同一份 FAQ 的 MIDI 問答只提 TRS，USB MIDI 則由手冊及[官方規格][akai-spec]明載。基本 Pad 輸出不需要進入 MPC 3 控制器模式或 v1.4 的開發者 Beta 功能。**SD Card Access** 期間不能使用其他模式（[Project 手冊][akai-project]），測試前先退出。先確認韌體版本；[Akai 更新 KB][akai-update]有首日更新指引與 v1.4 更新方式。v1.3 線上手冊已有 `Pad MIDI Out`，沒有查到更早韌體的最低支援版本，或所有特殊模式與 bank 的輸出行為。若 Windows 沒列出 MIDI 輸入，可確認線材及設定，再查官方 PC Driver；目前沒有證據表明這套驅動是所有 Windows 組合的普通 USB MIDI 必裝條件。

## Chrome、Edge 與 Web MIDI 網址

[W3C Web MIDI][webmidi]規範以 `navigator.requestMIDIAccess()` 向瀏覽器請求裝置存取，以 `MIDIAccess.inputs` 取得執行該頁面的裝置所能使用的 MIDI 輸入，並監聽 `midimessage`。需要安全情境及網站 MIDI 權限；受 `Permissions-Policy: midi` 阻擋時，使用者同意也無法覆蓋。單純收 Note On 不需要要求 SysEx。[Chrome 平台公告][chrome]說從 Chrome 124 起逐步將一般 MIDI 也納入權限提示；[MDN 相容性資料][compat]列出 Windows Chrome、Chromium Edge、Android Chrome 支援，Safari／iOS Safari 不支援。手機實際相容性要看瀏覽器引擎與作業系統是否將控制器提供為 MIDI 輸入，不能只看品牌名稱。

| 開頁方式 | 能否使用 Web MIDI？ |
| --- | --- |
| 接著 MPC 的電腦開 `http://localhost:5278/` 或 HTTPS 網址 | [Loopback 是安全情境例外][secure]。仍需由電腦辨識 MIDI 輸入，並在瀏覽器授權。 |
| 開一般的非 loopback HTTP 網址 | 一般瀏覽器設定下不行；使用私有網路也不會把普通 HTTP 網頁變成安全情境。 |
| 手機開同一個 HTTPS 網址，MPC 仍接電腦 | 手機瀏覽器無法直接讀取電腦的 USB MIDI 輸入；`localhost` 在手機上只指手機自身。 |
| **Android 手機直接接 MPC**，用 Chrome 開 HTTPS 網頁 | 可作另一條 Web MIDI 測試路線：先確認手機為 USB host、能辨識 MPC 為 MIDI 輸入，再授權網頁；資料由手機本地讀取。此組合未實測。iOS Safari 不適用此路線。 |

## 現有程式與可行橋接

- React 頁面由 Vite 建置成 `dist/` 的靜態網站；[`midi.js`](../../wwwroot/midi.js) 在瀏覽器接收 USB MIDI，[`trainer.js`](../../wwwroot/trainer.js) 負責提示、敲擊回饋和過關進度。
- **驗證 USB MIDI 訊號：** 使用 [Microsoft MIDI Console][ms-midi]（依 Windows 版本與是否裝工具）或 [MIDI-OX][midi-ox]（[inMusic 旗下 Alesis 的監聽操作指南][alesis-monitor]）。先確認出現 MPC 輸入端口；停播、關 Note Repeat，記下韌體、bank、設定的 channel，逐顆敲並放開，記錄 `Pad → channel / note number / velocity` 及放開訊息。再換 bank，確認同一物理 Pad 是否換 note。只看見端口不代表有收到敲擊；只看見 MIDI Clock 也不代表有 Pad Note On。
- **將 MIDI 轉成滑鼠操作：** [Bome MIDI Translator Pro][bome] 可把 MIDI 轉成 Windows 滑鼠／鍵盤操作。可用實測 Note On 模擬點擊網頁的試音 Pad；座標依視窗和版面改變，多 Pad 或密集敲擊的效果需實測。轉成一般字母按鍵不會觸發本站的 Pad。這也不會控制手機上另外開的頁面。
- **將敲擊事件轉送到手機：** 可由接著 MPC 的電腦讀取 MIDI，再用 WebSocket／[ASP.NET Core SignalR][signalr]把敲擊事件推送到手機頁面。手機接收一般網頁訊息，無需手機 Web MIDI，亦可涵蓋 iOS Safari；整條路徑需要新增 MIDI 接收、傳輸端點及前端事件處理，並實測網路與敲擊延遲。
- **手機只當螢幕：** [Chrome 遠端桌面][remote]能從手機查看接著 MPC 的電腦畫面。遠端畫面傳輸延遲需實測。
- **只需要在原生音樂 App 間轉送：** [rtpMIDI][rtpmidi] 或 [Windows MIDI Services 的 RTP-MIDI 預覽傳輸][ms-midi-home]可作網路 MIDI 方案，前提是接著 MPC 的電腦將 USB 輸入路由到網路端口，接收端有相容的原生 App／端口（例如 iOS [Core MIDI 網路工作階段][apple-midi]）。rtpMIDI 作者頁列 Windows 7–10；其他版本需確認支援。這類工具不會單獨讓目前的靜態網頁接收 MIDI，也不能為 Safari 增加 Web MIDI。

[akai-downloads]: https://www.akaipro.com/downloads-and-support/downloads/?product=MPC%20Sample
[akai-guide]: https://cdn.inmusicbrands.com/akai/sample/MPC%20Sample%20-%20User%20Guide%20-%20v1.4.0%20%28RevA%29.pdf
[akai-midi]: https://www.akaipro.com/guides/mpc-sample/midi_configuration.htm
[akai-faq]: https://support.akaipro.com/en/support/solutions/articles/69000876967-mpc-sample-frequently-asked-questions
[akai-update]: https://support.akaipro.com/en/support/solutions/articles/69000877649-mpc-sample-firmware-update
[akai-spec]: https://www.akaipro.com/guides/mpc-sample/technical_specifications.htm
[akai-project]: https://www.akaipro.com/guides/mpc-sample/project.htm
[midi-spec]: https://midi.org/summary-of-midi-1-0-messages
[webmidi]: https://www.w3.org/TR/webmidi/
[chrome]: https://developer.chrome.com/blog/web-midi-permission-prompt
[compat]: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/requestMIDIAccess#browser_compatibility
[secure]: https://www.w3.org/TR/secure-contexts/#is-origin-trustworthy
[ms-midi]: https://microsoft.github.io/MIDI/tools/console/
[ms-midi-home]: https://microsoft.github.io/MIDI/
[midi-ox]: https://www.midiox.com/app.htm#desc
[alesis-monitor]: https://support.alesis.com/support/solutions/articles/69000849168-windows-midi-monitor-walkthrough
[bome]: https://www.bome.com/products/miditranslator
[signalr]: https://learn.microsoft.com/en-us/aspnet/core/signalr/introduction
[remote]: https://support.google.com/chrome/answer/1649523
[rtpmidi]: https://www.tobias-erichsen.de/software/rtpmidi.html
[apple-midi]: https://developer.apple.com/documentation/coremidi/midinetworksession
