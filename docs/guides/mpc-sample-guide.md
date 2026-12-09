# MPC Sample 官方手冊索引與課程對照

從 [MPC 實機教學] 逐步操作，遇到不熟的按鍵或選單時，用這份索引找 Akai 的原文和圖解。這裡整理的是 **MPC Sample** 的專用手冊。

- [線上手冊封面][index]：手機查單一主題時用這個。請加上 `index.htm`，只開目錄網址會回 404。
- [官方 PDF v1.4.0 Rev A][pdf]：可下載離線閱讀；[官方下載頁][downloads]把線上版標為 v1.3。若機器畫面與線上說明不同，先確認韌體，再找相同版本的手冊。
- [官方 Tutorial 四階段學習路線](mpc-sample-tutorial.md)：照順序跟做，從播放 Demo 練到錄製、取樣與即時效果。
- [MPC Sample Academy][academy]：官方影片播放清單，適合配合機器跟做。

## 與專案課程的對照

`/learn` 的「官方 Tutorial」開放 **01 Playing Sounds** 到 **04 Recording a Sequence**。第 03 節能練排隊換段與修改鼓譜；第 04 節能從空白段落錄下一小節的 Pad 敲擊，再停下來回聽。練完可接「自我練習：從切片到成歌」，在 MPC 上用同一段旋律完成三堂練習。取樣與修剪目前保留課綱。

| 整合練習 | 先看手冊哪裡 | 在實機上練到什麼 |
| --- | --- | --- |
| 01｜第一次操作 | [Tutorial][tutorial]、[Features][features] | 播放和停止 Demo、進 `SAMPLE`、敲 Pad、換 Bank；能指出相應的機身按鍵。 |
| 02｜換音色與存檔 | [Project][project]、[Loading and Saving Samples][loading_and_saving_samples] | 分清楚整組鼓音與單顆取樣；另存後從 User 清單找到專案。 |
| 03｜錄製與變奏 | [Sequence Mode][sequence_mode]、[Recording Sequences][recording_sequences]、[Features][features]（COPY） | 選空白 Sequence，錄四小節，再做一份只改一處的變奏。 |
| 04｜取樣與修剪 | [Sample Record Mode][sample_record_mode]、[Sample Mode][sample_mode]、[Tutorial][tutorial] | 錄一聲拍手，自行調整起點與終點，試聽時不再有多餘空白。 |
| 05｜切歌與重組 | [Loading and Saving Samples][loading_and_saving_samples]、[Pad Play][pad_play]（Chop） | 先將短音訊等分四片，逐片試聽與修切點，再換順序錄成一段。 |
| 加練｜疊鼓 | [Recording Sequences][recording_sequences]、[Features][features]（COPY） | 保留旋律 A 段，複製成 B，一輪一輪加大鼓、小鼓和 Hi-hat。 |
| 06｜組歌與匯出 | [Song Mode][song_mode]、[Project][project] | 把現成的 Sequence 排成開頭、主段和結尾，輸出音檔後從頭回聽。 |

## 分塊練習與後續靈感

| 分塊 | 可以獨立練的題目 |
| --- | --- |
| 實機操作 | 用同一顆 Pad 比較 `SAMPLE` 下觸發音色、`SEQ` 下選擇段落的差異（[Sample Mode][sample_mode]、[Sequence Mode][sequence_mode]）。 |
| 手指鼓 | 同一鼓聲比較輕、中、重三種力度，再試 `16 LEVELS` 的 Velocity；節奏跟打繼續用本站原有四週課程（[Pad Play][pad_play]）。 |
| 錄製與編輯 | 同一節奏做量化開、關兩版，比較落點和 Swing；再用 Step Edit 修一顆音（[Sequence Mode][sequence_mode]、[Step Edit][step_edit]）。 |
| 取樣與修剪 | 錄拍手、調 Start／End、比較 One Shot 和按住才會響的 Note On；熟了再試 Loop（[Tutorial][tutorial]、[Pad Play][pad_play]）。 |
| 切歌與重組 | 用同一短音訊比較等分、依音頭切和手動切；用 Extract 抽出一片到新 Pad（[Pad Play][pad_play]）。 |
| 組歌與匯出 | 先手動排隊切換 A／B，再用 Song Mode 排成 `A → A → B → A` 並匯出（[Sequence Mode][sequence_mode]、[Song Mode][song_mode]）。 |
| 效果、演出與外接 | 用 Pad Mute 做段落進出，再試 Pad FX、Knob FX／Flex Beat、Resample、Fader 指派或 USB MIDI（[Pad Play][pad_play]、[Effects][effects]、[Editing Sequences][editing_sequences]、[Fader][fader]、本站 [USB MIDI 設定](mpc-sample-midi.md)）。 |

## 官方線上手冊完整目錄

依[官方目錄][toc]的層級排列，共 **30 頁：封面 1 頁、章節 29 頁**。各頁都有原文連結；同一頁內的主題（例如 Chop）列在該頁說明。

- [MPC Sample User Guide][index]：手冊封面，版本 **1.3.0 Rev A**。
  - [Introduction][introduction]：包裝內容、支援管道、手冊閱讀方式。
  - [Setup][setup]：開機前的準備與裝置連接。
    - [Firmware Updates][firmware_updates]：在哪裡找更新，以及更新流程的入口。
    - [Connection Diagram][connection_diagram]：電源、耳機、音源和外接裝置的接線圖。
  - [Tutorial][tutorial]：從播 Demo、換單一音色、切換及錄製 Sequence，到新建專案、取樣、編輯與效果器的上手流程。
  - [Features][features]：頂部與背面面板圖、每個按鍵與端子的用途、`SHIFT` 副功能。找 `CONTINUE` 時看 `PLAY` 的副功能說明。
  - [Operation][operation]：操作索引，分成取樣編輯、取樣錄製、Sequence、效果及設定。
    - [Sample Mode][sample_mode]：用 Pad 觸發音色；對照 Trim、Tune、Filter、音量與包絡等頁面。
      - [Pad Play][pad_play]：Chop 的等分／音頭／手動切片、抽取／拆分／合併，以及 Note On、Loop、Reverse、Mute、16 Levels。
      - [Loading and Saving Samples][loading_and_saving_samples]：瀏覽及試聽取樣、載入單一 Pad、儲存取樣檔。
    - [Sample Record Mode][sample_record_mode]：用麥克風、外部輸入、USB 或 Resample 錄音；設定監聽、錄製長度與起錄門檻。
    - [Sequence Mode][sequence_mode]：選擇與排隊切換段落，設定小節數、BPM、量化、Swing 與預備拍。
      - [Recording Sequences][recording_sequences]：待錄、即時錄製、疊錄、復原、Recall 與參數自動化。
      - [Editing Sequences][editing_sequences]：縮放段落長度、半速／倍速、量化、Resample 與編排快捷功能。
      - [Step Edit][step_edit]：逐步檢查和修改 Sequence 裡的事件。
      - [Song Mode][song_mode]：插入、移除及播放段落；輸出成音檔或新 Sequence。
    - [Effects][effects]：效果器類型與查詢入口。
      - [Pad FX][pad_fx]：用 Pad 觸發效果、用旋鈕控制參數。
      - [Flex Beat][flex_beat]：用 Pad 觸發時間類效果，例如切拍、刮碟與門控。
      - [Knob FX][knob_fx]：選效果、分配到指定 Pad，並用 K1–K3 調整。
      - [Compressor][compressor]：調整 Attack、Release、Amount 和 In Boost，聽動態變化。
    - [Menus][menus]：輸入、推桿、拍點、MIDI 和專案選單的入口。
      - [Input Configuration][input_configuration]：輸入來源、監聽、長度、門檻及是否把輸入效果錄進取樣。
      - [Fader][fader]：指定推桿要控制的參數，或停用指派。
      - [Time Correct][time_correct]：調整並套用 Sequence 事件的量化設定。
      - [MIDI Configuration][midi_configuration]：USB／外部 MIDI、通道、時鐘與 Pad 輸入輸出；另有接管方式及重設／清除選項。連本站時查[實測設定](mpc-sample-midi.md)。
      - [Project][project]：載入 Demo、Kit、User 專案，新增／另存專案，以及 microSD 存取。
  - [Technical Specifications][technical_specifications]：尺寸、端子、Pad、儲存和取樣格式等規格。
  - [Trademarks & Licenses][trademarks]：商標與授權聲明。

### 接進教學前要核對的步驟

- **03 錄製**：課綱應提醒先在 `SEQ` 選空白位置，再用 `SEQ RECORD` 進入待錄、按 `PLAY` 開始；設定 BPM 時要按住 `B1` 再轉 ENCODER。`COUNT-IN` 是切換開關，應先看 `1234` 是否已亮（[Sequence Mode][sequence_mode]、[Recording Sequences][recording_sequences]）。
- **04 修剪**：先用 `K1`／`K2` 調 Start／End 並試聽，再視需要用 `SHIFT + PAD 13` 永久裁切。這個快捷鍵不負責設定裁切點（[Tutorial][tutorial]）。
- **05 切片**：指定要四片時，`CHOP` 後要用 `K3` 選 `Regions 4`；手動切或按音頭切未必會得到四片（[Pad Play][pad_play]）。
- **06 組歌**：線上手冊描述的是用 Pad 選 Sequence、按 `B3` 插入；要重複 A 段可再插入一次。音檔匯出走 `B1` → `B2`（Audio Mixdown），與存專案分開（[Song Mode][song_mode]、[Project][project]）。

[MPC 實機教學]: https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn
[pdf]: https://cdn.inmusicbrands.com/akai/sample/MPC%20Sample%20-%20User%20Guide%20-%20v1.4.0%20%28RevA%29.pdf
[downloads]: https://www.akaipro.com/downloads-and-support/downloads/?product=MPC%20Sample
[academy]: https://www.youtube.com/playlist?list=PLyawkFIWnO1N7khexebKN0vxrlPsi3MsF
[toc]: https://www.akaipro.com/guides/mpc-sample/js/all.js
[index]: https://www.akaipro.com/guides/mpc-sample/index.htm
[introduction]: https://www.akaipro.com/guides/mpc-sample/introduction.htm
[setup]: https://www.akaipro.com/guides/mpc-sample/setup.htm
[firmware_updates]: https://www.akaipro.com/guides/mpc-sample/firmware_updates.htm
[connection_diagram]: https://www.akaipro.com/guides/mpc-sample/connection_diagram.htm
[tutorial]: https://www.akaipro.com/guides/mpc-sample/tutorial.htm
[features]: https://www.akaipro.com/guides/mpc-sample/features.htm
[operation]: https://www.akaipro.com/guides/mpc-sample/operation.htm
[sample_mode]: https://www.akaipro.com/guides/mpc-sample/sample_mode.htm
[pad_play]: https://www.akaipro.com/guides/mpc-sample/pad_play.htm
[loading_and_saving_samples]: https://www.akaipro.com/guides/mpc-sample/loading_and_saving_samples.htm
[sample_record_mode]: https://www.akaipro.com/guides/mpc-sample/sample_record_mode.htm
[sequence_mode]: https://www.akaipro.com/guides/mpc-sample/sequence_mode.htm
[recording_sequences]: https://www.akaipro.com/guides/mpc-sample/recording_sequences.htm
[editing_sequences]: https://www.akaipro.com/guides/mpc-sample/editing_sequences.htm
[step_edit]: https://www.akaipro.com/guides/mpc-sample/step_edit.htm
[song_mode]: https://www.akaipro.com/guides/mpc-sample/song_mode.htm
[effects]: https://www.akaipro.com/guides/mpc-sample/effects.htm
[pad_fx]: https://www.akaipro.com/guides/mpc-sample/pad_fx.htm
[flex_beat]: https://www.akaipro.com/guides/mpc-sample/flex_beat.htm
[knob_fx]: https://www.akaipro.com/guides/mpc-sample/knob_fx.htm
[compressor]: https://www.akaipro.com/guides/mpc-sample/compressor.htm
[menus]: https://www.akaipro.com/guides/mpc-sample/menus.htm
[input_configuration]: https://www.akaipro.com/guides/mpc-sample/input_configuration.htm
[fader]: https://www.akaipro.com/guides/mpc-sample/fader.htm
[time_correct]: https://www.akaipro.com/guides/mpc-sample/time_correct.htm
[midi_configuration]: https://www.akaipro.com/guides/mpc-sample/midi_configuration.htm
[project]: https://www.akaipro.com/guides/mpc-sample/project.htm
[technical_specifications]: https://www.akaipro.com/guides/mpc-sample/technical_specifications.htm
[trademarks]: https://www.akaipro.com/guides/mpc-sample/trademarks___licenses.htm
