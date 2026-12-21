const hats = [0, 2, 4, 6, 8, 10, 12, 14];
const a = [[0, 2, 10], [4, 12], hats, []];
const b = [[0, 10], [4, 12], hats, []];
const c = [[0, 10, 13, 15], [4, 12], hats.slice(0, -1), [14]];

export default {
  id: "abac",
  title: ["ABAC", "ABAC"],
  bpm: 80,
  kit: "lofi",
  defaultPads: [1, 2, 3, 4],
  fingers: ["leftMiddle", "leftIndex", "rightIndex", "rightMiddle"],
  tip: ["按 A、B、A、C 練四小節。第 1、3 小節在 1& 多敲一下大鼓。第 4 小節最後三格依序敲大鼓、OPEN、大鼓，接著回到第 1 小節同敲大鼓和 HI-HAT。",
    "Play A, B, A, C. Add a kick on 1& in bars 1 and 3. End bar 4 with kick, OPEN, kick on the last three steps, then play kick and HI-HAT together on the downbeat of bar 1."],
  bars: [a, b, a, c],
};
