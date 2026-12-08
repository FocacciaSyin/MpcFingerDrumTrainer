# localhost 練習頁：Edge renderer 當機診斷

## 已有證據

多次當機的例外碼均為 `0x80000003`，落在 `msedge.dll` 同一偏移，報告標註 `ptype=renderer`。兩次當機約在**最後一筆已保存的 Pad 2 事件**之後 2 秒；當中可能有尚未保存或尚未觀測的事件，無法據此判定 Pad 2 觸發當機。使用者測試中，MIDI 監看頁與閒置練習頁正常；無 MIDI 的自動播放曾到第 6 小節。這些是對照組，尚不足以排除任一路徑。

擴充紀錄後的實機測試：第 2 課、60 BPM、節拍聲開啟、示範鼓聲關閉。網頁 PLAY 後約 5.7 秒發生相同渲染程序崩潰，例外執行緒為 `CrRendererMain`。最後已保存的是第 1 小節第 1 拍畫面更新（距當機約 1.5 秒）；該次 PLAY 後沒有已保存的 MIDI 敲擊或判分。相同課程和聲音設定，在隔離的同版 Edge 無 MIDI 對照跑到第 3 小節，未重現。下一組應在實際發生的 Edge 設定下，保持 MIDI 連線與打法，僅關閉節拍聲再重測。

## 結論（2026-12-08）：Pad 閃燈動畫

同一頁、同一 Edge，逐一把條件關掉後只留下一個共同因素：`flashPad` 的 Web Animation。Chrome 也出現相同 `0x80000003`／`CrRendererMain` 崩潰，因此與 Edge 專屬功能無關。

| 條件 | 結果 |
| --- | --- |
| 完整頁（MIDI 接收＋Pad 動畫） | 當機，`msedge.dll+0xB4C5FCA` |
| `?debug=no-anim`（MIDI 開、動畫關），3 分鐘 | 正常 |
| `?debug=no-midi`（動畫開、MIDI 訊息忽略，用滑鼠點 Pad），3 分鐘 | 當機 |

原本的動畫同時處理 `background` 簡寫與 `boxShadow`，且每次敲擊都先 `getAnimations()`／`cancel()` 再重建；元素背景本身是漸層，動畫目標卻是單色，會走離散回退路徑。現改為加上 `flash` class 維持 440ms 再移除，外觀相同但不建立任何動畫物件；完整頁以相同打法連續 3 分鐘未再當機。

限制：兩個瀏覽器版本都沒有公開符號，無法指出實際失敗的 CHECK；早期幾筆「沒有敲擊紀錄」的當機，尾端事件可能尚未寫入儲存，不能反證。若日後在其他頁面重現，先檢查是否又有對簡寫屬性的 Web Animation。

## 對齊原生報告和網頁紀錄

1. **先查現有報告。** 從 `edge://version` 記下完整版本，從 `edge://crashes` 和 Windows「事件檢視器 → Windows 記錄 → 應用程式」比對當機時間、當機 ID、`Application Error` 的例外碼與模組偏移（[Microsoft Edge 資料收集文件](https://learn.microsoft.com/en-us/troubleshoot/microsoft-edge/performance/edge-crashes-fails-to-launch#data-collection)）。本機可在 Edge 使用者資料目錄下找 `Crashpad/reports`；這是 [Chromium Windows 的 Crashpad 資料庫](https://www.chromium.org/developers/crash-reports/)與 [Crashpad Windows 的報告子目錄](https://chromium.googlesource.com/crashpad/crashpad/+/HEAD/client/crash_report_database_win.cc)所採用的結構。用擷取時間與本機報告 ID 配對，勿把上傳時間當作當機時間；找不到 dump 時，先保留事件摘要，[WER LocalDumps](https://learn.microsoft.com/en-us/windows/win32/wer/collecting-user-mode-dumps) 不支援自有當機回報的應用程式，不能假設它一定能補抓。
2. **用相符版本的符號比對堆疊。** 在本機用 WinDbg 開啟 dump，檢查 [`!analyze -v`](https://learn.microsoft.com/en-us/windows-hardware/drivers/debuggercmds/-analyze)、[`.ecxr`](https://learn.microsoft.com/en-us/windows-hardware/drivers/debuggercmds/-ecxr--display-exception-context-record-) 及 [`lmvm msedge`](https://learn.microsoft.com/en-us/windows-hardware/drivers/debuggercmds/lm--list-loaded-modules-)；保留例外執行緒、前幾層堆疊、模組版本與符號載入狀態。符號不全時，用同版模組的偏移比對，不從偏移猜函式。`STATUS_BREAKPOINT` 表示命中原生斷點（[Microsoft NTSTATUS](https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-erref/596a1078-e883-4972-9bbc-49e60bebca55)）；Chromium 的 [立即終止機制](https://chromium.googlesource.com/chromium/src/+/HEAD/base/immediate_crash.h) 也可產生斷點，且 [`ptype`](https://chromium.googlesource.com/chromium/src/+/HEAD/components/crash/core/app/crashpad.cc) 僅記錄程序類別。這兩項都不能單獨指出哪個網頁階段出了問題。
3. **讓紀錄在平時落地。** 每次開頁和播放各有識別碼，事件記序號、UTC 時間和 `performance.now()`，並在開頁時記 `performance.timeOrigin`；用單調時鐘算頁內間隔，用 UTC 對照原生報告（[High Resolution Time](https://www.w3.org/TR/hr-time-3/#sec-performance)）。保存啟停、音訊啟動、錯誤等關鍵階段，對 MIDI、排程及畫面使用有上限的批次摘要和定期心跳。保留最近幾輪，並在同一 `localhost` 來源重開匯出，檢查可讀回的末筆序號。`visibilitychange`／`pagehide` 可補寫，但程序當機時不保證執行；`error`／`unhandledrejection` 只提供 JavaScript 層線索（[Chrome Page Lifecycle](https://developer.chrome.com/docs/web-platform/page-lifecycle-api)、[HTML 錯誤與拒絕事件](https://html.spec.whatwg.org/multipage/webappapis.html#runtime-script-errors)）。
4. **區分「記到」與「已保存」。** 若沿用 `localStorage` 合併寫入，除了頁面待寫批次，即使 `setItem()` 返回，Chromium 的[儲存實作](https://chromium.googlesource.com/chromium/src/+/HEAD/components/services/storage/dom_storage/storage_area_impl.cc)仍有延後提交。若需要明確的提交界線，可用 IndexedDB 的 `readwrite` 交易批次寫入，關鍵批次使用 [`durability: "strict"`](https://w3c.github.io/IndexedDB/#transaction-construct)，以 [`complete`](https://w3c.github.io/IndexedDB/#dom-idbtransaction-oncomplete) 確認交易提交，並保留失敗訊號；尚未提交的尾端仍可能遺失。紀錄與 dump 留在本機；文件只收去識別化摘要，包含版本、例外碼、相對偏移和相對時間，省略裝置識別、私有路徑及 dump 內容。

## 用對照試驗區分三條路徑

保持同一瀏覽器版本、課程、BPM、前景狀態與試驗時長；每次只改一個條件。每組記運行次數、當機次數、最後已保存的階段、距離開始的時間，以及是否命中相同的原生堆疊。一次未重現只能當作當次觀察。

| 路徑 | 應保存的證據 | 對照方式 |
| --- | --- | --- |
| Web MIDI | 連線結果、`midimessage` 的 `timeStamp` 與處理器進入時間、訊息種類與計數、Pad 對應、映射和判分前後、PLAY／STOP 是否被接受。高速 MIDI Clock 只彙總計數。規格把事件時間設為系統收到訊息的時間（[Web MIDI](https://www.w3.org/TR/webmidi/#dom-midiinput-onmidimessage)）。 | 比較「監看頁＋實機」和「練習頁＋同樣輸入」；在練習頁先用網頁 PLAY，再改由實機 PLAY。若需排除實機介面，可把等價測試資料送入相同處理器，標明為模擬；它不會驗證原生 MIDI 收件路徑。[目前的 Note On 路徑](../../wwwroot/midi.js)先映射，再判分及閃燈；MIDI PLAY 另走播放啟動。 |
| Web Audio 啟動／排程 | 記下啟動來源、使用者啟用狀態、`AudioContext` 建立、`resume()` 開始／完成／失敗、`statechange`、離線音色庫準備前後；排程摘要記時鐘是否前進、回呼延遲、跳過拍數、排入聲源數與 `when - currentTime`。`resume()` 可能等到允許啟動，聲源排程使用音訊時鐘（[Web Audio：啟動](https://webaudio.github.io/web-audio-api/#dom-audiocontext-resume)、[排程](https://webaudio.github.io/web-audio-api/#dom-audioscheduledsourcenode-start)）。 | 無 MIDI，用網頁 PLAY 比較「新開頁」與「已初始化音訊」；再逐一切換節拍聲、示範鼓聲。[現有播放流程](../../wwwroot/trainer.js)在兩者關閉時仍初始化音訊並執行排程，但不排入節拍／示範聲源；把音量調成零也不能隔離聲源排程。 |
| UI 動畫／主執行緒 | 記畫面更新與 Pad 閃燈前後、前景 `requestAnimationFrame` 間隔和可見狀態；必要時獨立錄製 Edge DevTools 的 [Main](https://learn.microsoft.com/en-us/microsoft-edge/devtools/performance/reference#view-main-thread-activity)／[Frames](https://learn.microsoft.com/en-us/microsoft-edge/devtools/performance/reference#the-frames-section)，核對樣式、版面配置或掉幀。 | 保留相同輸入、判分、音訊排程，只停用 Pad 閃燈；再分開測試暫停播放頭與譜面高亮的 DOM 更新。現有 `draw` 同時結算挑戰，整個關掉會改變練習邏輯（[排程與繪製程式](../../wwwroot/trainer.js)）。畫面與排程同時卡住也可能是主執行緒共用造成，需與原生堆疊一起判讀。 |
