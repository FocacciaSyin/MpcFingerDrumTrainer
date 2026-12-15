# 領域文件

工程技能探索程式碼前，如何讀取本 repo 的領域文件。

## 探索前先讀

- repo 根目錄的 **`GLOSSARY.md`**，或存在 **`GLOSSARY-MAP.md`** 時依其指向各 context 的 `GLOSSARY.md`。
- **`docs/adr/`**：讀取與即將修改區域相關的 ADR。

檔案不存在時**默默略過**，不要提示缺少，也不要主動要求建立。`/domain-modeling`（由 `/grill-with-docs` 與 `/improve-codebase-architecture` 進入）會在術語或決策實際定案時才建立。

## 檔案結構

單一 context（本 repo 採用）：

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-....md
│   └── 0002-....md
└── wwwroot/
```

若日後變成多 context，才在根目錄新增 `GLOSSARY-MAP.md` 指向各 context 的 `GLOSSARY.md`。

## 使用詞彙表用語

輸出中出現領域概念（issue 標題、重構提案、假設、測試名稱）時，使用 `GLOSSARY.md` 定義的詞，不要換成同義詞。

需要的概念尚未收錄時，先判斷是否自創了專案沒有的說法；若是真實缺口，留待 `/domain-modeling` 處理。

## 標出 ADR 衝突

輸出與既有 ADR 衝突時明確指出，不要默默覆蓋，例如：

> 與 ADR-0007 衝突，但值得重新討論，因為……
