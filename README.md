# MPC 手指鼓練習站

用瀏覽器練習 **Akai MPC Sample 手指鼓**：選一堂課，跟著四拍預備和 4×4 Pad 的亮燈提示，在實機上敲出節奏。從大鼓、小鼓開始，四週共 12 堂，逐步加入 Hi-hat、大鼓變化和過門。

![MPC 手指鼓練習站：左側是 4×4 打擊墊與節拍控制，右側是四週學習路徑，下方是當堂練習與節奏譜](docs/mpc-trainer.png)

## 可以做什麼

- **跟打練習**：調整 BPM，獨立開關節拍聲和示範鼓聲；滑動小螢幕或按箭頭切課。
- **實機回饋**：透過 USB MIDI 辨識 MPC Sample 的 Bank A～H 和 Pad 01～16。敲實體 Pad，畫面上的對應 Pad 就會亮，不用逐顆配對。
- **使用實機 PLAY／STOP**：將 MPC 的 `MIDI Sync Out` 設成 `Midi Clock`，即可用機身按鈕開始和停止網頁練習。
- **檢查 MIDI 訊號**：獨立的 MIDI Debug 頁會顯示最近 200 筆訊息，包括 Note On／Off、CC 和時鐘訊息。

## 啟動

需要 .NET 10 SDK。在此資料夾執行：

```powershell
dotnet run --urls http://127.0.0.1:5278
```

開啟 [http://127.0.0.1:5278](http://127.0.0.1:5278)。

## 第一堂

1. 在 MPC 的同一個 Pad Bank 找到大鼓、小鼓和閉合 Hi-hat。在網頁展開「對照實機 Pad 編號」選擇它們的位置。
2. 選「大鼓與小鼓輪流打」，先開「示範鼓聲」聽一輪，再關掉，用節拍聲和亮燈跟打。
3. 按 PLAY，聽完四拍預備再打。練到連續四小節不中斷，勾選「標記這堂已完成」。

完成狀態、上次課程和 Pad 配置保存在同一個瀏覽器與網址。練習可以不接 MIDI；若要啟用實機亮燈或 PLAY／STOP，請在接著 MPC 的電腦上用 Chrome 或 Edge 開啟練習站並允許 MIDI 權限。操作詳見 [MPC Sample USB MIDI 設定](docs/mpc-sample-midi.md)。工具不會自動評分。
