# Spec Delta

## Purpose

讓初學者在同一堂課內反覆練習需要的面板操作，透過紅框知道當下要做什麼，並能分辨網站上的發聲、選段與實機才會保存的結果。

## ADDED Requirements

### Requirement: 逐課開放面板
網站 SHALL 依下表開放操作。整堂課的可用範圍固定，紅框只引導當步。未列出的功能一律關閉。播停＝PLAY、STOP；全組＝PAD 1–16；錄＝SEQ RECORD；旋編＝ENCODER 旋轉與按壓；複製＝SHIFT＋ERASE＋目的 Pad。組合鍵僅開放指定用途。

#### Scenario: 逐課核對可用功能
- **WHEN** 依序開啟七組共二十堂課
- **THEN** 每課可用的機身操作與限制符合下表

| 課程 | 開放操作 | 限定用途或僅對照 |
|---|---|---|
| 第一次 01 基本操作 | MAIN VOLUME、播停、ENCODER、PAD 1–2 | ENCODER 僅練辨識與轉動 |
| 第一次 02 設定聲音 | SAMPLE、MAIN VOLUME、全組 | 逐顆試音 |
| 第一次 03 開始敲打 | SAMPLE、全組 | 四拍練習 |
| USB MIDI | SHIFT＋PAD 8、旋編 | 模擬三項設定，實機另設 |
| 官方 01 播放 | MAIN VOLUME、播停、SAMPLE、全組 | POWER 僅對照 |
| 官方 02 換音色 | PAD 2、SAMPLE SELECT、旋編、−／＋、B1–B3、播停 | B 鍵限瀏覽、來源、預聽 |
| 官方 03 換段 | SEQ、PAD 1–4、播停 | 保留改譜 |
| 官方 04 錄製 | SEQ、PAD 9、錄、播停、PAD 1–2 | 9 選段，1、2 錄音符 |
| 節奏 01 Beat | SAMPLE、PAD 1、播停 | 共用網頁節拍 |
| 節奏 02 BPM | SEQ、B1＋旋編、播停 | 只調速 |
| 節奏 03 Bars | SEQ、K1、播停 | 只調長度 |
| SEQ 01 聲音與段落 | SAMPLE、SEQ、PAD 1、播停 | 兩顆 RECORD 僅對照 |
| SEQ 02 疊錄 | SAMPLE、SEQ、K1、錄、播停、全組 | 加練提及的量化鍵不開放 |
| SEQ 03 過門 | SEQ、複製、錄、播停、全組 | A → B → A |
| 實機 01 換聲音 | 播停、SAMPLE、PAD BANK、全組 | 比較 Bank |
| 實機 02 換鼓組 | SHIFT＋PAD 16、旋編、全組 | 模擬載入與另存，重開機僅對照 |
| 實機 03 變奏 | SEQ、K1、B1＋旋編、SHIFT＋PAD 4、複製、錄、播停、全組 | 預數與四小節變奏 |
| 切片 01 重排 | SAMPLE、SAMPLE SELECT、旋編、B2、CHOP、K3、SHIFT＋B1、SEQ、K1、錄、播停、全組 | 切成四片後只重排四片 |
| 切片 02 疊鼓 | 複製、錄、播停、全組 | 複製與分輪疊鼓 |
| 切片 03 成歌 | 複製、SHIFT＋SEQ、旋編、−／＋、SHIFT＋PAD 12、全組、B1–B3、播停 | 編輯、插段及混縮示範 |

#### Scenario: 換步仍可複習
- **WHEN** 在設定聲音課前進到逐顆試音，再返回第一步
- **THEN** 兩步都能調音量與敲 16 顆 Pad；紅框隨步驟切換，不能進 SEQ

#### Scenario: 禁用操作沒有副作用
- **WHEN** 在 Beat 課用滑鼠、觸控或鍵盤嘗試 PAD 2、SEQ 或錄製
- **THEN** 不發聲、不閃燈、不切換模式或改變進度，鍵盤焦點跳過禁用控制

### Requirement: Pad 依模式發聲或選段
面板 SHALL 讓本課允許的 SAMPLE Pad 在未播放時也能敲擊發聲與短暫亮燈；SEQ Pad 只選段或排隊。可同時練兩種模式的課程預設 SAMPLE。

#### Scenario: 直接敲及多點敲
- **WHEN** 設定聲音課未按 PLAY 即依序敲完 16 顆，再同時按兩顆
- **THEN** 每擊按目前音色和音量播放一次、各自亮燈，不自動開始循環；音訊不可用時給可見提示

#### Scenario: 同鍵不同用途
- **WHEN** 在 SEQ 01 先敲 PAD 1，按 SEQ 再敲 PAD 1，最後按 SAMPLE 再敲
- **THEN** 依序為試音、無鼓聲選段、試音，選段時可辨識段號

#### Scenario: 播放中切段
- **WHEN** 官方 03 停播選主段後按 PLAY，再敲過門
- **THEN** 停播選段閃燈、播放段常亮、排隊段閃燈，整段結束才切換；STOP 取消排隊

### Requirement: 限制模式與組合鍵
網站 SHALL 僅啟用課內有效的操作組合，保留必要的停止、退出與重試路徑。操作資格與是否完成課程分開判定。

#### Scenario: 不誤觸鼓聲
- **WHEN** 在 USB MIDI 課單擊 PAD 8，接著按住 SHIFT 再敲 PAD 8
- **THEN** 單擊無反應，組合只進入 MIDI 設定；放開或取消觸控後不殘留 SHIFT

#### Scenario: 錄製與回聽
- **WHEN** 官方 04 選 PAD 9、待錄、播放、敲 PAD 1 和 2、停止再播放
- **THEN** 只錄下 1、2 的敲擊，回聽不新增音符，先前提前按鍵不能跳過課程檢核

#### Scenario: 節奏課共用播放
- **WHEN** 從機身與網頁交替操作 BPM 或 Bars 課
- **THEN** 只有一個播放循環，兩處數值一致；STOP 保留位置，再按 PLAY 從頭開始，BPM 課不能改 Bars，Bars 課不能調速

### Requirement: 課程切換與實機對照
網站 SHALL 在切課或離頁時清除輸入、播放、錄製與排隊狀態，保留既有課程進度。繁英操作一致，明示模擬效果與實機操作的差異。

#### Scenario: 返回另一堂課
- **WHEN** 從正在換段的課程切到 Beat 或離頁後返回
- **THEN** 不殘留段落燈號或自行復播，僅本課按鍵可用，舊課已完成紀錄仍在

#### Scenario: 直式畫面
- **WHEN** 在 412 × 680 CSS px 切換繁英並完成操作
- **THEN** 提示、完整面板、換步與換課同屏，螢幕對應實機操作狀態，模擬設定、保存與匯出不宣稱已寫入實機
