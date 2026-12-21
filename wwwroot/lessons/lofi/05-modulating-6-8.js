const first = [[0], [8], [0, 3, 5, 8, 11, 13], []];
const alternating = [[0, 5], [8], [3, 8, 11, 13], []];
const together = [[0, 3, 6], [8], [0, 3, 6, 8, 11, 13], []];

export default {
  id: "modulating-6-8",
  title: ["Modulating 6/8", "Modulating 6/8"],
  bpm: 80,
  kit: "lofi",
  defaultPads: [1, 2, 3, 4],
  fingers: ["leftMiddle", "leftIndex", "rightIndex", "rightMiddle"],
  accents: { 3: [0, 3, 6] },
  tip: ["第 2 小節開頭在第 1、4、6 格依序敲大鼓、HI-HAT、大鼓。第 4 小節看綠底重音，每隔三格（第 1、4、7 格）同敲大鼓和 HI-HAT。每小節第 9 格同敲小鼓和 HI-HAT，這課不用 OPEN。",
    "Start bar 2 with kick, hi-hat, kick on steps 1, 4 and 6. In bar 4, follow the green accents every three steps (1, 4 and 7) with kick and hi-hat together. Play snare and hi-hat together on step 9 of every bar. Leave OPEN silent."],
  bars: [first, alternating, first, together],
};
