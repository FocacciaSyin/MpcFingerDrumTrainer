# Tasks

## 1. 原始演奏總覽

- [x] 1.1 建立原始小節索引，測試 128 小節、空節、邊界擊與 40 毫秒連打的節號及總數。
- [x] 1.2 在停錄、匯入和節奏庫載入後提供總覽、定位與選段；用瀏覽器驗證瀏覽不改設定、量化不改原始擊數，更新雙語自由打擊指南。

## 2. 整小節動態譜

- [x] 2.1 整合 A 版固定多軌譜與半小節譜切換，驗證跨 Bank 同拍對齊、前置休止、密集事件明細及兩種手機尺寸的三列同屏。
- [x] 2.2 以跟打時鐘驅動指針，測試 120 BPM 半速第 3～5 節每節 4 秒、空節換譜、單節循環與空範圍禁止開始。
- [x] 2.3 串接既有 MIDI、螢幕 Pad、聲音與停止操作，驗證靜音判定、MIDI 停止及離開後重新錄製不重複；補齊雙語操作說明。

## 3. 逐擊回饋

- [x] 3.1 從既有判定取得目標與輪次，單元測試同拍部分命中、錯擊不消耗目標、漏打及提前命中下一輪首擊。
- [x] 3.2 將五種狀態標到譜上，核對圖示、落點及統計一致且跨輪正確重設，於雙語指南說明符號。

## 4. 整合驗收

- [x] 4.1 執行 `npm test`、`npm run build` 及相關 UI 案例，核對舊檔往返、原始演奏、節奏庫與內建課程進度；保留兩種直式尺寸的雙語截圖與未驗項目。
- [x] 4.2 依專案流程完成獨立唯讀審查，記錄結論、必要修正與複驗證據。

## Verification

- `npm test` 3/3、`npm run build` 通過。無適用 `.http` 案例。
- `npm run test:ui -- timeline.spec.js beat-score.spec.js practice-recording.spec.js free-play-audio.spec.js rhythm-library.spec.js --workers=2 --output obj/issue2-ui`：38/39；音訊恢復提前排程一次達 134 ms，原門檻 120 ms，單獨 `--repeat-each=3 --workers=1` 通過 3/3，未確認偶發原因。
- 412 × 680、375 × 667 繁英截圖在本機 `obj/issue2-ui`。MIDI 使用模擬輸入，未驗實機延遲。
- 以 `d5140a8` 為基準進行獨立唯讀審查，兩輪修正後原審查者確認無剩餘阻擋。修正跨節漏打、跨輪尾擊結果與密集連打提示；補驗跨空節選段及第 51 擊分頁。另重現並修正保存完成時動態譜事件與判定器不一致造成的崩潰。
- `npm run test:ui -- rhythm-library.spec.js timeline.spec.js practice-recording.spec.js -g '動態跟打中保存|保存中修改量化|動態譜靜音|交界|三列同屏' --output obj/issue2-final --workers=2`：9/9 通過，雙語截圖在 `obj/issue2-final`。最終建置通過。
