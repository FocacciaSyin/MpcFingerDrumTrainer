# MPC 手指鼓練習站

<div align="center">

https://github.com/user-attachments/assets/aae926c8-793a-400c-a00a-90ef9466d8b4

[另開播放器](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/video)

</div>

看亮燈練手指鼓，跟著機身圖學操作 **Akai MPC Sample**。用 **USB Type-C** 接上實機，敲哪顆，畫面就亮哪顆；沒有實機也能直接敲網頁 Pad。

**[開始手指鼓練習](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)** · **[開啟 MPC 實機教學](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)**

選課後按 **PLAY**，等四拍預備結束，再跟著亮燈敲 Pad；畫面一次顯示兩個小節的拍點與敲擊結果。

![練習站畫面：4×4 Pad、四週課程、五顆過關燈與兩小節判定](docs/media/screenshots/mpc-trainer.png)

![手機全螢幕練習的兩小節判定：每列八拍點，第二列標示過門](docs/media/screenshots/mpc-two-measures.png)

## 第一次用 MPC Sample？

打開 [實機教學](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)，從「第一次操作」開始。照著機身圖上的紅框按實機按鍵，確認看到預期結果後，再按「我做好了」進下一步。目前可練 **第一次操作、換音色與存檔、錄製與變奏**三堂，進度會自動保留。

![MPC 實機教學：機身圖框出 SHIFT 和 PAD 16，右側說明如何開啟 Project 選單](docs/media/screenshots/mpc-learn.png)

## 想用實機跟打？

1. 用可傳資料的 USB Type-C 線把 MPC Sample 接到電腦，用 Chrome 或 Edge 開啟練習站。
2. 展開「MIDI 實機連動」，按「連接 USB MIDI」並允許存取。敲一顆實體 Pad，確認畫面上對應的 Pad 會亮。
3. 若提示的鼓聲位置和你的鼓組不同，展開「對照實機 Pad 編號」調整。需要用實機 `PLAY`／`STOP` 控制網頁時，見 [USB MIDI 設定](docs/guides/mpc-sample-midi.md)。

查按鍵與功能：[Akai 官方手冊索引與課程對照](docs/guides/mpc-sample-guide.md)。

<details>
<summary>本機執行與開發</summary>

練習頁與 MIDI Debug 已從 C#／.NET 啟動層遷移至 React + Vite。使用 Node.js 22.12 以上，執行 `npm ci`、`npm run dev`，再開啟 [本機練習站](http://127.0.0.1:5278/)。

新增、替換或指定預設音色：[音色庫使用方式](wwwroot/audio/samples/README.md)。

</details>

本專案使用 OpenCode + GPT-6.2 Sol 協作開發。
