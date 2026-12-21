const hats = [0, 2, 4, 6, 8, 10, 12, 14];
const first = [[0, 3, 7, 10], [4, 12], hats, []];
const ending = [[0, 10], [4, 12], hats.slice(0, -1), [14]];

export default {
  id: "affection-groove",
  title: ["Affection Groove", "Affection Groove"],
  bpm: 80,
  kit: "lofi",
  defaultPads: [1, 2, 3, 4],
  fingers: ["leftMiddle", "leftIndex", "rightIndex", "rightMiddle"],
  tip: ["右食指每半拍敲一次 Hi-hat，第 2、4 小節的 4& 換右中指敲 OPEN。第 4 小節在 2a、3 連敲大鼓，第二下和 Hi-hat 同敲。",
    "Play eighth notes with your right index finger. Switch to open hi-hat with your right middle finger on 4& in bars 2 and 4. In bar 4, kick on 2a and 3, joining the hi-hat on 3."],
  bars: [first, ending, first, [[0, 7, 8, 10], ...ending.slice(1)]],
};
