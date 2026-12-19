# Design

## Context

`course-plan.jsx` 有官方模擬器、對照圖及 #7 的試聽區三條路徑；`course-plan.js` 的 `targets` 表示當步亮框，也包含只需辨識的鍵。`integrationLessons` 只取前三堂，故不含 i04。`learn-simulator.jsx` 目前已有部分逐課草稿（包含本機停播試音、官方 01–04、Beat／BPM／Bars 初步、K1 與官方複製文件的驗證心得），但按鍵表尚未與 20 課完整矩陣一致，MIDI 與後續專用課程尚未接入。已提交版本完成 2/12 項 OpenSpec 任務；#7 除最終整合驗收外已完成。

## Goals / Non-Goals

**Goals:** 一套按鍵處理，依規格表組合 20 課，讓同一動作在不同課程與輸入方式有一致結果；共用測試接縫與實機依據閘門。

**Non-Goals:** 不提供學員自訂按鍵、不開放完整工作站、不透過網頁改寫實機專案、不新增音訊引擎或序列排程器。

## Decisions

1. 依固定課程 ID 定義允許的動作及 Pad 範圍；共用播停、試音、選段與複製等小組合，不從亮框推導權限。抽出可查詢的純資料／函式，由面板與單元測試共用；未知課程預設只呈現對照圖且無互動面板。所有可見課程（七組 20 課）最終都須有定義。
2. 由 `course-plan.jsx` 將課程與提示分別傳給面板。以課程 ID 區隔互動生命週期，修正官方 01、02 共用元件時的舊事件。保留 `Machine` 原本的 Bank、電平及背面提示。
3. 統一檢查「本課允許且目前模式有效」，再處理滑鼠、觸控、鍵盤、旋鈕、拖曳、按住與組合鍵。按下即觸發一次，避免放開後重複觸發；多指各自獨立。紅框、敲擊亮燈、段落燈各自管理。放開、取消、失焦及離頁清除按住狀態；換課或離頁清除播放、錄製、排隊與編輯狀態，保留完成進度，返回不自行復播。
4. 沿用 `learn-simulator-audio.js` 單擊音源與 `learn-sequences.js` 排隊規則。Beat 移除透明 Pad 熱區，螢幕捷徑與面板共用一次敲擊。BPM、Bars 沿用 `rhythm-demo.jsx` 的同一時鐘；保留 #7 預設比較選項，BPM 於 SEQ 按住 B1 才能以 ENCODER 調速，Bars 於 K1 選 1、2、4、8、16、32、64、128 小節，直接更新螢幕左下角；STOP 保留位置、再按 PLAY 從 `001 . 01 000` 重播。兩課互不改動對方數值。
5. 錄製與序列沿用既有時間與量化規則；SEQ 02 支援空段、K1 1 Bar、待錄與分輪疊錄；SEQ 03 依官方手冊以 SHIFT＋ERASE 在按住時敲目的 Pad 選取或取消（選取變紅），放開兩鍵才完成複製。
6. 實機參照：[Akai Sequence Mode](https://www.akaipro.com/guides/mpc-sample/sequence_mode.htm)、[Recording](https://www.akaipro.com/guides/mpc-sample/recording_sequences.htm)、[Features](https://www.akaipro.com/guides/mpc-sample/features.htm)、[MIDI Configuration](https://www.akaipro.com/guides/mpc-sample/midi_configuration.htm)、使用者提供的 SEQ、B1、播放照片及 K1、STOP、PLAY 文字。MIDI 課模擬 MIDI Port = USB、Pad MIDI Out = Always、MIDI Sync Out = Midi Clock。操作狀態限當課；SEQ 02 作品在同次開頁保留，供 SEQ 03 使用，無作品則用示範段。
7. 測試採已確認的兩層既有接縫：瀏覽器 UI 以 Playwright 操作 `/learn.html`，以既有的 Web Audio 排程攔截與頁面時鐘驗證發聲次數、時間與重播，不直接讀取元件內部 state；純資料以既有 `node --test` 驗證課程資料、共用權限表、未知課程預設與序列規則。代表課程的使用旅程放在瀏覽器層，不在兩處重複權限邏輯。
8. 依垂直切片實作：先完成共用權限與輸入生命週期的 prefactor 與既有課程回歸，再依課程依賴順序完成 BPM／Bars、SEQ 疊錄與複製、MIDI、實機練習、CHOP、疊鼓、Step Edit／Song／Audio Mixdown，最後全課程整合驗收。需新增或變更 MPC 畫面的切片先等實機依據補齊。

## Risks / Trade-offs

- 只隱藏按鈕仍能透過鍵盤、拖曳或觸控事件觸發：事件與焦點均依同一份規則，逐課做反向測試。
- 移除無關鍵可能使原操作說明失效：同步核對 `course-en.js`、`messages.js` 與課程細節，保留既有換音色、錄製和改譜路徑。
- 實機證據不足時若先做畫面會教錯操作：所有未確認畫面（複製顯示、MIDI 編輯狀態、實機練習載入／另存／預數、CHOP、Step Edit、Song、Audio Mixdown 等）先停下並向使用者索取照片或文字；自動化測試通過不代表實機畫面驗收完成。
- 多個垂直切片共用同一面板模組：以共用權限與輸入入口收斂修改點，避免各課各自分支與行為漂移。
