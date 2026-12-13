# 自由打擊與跟打｜Free Play and Practice

## 連線與錄製｜Connection and recording

1. 使用實機時，先在練習頁或自由打擊的 MIDI 區塊[連接 USB MIDI](mpc-sample-midi.md)。未連接仍可用螢幕 Pad。
2. 設定 BPM，按「錄製」，選 Bank A–H，再敲 Pad。錄製只取單調時鐘，不需要先載入音色或啟動音訊；沒敲就停止，不會取代原演奏。
3. 螢幕切 Bank 只換檢視，不改實機輸入。敲到其他 Bank 時只閃對應 Bank 鍵，狀態列顯示實際位置與目前檢視，例如「實際 B／檢視 A」。
4. MIDI 連線只共用練習頁同一個接收器。拔掉 MPC 時保留原選擇並顯示斷線，不會自動改錄其他 MIDI 裝置；重新連接後可恢復。
5. 停止錄製、匯入或停止跟打後，直接顯示所選範圍第一格起的鼓譜預覽；第一擊之前的前置休止會保留，不必先播放。

## 聲音與回聽｜Sound and replay

動態譜：● 待敲、◆ 現在敲、✓ 命中、× 錯擊（實敲位置）、– 漏打。每輪重新計分。跟打中展開「練習明細」可查看本輪和上一輪的逐擊結果，包含換節後才判定的尾擊。

- 節拍器、網頁敲擊聲與示範聲分開控制，初次開啟全部關閉。跟打只依時間與 Bank／Pad 位置判定，不分左右手、不因力度改變結果。
- 網頁敲擊聲是統一示意聲，不代表實機音色；實機音色需自行在 MPC 上保存。
- 「回聽」播原始演奏，使用固定示意聲並依原始間隔與力度發聲；停止時立即斷開已排程聲音。
- 開啟節拍器後，按「錄製」會依上方 BPM 打拍，錄製中也能隨時開關。跟打時依練習速度跨輪播放。節拍與示範聲不寫入原演奏；音訊無法啟動時仍可錄製與跟打。

## 練習設定與檔案｜Practice settings and files

展開「原始演奏」，輸入小節號查看各 Pad 與距錄製起點的毫秒數。瀏覽不改設定；按「只練此節」或依序設起點和終點才會選段。原始擊數不隨量化改變。

按「動態譜」再按「跟打」。每列對應一個 Bank／Pad，直排一起敲，跟著黃線敲實機或下方的 Pad。整節休止時黃線仍會移動。展開「練習明細」可查看相對選段起點的時間。停止後按「半小節譜」切回。

1. 展開「練習設定」，選擇小節、量化與練習速度。原拍保留連打；量化只改跟打版本，同格同音取最強一擊。小節從開始錄製算起，最後不足一小節補休止。
2. 按「跟打」，依面板顯示的 Bank 和 Pad 敲擊。✓ 表示命中，× 表示錯位或超出時間，漏表示未敲。單台實機可能無法同拍跨組。
3. **重錄、匯入、載入或離開前先保存或下載。** 新錄製有敲擊、成功匯入或載入都會取代目前演奏；取消則保留原內容。檔案操作與本機副本見[我的節奏庫](rhythm-library.md)。
4. `.mid` 只含原始演奏（時間、力度、音符、通道）；`.json` 另含名稱、小節、量化、速度與舊檔的 `mapping`。舊 `mapping` 只供往返，不會套用到顯示、發聲或判定；新錄製與 MIDI 匯入都會清空它。
5. 兩種格式都在本機處理，不含音訊。每檔最多 5 MiB、10 萬擊、60 分鐘。匯入變速 MIDI 會失敗，原演奏仍保留。

---

# Free Play and Practice

## Connection and recording

1. With hardware, [connect USB MIDI](mpc-sample-midi.md) from the practice page or the free-play MIDI bar. Screen pads still work without it.
2. Set BPM, press **Record**, choose Bank A–H and hit pads. Recording uses a monotonic clock; it does not wait for sounds or audio. Stopping with no hits keeps the current take.
3. Switching banks on screen only changes the view. A hit from another bank flashes that bank key and shows both the actual hit and the current view, for example **Hit B / viewing A**.
4. Free play shares the practice page's single MIDI receiver. Unplugging the MPC keeps the original selection and shows a disconnect; it does not switch to another MIDI input. Reconnect to resume.
5. After stopping a recording, importing, or stopping practice, the score preview starts at the first window of the selected range. Lead-in rests before the first hit are preserved; playback is not required.

## Sound and replay

Live score: ● upcoming, ◆ play now, ✓ hit, × wrong hit at the played position, – missed. Scores reset each loop. During practice, **Target details** shows this round and the previous one, including hits judged after a bar change.

- Click, web hit sound and demo are independent and start off. Practice judges only time and Bank/pad position; it does not infer hands and does not score velocity.
- The web hit sound is one fixed cue, not the hardware sound. Save MPC sounds on the device itself.
- **Replay** plays the original performance with a fixed cue at the original intervals and velocities. Stopping mutes already scheduled sounds immediately.
- Enable Click and press **Record** to hear the selected BPM. You can toggle it during recording. During practice it follows the practice tempo across loops. Click and Demo never enter the take. Recording and practice still work without audio.

## Practice settings and files

Expand **Original** and enter a bar number to inspect pad names and milliseconds from the start. Browsing does not edit the range. Use **This bar** or **Set start** and **Set end** to select it. Quantizing does not change original hit counts.

Choose **Live score** and **Practice**. Each row shows one bank/pad. Play vertical stacks together as the yellow line passes them, on hardware or with the pads below. The line continues through rests. **Target details** lists times from the start of the selection. Stop and choose **Half bar** to return.

1. Open **Practice settings** to choose bars, quantize and speed. Raw timing keeps repeated hits; quantize only changes the practice version and keeps the strongest same-note hit in a cell. Bars start at the recording start, with rests added to complete the last bar.
2. Press **Practice** and hit the displayed Bank and pad. ✓ is correct, × is wrong or outside the timing window, and Miss means no hit. One MPC may not be able to play simultaneous hits from different banks.
3. **Save or download before recording again, importing, loading or leaving.** A new take with hits, a successful import or a load replaces the current take; Cancel keeps it. See [My rhythm library](rhythm-library.md) for local copies.
4. `.mid` contains the original performance only (timing, velocity, notes, channels); `.json` also contains the name, bars, quantize, speed and legacy `mapping`. Legacy mappings are kept for round-trips only and are never applied to display, sound or judging. New recordings and MIDI imports clear them.
5. Both formats are processed locally and contain no audio. Limits are 5 MiB, 100,000 hits and 60 minutes per file. Variable-tempo MIDI is rejected; the current take stays.
