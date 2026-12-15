# Design

## Context

`course-plan.jsx` 有官方模擬器、對照圖及 #7 的試聽區三條路徑。`course-plan.js` 的 `targets` 表示當步亮框，也包含只需辨識的鍵。`integrationLessons` 只取前三堂，故不含 i04。現有未提交 `learn-simulator.jsx` 草稿讀取 `lessonId`，呼叫端尚未傳入，直接查找可用鍵會失敗；草稿按鍵表也與本次盤點不同。

## Goals / Non-Goals

**Goals:** 一套按鍵處理，依規格表組合 20 課，讓同一動作在不同課程有一致結果。

**Non-Goals:** 不提供學員自訂按鍵、不開放完整工作站、不透過網頁改寫實機專案。

## Decisions

1. 依固定課程 ID 定義允許的動作及 Pad 範圍。共用播停、試音、選段與複製等小組合，不從亮框推導權限。未知課程預設只供對照，測試要求所有可見課程均有定義。
2. 由 `course-plan.jsx` 將課程與提示分別傳給面板。以課程 ID 區隔互動生命週期，修正官方 01、02 共用元件時的舊事件。保留 `Machine` 原本的 Bank、電平及背面提示。
3. 統一檢查「本課允許且目前模式有效」，再處理滑鼠、觸控、鍵盤、旋鈕、組合鍵。按下即敲，避免放開後重複觸發。紅框、敲擊亮燈、段落燈各自管理。失焦、取消及離頁清理按住狀態。
4. 沿用 `learn-simulator-audio.js` 單擊音源與 `learn-sequences.js` 排隊規則。Beat 移除透明 Pad 熱區，螢幕捷徑與面板共用一次敲擊。BPM、Bars 沿用 `rhythm-demo.jsx` 的同一時鐘；保留 #7 預設比較選項，K1 可選 1、2、4、8、16、32、64、128 小節。
5. 實機參照：[Akai Sequence Mode](https://www.akaipro.com/guides/mpc-sample/sequence_mode.htm)、使用者提供的 SEQ、B1、播放照片及 K1、STOP、PLAY 文字。新增畫面先逐狀態核對官方資料；缺少或衝突時停下該畫面，向使用者索取照片或文字。模擬流程只影響當課資料。

## Risks / Trade-offs

- 只隱藏按鈕仍能透過鍵盤或拖曳觸發：事件與焦點均依同一份規則，逐課做反向測試。
- 移除無關鍵可能使原操作說明失效：同步核對 `course-en.js`、`messages.js` 與課程細節，保留既有換音色、錄製和改譜路徑。
- MIDI、專案、切片與組歌需要額外實機證據：逐項驗收，不用通用示意畫面代替。
