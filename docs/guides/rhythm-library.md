# 我的節奏庫｜My Rhythm Library

錄完自由打擊後，按「保存」命名，下次開頁從「我的節奏庫」載入，不必每次重新錄製。副本只存在**這個裝置的這個瀏覽器**，不會上傳，也不會跟教學進度一起同步。

## 保存範圍

- 保存的是目前演奏的原始時間、力度、通道、音符、長度、BPM，以及當下的名稱、小節範圍、量化與速度。
- 每次按「保存副本」都建立新的一筆，同名不會覆蓋；列表依保存時間排序，顯示名稱、時間、原始 BPM 與擊數。
- 名稱為去除頭尾空白後 1–80 字元；沒有敲擊時不能保存。
- 內建課、教學進度、實機音色都不會存進節奏庫。實機音色請在 MPC 上自行保存。
- 清除網站資料、換瀏覽器或換裝置都可能看不到副本。要備份或帶到下一個裝置，仍請下載 `.json`，在新裝置匯入後再保存。`.mid` 只含演奏，`.json` 另含練習設定與舊檔音色對應。

## 載入與刪除

- 重新開頁後開啟自由打擊，按「我的節奏庫」，在指定副本按「載入」。
- 載入會還原演奏與練習設定，不會自動播放。「回聽」會按原始時間與力度播放示意聲，不受三個開關影響。「跟打」可獨立開關節拍器、敲擊聲與示範，靜音時仍能判定與讀譜。詳見[自由打擊與跟打](free-play.md)。
- 目前演奏有未保存的變更時，載入前會先詢問。取消會保留目前演奏與設定；同意後也只有讀取成功才取代。
- 刪除要先按「刪除」再按「確認刪除」，只移除那一筆，不會動到其他副本。刪掉目前載入的副本後，目前演奏還在畫面上，但標為未保存，仍可下載。

## 讀寫失敗

- 瀏覽器拒絕本機儲存、空間不足或副本損壞時，畫面會說明原因，不會誤報成功。
- 失敗時目前演奏與其他副本維持原狀；仍可繼續練習並用 MIDI／JSON 下載備份。
- 空間不足可先刪除不需要的副本，或把 JSON 存到檔案後再刪。

## 與下載檔的差別

| 位置 | 用途 | 會不會自動同步 |
| --- | --- | --- |
| 我的節奏庫 | 同一瀏覽器快速找回演奏與練習設定 | 不會，只留在此瀏覽器 |
| 下載 MIDI | 備份演奏、帶到其他裝置或 MIDI 工具 | 不會 |
| 下載 JSON | 備份演奏與練習設定、跨裝置交換 | 不會 |
| 教學進度 | 內建課與實機教學看到第幾課 | 不會進節奏庫 |

---

# My Rhythm Library

After recording in free play, press **Save**, give the take a name, and load it from **My rhythm library** next time instead of recording again. Copies live **only in this browser on this device**. Nothing is uploaded, and the library is not synced with lesson progress.

## What is saved

- The original timing, velocity, channel, notes, length and BPM of the take, plus the name, bar range, quantize setting and speed at the time of saving.
- Every **Save copy** creates a new entry; the same name never overwrites. The list is newest first and shows the name, save time, original BPM and hit count.
- Names are 1–80 characters after trimming; a take with no hits cannot be saved.
- Built-in lessons, lesson progress and MPC sounds are never stored here. Save your MPC sounds on the device itself.
- Clearing site data, switching browsers or switching devices can make copies disappear. To back up or move them, download `.json`, import it on the other device, then save it again. `.mid` holds the performance only; `.json` also holds practice settings and legacy sound mappings.

## Loading and deleting

- After reopening the page, open free play, press **My rhythm library**, then press **Load** on a copy.
- Loading restores your performance and settings without starting playback. **Replay** plays a cue at the original timing and velocity regardless of the three switches. In **Practice**, Click, Hit sound and Demo are independent. Scoring and notation work even with all three off. See [Free play and practice](free-play.md).
- If the current take has unsaved changes, loading asks first. Cancel keeps the current take and settings; agreeing still replaces them only when the copy reads successfully.
- Deleting takes two steps: **Delete**, then **Delete copy**. Only that copy is removed. If you delete the copy you loaded, the take stays on screen but becomes unsaved and can still be downloaded.

## When storage fails

- If the browser blocks local storage, runs out of space or finds a corrupt copy, the panel says why and never claims success.
- The current take and the other copies stay untouched; you can keep practicing and download a MIDI or JSON backup.
- When space is short, delete copies you no longer need, or save the JSON to a file before deleting.

## Library vs. downloaded files

| Where | Use | Auto-sync |
| --- | --- | --- |
| My rhythm library | Quickly reopen a take and its practice settings in this browser | No; stays in this browser |
| Downloaded MIDI | Back up the performance, move it to another device or MIDI tool | No |
| Downloaded JSON | Back up the performance and settings, exchange across devices | No |
| Lesson progress | Which built-in or hardware lesson you reached | No; never enters the library |
