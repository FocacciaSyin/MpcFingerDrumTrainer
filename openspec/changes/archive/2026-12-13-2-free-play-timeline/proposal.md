# Proposal

[#2 自由打擊｜小節總覽與動態跟打](https://github.com/FocacciaSyin/MpcFingerDrumTrainer/issues/2)

## Why

自由打擊停錄後只有總擊數和局部鼓譜，難以找出長演奏中敲過哪些 Pad、哪一段值得重練。讓使用者先看整段分布，再跟著指針敲實機。

## What Changes

- 停錄、匯入或載入後提供原始小節總覽，可查看單節及選取連續範圍。
- 新增 A 版動態跟打視圖：每個 Bank／Pad 一列，固定一小節的譜，指針向右移動，自動換節與循環。
- 在譜上標示命中、錯擊和漏打，沿用現有變速、量化、聲音與輸入。
- 保留半小節譜。此次不做其他動畫版本、編曲、社群分享或檔案格式變更。

## Capabilities

### New Capabilities

### Modified Capabilities

- `custom-practice`：新增原始小節總覽與動態跟打的呈現、操作及驗收條件。

## Impact

涉及自由打擊工作區、鼓譜、跟打判定結果的呈現、雙語指南與測試。沿用現有 MIDI、JSON、節奏庫與內建課程資料。
