# Spec Delta

## Purpose

讓初學者在同一堂課內反覆練習需要的面板操作，透過紅框知道當下要做什麼，並能分辨網站上的發聲、選段、設定與實機才會保存的結果，同時確保呈現的 MPC 畫面與實機一致。

## ADDED Requirements

### Requirement: 逐課開放面板
網站 SHALL 依下表開放操作。整堂課的可用範圍固定，紅框只引導當步；步驟目標可包含只需辨識的鍵，但不得因此開放功能。未列出的功能一律關閉。播停＝PLAY、STOP；全組＝PAD 1–16；錄＝SEQ RECORD；旋編＝ENCODER 旋轉與按壓；複製＝SHIFT＋ERASE＋目的 Pad。組合鍵僅開放指定用途。按鍵權限 SHALL 由面板與測試共用的同一份對照表查詢，未知課程預設只呈現對照圖且不提供互動控制。

#### Scenario: 逐課核對可用功能
- **WHEN** 依序開啟七組共二十堂課
- **THEN** 每課可用的機身操作與限制符合下表

| 課程 | 開放操作 | 限定用途或僅對照 |
|---|---|---|
| 第一次 01 基本操作 | MAIN VOLUME、播停、ENCODER、PAD 1–2 | ENCODER 僅練辨識與轉動 |
| 第一次 02 設定聲音 | SAMPLE、MAIN VOLUME、全組 | 逐顆試音 |
| 第一次 03 開始敲打 | SAMPLE、全組 | 四拍練習 |
| USB MIDI | SHIFT＋PAD 8、旋編 | 模擬 MIDI Port = USB、Pad MIDI Out = Always、MIDI Sync Out = Midi Clock；實機另設 |
| 官方 01 播放 | MAIN VOLUME、播停、SAMPLE、全組 | POWER 僅對照 |
| 官方 02 換音色 | PAD 2、SAMPLE SELECT、旋編、−／＋、B1–B3、播停 | B 鍵限瀏覽、來源、預聽；保留既有換音色流程 |
| 官方 03 換段 | SEQ、PAD 1–4、播停 | 保留改譜、主段與過門排隊 |
| 官方 04 錄製 | SEQ、PAD 9、錄、播停、PAD 1–2 | PAD 9 選段；PAD 1、2 錄音符；回聽不新增音符 |
| 節奏 01 Beat | SAMPLE、PAD 1、播停 | 共用網頁節拍；不另做透明 Pad 熱區 |
| 節奏 02 BPM | SEQ、B1＋旋編、播停 | 只調速，不改 Bars |
| 節奏 03 Bars | SEQ、K1、播停 | 只調長度，不改 BPM |
| SEQ 01 聲音與段落 | SAMPLE、SEQ、PAD 1、播停 | 兩顆 RECORD 僅對照；同一 Pad 依模式切換試音／選段 |
| SEQ 02 疊錄 | SAMPLE、SEQ、K1、錄、播停、全組 | 加練提及的量化鍵不開放；選空段、設 1 Bar、待錄與疊錄 |
| SEQ 03 過門 | SEQ、複製、錄、播停、全組 | A → B → A；複製依官方 SHIFT＋ERASE 流程 |
| 實機 01 換聲音 | 播停、SAMPLE、PAD BANK、全組 | 比較 Bank |
| 實機 02 換鼓組 | SHIFT＋PAD 16、旋編、全組 | 模擬載入與另存，重開機僅對照 |
| 實機 03 變奏 | SEQ、K1、B1＋旋編、SHIFT＋PAD 4、複製、錄、播停、全組 | 預數與四小節變奏 |
| 切片 01 重排 | SAMPLE、SAMPLE SELECT、旋編、B2、CHOP、K3、SHIFT＋B1、SEQ、K1、錄、播停、全組 | 切成四片後只重排四片；Extract 四片 |
| 切片 02 疊鼓 | 複製、錄、播停、全組 | 複製與分輪錄製疊鼓 |
| 切片 03 成歌 | 複製、SHIFT＋SEQ、旋編、−／＋、SHIFT＋PAD 12、全組、B1–B3、播停 | 複製段落、Step Edit、Song 排列 A → B → B → C → A、Audio Mixdown |

#### Scenario: 換步仍可複習
- **WHEN** 在設定聲音課前進到逐顆試音，再返回第一步
- **THEN** 兩步都能調音量與敲 16 顆 Pad；紅框隨步驟切換，不能進 SEQ

#### Scenario: 未知課程安全預設
- **WHEN** 開啟未在對照表定義的課程 ID
- **THEN** 只呈現對照圖與提示，沒有可互動面板、角色或鍵盤焦點，且不誤開放任何按鍵

#### Scenario: 禁用操作沒有副作用
- **WHEN** 在 Beat 課用滑鼠、觸控、鍵盤或拖曳嘗試 PAD 2、SEQ 或錄製
- **THEN** 不發聲、不閃燈、不切換模式或改變進度，鍵盤焦點跳過禁用控制

### Requirement: Pad 依模式發聲或選段
面板 SHALL 讓本課允許的 SAMPLE Pad 在未播放時也能敲擊發聲與短暫亮燈；SEQ Pad 只選段、排隊或取消，不發鼓聲。可同時練兩種模式的課程預設 SAMPLE。敲擊以按下即觸發一次，不因放開後的事件重複發聲。

#### Scenario: 直接敲及多點敲
- **WHEN** 設定聲音課未按 PLAY 即依序敲完 16 顆，再同時按兩顆
- **THEN** 每擊按目前音色和音量播放一次、各自亮燈，不自動開始循環

#### Scenario: 音量與鍵盤操作
- **WHEN** 在允許音量控制的課程以滑鼠、觸控拖曳或鍵盤方向鍵調整 MAIN VOLUME 與 Pad 音量
- **THEN** 數值與可操作狀態一致更新，試音音量即時反映調整結果

#### Scenario: 同鍵不同用途
- **WHEN** 在 SEQ 01 先敲 PAD 1，按 SEQ 再敲 PAD 1，最後按 SAMPLE 再敲
- **THEN** 依序為試音、無鼓聲選段、試音，選段時可辨識段號

#### Scenario: 播放中切段
- **WHEN** 官方 03 停播選主段後按 PLAY，再敲過門，最後按 STOP
- **THEN** 停播選段閃燈、播放段常亮、排隊段閃燈，整段結束才切換；STOP 取消排隊

### Requirement: 共用輸入與清理生命週期
網站 SHALL 以同一規則處理滑鼠、觸控、鍵盤、旋鈕、拖曳及按住組合鍵，僅在「本課允許且目前模式有效」時生效。放開、取消觸控、失去捕捉、失焦或離頁時 SHALL 清除按住狀態；切課或離頁時 SHALL 清除播放、錄製、排隊與編輯狀態並保留課程完成進度。

#### Scenario: 各種輸入一致
- **WHEN** 對同一允許控制分別使用滑鼠點擊、觸控、鍵盤 Enter／空白鍵與方向鍵
- **THEN** 都觸發同一次效果，鍵盤可操作，禁用控制沒有角色且不在 Tab 順序中

#### Scenario: 組合鍵取消與失焦
- **WHEN** 按住 SHIFT 或 B1 後取消觸控、放開按鍵或視窗失焦
- **THEN** 按住狀態立即清除，後續單擊或轉動不再延續組合鍵功能

#### Scenario: 換課與離頁清理
- **WHEN** 從正在播放、錄製或排隊的課程切到另一課，或離頁後返回
- **THEN** 不殘留按住狀態、段落燈號、播放、錄製或排隊，也不自行復播；僅本課按鍵可用，舊課已完成紀錄仍在

### Requirement: 錄製、複製與模式限制
網站 SHALL 僅啟用課內有效的操作組合，保留必要的停止、退出與重試路徑。操作資格與是否完成課程分開判定；錄製流程沿用既有序列時間與量化規則，複製依官方 SHIFT＋ERASE 行為。

#### Scenario: 不誤觸鼓聲
- **WHEN** 在 USB MIDI 課單擊 PAD 8，接著按住 SHIFT 再敲 PAD 8
- **THEN** 單擊無反應也不發聲，組合只進入 MIDI 設定；放開或取消觸控後不殘留 SHIFT

#### Scenario: MIDI 三項設定
- **WHEN** 在 USB MIDI 課以 SHIFT＋PAD 8 進入設定，依序用 ENCODER 調整並確認三項設定
- **THEN** 得到 MIDI Port = USB、Pad MIDI Out = Always、MIDI Sync Out = Midi Clock，網頁不宣稱已寫入實機

#### Scenario: 錄製與回聽
- **WHEN** 官方 04 選 PAD 9、待錄、播放、敲 PAD 1 和 2、停止再播放
- **THEN** 只錄下 1、2 的敲擊，回聽不新增音符，先前提前按鍵不能跳過課程檢核

#### Scenario: 分輪疊錄
- **WHEN** 在 SEQ 02 選空白段落、設 1 Bar、待錄並播放，先敲大鼓，下一輪再敲小鼓
- **THEN** 新的一輪保留先前聲部並加入新聲部，SEQ 模式敲擊不發出鼓聲

#### Scenario: 跨課試聽主段
- **WHEN** 同次開頁從 SEQ 02 切到 SEQ 03
- **THEN** 保留已錄音符及段長，停止播放並解除待錄和排隊；可試聽最後錄製的 A 段，沒有作品時標明並提供示範段，不寫入實機

#### Scenario: 複製段落
- **WHEN** 在 SEQ 03 按住 SHIFT＋ERASE 並敲多顆目的 Pad，再敲其中一顆取消，最後放開兩鍵
- **THEN** 選取的目的 Pad 變紅、取消者恢復，放開後才完成複製；可選 B 錄製並以 A → B → A 排隊，停止取消排隊

### Requirement: 共用演奏與節奏控制
Beat、BPM、Bars 與面板 SHALL 共用單一播放與數值狀態。BPM 課只開放按住 B1 時以 ENCODER 調速；Bars 課只以 K1 選 1、2、4、8、16、32、64、128 小節，並直接更新螢幕左下角。播放時頂部青色進度條依整段 Sequence 前進並在循環歸零；STOP 保留目前位置，再按 PLAY 從 `001 . 01 000` 重播。

#### Scenario: Beat 共用一次敲擊
- **WHEN** 在 Beat 課播放時從網頁控制敲 PAD 1
- **THEN** 節拍指針與面板亮燈同步，PAD 1 只發聲一次且計數增加一次，不改動拍點

#### Scenario: BPM 按住 B1 調速
- **WHEN** 在 BPM 課按住 B1 並轉動 ENCODER，再放開 B1 後轉動 ENCODER
- **THEN** 按住時 BPM 與網頁顯示一致更新，放開後轉動不再改變速度，且 Bars 不變

#### Scenario: Bars K1 八種長度
- **WHEN** 在 Bars 課以 K1 鍵盤或拖曳逐段切換小節數
- **THEN** 依序可選 1、2、4、8、16、32、64、128 小節，網頁與螢幕左下角同步，BPM 不變

#### Scenario: 節奏課共用播放
- **WHEN** 從機身與網頁交替操作 BPM 或 Bars 課
- **THEN** 只有一個播放循環，兩處數值一致；STOP 保留位置，再按 PLAY 從頭開始，BPM 課不能改 Bars，Bars 課不能調速

#### Scenario: 音訊失敗與重試
- **WHEN** 試音或播放時音訊裝置無法啟動
- **THEN** 顯示可見錯誤提示且不誤標完成；裝置恢復後再次嘗試可正常發聲

### Requirement: 實機模擬範圍與雙語直式
網站 SHALL 明確區分網頁模擬與實機結果，模擬設定、載入、另存、匯出與重開機不宣稱已寫入或保存於實機。繁中與英文 SHALL 提供一致操作、提示、錯誤訊息與課程限制；412 × 680 CSS px 直式畫面 SHALL 讓提示、完整面板、換步與換課同屏。

#### Scenario: 網頁模擬與實機結果區分
- **WHEN** 完成 USB MIDI、實機練習、切片或成歌課程的模擬步驟
- **THEN** 清楚標示哪些結果只存在當課、哪些需在 MPC 上保存或匯出，不宣稱已改寫實機專案

#### Scenario: 切片與成歌示範
- **WHEN** 依序完成切片 01 四片重排、切片 02 分輪疊鼓、切片 03 複製與排列
- **THEN** 切成四片後只重排四片，Extract 產生四片，疊鼓保留各輪聲部，Song 排列為 A → B → B → C → A，Audio Mixdown 依命名示範完成提示

#### Scenario: 英文與直式畫面
- **WHEN** 在 412 × 680 CSS px 切換繁中與英文並完成操作
- **THEN** 兩語言的操作、提示與限制一致；提示、完整面板、換步與換課同屏，無水平捲動，螢幕對應實機操作狀態

### Requirement: 實機畫面依據與驗收
任何涉及 MPC 螢幕的教學、模擬或面板修改 SHALL 先查閱官方手冊、截圖或影片並逐狀態核對；資料不足或矛盾時 SHALL 暫停該畫面實作，向使用者索取實機照片或文字，確認後才能繼續。自動化測試通過不得取代實機畫面驗收。

#### Scenario: 已確認畫面
- **WHEN** 實作 SEQ 主畫面、按住 B1 的 BPM 彈窗、播放位置、K1 小節顯示或複製選取行為
- **THEN** 文字、顏色、欄位位置、數值變化與亮燈符合官方資料及使用者提供的實機證據

#### Scenario: 缺少實機依據
- **WHEN** 新增畫面的顯示細節（如複製畫面、MIDI 編輯狀態、CHOP、Step Edit、Song、Audio Mixdown）無法從官方資料確認
- **THEN** 該畫面不猜測、不以其他狀態代替，先請使用者提供實機照片或文字並保持未完成標記
