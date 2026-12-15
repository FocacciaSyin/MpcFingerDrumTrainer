# Proposal

[#9 實機教學｜Trim LCD 獨立預覽與可替換元件](https://github.com/FocacciaSyin/MpcFingerDrumTrainer/issues/9)

## Why

教學面板縮小後很難逐項核對實機 LCD。先在獨立頁面重繪使用者提供的 Trim 畫面，讓開發者修正一個圖示或波形時能單獨檢視，不必重畫整張圖。

## What Changes

- `/lcd.html` 首版只呈現完整 Trim 靜態畫面。
- 沿用現有分區，開發者可單獨替換內容。以測試確認替換能力，頁面不提供編輯工具。
- 以使用者截圖與 Akai 官方圖逐區驗收桌機、手機版。

## Capabilities

### New Capabilities

- `trim-lcd`：Trim 畫面預覽、局部替換及版面穩定性。

### Modified Capabilities

無。沿用跨頁閱讀與操作要求。

## Impact

預覽頁、繪圖元件、建置入口與瀏覽器測試。預覽獨立於 #8 課程按鍵與進度，不需 MIDI 或音訊裝置。
