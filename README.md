# MPC 手指鼓練習站

**繁體中文** ｜ [English](README.en.md)

跟著網頁亮燈練手指鼓，也能用機身圖學操作 **Akai MPC Sample**。用 USB-C 把 MPC 接到電腦，在實機跟打；也可以直接敲網頁上的 Pad。

**[開始手指鼓練習](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)** · **[開啟 MPC 實機教學](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)**

![34 秒繁中導覽：打開練習站、用 USB-C 接上 MPC 跟打第一拍，再到錄製回聽與切片組歌](docs/media/videos/mpc-platform-tour-zh.gif)

[完整 34 秒影片（可切換語言）](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/video)

## 跟打練習

四週共 12 堂課。選課後按 **PLAY**，等四拍預備結束，再跟著網頁上的提示敲 Pad。畫面一次顯示兩個小節，同拍敲兩顆 Pad 也會分別判定；累積亮滿三顆過關燈即可過關。

手機可切到全螢幕，從 **PLAY／STOP** 旁的設定切換節拍聲、示範鼓聲，並在停止播放後調整 BPM。

![練習站畫面：4×4 Pad、課程選擇和跟打判定](docs/media/screenshots/mpc-trainer.png)

![手機全螢幕的兩小節判定：每列八個拍點，第二列標示過門](docs/media/screenshots/mpc-two-measures.png)

## 第一次用 MPC Sample？

打開 [實機教學](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)，從官方入門第 01 節開始。跟著機身圖試播示範、試聽與替換單顆 Pad 的音色、排隊換段，最後錄一小節並回聽。也可跟著自我練習在 MPC 上切四片旋律、疊鼓、把段落排成一首歌。進度會自動保留。

![MPC 實機教學：機身圖框出 SHIFT 和 PAD 16，右側說明如何開啟 Project 選單](docs/media/screenshots/mpc-learn.png)

## 想用實機跟打？

1. 用可傳資料的 USB Type-C 線把 MPC Sample 接到電腦，用 Chrome 或 Edge 開啟練習站。
2. 展開「MIDI 實機連動」，按「連接 USB MIDI」並允許存取。敲一顆實體 Pad，確認**網頁上**對應的 Pad 會亮；跟打提示也在網頁上看。
3. 若提示的鼓聲位置和你的鼓組不同，展開「對照實機 Pad 編號」調整。需要用實機 `PLAY`／`STOP` 控制網頁時，見 [USB MIDI 設定](docs/guides/mpc-sample-midi.md)。

查按鍵與功能：[Akai 官方手冊索引與課程對照](docs/guides/mpc-sample-guide.md) · [MIDI 監看](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/midi-debug)

<details>
<summary>本機執行與開發</summary>

使用 Node.js 22.12 以上，執行 `npm ci`、`npm run dev`，再開啟 [本機練習站](http://127.0.0.1:5278/)。

新增、替換或指定預設音色：[音色庫使用方式](wwwroot/audio/samples/README.md)。

</details>

本專案使用 OpenCode + GPT-6.2 Sol 協作開發。
