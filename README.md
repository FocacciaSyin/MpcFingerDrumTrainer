# MPC 手指鼓練習站

用瀏覽器練習 **Akai MPC Sample 手指鼓**：選一堂課，跟著四拍預備和 4×4 Pad 的亮燈提示，在實機上敲出節奏。從大鼓、小鼓開始，四週共 12 堂，逐步加入 Hi-hat、大鼓變化和過門。

**架構更新：練習頁與 MIDI Debug 已遷移至 React + Vite，並移除原本的 C#／.NET 啟動層。現在可以直接部署為靜態網站。**

**開發註記：本專案使用 OpenCode + GPT-6.2 Sol 產生。**

![MPC 手指鼓練習站：左側是 4×4 打擊墊與節拍控制，右側是四週學習路徑，下方是當堂練習與節奏譜](docs/mpc-trainer.png)

## 可以做什麼

- **跟打練習**：調整 BPM，獨立開關節拍聲和示範鼓聲；滑動小螢幕或按箭頭切課。
- **實機回饋**：透過 USB MIDI 辨識 MPC Sample 的 Bank A～H 和 Pad 01～16。敲實體 Pad，畫面上的對應 Pad 就會亮，不用逐顆配對。
- **使用實機 PLAY／STOP**：將 MPC 的 `MIDI Sync Out` 設成 `Midi Clock`，即可用機身按鈕開始和停止網頁練習。
- **敲擊回饋**：練習時顯示打對、打錯 Pad、太早或太晚。
- **過關挑戰**：手機觸控和 USB MIDI 都能計分。每四小節結算一輪，連續五輪準確率達 90% 就自動過關。漏打、錯打和多打會降低準確率。
- **檢查 MIDI 訊號**：獨立的 MIDI Debug 頁會顯示最近 200 筆訊息，包括 Note On／Off、CC 和時鐘訊息。

找實機按鍵或想安排下一個練習題，可以查 [MPC Sample 官方手冊索引與課程對照](docs/mpc-sample-guide.md)。

## 本機預覽

使用 Node.js 22.12 以上，在專案根目錄執行：

```powershell
npm ci
npm run dev
```

開啟 [http://127.0.0.1:5278](http://127.0.0.1:5278)。

正式部署時，執行 `npm run build` 後以 HTTPS 提供 `dist/`。練習、MIDI Debug 和流程圖都包含在產物內。可用 `npm run preview` 預覽正式版。

## 用 Git tag 部署到 Cloudflare

先在 GitHub 儲存庫的 **Settings → Secrets and variables → Actions** 新增 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID` 兩個 secrets。API token 使用目標帳號的 **Workers Scripts: Edit** 權限。

在準備發布的 commit 上建立並推送版本 tag，例如：

```powershell
git tag -a v0.1.0 -m "Release v0.1.0"
git push origin v0.1.0
```

[部署流程](.github/workflows/deploy-cloudflare.yml)只在推送 `v` 開頭的 tag 時觸發，會先跑測試，再建置並將 `dist/` 部署到 Cloudflare Workers Static Assets，Worker 名稱為 `mpc-finger-drum-trainer`。

## 第一堂

1. 在 MPC 的同一個 Pad Bank 找到大鼓、小鼓和閉合 Hi-hat。在網頁展開「對照實機 Pad 編號」選擇它們的位置。
2. 選「大鼓與小鼓輪流打」，先開「示範鼓聲」聽一輪，再關掉，用節拍聲和亮燈跟打。
3. 按 PLAY，聽完四拍預備再打。Pad 下方的「過關挑戰」會顯示上一輪準確率和連續達標進度。

完成狀態、上次課程和 Pad 配置保存在同一個瀏覽器與網址。也可自行標記完成。若要啟用實機亮燈、敲擊回饋或 PLAY／STOP，請在接著 MPC 的電腦上用 Chrome 或 Edge 開啟練習站並允許 MIDI 權限。操作詳見 [MPC Sample USB MIDI 設定](docs/mpc-sample-midi.md)。
