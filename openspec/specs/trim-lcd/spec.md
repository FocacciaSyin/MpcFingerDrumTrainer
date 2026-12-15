# trim-lcd Specification

## Purpose

讓使用者在獨立頁面檢查 MPC Sample 的 Trim 螢幕，逐一確認文字、波形與圖示是否符合實機，並讓開發者只替換指定元件即可重用其餘畫面。

## Requirements

### Requirement: 單頁重繪 Trim
預覽頁 SHALL 直接顯示完整的 Trim 靜態畫面，無須先開課、連線或播放聲音。

#### Scenario: 預設畫面
- **WHEN** 開啟 `/lcd.html`
- **THEN** 可見青色進度條、反白 Trim、Tune、Filter、黃色 A01 與 BoomBap-Kik-BTB MD、四個圖示、上下刻度、雙聲道黃色波形、左右指示條、選中的 Start、End、藍色 Loop、鎖頭及右下箭頭

#### Scenario: 手機與桌機
- **WHEN** 以 412 × 680 或 1440 × 900 CSS px 開啟預覽
- **THEN** 螢幕等比例完整呈現，標籤不被遮擋，頁面無水平捲動、顯隱清單或編輯按鈕

### Requirement: 單區替換
畫面 SHALL 允許呼叫端按名稱替換任一區塊，未指定區塊沿用預設內容，替換不需要改動整張畫面或鄰近元件。

#### Scenario: 更換一個聲道
- **WHEN** 測試僅傳入另一條符合原尺寸的左聲道波形
- **THEN** 左聲道呈現不同曲線，右聲道、刻度、圖示與文字均維持原樣
