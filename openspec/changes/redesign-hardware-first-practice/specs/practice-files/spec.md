# Spec Delta

## MODIFIED Requirements

### Requirement: 網站練習檔
系統 SHALL 繼續讀寫版本 1 的 `.json`，還原原始演奏、名稱、速度、循環範圍和量化設定。既有合法的 Pad 音色對應僅供相容往返，不套用於顯示、發聲或判定，新演奏不建立音色指定。

#### Scenario: 下次練習
- **WHEN** 在新工作階段匯入已選十六分音符量化的 JSON
- **THEN** 可直接依原設定跟打，也可回聽量化前的演奏，且不覆寫內建課程配置

#### Scenario: 舊版有配音的演奏
- **WHEN** 匯入含合法非空 `settings.mapping` 的版本 1 檔案，存入節奏庫後重新載入並下載 JSON
- **THEN** 匯出的對應值與原檔一致，過程中不需選音色，網頁不把舊對應標成實機聲音

#### Scenario: 新演奏與舊設定隔離
- **WHEN** 載入有配音的舊檔後，另錄一段有效演奏或匯入 MIDI 並下載 JSON
- **THEN** 新檔的 `settings.mapping` 為空物件，舊版可讀取，不繼承上一段對應，也不加入音訊或手別欄位
