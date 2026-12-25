# React 與 Blood 混合移植評估（2026-12-25）

**決策建議：保留 React 與現有 3D Blood 模組，暫不移植逐次敲擊判定。** 若長錄音確實造成延遲，先量測同音符搜尋，再比較改善 JavaScript 搜尋策略與 Blood 批次處理。全站重寫沒有實測效益依據。

## 範圍與分工

以 Git 追蹤的原始檔計，`wwwroot` 有 41 個 JS（4,669 行）、13 個 JSX（3,692 行）；`studio-3d` 有 6 個 Blood 檔（857 行，含套件設定）。行數包含資料與空行，排除打包 HTML、外部依賴和測試。以下是責任分組，未逐行審查所有模組。

| 功能與代表檔案（行數） | 邊界與成本 | 決策 |
| --- | --- | --- |
| 教學 `course-plan.jsx` 626、`learn-simulator.jsx` 860、`learn-studio.jsx` 143 | 畫面、操作步驟、3D 事件與 LCD 同步，回歸面大 | React 保留畫面與狀態；避免兩邊各維護一份進度 |
| 練習 `trainer.js` 908、`practice.jsx` 387、`midi.js` 317 | `trainer.js:25,101,877` 涉及儲存與裝置訂閱 | 事件時間戳、持久化、裝置權限留在瀏覽器 |
| 節奏 `rhythm.js` 64、`lessons.js` 130、`pattern.js` 129 | 純數值判定易移植；目標使用狀態、過期與錯擊回饋較難 | 單次保留 JS；批次候選見下 |
| 譜面 `beat-score.js` 155、`beat-score.jsx` 163 | `beat-score.js:43–50` 依視窗分組並產生物件及標籤 | 先沿用分窗，不逐格跨 WASM 傳物件 |
| 音色、取樣 `audio/sound-bank.js` 121、`trim-screen.js` 136、`trim-waveforms.js` 6 | 目前 Trim 使用靜態描線，沒有即時波形分析負載 | 播放留 JS；有實際 PCM 資料時再評估批次峰值 |
| `studio.jsx` 652、`practice-files.js` 200、`rhythm-library-store.js` 101、課程及翻譯 | 編輯、匯入、儲存與內容維護 | 保留資料格式與既有程式，避免遷移使用者檔案 |
| `studio-3d/web/export.blood` 267、`core/mesh.blood` 378 | 前者匯出操作並透過 `gl_mesh`、`gl_eye` 交由宿主渲染 | 沿用 3D 分工；練習頁不依賴 3D 初始化 |

## React 端交叉核對

AGY 提議先拆 `learn-sequences.js`（84 行）。實查有三個 JSX 匯入端：`course-plan.jsx:11`、`learn-simulator.jsx:6` 使用播放及錄製邏輯，`sequence-editor.jsx:3` 只取名稱。另有 `learn-simulator-audio.js:3` 使用量化函式，`tests/lessons.test.mjs:7` 匯入測試。若目的是練習串接，可只試 `quantizedQuarterStep`，保留名稱、陣列、複製及播放狀態在 JS。這個切點容易隔離，但尚無效能收益證據；下方實測針對另一個更小的函式。

## 隔離實驗

使用本機 Blood 0.0.19 容器、Node.js 22.24.0 和專案 React。獨立 `web` 套件僅匯出 `judge`，無宿主匯入。依 `studio-3d/compile.ps1` 的目標執行 `blood build web --emit cdylib --target wasm32-unknown-unknown -o timing.wasm`。正式程式和 CI 不變。

```blood
namespace timing

@export("judge")
pub fn judge(offset: f64, early: f64, late: f64) -> u32 {
    if offset < -200.0 || offset < -early { return 0 }
    if offset > 200.0 || offset > late { return 2 }
    1
}
```

JS 端以 `late = early` 補預設值，回傳碼依序對應 `early`、`correct`、`late`。僅評估有限數值與非負視窗，不含 NaN。基準為 `wwwroot/rhythm.js:7–11`；`lessons.js:123–128` 使用對稱視窗，`pattern.js:64–75` 使用不對稱視窗。

- 偏移 −300 至 +300 ms，每 0.25 ms 一點；早側取 0、12.5、120、200、350，晚側取省略、0、80.75、200、350。60,025 組全部一致，包括恰好命中上下界與 200 ms 上限。
- 同一個最小 React 元件接受兩種判定函式，視窗 100 ms，輸入 −101、100、101；用 `renderToStaticMarkup` 比對三種 `<output>`，全部一致。既有 `npm test` 8/8 通過，測的是原站。
- 8,192 筆固定輸入 `i * 137 % 601 - 300` 循環使用，視窗 110/135 ms，每輪一百萬次，累加結果字串長度核對，交替先後順序，預熱 3 輪後取 11 輪中位數。計時含 JS 包裝及回傳碼轉字串，不含 React。

| 每百萬次 | JS | Blood WASM |
| --- | ---: | ---: |
| 經過時間 | 18.13 ms | 56.31 ms |
| 程序 CPU 時間（粗略） | 16 ms | 62 ms |

WASM 2,447 bytes；已讀入記憶體後單次編譯及實例化 1.78 ms。計時前後線性記憶體均為 1,114,112 bytes；這不代表常駐用量或沒有洩漏。CPU 計時解析度有限。約 38 ns 的單次差距不能推論整站速度。未測手機、瀏覽器互動、下載、實機 MIDI 延遲、整體記憶體或長時間負載。

## 批次實測：已配對的敲擊

同一環境下，每筆預先備妥三個 Float64：偏移 `(i*137%2401-1200)/4`、早側 `i%251`、晚側 `(i*43%501)/2`，單位 ms。四種實作輪流先跑，預熱 5 輪後取 31 輪中位數。每輪逐筆核對 Uint32 分類碼，全部與原版 `timingResult` 一致。和上一節不同，此處目標輸出是數字，不能直接比較兩節的倍率。

| 每批耗時（ms） | 1,000 筆 | 100,000 筆 |
| --- | ---: | ---: |
| 原 JS 字串結果再查表轉數字 | 0.0130 | 1.4601 |
| Blood 逐筆回傳數字 | 0.0085 | 0.7563 |
| Blood 整批回傳數字 | 0.0166 | 0.7185 |
| JS 直接以同規則寫數字 | 0.0058 | 0.4077 |

Blood 批次時間含向量建立、輸入複製、計算及輸出複製。十萬筆後 WASM 線性記憶體容量為 5,832,704 bytes。計時排除共用測資準備、載入及結果驗證。直接寫數字的 JS 最快；批次與逐次 Blood 差距很小，不據此推論穩定優勢。原站需要字串時不必額外轉碼，第一列不代表原站耗時。

這只測已知目標的早晚分類，沒有跑完整錄音配對、過期或畫面更新。暫不引入新 WASM 模組。

## 擴大移植的條件

`pattern.js:82–93` 每次敲擊都用 `lane.find` 從頭尋找可用目標。先以短曲、密集同音符及 `rhythm.js:28` 的十萬筆錄音上限做壓力測試，區分搜尋、回饋和畫面成本。若搜尋確為瓶頸，同一組資料比較原版、JS 索引和 Blood 批次版，計入資料轉換、初始化與記憶體。須保持首個合格目標、相同時間重擊、漏拍、循環、亂序與回饋一致。

只在手機端尾端延遲穩定改善且沒有載入或記憶體回歸時才接入。沿用原 JS 介面，練習開始前決定實作，載入失敗沿用 JS，避免途中切換導致重複計分。正式採用前還須確保部署取得對應版本 WASM。

參考：[Blood FFI](https://github.com/anomalyco/blood/blob/dev/docs/guide/ffi.md)、[React 靜態渲染](https://react.dev/reference/react-dom/server/renderToStaticMarkup)、[既有 Blood 匯出](../../studio-3d/web/export.blood)、[跟打搜尋](../../wwwroot/pattern.js)、[原始判定](../../wwwroot/rhythm.js)。Blood 線上文件為開發版，實驗數據以本機映像為準。
