# MPC 手指鼓練習站

**繁體中文** ｜ [English](README.en.md)

直接敲網頁上的 Pad 練節奏，或跟著機身圖學操作 **Akai MPC Sample**。手邊有 MPC，也可以接上 USB-C 跟打。

**[開始手指鼓練習](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)** · **[開啟 MPC 實機教學](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)**

## 選課、按 PLAY、跟著亮燈敲

從四週 12 課中選一課，按 **PLAY**，等四拍預備結束，再敲亮起的 Pad。每輪兩小節，兩小節準確率都達 90% 就亮一燈。累積三燈即過關，不必連續達標。手動勾選也算過關；取消勾選會清空本課燈數。

數「1 & 2 & 3 & 4 &」，每個 `&` 是前一拍的後半拍。第 5 課右手每格敲 Hi-hat，左手在 1、3 敲大鼓，2、4 敲小鼓。第 11、12 課只在第 4 小節打過門：最後一個 `&` 停敲 Hi-hat，改敲小鼓。

![練習站畫面：4×4 Pad、課程選擇和跟打判定](docs/media/screenshots/mpc-trainer.png)

手機可開啟**全螢幕練習**。鼓譜固定在上方，依小節顯示八格：拍點、右手、左手；**黃框**是過門小節新增的音，**刪除線**是這個小節取消的音。四拍預備用第 1 小節的譜；第 11、12 課在第 3 小節先預告過門，第 4 小節標出變化。挑戰燈與上一輪摘要就在鼓譜上方。

音效列可開關節拍聲與示範鼓聲，也能開啟**音色圖鑑**。圖鑑開啟前會先停止跟打，關閉後回到原本的按鈕；試聽只走同一組音訊輸出，不列入判定。

判定摘要列顯示上一輪是否達標；從「說明」可看本課提示、鼓譜讀法和完整兩小節判定，從「設定」調音量，停播後可調 BPM。

<img src="docs/media/screenshots/mpc-two-measures.png" width="360" alt="手機全螢幕跟打：上方是雙手鼓譜，網頁 Pad 2 亮起">

## 跟著紅框學操作

打開「實機教學」，選 **第 01 章**從播放和敲 Pad 開始，再練換音色、換段和錄製回聽。圖中是第 04 章：按 **PLAY** 後敲網頁 Pad，機身螢幕顯示已錄下兩次敲擊。

<img src="docs/media/screenshots/mpc-learn.png" width="360" alt="手機實機教學第 04 章：機身標出 PLAY 和 Pad 1、Pad 2，螢幕顯示已錄兩次敲擊">

## 接上 MPC 跟打

1. 用 USB-C 資料線把 MPC 接到電腦，用 Chrome 或 Edge 開啟練習站。
2. 在實機教學選 **第 00 章**，從「按住 **SHIFT**，再敲 **PAD 8**」開始，照畫面逐步設定。
3. 回練習站展開「MIDI 實機連動」，按「連接 USB MIDI」並允許存取。敲實機 Pad，確認網頁上的對應 Pad 會亮。想看收到的訊息，按「開啟 MIDI 監看」。

<img src="docs/media/screenshots/mpc-midi-setup.png" width="360" alt="實機教學第 00 章：第一步框出 SHIFT 和 Pad 8，螢幕示意顯示 MIDI Port 與兩項輸出設定">

[34 秒導覽](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/video) · [USB MIDI 排查](docs/guides/mpc-sample-midi.md) · [MIDI 監看](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/midi-debug) · [官方手冊索引](docs/guides/mpc-sample-guide.md)

<details>
<summary>本機執行與開發</summary>

使用 Node.js 22.12 以上，執行 `npm ci`、`npm run dev`，再開啟 [本機練習站](http://127.0.0.1:5278/)。

**重跑畫面驗收（Playwright）：**安裝專案依賴後，首次執行 `npx playwright install chromium`。執行 `npm run test:ui` 會自動啟停測試站，以 412 × 680 驗證跟打判定與教學改譜。想看操作步驟或點選重跑，用 `npm run test:ui -- --ui`；只驗一項用 `npm run test:ui -- practice` 或 `npm run test:ui -- sequence`。截圖及失敗時的操作紀錄在 `test-results/`。

新增、替換或指定預設音色：[音色庫使用方式](wwwroot/audio/samples/README.md)。

</details>

本專案使用 OpenCode + GPT-6.2 Sol 協作開發。
