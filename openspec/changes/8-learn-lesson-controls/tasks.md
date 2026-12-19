# Tasks

## 0. 實機依據閘門

- [ ] 0.1 取得並記錄未確認畫面的實機照片或文字：SEQ 複製（SHIFT＋ERASE）顯示、MIDI 設定編輯狀態、實機練習（PAD BANK、載入與另存、預數）、CHOP、Step Edit、Song、Audio Mixdown，以及必要時的 BPM 小數調整顯示；確認前不實作對應畫面。

## 1. 共用逐課權限與輸入生命週期

- [x] 1.1 接入首次操作、官方試音及 Beat；驗證停播 16 Pad、受限 Pad、多點單次發聲、亮燈、音量和音訊失敗提示。
- [x] 1.2 接入官方換音色、選段與錄製；驗證 PAD 2 載入、主段與過門排隊、改譜、PAD 9 待錄與回聽。
- [x] 1.3 抽出面板與單元測試共用的按鍵權限對照表；未知課程只供對照；接通第一次、官方 01–04、Beat、SEQ 01 的課程 ID 與矩陣，驗證允許鍵、禁用鍵與換步紅框。
- [x] 1.4 統一觸控、滑鼠、鍵盤、旋鈕、拖曳與按住組合鍵判斷；驗證取消、失焦、離頁、切課清理與進度恢復。
  - 已確認：有 MAIN VOLUME 的課程（mpc-controls、mpc-sound、tutorial-01）一併開放 Pad 音量推桿（fader），支援滑鼠、觸控與鍵盤方向鍵；單元與 UI 測試已覆蓋。
  - 已知限制：權限表中的 `shift+pad-8`、`b1+encoder`、`shift+erase+pad-N` 仍是比對字串，面板尚未處理按住組合鍵；目前啟用互動的課程不需要組合鍵（僅 B1 按住已實作），待 0.1 畫面依據齊備、該課程接上互動時一併實作。

## 2. 節奏 BPM 與 Bars 共用控制

- [x] 2.1 連接 BPM 的 B1 按住＋ENCODER 與 Bars 的 K1 八種長度至網頁共用狀態；驗證只調速／只調長度、STOP 保留位置、PLAY 從頭重播，以及機身與網頁交替操作。

## 3. SEQ 02 疊錄

- [ ] 3.1 接入 SEQ 02 的模式切換、空段選擇、K1 1 Bar、待錄、大鼓後分輪疊小鼓、停止與回聽；驗證 SEQ 模式不誤發鼓聲。
  - 待核對：空段、待錄、錄製、停止與回聽的 LCD 顯示；自動化操作結果不代替實機依據。

## 4. SEQ 03 過門與複製

實機回報：按住 SHIFT＋ERASE 顯示 `Copy From A1 To ...`，選 PAD 2 顯示 `Copy From A1 To A2`，放開後回 SEQ。尚缺 LCD 配色與位置。使用者未能多選，與 [Akai Features：COPY](https://www.akaipro.com/guides/mpc-sample/features.htm) 描述有差異；資料層多選測試僅代表手冊規則，不代表實機已驗證。先驗單一目的段，待確認再敲不同目的 Pad 的反應。

A 段取同次開頁在 SEQ 02 最後錄製的段落，沒有作品則採大鼓與小鼓示範段。`tests/lessons.test.mjs` 涵蓋四小節單目的複製、B 段末拍疊錄與 A → B → A 整段排隊。`tests/ui/lesson-controls.spec.js` 13/13 通過，含網頁按鈕複製示範段、第四拍加大鼓、排隊切至 B 再回 A；412 × 680 截圖 `fill-queued.png`。尚未接機身複製組合鍵與 LCD，4.1 保持未完成。

- [ ] 4.1 接入 SEQ 03 複製與 A → B → A：驗證按住 SHIFT＋ERASE 的目的 Pad 紅色選取／取消／放開完成、B 錄製與排隊；複製畫面先完成 0.1 依據。

## 5. USB MIDI 設定模擬

- [ ] 5.1 接入 USB MIDI 課：驗證單擊 PAD 8 無反應、SHIFT＋PAD 8 進入設定、ENCODER 完成 MIDI Port = USB、Pad MIDI Out = Always、MIDI Sync Out = Midi Clock、取消不殘留；編輯畫面先完成 0.1 依據。

## 6. 實機練習 01–02：PAD BANK 與鼓組載入／另存示範

- [ ] 6.1 接入實機練習 01–02：驗證切換 PAD BANK 比較同一 Pad、SHIFT＋PAD 16 模擬載入與另存示範、重開機僅對照；相關畫面先完成 0.1 依據。

## 7. 實機練習 03：四小節變奏與錄前預數

- [ ] 7.1 接入實機練習 03：驗證 4 Bars 與 BPM、SHIFT＋PAD 4 預數、複製 A → B、修改 4& 一擊並錄製回聽；預數畫面先完成 0.1 依據。

## 8. 切片 01：四片切割、Extract 與重排

- [ ] 8.1 接入切片 01：驗證 B2 External、CHOP 四片、K3 選片、SHIFT＋B1 Extract、四片重排、選空段設 2 Bars 並錄製；CHOP 畫面先完成 0.1 依據。

## 9. 切片 02：分輪疊鼓

- [ ] 9.1 接入切片 02：驗證複製空白段後分輪疊加大鼓、小鼓與 Hi-hat，可停止回聽且各輪保留先前聲部。

## 10. 切片 03：Step Edit 與 Song 排列

- [ ] 10.1 接入切片 03 的複製 B → C、SHIFT＋SEQ Step Edit、SHIFT＋PAD 12 Song 插入 A → B → B → C → A 與播放；相關畫面先完成 0.1 依據。

## 11. 切片 03：Audio Mixdown 命名與完成提示

- [ ] 11.1 接入切片 03 的 B1 → B2 Audio Mixdown、ENCODER 命名、B3 Do It! 與完成提示，區分網頁示範與實機匯出；畫面先完成 0.1 依據。

## 12. 全課程雙語直式整合驗收

- [ ] 12.1 同步繁英文案，執行單元測試、建置與教學瀏覽器測試；逐課核對 20 課入口、按鍵限制、412 × 680 同屏與實機畫面，保留截圖；回歸 samples、sequence、timeline、practice 等既有案例。
- [x] 12.2 完成獨立唯讀審查，記錄修正與複驗結果。審查發現：Pad 音量無操作路徑（已補 fader 與鍵盤操作）、縮短小節會永久刪除已錄音符（已改用 `resizePattern` 保留，並補單元測試）、SEQ 03 試聽停止後殘留狀態（已重設）；組合鍵按住模型待 0.1 課程接上互動時實作。修正後單元 4/4、建置、lesson-controls UI 13/13 通過。
