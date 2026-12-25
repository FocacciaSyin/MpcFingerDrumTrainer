# 專案規範

## 最高原則｜MPC 螢幕必須與實機一致

- 凡涉及 MPC 螢幕的教學、模擬或面板修改，實作前必須查閱 Akai 官方手冊、截圖或影片，逐步核對操作前、操作中與操作後的文字、顏色、欄位位置、數值變化及彈出視窗。
- **任何顯示細節無法確認或來源矛盾時，必須暫停該畫面的實作，說明需要確認的操作與狀態，請使用者提供實機照片或文字。確認後才能繼續，禁止猜測或以其他狀態的畫面代替。**
- 驗收時逐步比對網頁截圖與實機依據。未確認的畫面不得標記完成，即使自動化測試已通過。

## 一般規範

- 依現有程式、測試與規範直接執行。缺少會影響使用者操作或既有進度的資訊時，只確認會影響改法的那一點。
- 私有連線、帳號、主機與裝置識別資訊、個人絕對路徑留在版本庫外；程式、文件、測試、截圖及發布產物使用範例值。
- **開發與驗收**：改課程、跟打、MIDI、音色、文案或 M 版介面時，查[程式入口與驗收](references/development.md)。
- **MPC 面板**：定位按鍵、旋鈕、組合鍵或教學亮燈時，載入 [`mpc-panel-lookup`](.opencode/skills/mpc-panel-lookup/SKILL.md)。
- **Blood 3D 面板**：修改 `studio-3d/`、3D 材質打光、WASM 或重新打包 `mpc-studio.html` 時，載入 [`blood-3d-studio`](.opencode/skills/blood-3d-studio/SKILL.md)。
- **提交與發布**：寫提交訊息、定版號或部署時，查[發布規範](references/release.md)。
- **更新紀錄**：用「頁面 → 功能摘要 → 細節子項目」整理；合併重複敘述，保留影響範圍、操作差異與進度細節。格式見[發布規範](references/release.md#更新紀錄)。

## Agent skills

### Issue tracker

Issues 與 specs 存放於 GitHub Issues，使用 `gh` CLI。見 `docs/agents/issue-tracker.md`。

### Triage labels

使用標準五種標籤：`needs-triage`、`needs-info`、`ready-for-agent`、`ready-for-human`、`wontfix`。見 `docs/agents/triage-labels.md`。

### Domain docs

單一 context：根目錄 `GLOSSARY.md` 與 `docs/adr/`。見 `docs/agents/domain.md`。
