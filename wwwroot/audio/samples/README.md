# 音色檔

把 WAV 放在這個目錄，然後在 [`sound-library.js`](../sound-library.js) 的 `soundLibrary` 新增一筆：

```js
"studio-snare": {
  name: "Studio Snare",
  folder: "Snares",
  url: new URL("./samples/studio-snare.wav", import.meta.url).href,
  synth: "snare",
},
```

- 有 `folder` 就會出現在教學的音色瀏覽器；加上 `external: true` 可列在 External。`synth` 是音檔無法載入時使用的合成音，`rate` 是可選的播放速率，預設為 `1`。
- 若要替換音檔，保留音色 ID，修改該筆的 `url`。若要移除音色，先把鼓組中對它的引用換成其他 ID，再移除清單項目與音檔。
- `practiceKits`、`tutorialPads` 和 `metronomeKit` 各自選用音色 ID。`tutorialPads` 從 Pad 1 開始循環套用，前 3 顆也用於教學的音量示範。
- 若要替某堂跟打課換鼓聲，先在 `practiceKits` 定義一套具名鼓組，再到 [`lessons.js`](../../lessons.js) 加上 `kit: "bright"`（或你的鼓組名稱）。未指定的課使用 `default`。網頁 Pad 和示範鼓聲會一起換，鼓譜、Pad 編號和判定不必改。
- 用 `npm run dev` 試聽與驗證，重新建置並部署後，站上的音色庫才會更新。
