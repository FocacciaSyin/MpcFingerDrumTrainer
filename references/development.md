# 開發入口與驗收

本機啟動與工具安裝見 [README.md](../README.md) 的「本機執行與開發」，可用指令見 [`package.json`](../package.json)。

| 要改什麼 | 先查哪裡 |
| --- | --- |
| 跟打課程、鼓譜與判定 | [`lessons.js`](../wwwroot/lessons.js)；播放與亮燈查 [`trainer.js`](../wwwroot/trainer.js)，畫面查 [`practice.jsx`](../wwwroot/practice.jsx) |
| 實機教學 | 步驟查 [`course-plan.js`](../wwwroot/course-plan.js)，切課與進度查 [`course-plan.jsx`](../wwwroot/course-plan.jsx) |
| USB MIDI、實機敲擊或 PLAY／STOP | 查 [`midi.js`](../wwwroot/midi.js)；要確認實機送出什麼，先到網站的 MIDI 監看頁 |
| 音色、雙語文案 | 音色查[音色庫說明](../wwwroot/audio/samples/README.md)；共用文案查 [`messages.js`](../wwwroot/messages.js)，課程英文查 [`course-en.js`](../wwwroot/course-en.js) |

| 改動 | 優先驗收 |
| --- | --- |
| 課程資料或跟打判定 | `npm test` |
| 跟打互動／實機教學的換段、改譜與進度 | 跑對應的 `npm run test:ui -- practice` 或 `npm run test:ui -- sequence`；涵蓋本次操作時沿用測試截圖，其餘操作用瀏覽器驗收並截圖 |
| 實機教學第 02 節換音色 | `npm run test:ui -- samples` |

同一提交與驗收條件已有通過紀錄時，沿用結果與截圖；相關程式或驗收條件改變時，再重跑受影響的案例。正式部署後，仍在正式站確認受影響的關鍵操作。

## 新增或調整 Lofi 跟打課

1. 在 `wwwroot/lessons/lofi/` 複製 [Ghost Jam](../wwwroot/lessons/lofi/01-ghost-jam.js)，例如命名為 `02-new-groove.js`。清單依檔名排序，請用兩位數編號。新增課程要換唯一的 `id`；只改順序或標題時保留 `id`，學員進度和 Pad 配置就會跟著原課。
2. 設定 `title`、`tip`（繁中、英文）、`bpm`（40–140 整數）與 `kit`。可沿用 `"lofi"`，或以 `kick`、`snare`、`hat`、`openHat`、`perc` 五個鍵指定音色庫裡的音色 ID。
3. `defaultPads`、`fingers` 和每小節各列依序對應大鼓、小鼓、閉合 Hi-hat、開放 Hi-hat、打擊聲。四軌課程三處都省略最後的打擊聲。用不重複的 Pad 1–16，指法填 `leftIndex`、`leftMiddle`、`rightIndex` 或 `rightMiddle`。
4. `bars` 每項是一小節，4/4 拍，每拍四格。每列由小到大填 0–15 的落點，空列用 `[]`。例如 `2a` 是 7，`4a` 是 15。完整循環算一輪，局部練習不計分。
5. 執行 `npm test` 檢查所有課程檔，並在 `/?course=lofi` 驗證選課、示範、同敲、換小節和重新載入後的進度。發布前重新建置。

## M 版直式驗收

以 **412 × 680 CSS px** 的瀏覽器可視範圍優先驗收（含瀏覽器工具列占用空間的情境）。實機教學需在同一屏看見本步提示、完整 MPC 面板及步驟／課程切換按鈕；敲 Pad 後能直接換步或換課，不必捲動。
