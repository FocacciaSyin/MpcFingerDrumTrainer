# Design

## Context

工作區的 `wwwroot/lcd.html`、`lcd-preview.jsx`、`trim-screen.js` 與 `vite.config.js` 已有未驗收草稿。現有 `trimParts` 定義位置與預設圖形，預覽僅示範顯隱，未限制替換內容的繪製範圍。教學頁另有自己的音訊波形及面板狀態。

## Goals / Non-Goals

**Goals:** 只顯示目前需要的 Trim，讓畫面能被單獨引用。

**Non-Goals:** 本版只重繪 Trim 靜態狀態，不實作 Tune、Filter 頁面、音訊編輯器或切換 #8 的教學面板。

## Decisions

- 以[官方 Sample Mode 圖](https://www.akaipro.com/guides/mpc-sample/drex_sample_mode_custom_2.png)的 328 × 248 畫布和使用者提供的 LCD 為基準。逐區核對，不把整張圖片當成元件背景；不明圖示不推測功能，出現差異先請使用者確認。
- 保留 `TrimScreen` 和具名 `parts`。未指定的位置沿用原圖形，自訂內容採區塊內座標。先沿用現有尺寸，不新增通用排版系統。
- 20 個位置：`progress`；`trim`、`tune`、`filter`；`sample`（Pad 與音色可分別傳值）；`note`、`arrow`、`frame`、`levels`；`upperRuler`、`lowerRuler`；`left`、`right`；`leftMeter`、`rightMeter`；`start`、`end`、`loop`；`lock`、`shift`。
- `lcd-preview.jsx` 只掛載預設畫面，移除草稿的顯隱清單和重設控制。局部替換放在測試，待實際需要再增加互動。

## Risks / Trade-offs

- 縮放或字型差異可能裁掉細線與字尾：對照原尺寸、直式手機與桌機截圖。
- 靜態描線不代表真實取樣：預覽不存取音訊，日後可分別傳入兩個聲道的繪圖。
