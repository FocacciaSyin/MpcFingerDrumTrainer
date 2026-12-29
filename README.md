# MPC 手指鼓練習站

**繁體中文** ｜ [English](README.en.md)

https://github.com/user-attachments/assets/1975dbdf-4a9a-4041-8b8a-090e73e55de3

**AFTERTOUCH · 36 秒**　開啟聲音，聽大鼓和小鼓交替，跟著筆電上的提示敲 MPC。

[高畫質 MP4](docs/media/videos/aftertouch-link.mp4) · [製作方式與分鏡](studio-3d/film/black/link/README.md) · [風格關鍵字](studio-3d/film/black/STYLE.md)

<img src="docs/media/screenshots/boom-classic.png" width="32%" alt="Boom Bap 原版：米白機身與深綠 Pad"> <img src="docs/media/screenshots/boom-blood.png" width="32%" alt="Blood 黑紅版：深色機身與紅色液流"> <img src="docs/media/screenshots/boom-vintage.png" width="32%" alt="Vintage 復古版：泛黃機身與磨舊鍵面">

點 [Boom Bap](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/?course=boom-bap) 右上角的血滴切換風格。由左至右：**原版、Blood、Vintage**。

直接敲網頁上的 Pad 練節奏，或跟著機身圖學操作 **Akai MPC Sample**。手邊有 MPC，也可以接上 USB-C 跟打。

**[四週課程](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)** · **[Lofi 節奏](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/?course=lofi)** · **[Boom Bap](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/?course=boom-bap)** · **[MPC 實機教學](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)**

## 選課、按 PLAY、跟著亮燈敲

點 **選課** 瀏覽三個系列，點課名才會切換。按 **PLAY**，等四拍預備結束，跟著亮燈敲 Pad。同一欄有兩個鼓點時，兩顆 Pad 要一起敲。

| 系列 | 怎麼練 | 一輪怎麼算 |
| --- | --- | --- |
| 四週課程 · 12 堂 | 從大鼓、小鼓開始，逐週加入 Hi-hat、大鼓移位和過門。每拍分兩格，數 `1 & 2 & 3 & 4 &`。 | 每兩小節一輪 |
| Lofi 節奏 · 10 堂 | 從 Ghost Jam 到 Quarter Pocket，用四指跟打四軌或五軌鼓譜。每拍分四格，數 `1 e & a 2 e & a …`。 | 完整跟打兩小節或四小節才算一輪，分段練習不計分 |
| Boom Bap · 6 堂 | 點影片來源看 Janaé E. 的對應示範。可在設定中關閉「原始律動」，先按等距拍點練習。 | 完整跟打一遍才算一輪，分段練習不計分 |

<img src="docs/media/screenshots/course-picker.png" width="320" alt="四週課程與 Lofi 雙分頁，展開第 3 週查看課程與速度"> <img src="docs/media/screenshots/lofi-ghost-jam.png" width="320" alt="Ghost Jam：五軌鼓譜、16 顆 Pad 和播放列在同一畫面">

- **課名旁的 ⓘ**：查看本課提示與 Lofi 預設指法。想單練難打的地方，點「範圍」選小節。
- **過關燈旁的 !**：查看達標次數與規則。一輪內每小節準確率都達 90% 就亮一燈，累積三燈過關，不必連續。各系列分開保存進度。
- **設定**：停播後調整 BPM，也可開關節拍聲與示範鼓聲、試聽音色或調整 Pad 配置。手動勾選可直接過關，取消勾選會清空本課燈數。

## Boom Bap 的血滴按鈕

在 [Boom Bap 練習頁](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/?course=boom-bap) 點影片來源旁的血滴，依序切換 **原版 → Blood 黑紅版 → Vintage 復古版 → 原版**。播放中也能切換，重新整理後回到原版。

兩種特效都沿用《AFTERTOUCH》的光影。試著敲大鼓看底部震波、敲小鼓看兩側飛濺，再敲 Hi-hat 看液面反光。接上 MPC 後，敲得越重，反應越明顯；點螢幕使用固定力度。力度不影響計分。

[Blood WASM 即時特效](studio-3d/effects/render.blood) · [Blood 仿舊材質](studio-3d/film/wear/main.blood)

## 跟著紅框學操作

打開「實機教學」，選 **第 01 章**從播放和敲 Pad 開始，再練換音色、換段和錄製回聽。圖中是第 04 章：按 **PLAY** 後敲網頁 Pad，機身螢幕顯示已錄下兩次敲擊。

<img src="docs/media/screenshots/mpc-learn.png" width="360" alt="手機實機教學第 04 章：機身標出 PLAY 和 Pad 1、Pad 2，螢幕顯示已錄兩次敲擊">

## 接上 MPC 跟打

1. 用 USB-C 資料線把 MPC 接到電腦，用 Chrome 或 Edge 開啟練習站。
2. 在實機教學選 **第 00 章**，從「按住 **SHIFT**，再敲 **PAD 8**」開始，照畫面逐步設定。
3. 回練習站點右上方的「尚未連線」，按「連接 USB MIDI」並允許存取。敲實機 Pad，確認網頁上的對應 Pad 會亮。想看收到的訊息，按「開啟 MIDI 監看」。

<img src="docs/media/screenshots/mpc-midi-setup.png" width="360" alt="實機教學第 00 章：第一步框出 SHIFT 和 Pad 8，螢幕示意顯示 MIDI Port 與兩項輸出設定">

[USB MIDI 排查](docs/guides/mpc-sample-midi.md) · [MIDI 監看](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/midi-debug) · [官方手冊索引](docs/guides/mpc-sample-guide.md)

<details>
<summary>本機執行與開發</summary>

使用 Node.js 22.12 以上，執行 `npm ci`、`npm run dev`，再開啟 [本機練習站](http://127.0.0.1:5278/)。

**重跑畫面驗收（Playwright）：**安裝專案依賴後，首次執行 `npx playwright install chromium`。執行 `npm run test:ui` 會自動啟停測試站，以 412 × 680 驗證跟打判定與教學改譜。想看操作步驟或點選重跑，用 `npm run test:ui -- --ui`；只驗一項用 `npm run test:ui -- practice` 或 `npm run test:ui -- sequence`。截圖及失敗時的操作紀錄在 `test-results/`。

新增、替換或指定預設音色：[音色庫使用方式](wwwroot/audio/samples/README.md)。

</details>

本專案使用 OpenCode + GPT-6.2 Sol 協作開發。
