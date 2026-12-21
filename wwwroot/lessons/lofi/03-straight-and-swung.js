const main = [[0], [8], [0, 3, 5, 11, 13], []];
const ending = [[0], [8], [0, 3, 5, 11], [13]];

export default {
  id: "straight-and-swung",
  title: ["Straight and Swung", "Straight and Swung"],
  bpm: 80,
  kit: "lofi",
  defaultPads: [1, 2, 3, 4],
  fingers: ["leftMiddle", "leftIndex", "rightIndex", "rightMiddle"],
  tip: ["先聽聽看：HI-HAT 是閉合腳踏鈸，聲音短促；OPEN 是開放腳踏鈸，尾音較長。左手第 1 拍敲大鼓、第 3 拍敲小鼓。右食指在 1、1a、2e、3a、4e 敲 HI-HAT，第 4 小節的 4e 換右中指敲 OPEN。",
    "Listen first: HI-HAT is a short, closed hi-hat. OPEN is an open hi-hat that rings longer. Play kick on 1 and snare on 3 with your left hand. Tap HI-HAT on 1, 1a, 2e, 3a and 4e with your right index finger. On 4e in bar 4, switch to OPEN with your right middle finger."],
  bars: [main, main, main, ending],
};
