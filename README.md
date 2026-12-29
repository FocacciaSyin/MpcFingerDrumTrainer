# MPC 手指鼓練習站

**[▶ 立即試玩](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)**　·　[English](README.en.md)

手機就是你的鼓機。按 **PLAY**，數完四拍，跟著亮燈敲。有 MPC Sample？接上 USB-C 跟打，或跟著 3D 面板學錄音、換段。

https://github.com/user-attachments/assets/1975dbdf-4a9a-4041-8b8a-090e73e55de3

<a href="https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/"><img src="docs/media/screenshots/boom-classic.png" width="32%" alt="原版"> <img src="docs/media/screenshots/boom-blood.png" width="32%" alt="Blood 黑紅版"> <img src="docs/media/screenshots/boom-vintage.png" width="32%" alt="Vintage 復古版"></a>

練習畫面：**原版 · Blood · Vintage**。點任一張圖就能進入練習站。

**[28 堂節奏練習](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)**　從大鼓、小鼓開始，挑戰四指跟打和過門。

**[MPC Sample 實機教學](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)**　跟著紅框操作，從第一個按鍵練到組歌。

<details>
<summary>放慢速度、反覆練習與過關</summary>

停播後到「設定」調低 BPM。點課名旁的 ⓘ 看提示，用「範圍」重複難打的小節。

完整跟打一輪，每小節準確率都達 90% 就亮一燈。累積三燈過關，不必連續。分段練習不計分，各系列分開保存進度。

</details>

<details>
<summary>用 USB-C 接上 Akai MPC Sample</summary>

用資料線接上電腦，以 Chrome 或 Edge 開啟實機教學第 00 章，照提示完成 MIDI 設定。回練習頁點「尚未連線」→「連接 USB MIDI」，允許存取後敲 Pad 確認亮燈。Blood 和 Vintage 會依敲擊力度調整特效，力度不影響計分。

[USB MIDI 排查](docs/guides/mpc-sample-midi.md) · [MIDI 監看](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/midi-debug) · [官方手冊索引](docs/guides/mpc-sample-guide.md)

</details>

<details>
<summary>AFTERTOUCH 影片與 Blood 特效</summary>

[36 秒高畫質 MP4](docs/media/videos/aftertouch-link.mp4) · [製作方式與分鏡](studio-3d/film/black/link/README.md) · [風格關鍵字](studio-3d/film/black/STYLE.md) · [Blood WASM 即時特效](studio-3d/effects/render.blood) · [仿舊材質](studio-3d/film/wear/main.blood)

</details>

<details>
<summary>本機執行與開發</summary>

使用 Node.js 22.12 以上，執行 `npm ci`、`npm run dev`，再開啟 [本機練習站](http://127.0.0.1:5278/)。

首次執行 `npx playwright install chromium`。用 `npm run test:ui` 驗收，或用 `npm run test:ui -- --ui` 查看步驟。截圖和失敗紀錄在 `test-results/`。

[音色庫使用方式](wwwroot/audio/samples/README.md) · 本專案使用 OpenCode + GPT-6.2 Sol 協作開發。

</details>
