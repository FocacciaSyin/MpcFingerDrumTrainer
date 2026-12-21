export default {
  id: "ghost-jam",
  title: ["Ghost Jam", "Ghost Jam"],
  bpm: 80,
  kit: "lofi",
  // 各欄依序為 KICK、SNARE、HI-HAT、OPEN、PERC。
  defaultPads: [1, 2, 3, 8, 4],
  fingers: ["leftMiddle", "leftIndex", "rightIndex", "rightMiddle", "rightMiddle"],
  tip: ["每拍數 1 e & a。第 2 小節的 2a 同敲大鼓和打擊聲，4a 敲開放 Hi-hat。",
    "Count 1 e & a. In bar 2, play kick and percussion together on 2a, then open hi-hat on 4a."],
  // 每小節從 0 數到 15，空列用 []。
  bars: [
    [[0], [8], [0, 4, 8, 12], [], [3, 7, 11, 15]],
    [[7], [8], [0, 4, 8, 12], [15], [3, 7, 11]],
  ],
};
