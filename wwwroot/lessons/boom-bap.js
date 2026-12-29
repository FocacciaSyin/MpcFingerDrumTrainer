import { lofiLessons } from "./lofi.js";

// 以十六分音符為單位，讓慢練、局部循環和判定共用相同的時間軸。
export function grooveClock(lesson, start, end) {
  const bars = lesson.offsets.slice(start, end + 1);
  function timeAt(step) {
    if (step < 0) return step;
    const offsets = bars[Math.floor(step / 16) % bars.length];
    return step + (offsets[step % 16] ?? 0) * lesson.bpm / 15000;
  }
  function stepAt(time) {
    if (time < 0) return time;
    let step = Math.floor(time);
    if (timeAt(step) > time) step--;
    else if (timeAt(step + 1) <= time) step++;
    const left = timeAt(step);
    return step + (time - left) / (timeAt(step + 1) - left);
  }
  return { timeAt, stepAt };
}

const hats = [0, 2, 4, 6, 8, 10, 12, 14];
const backbeat = [4, 12];

// 依上傳錄音的合奏段轉譜。每列是一小節，格號從 0 開始；
// 偏移為原速毫秒，保留連擊的間距，同敲合併到同一格，節拍器另走等速時間。
function pattern(number, chapter, bpm, tip, bars, offsets) {
  const name = `Pattern ${number}`;
  return {
    id: `pattern-${number}`, title: [name, name], chapter, bpm, tip, kit: "lofi",
    defaultPads: [1, 2, 3], fingers: ["leftMiddle", "leftIndex", "rightIndex"],
    bars, offsets,
  };
}

const double = [[0, 7, 8, 15], backbeat, hats];
const shuffle = [[0, 2, 5, 8], backbeat, hats];
const pickup = [[0, 7, 8, 10], backbeat, hats];
const broken = [[0, 2, 10], [4, 7, 12], [0, 2, 4, 6, 9, 12]];
const push = [[0, 3, 8, 11], backbeat, hats];
const first = [[0, 2, 7, 10], backbeat, hats];
const second = [[2, 7, 10], backbeat, hats];

export const boomBapLessons = lofiLessons([
  pattern(1, 19, 95, [
    "從雙擊的第二下起拍。左中指在 2a、4a 先敲大鼓，再和右食指一起落在正拍。第 2 小節的 4& 右手休息。",
    "Start on the second kick of the double. Lead in on 2a and 4a, then land with the hi-hat. Skip the hat on 4& in bar 2.",
  ], [double, [double[0], backbeat, hats.slice(0, -1)]], [
    { 2: -9, 6: 15, 7: 36, 10: 4, 14: 26, 15: 36 },
    { 2: -14, 6: 1, 7: 10, 10: -12, 15: 48 },
  ]),
  pattern(2, 58, 90, [
    "右食指保持八分音符。第 2 拍敲小鼓，稍後補一顆大鼓，再接右手的 2&。",
    "Keep eighths with your right index. Play the snare on 2, then a delayed kick just before the hat on 2&.",
  ], [shuffle, shuffle], [
    { 2: 9, 5: 88, 6: 13, 10: 11, 14: -2 },
    { 2: -5, 5: 38, 6: -28, 10: -19, 14: -21 },
  ]),
  pattern(3, 110, 92, [
    "大鼓從 2a 快速連到第 3 拍，再在 3& 和 Hi-Hat 同敲。四小節保持右手均勻。",
    "Double the kick from 2a into beat 3, then play kick and hat together on 3&. Keep the right hand steady for four bars.",
  ], [pickup, pickup, pickup, pickup], [
    { 2: 14, 6: 24, 7: 38, 10: 7, 14: 7 },
    { 2: 13, 6: 29, 7: 32, 10: 4, 14: -2 },
    { 2: 10, 6: 23, 7: 41, 10: 16, 14: 4 },
    { 2: -16, 6: -3, 7: 27, 10: -7, 14: -17 },
  ]),
  pattern(4, 157, 96, [
    "左食指敲 2a，右食指接 3e，左中指在 3& 回到大鼓。原始律動版第 2 小節的第 4 拍，雙手提早同敲。",
    "Play snare on 2a, hat on 3e and kick on 3&. In original groove mode, play the snare and hat together just before beat 4 of bar 2.",
  ], [broken, broken], [
    { 2: -15, 6: -31, 7: -17, 9: -35, 10: -35 },
    { 2: -12, 6: -13, 7: -11, 9: -32, 10: -33, 12: -96 },
  ]),
  pattern(5, 196, 97, [
    "把 1a、3a 的大鼓靠近下一拍。左中指敲完，左食指接小鼓，右手維持八分音符。",
    "Place the kicks on 1a and 3a close to the next beat. Follow the left middle finger with the index on snare while keeping eighths on the right.",
  ], [push, push, push, push], [
    { 2: 48, 3: 33, 6: 21, 10: 2, 11: -8, 14: -3 },
    { 2: 16, 3: 33, 6: 33, 10: 23, 11: 1, 14: 13 },
    { 2: 12, 3: 17, 6: 4, 10: 14, 11: 7, 14: -2 },
    { 2: 10, 3: 29, 6: 28, 10: 25, 11: 12, 14: 22 },
  ]),
  pattern(6, 230, 100, [
    "第 2、4 小節第一拍只敲 Hi-Hat。第 4 小節把小鼓移到 4e、4& 連敲兩下，再回到開頭。",
    "Play only the hat on beat 1 of bars 2 and 4. In bar 4, move the snare to 4e and 4& for a double before looping.",
  ], [first, second, first, [second[0], [4, 13, 14], hats.slice(0, -1)]], [
    { 2: 10, 6: 20, 7: 33, 10: 20, 14: 19 },
    { 2: 6, 6: 6, 7: 31, 10: -4, 14: 4 },
    { 2: -7, 6: -18, 7: 23, 10: -23, 14: -17 },
    { 2: -5, 6: -6, 7: 30, 10: -5, 13: 13, 14: -15 },
  ]),
]);
