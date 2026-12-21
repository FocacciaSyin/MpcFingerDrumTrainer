const hats = [0, 3, 4, 7, 8, 11, 12, 15];

export default {
  id: "dilla-beat",
  title: ["Dilla Beat", "Dilla Beat"],
  bpm: 80,
  kit: "lofi",
  defaultPads: [1, 2, 3, 4],
  fingers: ["leftMiddle", "leftIndex", "rightIndex", "rightMiddle"],
  tip: ["右食指在每拍最後一格和下一拍開頭連敲 HI-HAT。跨小節的兩下都要同敲大鼓。第 2 小節最後一格換右中指敲 OPEN。",
    "Double the HI-HAT with your right index finger on the last step of each beat and the start of the next. Add kick to both hits across the bar line. End bar 2 with OPEN using your right middle finger."],
  bars: [
    [[0, 15], [4, 12], hats, []],
    [[0, 11], [4, 12], hats.slice(0, -1), [15]],
  ],
};
