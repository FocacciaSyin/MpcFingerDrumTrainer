import { ppqn, timingResult } from "./rhythm.js";

export const sounds = [
  { id: "kick", label: "KICK" },
  { id: "snare", label: "SNARE" },
  { id: "hat", label: "HI-HAT" },
];

export const counts = ["1", "&", "2", "&", "3", "&", "4", "&"];
export const padNumbers = [13, 14, 15, 16, 9, 10, 11, 12, 5, 6, 7, 8, 1, 2, 3, 4];
export const weeks = [
  ["打穩基本拍", "Build a steady beat"], ["加入 Hi-hat", "Add hi-hat"],
  ["移動大鼓", "Move the kick"], ["打出小過門", "Play a short fill"],
];

// 每組依序記錄大鼓、小鼓、Hi-hat 在一小節內的八分音符位置（0–7）。
export const lessons = [
  { title: ["大鼓與小鼓輪流打", "Alternate kick and snare"], bpm: 60, beat: ["04", "26", ""],
    tip: ["左手食指在 1、3 敲大鼓，中指在 2、4 敲小鼓。每拍只敲一下。",
      "Play kick on 1 and 3 with your left index finger and snare on 2 and 4 with your left middle finger. Play one hit per beat."] },
  { title: ["在空拍保持節奏", "Keep time through a rest"], bpm: 60, beat: ["0", "26", ""],
    tip: ["左手在 1 敲大鼓，2、4 敲小鼓。數到 3 時停一拍，嘴裡繼續數。",
      "With your left hand, play kick on 1 and snare on 2 and 4. Count 3 aloud without playing."] },
  { title: ["加速交替敲大鼓和小鼓", "Alternate kick and snare faster"], bpm: 70, beat: ["04", "26", ""], kit: "bright",
    tip: ["左手在 1、3 敲大鼓，2、4 敲小鼓。先穩住 70 BPM，再試著加重第 1 拍。力度不計分。",
      "With your left hand, play kick on 1 and 3 and snare on 2 and 4. Keep a steady 70 BPM, then accent beat 1. Velocity doesn’t affect your score."] },
  { title: ["每拍加上 Hi-hat，雙手一起打", "Add hi-hat on every beat"], bpm: 55, beat: ["04", "26", "0246"],
    tip: ["右手食指在 1、2、3、4 敲 Hi-hat。左手在 1、3 敲大鼓，2、4 敲小鼓。雙手同時落下，每拍後半拍（&）都休息。用手機時可平放，雙手從兩側敲。",
      "Tap hi-hat on 1, 2, 3 and 4 with your right index finger. Add left-hand kick on 1 and 3 and snare on 2 and 4. Land together and rest halfway through each beat (&). On a phone, lay it flat and play from both sides."] },
  { title: ["Hi-hat 打八分，大鼓小鼓照舊", "Play eighth-note hi-hats over the same beat"], bpm: 60, beat: ["04", "26", "01234567"],
    tip: ["數「1 & 2 & 3 & 4 &」。& 是前一個數字拍的後半拍。右手每格敲 Hi-hat；左手在 1、3 敲大鼓，2、4 敲小鼓，& 休息。",
      "Count “1 & 2 & 3 & 4 &.” Each & falls halfway through the preceding beat. Play hi-hat on every count with your right hand. With your left, play kick on 1 and 3, snare on 2 and 4, and rest on each &."] },
  { title: ["最後半拍不打 Hi-hat", "Skip the last hi-hat"], bpm: 65, beat: ["04", "26", "0123456"],
    tip: ["左手在 1、3 敲大鼓，2、4 敲小鼓。右手每格敲 Hi-hat，敲到 4 就停。最後一個 & 雙手都休息。",
      "Play kick on 1 and 3 and snare on 2 and 4 with your left hand. Play hi-hat on every count through 4 with your right. Rest both hands on the last &."] },
  { title: ["大鼓在 3 和 3& 連打", "Play two kicks on 3 and 3&"], bpm: 55, beat: ["045", "26", "01234567"],
    tip: ["左手在 1、3、3& 敲大鼓，2、4 敲小鼓。先練 3、3& 連打，再加右手，每格均勻敲 Hi-hat。",
      "Play kick on 1, 3 and 3& and snare on 2 and 4 with your left hand. Isolate the kicks on 3 and 3&, then add steady right-hand hi-hats on every count."] },
  { title: ["第二下大鼓移到 2&", "Move the second kick to 2&"], bpm: 60, beat: ["03", "26", "01234567"],
    tip: ["左手在 1、2& 敲大鼓，2、4 敲小鼓。數到 3 時只用右手敲 Hi-hat，右手每格都敲。",
      "Play kick on 1 and 2& and snare on 2 and 4 with your left hand. Play hi-hat on every count with your right. On 3, play only the hi-hat."] },
  { title: ["大鼓在 2& 和 3 連打", "Play two kicks on 2& and on 3"], bpm: 65, beat: ["034", "26", "01234567"],
    tip: ["左手在 1、2&、3 敲大鼓，2、4 敲小鼓。右手每格敲 Hi-hat。連打 2&、3 時，右手別加速。",
      "Play kick on 1, 2& and 3 and snare on 2 and 4 with your left hand. Keep right-hand hi-hats even on every count, especially across 2& and 3."] },
  { title: ["4& 換成小鼓", "Swap hi-hat for snare on 4&"], bpm: 60, beat: ["04", "267", "0123456"],
    tip: ["左手在 1、3 敲大鼓，2、4、4& 敲小鼓。右手每格敲 Hi-hat 到 4，4& 只留左手小鼓。",
      "Play kick on 1 and 3 and snare on 2, 4 and 4& with your left hand. Play hi-hat with your right on every count through 4. On 4&, play only the snare."] },
  { title: ["每四小節打一次過門", "Play a fill every four bars"], bpm: 65, beat: ["04", "26", "01234567"], fill: ["04", "267", "0123456"],
    tip: ["左手在 1、3 敲大鼓，2、4 敲小鼓；右手每格敲 Hi-hat。前 3 小節照這樣打。第 4 小節的 4& 右手停，左手加一下小鼓。",
      "Play left-hand kick on 1 and 3 and snare on 2 and 4, with right-hand hi-hats on every count. Repeat for three bars. On 4& of bar 4, rest your right hand and add a left-hand snare."] },
  { title: ["連打大鼓，第 4 小節接過門", "Play double kicks and a fourth-bar fill"], bpm: 70, beat: ["034", "26", "01234567"], fill: ["04", "267", "0123456"],
    tip: ["前 3 小節左手在 1、2&、3 敲大鼓，第 4 小節只在 1、3 敲。每小節左手在 2、4 敲小鼓，右手每格敲 Hi-hat。第 4 小節的 4& 改成只敲左手小鼓，再接回第 1 拍。",
      "Play left-hand kick on 1, 2& and 3 in bars 1–3, then only on 1 and 3 in bar 4. Add left-hand snare on 2 and 4 and right-hand hi-hat on every count. On 4& of bar 4, play only the left-hand snare, then loop back to 1."] },
];

export const lofiSounds = [...sounds, { id: "openHat", label: "OPEN" }, { id: "perc", label: "PERC" }];
export const sixteenths = ["1", "e", "&", "a", "2", "e", "&", "a", "3", "e", "&", "a", "4", "e", "&", "a"];
export const ghostJam = {
  title: ["Ghost Jam", "Ghost Jam"], bpm: 80, kit: "lofi",
  defaultPads: [1, 2, 3, 8, 4],
  tip: ["每拍數 1 e & a。第 2 小節的 2a 同敲大鼓和打擊聲，4a 敲開放 Hi-hat。成對練完兩小節才計分。",
    "Count 1 e & a. In bar 2, play kick and percussion together on 2a, then open hi-hat on 4a. Play both bars to score."],
  sounds: lofiSounds, counts: sixteenths,
  // 原譜分成兩小節，各列以 0–15 記錄 K、S、H、O、P。
  bars: [
    [[0], [8], [0, 4, 8, 12], [], [3, 7, 11, 15]],
    [[7], [8], [0, 4, 8, 12], [15], [3, 7, 11]],
  ],
};

export function getBar(lesson, barIndex) {
  if (lesson.bars) return lesson.bars[barIndex % lesson.bars.length];
  return lesson.fill && barIndex % 4 === 3 ? lesson.fill : lesson.beat;
}

export function lessonTargets(lesson, barIndex) {
  const bar = getBar(lesson, barIndex);
  const steps = lesson.counts ?? counts;
  return steps.flatMap((_, step) => (lesson.sounds ?? sounds).flatMap(({ id }, lane) =>
    bar[lane].includes(step) ? [{ tick: step * ppqn * 4 / steps.length, id }] : []));
}

export const challengeBars = 2;
export const challengeSteps = challengeBars * counts.length;
export const challengeTarget = 3;
export const challengeAccuracy = 90;

export function createChallenge(lesson, initialPassedRounds = 0) {
  const steps = (lesson.counts ?? counts).length;
  const roundSteps = challengeBars * steps;
  const bars = new Map();
  let nextRound = 0;
  let passedRounds = initialPassedRounds;

  return {
    record(position, pad, correct) {
      const barIndex = Math.floor(position / steps);
      if (barIndex < nextRound * challengeBars) return;
      const bar = bars.get(barIndex) ?? { hits: new Set(), extras: 0 };
      const key = `${position}:${pad}`;
      if (correct && !bar.hits.has(key)) bar.hits.add(key);
      else bar.extras++;
      bars.set(barIndex, bar);
    },
    finish(position) {
      if (position < (nextRound + 1) * roundSteps || passedRounds >= challengeTarget) return;
      let accuracy;
      while (position >= (nextRound + 1) * roundSteps && passedRounds < challengeTarget) {
        const firstBar = nextRound * challengeBars;
        accuracy = 100;
        for (let barIndex = firstBar; barIndex < firstBar + challengeBars; barIndex++) {
          const bar = bars.get(barIndex);
          const expected = getBar(lesson, barIndex).reduce((count, hits) => count + hits.length, 0);
          const barAccuracy = Math.floor(100 * (bar?.hits.size ?? 0) / (expected + (bar?.extras ?? 0)));
          accuracy = Math.min(accuracy, barAccuracy);
          bars.delete(barIndex);
        }
        if (accuracy >= challengeAccuracy) passedRounds++;
        nextRound++;
      }
      return { accuracy, passedRounds };
    },
  };
}

export function judgeHit(lesson, padMap, pad, elapsed, stepDuration, barIndex) {
  const position = Math.round(elapsed / stepDuration);
  if (position < 0) return null;

  const steps = (lesson.counts ?? counts).length;
  const bar = getBar(lesson, barIndex ?? Math.floor(position / steps));
  const expected = padMap.filter((_, index) => bar[index].includes(position % steps));
  const offsetMs = Math.round((elapsed - position * stepDuration) * 1000);
  if (!expected.length) return { result: "rest", expected };
  if (!expected.includes(pad)) return { result: "wrong-pad", expected };

  // 快速曲目仍保留相鄰拍點的界線。
  const result = timingResult(offsetMs, stepDuration * 490);
  return { result, offsetMs, expected };
}
