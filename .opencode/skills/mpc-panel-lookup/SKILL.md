---
name: mpc-panel-lookup
description: 定位 MPC Sample 面板元件。找或改 Pad、SHIFT 組合鍵、旋鈕、推桿、螢幕、端子、教學亮燈或練習頁敲擊時，從機身名稱對到現有 ID、圖面、課程與互動程式。
---

# MPC 面板定位

以下路徑皆相對於專案根目錄。先把機身上的名稱換成現有 ID，再依要改的行為選入口。

## 常用搜尋標籤

| 機身名稱 | 搜尋 ID |
| --- | --- |
| PAD 01–16、整組 Pad | `pad-1` 到 `pad-16`（去掉補零）、`pads`（整組） |
| SHIFT、ERASE、PAD BANK、Bank 燈 | `shift`、`erase`、`pad-bank`、`bank-indicators` |
| PLAY、STOP、SEQ RECORD、SAMPLE RECORD | `play`、`stop`、`seq-record`、`sample-record` |
| SAMPLE、SEQ、SAMPLE SELECT、CHOP、−／＋ | `sample`、`seq`、`sample-select`、`chop`、`minus`、`plus` |
| 主音量、ENCODER、K1–K3、音量推桿 | `main-volume`、`encoder`、`k1` 到 `k3`、`fader` |
| 螢幕／LCD、B1–B3、左右電平 | `display`、`b1` 到 `b3`、`meter-left`、`meter-right` |
| 電源、USB-C、MIDI IN／OUT、microSD | `power`、`usb-c`、`midi-in`、`midi-out`、`micro-sd`（背面及側邊圖） |

## 按需求查

- **機身位置、圖面與標字**：在 `docs/media/diagrams/mpc-sample-top.svg` 或 `docs/media/diagrams/mpc-sample-rear.svg` 搜 `id="<ID>"`。若只知道副功能名（如 `MIDI CONFIG`、`PROJECT`），先搜圖面上的字，再看它屬於哪顆鍵。
- **教學亮哪顆、提示說什麼**：在 `wwwroot/course-plan.js` 查該課的步驟與 `machineControls`（可用於 `targets` 的 ID）。結構化步驟走 `wwwroot/panel-steps.js` 的 `panelStep({ action, control, hold, cue })`；一列一個動作，組合鍵同列用 `hold`，依序做的動作分列。`panelStep` 產生雙語提示和 `targets`；既有文字步驟的英文對照在 `wwwroot/course-en.js`。`wwwroot/course-plan.jsx` 將當前步驟的 `targets` 傳給面板，面板依同名 SVG ID 標亮。
- **實機教學頁能不能按、按了會怎樣**：查 `wwwroot/learn-simulator.jsx` 的 `controls`、`lessonControls`、`activate` 與旋鈕／推桿手勢。能標亮的 SVG 元件不一定可模擬；有 `data-sim-control` 的才是模擬器互動元件，需看課程與模式。
- **首頁跟打 Pad、亮燈或 MIDI 對應**：查 `wwwroot/practice.jsx` 的 `Pads`、`wwwroot/trainer.js` 的 `showPadCues`、`wwwroot/midi.js` 的 `setupMidi`。練習頁 Pad 用 `data-pad="8"` 這類數字定位，實機教學圖面才用 `id="pad-8"`。

沿用既有 ID 當搜尋標籤，課程直接引用；副功能名留在圖面或文案。若要新增教學亮燈目標，先確認 SVG 有同名 ID，再把它加到 `machineControls`；要讓它能操作時，另確認模擬器的互動入口。

## 查找範例

- 「SHIFT ＋ PAD 8 進 MIDI 設定」→ `shift`、`pad-8` → `midiSetupLesson` 第一步；這是實機參考提示。
- 「轉 ENCODER 跟按下 ENCODER」→ 同一個 `encoder`；課程以 `turn`／`press` 分列，改模擬行為時查 `learn-simulator.jsx` 的手勢與 `activate`。
- 「Pad 08 在練習頁不亮」→ 找 `data-pad` 的數值 `8`，先查 `showPadCues`，若只在實機敲擊時發生，再查 `setupMidi`。
