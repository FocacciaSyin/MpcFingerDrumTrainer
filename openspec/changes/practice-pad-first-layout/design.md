# Design

## Context

網頁版練習頁由 `wwwroot/practice.jsx` 組成畫面、`trainer.js` 綁定既有 DOM 並處理跟打判定、音訊、MIDI、進度與挑戰，樣式在 `style.css` 與 `practice-focus.css`。`lessons.js` 的 12 課以 8 分音符位置儲存大鼓、小鼓、Hi-hat 拍點；第 11、12 課第 4 小節使用 `fill`。目前直式手機首屏被頁首、介紹與大型課程器佔滿，Pad 在摺線下方。

原型（`obj/practice-prototype/refined.html`，未進版本庫）已驗證方向：上方四格小節、16 格鼓譜、Pad 本體、精簡播放列與底部面板，以及寬版左右雙欄。

## Goals / Non-Goals

**Goals:** 整個 web 練習以單一視窗操作、頁面不上下捲動：412 × 680（並確認 375 × 667）與寬螢幕都能同時看到 Pad、完整小節鼓譜與播放列；課程、設定、MPC 連線狀態等次要功能全部收進覆蓋式面板；學員用 Pad 編號對照實機位置；能一眼看懂四小節差異並只練單節或自訂範圍；保留既有功能與測試接縫。

**Non-Goals:** 不改課程判定、計分與音訊引擎；不新增課程內容或 16 分音符編曲；不改實機教學頁與自由打擊的既有互動；不取代現有 MIDI 或進度格式。

## Decisions

1. **沿用既有狀態與接縫**：繼續以 `trainer.js` 管理目前課程、位置、計分與音訊排程，只在 `practice.jsx` 調整 DOM 結構與新增顯示層；必要時保留既有 id（`#pads`、`#steps`、`#play`、`#stop`、`#hit-feedback`、`#challenge-progress` 等）讓現有 `practice.spec.js`、`practice-focus.spec.js` 與 `responsive-layout.spec.js` 可延續。不另建音訊或序列排程器。
2. **單屏資訊層級**：手機直式為單欄固定高度（`height: 100dvh`、主容器 `overflow: hidden`）：精簡頂列（課程編號／標題、MPC 連線狀態小提示、課程與設定按鈕）→ 四格小節切換與說明列（含範圍按鈕）→ 16 格鼓譜 → 4×4 Pad（彈性撐滿剩餘高度，維持本體）→ 播放列。頁首介紹、學習連結、全螢幕入口、BPM／模式區、挑戰區、課程區、Pad 對應、MIDI 控制與診斷全部從頁面流程移除，改收進頂列按鈕開啟的覆蓋式對話框／底部面板（課程、設定、連線、範圍）；面板最多開啟面板內部捲動，背景主畫面不位移。舊手機全螢幕練習（focus mode）由新版單屏取代並移除，舊 `practice-focus.css` 不再載入。
3. **16 格鼓譜**：由 `lessons.js` 的 8 分音符字串映射到 16 格偶數欄（`1`、`2`、`3`、`4` 與 `&` 所在欄），預留 `e`、`a` 與幽靈音樣式。列順序 `PAD 07 HI-HAT`、`PAD 02 SNARE`、`PAD 01 KICK`，每列附 Pad 編號與聲音名稱，顏色與 Pad 相同（KICK 黃、SNARE 橘紅、HI-HAT 青綠）。同一欄多列亮起＝同時按多顆；播放時目前欄加框、對應 Pad 同時亮框。
4. **小節標籤與播放**：以現有 `getBar`／`fill` 比較四個小節資料產生標籤（主段／同 1／過門／變奏）與說明，不另外寫死課程文案。預設四個小節格全顯示；小節切換負責預覽與播放起點，跨小節前進由既有播放位置驅動。
5. **練習範圍**：新增範圍狀態（起迄小節，0-based），預設 1–4；面板提供只練目前小節、1–2、1–3、1–4 與自訂起迄步進器。播放回合在範圍結尾回到起點；範圍外小節 tab 變淡；切課重設 1–4；點範圍外小節擴充範圍。
6. **面板與 MPC 連線**：重用既有 `practice-settings-dialog`、`practice-course-dialog`、`practice-guide-dialog`，新增連線與範圍面板（dialog 或底部 sheet，含 `aria-modal`／focus 管理與 ESC 關閉）；`#midi-controls`、`#midi-status`、`#midi-manual`、診斷與 Pad 對應移入面板，ID 保留給 `trainer.js` 綁定；主畫面頂列新增精簡連線晶片（狀態文字＋顏色），點擊開啟連線面板。雙語文案沿用 `messages.js`／`i18n.js` 的 `t()`。
7. **寬版雙欄**：以 `@media (min-width: 900px)` 切成兩欄，左欄 4×4 Pad 撐滿（主體），右欄依序是小節切換、說明、16 格鼓譜、現在敲、播放列與本小節 Pad 摘要（含本堂提示）。右欄不使用大片空白資訊卡，摘要內容由目前小節資料產生。
8. **驗證方式**：資料與範圍規則以 `node --test` 測；互動與版面以 Playwright 測 `practice.spec.js`／`practice-focus.spec.js`／新增測試檔驗證 412×680 無捲軸、同時兩顆亮框、四小節標籤、單節／1–2／2–3 循環、寬版 1024×768 與 1440×900 無捲軸，以及雙語。

## Risks / Trade-offs

- 既有 `trainer.js` 以 id 與 class 綁定 DOM，且部分控制項原本直接位於頁面流程；移到 dialog／sheet 後事件與焦點管理若處理不當，可能造成 MIDI 連線狀態或設定更新不到；先整理保留清單（`#pads`、`#steps`、`#play`、`#stop`、`#tempo`、`#midi-*`、`#challenge-*`、`#practice-*`）並靠現有 Playwright 測試回歸。
- 412 × 680 與 375 × 667 要塞入四格小節、說明列、16 格鼓譜、Pad 與播放列，垂直空間吃緊；需把 16 格高度控制在約 100–120px，並確認 Pad 不低於可操作大小（至少 44px）。實際實作不能只把內容推得比視窗矮，需量測頁面 `scrollHeight <= innerHeight` 並檢查無 element 溢出視窗。
- 現有課程只有 8 分音符資料；16 格中的 `e`、`a` 與幽靈音樣式目前僅預留，若日後課程資料不變，鼓譜看起來會比實際稀疏。
- 舊手機 focus mode 已由新版單屏取代，原 `practice-focus.spec.js` 的專注版面測試改寫為單屏跟打測試；若舊截圖或說明文件仍引用全螢幕入口，需於文件更新時一併替換。
- 寬版需維持桌機既有頁首與側邊課程區或明確切換為雙欄；實作時需檢查既有 `responsive-layout` 對 `learn`／`practice` 的尺寸量測。
