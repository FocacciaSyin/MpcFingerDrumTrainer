# MPC Sample 官方 Tutorial：四階段上手練習

這份練習依 [Akai 官方 Tutorial][tutorial] 的八節原順序編排。照著機身按鍵操作；要找原文時，可在官方頁面搜尋下列英文節名。操作以[官方線上手冊][index] 1.3.0 Rev A 為依據。四階段的分法、標成「本站建議」的練法與驗收條件是本站整理。

[MPC 實機教學][learn] 使用本站示範鼓聲與音色名稱；下方的 Akai 截圖用來核對實機螢幕上的選單、欄位和操作結果。

| 學習階段 | 官方 Tutorial 節次 | 練完會做什麼 |
| --- | --- | --- |
| 1｜試聽與換音 | 01 Playing Sounds、02 Exploring Samples | 播放 Demo、單敲 Pad，替一顆 Pad 換音色。 |
| 2｜編排、錄製與存檔開案 | 03 Playing Sequences、04 Recording a Sequence、05 Starting a New Project | 看懂排隊與切換、錄出自己的節奏，存好再開新專案。 |
| 3｜取樣與修整 | 06 Recording a Sample、07 Editing a Sample | 用內建麥克風取樣，試聽播放範圍，再決定是否永久裁切。 |
| 4｜即時效果 | 08 Using FX | 分別用 Pad 壓力、旋鈕和節拍效果做即時變化。 |

文中的 `SHIFT + …` 表示按住 `SHIFT` 再操作另一個按鍵或旋鈕。`B1`～`B3` 是螢幕上方由左至右的功能鍵，`K1`～`K3` 是參數旋鈕，`ENCODER` 可轉動選項、按下確認。找不到控制項時可看[官方面板圖][features]。

## 階段 1｜試聽與換音

### 01｜Playing Sounds：播放 Demo 與單敲 Pad

1. 按 `POWER` 開機，轉 `MAIN VOLUME` 到聽得清楚。官方以開機 Demo 示範；已有自己的專案時可先依第 05 節存檔，再用 `SHIFT + PAD 16 – PROJECT` → `Load Project` → `Demos` 載入。
2. 按 `PLAY` 聽 Sequence，觀察各個聲音觸發時相應的 Pad 亮起。按 `STOP` 停止播放；想讓所有聲音立即停止，快速按兩次 `STOP`。
3. 按 `SAMPLE` 進 Sample Mode，逐顆敲 Pad，聽單一音色並看螢幕波形。

來源：[Tutorial：Playing Sounds][tutorial]、[Sample Mode][sample_mode]、[Project][project]。

### 02｜Exploring Samples：只換一顆 Pad

1. 在 `SAMPLE` 模式敲 `PAD 2`，記住原來的聲音，再按 `SAMPLE SELECT`。
2. 轉 `ENCODER` 找到 `Snares`，按下進資料夾，再轉動逐個瀏覽、試聽。沒有自動試聽時，確認 `B3` 的 `Preview` 已開啟。
3. 反白想要的音色後按下 `ENCODER`，將它載入剛選的 Pad。再按 `SAMPLE SELECT` 回到 Sample Mode，敲 `PAD 2`，接著按 `PLAY` 回聽原 Sequence。

**官方操作與螢幕對照：** 這一節的操作順序出自 [Tutorial：Exploring Samples][tutorial]。

| 實機操作 | 螢幕上看什麼 | 官方參考 |
| --- | --- | --- |
| 在 `SAMPLE` 模式敲 `PAD 2` | 顯示選中 Pad 的取樣波形，並聽到原音色。 | [Sample Mode][sample_mode] |
| 按 `SAMPLE SELECT`，轉 `ENCODER` | 開啟取樣瀏覽器；轉動時反白移動到 `Snares`。 | [瀏覽器與資料夾反白截圖][sample_browser_screen] |
| 按下 `ENCODER` 進資料夾，再轉動試聽 | 顯示小鼓音色清單；`B3` 切換 `Preview`，開啟時會試聽目前反白的音色。可用 `B1` 返回上一層。 | [Loading and Saving Samples][loading_and_saving_samples]、[資料夾內的音色清單截圖][sample_list_screen] |
| 按下 `ENCODER` 載入，再按 `SAMPLE SELECT` 返回 | 反白中的音色載入 `PAD 2`；回到 Sample Mode 後，可敲同一顆 Pad 核對新音色與波形。 | [載入步驟截圖][sample_list_screen]、[返回 Sample Mode 截圖][sample_return_screen] |

**本站建議｜自我驗收：** 挑一個和原聲差別明顯的小鼓。停止播放後，單敲 `PAD 2` 能聽到新聲並看到波形；再播同一個 Sequence，`PAD 2` 原本出聲的位置改用新聲，節奏落點仍相同。

## 階段 2｜編排、錄製與存檔開案

### 03｜Playing Sequences：看懂排隊燈

1. 按 `SEQ` 進 Sequence Mode，這時 Pad 用來選段落。停止時選 Demo 的 `PAD 1`：已選段落亮綠閃爍，表示等你按 `PLAY`；按下後亮綠恆亮，表示正在播放。
2. 播放中敲 `PAD 2`。此時 `PAD 1` 仍亮綠恆亮，`PAD 2` 亮綠閃爍，表示 Sequence 2 已排隊。等目前的 **整個 Sequence 播完**，Sequence 2 才開始播放，`PAD 2` 也才轉為恆亮。
3. 試著排隊選回 `PAD 1` 或其他已有內容的段落；練完按 `STOP`。

**官方操作與螢幕對照：** 這一節的操作順序出自 [Tutorial：Playing Sequences][tutorial]。停止、排隊、播放時的 Pad 燈號，可查 [Sequence Mode][sequence_mode] 的 **Selecting and Triggering Sequences**。

| 實機操作 | 螢幕和 Pad 上看什麼 | 官方參考 |
| --- | --- | --- |
| 按 `SEQ`；停止時選 `PAD 1` | 螢幕顯示目前選中的段落名稱；`PAD 1` 亮綠閃爍，等候播放。 | [Sequence Mode][sequence_mode] |
| 按 `PLAY` | 觀察螢幕上的段落名稱與播放位置；`PAD 1` 轉為亮綠恆亮。 | [播放 Sequence 1 截圖][sequence_play_screen] |
| 播放中按 `PAD 2`，等目前段落結束 | `PAD 2` 先閃爍，`PAD 1` 仍恆亮。等整段播完才切換；此時 `PAD 2` 轉為恆亮，螢幕顯示新段落。 | [播放中排隊截圖][sequence_queue_screen]、[Sequence Mode][sequence_mode] |

### 04｜Recording a Sequence：錄敲擊事件

**網頁實機教學第 04 章：** 已設好一小節、80 BPM 和四分音符量化。敲 `PAD 9` 選空段，按 `SEQ RECORD` 待錄，按 `PLAY` 才開始。第 1 拍敲 `PAD 1`、第 3 拍敲 `PAD 2`。按 `STOP` 後只按 `PLAY` 回聽。瀏覽器保留已完成的章節。重選本章、換章或重新整理會清空暫存敲擊，第 04 章從第一步開始。要保留作品，請在 MPC 上錄製並儲存專案。

**在 MPC 上操作：**

1. 在停止播放的 `SEQ` 模式，敲一顆暗亮的空白 Pad（官方以 Demo 的 `PAD 9` 為例）。按住 `B1` 再轉 `ENCODER` 設定 BPM，也可按節奏連敲 `TAP TEMPO`。轉 `K1` 選小節數；`B3` 開關錄製量化，開啟時新敲擊會對齊 `K2` 設定的 `Q` 格線。
2. 按 `SEQ RECORD`。按鍵開始閃爍，表示**待錄**；這時 Pad 已改為觸發鼓聲，`SAMPLE` 和 `SEQ` 會同時閃爍。按 `PLAY` 才開始錄，跟著節奏敲 Pad。
3. 播到段落尾端會自動回到開頭繼續疊錄，也會播放已錄下的敲擊。不想再加音時，再按 `SEQ RECORD` 可停錄、繼續播放；按 `STOP` 可同時停錄與停播。回到 `SEQ` 後，試播新段落，再排隊切到別段。

**本站建議｜先錄一小節：** 用 `K1` 設一小節、把 `Q` 設為 `1/4` 並開啟量化，每拍敲一次。需要預備拍時，先看螢幕的 `1234`：紅色表示已開，灰色才用 `SHIFT + PAD 4 – COUNT-IN` 切換。開啟後會有一小節倒數；節拍器設為 `On` 或 `Record` 才聽得到倒數。

來源：[Tutorial：Recording a Sequence][tutorial]、[Sequence Mode][sequence_mode]、[Recording Sequences][recording_sequences]。

### 加練｜一小節做三種 Sequence 變化

**練習目標：** 用同一組鼓聲做出過門、推進和留白，再用 `SEQ` 把不同段落接起來。建議先做完第 03、04 節，知道怎麼切段、錄下敲擊。

1. **錄主段。** 用練習專案，在 `SEQ` 選一個空白位置，轉 `K1` 設 `1 Bar`。建議從 `80 BPM`、`Q = 1/8` 並開啟錄製量化開始。先在 `SAMPLE` 找到大鼓、小鼓、踩鈸各在哪顆 Pad，再按 `SEQ RECORD` → `PLAY` 錄下這一小節。可分幾輪疊錄，一次只敲一種鼓。

   | 拍點 | 1 | & | 2 | & | 3 | & | 4 | & |
   | --- | --- | --- | --- | --- | --- | --- | --- | --- |
   | 大鼓 | ● | · | · | · | ● | · | · | · |
   | 小鼓 | · | · | ● | · | · | · | ● | · |
   | 踩鈸 | ● | ● | ● | ● | ● | ● | ● | ● |

   `●` 是敲一下，`·` 是不敲；`&` 讀作「and」，在兩個整拍中間。

2. **複製主段，每份只做一種變化。** 按 `STOP`，在 `SEQ` 選主段。按住 `SHIFT`＋`ERASE`（面板副功能 `COPY`），敲空白的目的 Pad，看到它亮紅後放開兩鍵完成複製。先只做過門；熟了再從原主段各複製一份做推進與留白。

   | 變化 | 只改這裡 | 聽到什麼 |
   | --- | --- | --- |
   | **過門** | 在 `4 &` 多敲一下小鼓。 | 尾巴從「啪」變成「啪啪」，像在提醒下一段要來了。 |
   | **推進** | 在 `2 &` 多敲一下大鼓，保留第 `3` 拍原本的大鼓。 | 兩聲靠得更近，像是提早一步推進第 `3` 拍。 |
   | **留白** | 拿掉第 `4` 拍的小鼓和踩鈸，以及 `4 &` 的踩鈸。 | 最後一拍空下來，回到主段時第一聲大鼓更突出。 |

   加音時，選複製出的段落，按 `SEQ RECORD` → `PLAY`，在指定拍點補一下再按 `STOP`。做留白時，可在 `SHIFT`＋`SEQ` 的 [Step Edit][step_edit] 用 `ENCODER` 找到 `4` 和 `4 &`，每次選中要移除的音符再按 `B3`；也可以直接把留白版另錄到空白段落。

3. **排隊切換，驗收效果。** 在 `SEQ` 選主段後按 `PLAY`，讓它循環幾次。敲過門所在的 Pad，等主段播完才會切過去；過門一開始播，就敲主段的 Pad 排回去。先聽出 **主段 → 尾巴兩下小鼓 → 回主段第一拍**，再用同樣的方法比較推進與留白。

**練完的標準：** 能指出改了哪個拍點，並在不按 `STOP` 的情況下完成一次「主段 → 變化 → 主段」。這三個鼓譜是本站練習；實機操作依 [Sequence Mode][sequence_mode]、[Recording Sequences][recording_sequences]、[Features：ERASE／COPY][features] 和 [Step Edit][step_edit]。

### 05｜Starting a New Project：存檔後開新專案

1. 按 `SHIFT + PAD 16 – PROJECT`。要保留剛才的換音和錄製，就先選 `Save Project`：轉 `ENCODER` 選字、按下接受並移到下一格，`-/+` 可移動字元位置。命名後按 `B3`（`Do It!`）才會執行儲存。`Save Project` 會建立可重新載入的副本；開關機恢復當前工作狀態的背景自動儲存是另一回事。
2. 回到 `PROJECT`，用 `ENCODER` 選 `New Project`。在清除確認畫面，**`B1` 取消並回選單**；若想保留目前的工作，回去完成 `Save Project`。**`B3` 清除目前專案並開新專案**，確定已存好或要捨棄時才按。
3. 要確認存檔可用，從 `PROJECT` → `Load Project` → `User` 選回剛以名稱存下的專案，重播錄好的段落。確認後再開空白專案接下一階段。

來源：[Tutorial：Starting a New Project][tutorial]、[Project][project]。

**本站建議｜自我驗收：** 播放中能指出哪顆 Pad 是「排隊閃爍」、哪顆是「播放恆亮」，並看到下一段在段尾才接上。錄完後放開雙手，重播時仍聽得到自己錄的一小節。開新專案後，在 `User` 找得到命名存檔；載入後聽得到原本的換音與自錄節奏。

## 階段 3｜取樣與修整

### 06｜Recording a Sample：錄一段聲音到 Pad

1. 按 `SAMPLE RECORD`，轉 `K1` 將輸入 `Source` 選為 `Mic`（內建麥克風）。要自行決定何時停止，轉 `K2` 將錄製長度設為 `Free`。
2. 敲一顆要放取樣的空 Pad 開始錄音，拍一次手或哼一聲。錄完再敲**同一顆 Pad**，回到 Sample Record 頁。按 `SAMPLE` 後再敲該 Pad 回聽並看波形。

**兩種錄製按鍵：** `SEQ RECORD` → `PLAY` 記下何時敲了哪些 Pad（音符事件）；`SAMPLE RECORD` → 敲目標 Pad 則把輸入的**實際聲音**錄成取樣。取樣若改用 `SAMPLE RECORD` 鍵停止，會直接回到 Sample Mode 並選取新取樣；用同一顆 Pad 或 `STOP` 停止則留在錄音頁。

來源：[Tutorial：Recording a Sample][tutorial]、[Sample Record Mode][sample_record_mode]、[Recording Sequences][recording_sequences]。

### 07｜Editing a Sample：先調播放範圍，再決定是否裁切

1. 在 `SAMPLE` 敲剛錄的 Pad，按 `B1` 切到 `Trim` 頁。轉 `K1` 調 `Start`，略過聲音前的空白；轉 `K2` 調 `End`，收掉聲音後的空白。旋鈕轉了沒反應時，沿畫面上的箭頭方向轉到接上目前值，再繼續調。
2. 再敲同一顆 Pad 試聽。只調 `Start`／`End` 會改變播放範圍，原波形兩端仍保留，可以往回調。**`SHIFT + PAD 13 – TRIM SAMPLE` 才會永久丟掉 `Start` 之前、`End` 之後的音訊**。若要保留原素材，調好範圍即可，或先留一份副本再裁切。
3. 用 `B1`～`B3` 切到其他頁面，再用 `K1`～`K3` 試音量、音高、濾波或包絡。也可按 `LOOP` 試循環播放：在一般 `One Shot` 設定下，敲一下開始、再敲一下停止。最後試 `SHIFT + PAD 9 – FADER`，用 `ENCODER` 選 `Pad Tune`；推桿控制若未開啟，可用 `B3` 開啟，再按 `B1` 返回。推動推桿並重敲 Pad，聽音高變化。如果沒反應，移動推桿直到指示燈亮度開始變化。

來源：[Tutorial：Editing a Sample][tutorial]、[Sample Mode][sample_mode]、[Features][features]、[Pad Play][pad_play]、[Fader][fader]。

**本站建議｜自我驗收：** 錄拍手時故意在前後各留一秒。調完 `Start`／`End` 後，仍聽得到完整掌聲，前後空白縮短；把兩端調回去，可以看到原本的空白重新納入播放範圍。如果用副本練永久裁切，裁切後的波形應少了兩端空白，重調切點也找不回被去掉的部分。

## 階段 4｜即時效果

### 08｜Using FX：按壓、轉旋鈕、切拍

**本站建議｜練習素材：** 如需保留剛才的取樣，先用 `Save Project` 存檔；再載入階段 2 的存檔或 Demo，找兩個有內容的 Sequence。播放同一段來比較以下三種效果。

#### Pad FX｜用 Pad 壓力控制效果量

1. 按 `PAD FX` → `PLAY`，敲並按住效果 Pad，增減按壓力道。用 `K1`～`K3` 調該效果的參數。
2. `B1`（`Latch`）可鎖住當下的效果量；選同一顆效果 Pad 再按 `B1` 可解除。

**本站建議｜自我驗收：** 以 `PAD 13`（`Beat Repeat`）為例，關掉 `Latch`，比較同一顆 Pad 輕壓、重壓的效果量；放開後回到原節奏。詳見 [Pad FX][pad_fx]。

#### Knob FX｜旋鈕控制單一效果，Pad 仍可選段落

1. 按 `KNOB FX` 啟用，再按 `SEQ` → `PLAY`。用 `K1`～`K3` 調效果，並用 Pad 排隊切段。
2. 要換效果，按 `SHIFT + KNOB FX – FX SELECT`，轉 `ENCODER` 選效果並按下確認。在此選單敲 Pad 可指定哪些音色受影響：亮燈有套用、暗亮未套用，`B2`（`All Pads`）可全選。

**本站建議｜自我驗收：** 選 `Delay` 並只讓有出聲的小鼓 Pad 亮起，回到 `SEQ`，調高 `K3`（`Mix`）。應聽到小鼓有回音、未選的鼓聲沒有這個回音；Pad 仍能排隊切段。詳見 [Knob FX][knob_fx]。

#### Flex Beat｜用 Pad 選時間類效果

1. 若 `KNOB FX` 正啟用，先按同一鍵關閉，避免旋鈕仍在控制 Knob FX。按 `SHIFT + PAD FX – FLEX BEAT`，再按 `PLAY` 播放。
2. 轉 `K1` 選 `Loop`，重現 Tutorial 的持續循環。敲 `PAD 2`～`PAD 16` 試切拍、刮碟或門控；放開 Pad 後效果仍會重複。按 `PAD 1`（`EMPTY`）回到原聲。
3. 轉 `K1` 改試 `One Shot`。這次效果播完一次就會自動回到 `PAD 1`（`EMPTY`）。

**本站建議｜自我驗收：** 同一顆效果 Pad 分別試兩種模式，敲完都放開。`Loop` 應持續到你按 `PAD 1`，`One Shot` 應在一次後自行結束。若聽不出變化，確認 `K3` 的 `Mix` 不在 `0%`。詳見 [Flex Beat][flex_beat]。

來源：[Tutorial：Using FX][tutorial]、[Effects][effects]。Tutorial 示範以上三種；壓縮器另見[官方 Compressor 章節][compressor]。

操作時想查其他按鍵或功能，可回到 [MPC Sample 官方手冊索引與課程對照](mpc-sample-guide.md)，或直接查官方 [Features][features] 與 [Operation][operation]。

[index]: https://www.akaipro.com/guides/mpc-sample/index.htm
[learn]: https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn
[tutorial]: https://www.akaipro.com/guides/mpc-sample/tutorial.htm
[sample_browser_screen]: https://www.akaipro.com/guides/mpc-sample/drex_tutorial_custom_10.png
[sample_list_screen]: https://www.akaipro.com/guides/mpc-sample/drex_tutorial_custom_11.png
[sample_return_screen]: https://www.akaipro.com/guides/mpc-sample/drex_tutorial_custom_12.png
[sequence_play_screen]: https://www.akaipro.com/guides/mpc-sample/drex_tutorial_custom_14.png
[sequence_queue_screen]: https://www.akaipro.com/guides/mpc-sample/drex_tutorial_custom_15.png
[features]: https://www.akaipro.com/guides/mpc-sample/features.htm
[operation]: https://www.akaipro.com/guides/mpc-sample/operation.htm
[sample_mode]: https://www.akaipro.com/guides/mpc-sample/sample_mode.htm
[pad_play]: https://www.akaipro.com/guides/mpc-sample/pad_play.htm
[loading_and_saving_samples]: https://www.akaipro.com/guides/mpc-sample/loading_and_saving_samples.htm
[sample_record_mode]: https://www.akaipro.com/guides/mpc-sample/sample_record_mode.htm
[sequence_mode]: https://www.akaipro.com/guides/mpc-sample/sequence_mode.htm
[recording_sequences]: https://www.akaipro.com/guides/mpc-sample/recording_sequences.htm
[step_edit]: https://www.akaipro.com/guides/mpc-sample/step_edit.htm
[project]: https://www.akaipro.com/guides/mpc-sample/project.htm
[fader]: https://www.akaipro.com/guides/mpc-sample/fader.htm
[effects]: https://www.akaipro.com/guides/mpc-sample/effects.htm
[pad_fx]: https://www.akaipro.com/guides/mpc-sample/pad_fx.htm
[knob_fx]: https://www.akaipro.com/guides/mpc-sample/knob_fx.htm
[flex_beat]: https://www.akaipro.com/guides/mpc-sample/flex_beat.htm
[compressor]: https://www.akaipro.com/guides/mpc-sample/compressor.htm
