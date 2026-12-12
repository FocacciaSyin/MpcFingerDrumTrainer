# Proposal

## Why

目前跟打只支援三種鼓聲，無法把即興演奏留到下次練習。使用者需要保留原始手感，也要能把同一段演奏轉成可調速的練習。

## What Changes

- 從網頁或 USB MIDI 錄製 Bank A–H 各 16 顆 Pad，回聽原始敲擊。
- 匯入及匯出標準 MIDI 與網站 JSON，說明兩種格式能還原的內容。
- 從錄製或匯入建立循環跟打，支援跨 Bank 提示、同拍多音、調速與判定。
- 讓自訂練習和內建課程共用播放及判定，分開管理內容與進度。

## Capabilities

### New Capabilities

- `pad-recording`: 保存與回放 128 個位置的演奏。
- `practice-files`: MIDI 與 JSON 的交換、驗證及還原。
- `custom-practice`: 將演奏轉成可重複跟打的練習。

### Modified Capabilities

## Impact

涉及 `wwwroot/midi.js`、`trainer.js`、`lessons.js`、`practice.jsx`、`practice-bar-feedback.js`、音色、雙語文案與測試。檔案在瀏覽器處理，透過下載與重新匯入跨次使用。範圍不含 MPC 專案檔、音訊取樣或雲端同步。
