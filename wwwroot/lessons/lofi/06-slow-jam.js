const hats = Array.from({ length: 16 }, (_, i) => i);

export default {
  id: "slow-jam",
  title: ["Slow Jam", "Slow Jam"],
  bpm: 80,
  kit: "lofi",
  defaultPads: [1, 2, 3, 4],
  fingers: ["leftMiddle", "leftIndex", "rightIndex", "rightMiddle"],
  tip: ["右食指每格敲 HI-HAT。第 2 小節在 3、3e 用左中指連敲兩下大鼓，右手保持等速。最後一格 4a 換右中指敲 OPEN，下一輪回到大鼓和 HI-HAT 同敲。",
    "Tap HI-HAT on every step with your right index finger. In bar 2, double the kick on 3 and 3e with your left middle finger. Keep your right hand steady. Switch to OPEN with your right middle finger on 4a, then restart with kick and HI-HAT together."],
  bars: [
    [[0, 8, 11], [4, 12], hats, []],
    [[0, 8, 9, 11], [4, 12], hats.slice(0, -1), [15]],
  ],
};
