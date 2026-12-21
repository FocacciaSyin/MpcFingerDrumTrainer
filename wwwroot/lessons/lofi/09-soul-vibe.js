const kick = [0, 2, 7, 8, 10];
const hats = [0, 2, 4, 6, 8, 10, 12, 14];

export default {
  id: "soul-vibe",
  title: ["Soul Vibe", "Soul Vibe"],
  bpm: 80,
  kit: "lofi",
  defaultPads: [1, 2, 3, 4],
  fingers: ["leftMiddle", "leftIndex", "rightIndex", "rightMiddle"],
  tip: ["兩小節都在 2a、3 連敲大鼓。第 2 小節從第 3 拍開始，左手依序敲大鼓、小鼓、大鼓。最後在 4& 換右中指敲 OPEN。",
    "Double the kick on 2a and 3 in both bars. Starting on beat 3 of bar 2, play kick, snare, kick with your left hand. Switch to OPEN on 4& with your right middle finger."],
  bars: [
    [kick, [4, 12], hats, []],
    [kick, [4, 9, 12], hats.slice(0, -1), [14]],
  ],
};
