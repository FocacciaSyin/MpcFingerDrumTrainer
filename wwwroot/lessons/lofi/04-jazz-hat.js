const groove = [[0, 3, 7, 10], [4, 9, 12], [0, 2, 4, 6, 8, 10, 12]];
const main = [...groove, [], [14]];
const ending = [...groove, [14], []];

export default {
  id: "jazz-hat",
  title: ["Jazz Hat", "Jazz Hat"],
  bpm: 80,
  kit: "lofi",
  defaultPads: [1, 2, 3, 8, 4],
  fingers: ["leftMiddle", "leftIndex", "rightIndex", "rightMiddle", "rightMiddle"],
  tip: ["右食指每半拍敲 HI-HAT，敲到第 4 拍就停。接著在 4& 用右中指收尾：前 3 小節敲 PERC（打擊聲），第 4 小節換成 OPEN（開放腳踏鈸）。",
    "Play eighth notes on HI-HAT with your right index finger through beat 4. On 4&, use your right middle finger for PERC (percussion) in bars 1–3 and OPEN (open hi-hat) in bar 4."],
  bars: [main, main, main, ending],
};
