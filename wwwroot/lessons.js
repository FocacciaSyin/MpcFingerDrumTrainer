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
    tip: ["左手食指敲大鼓，中指敲小鼓。先念 1、2、3、4，每一拍只打一顆。",
      "Use your left index finger for the kick and your middle finger for the snare. Count 1, 2, 3, 4 and hit one pad per beat."] },
  { title: ["在空拍保持節奏", "Keep time through a rest"], bpm: 60, beat: ["0", "26", ""],
    tip: ["第 3 拍不敲，繼續數 3；第 4 拍再敲小鼓。",
      "Keep counting through beat 3 without hitting a pad, then play the snare on beat 4."] },
  { title: ["加快大鼓與小鼓交替", "Alternate kick and snare at a faster tempo"], bpm: 70, beat: ["04", "26", ""], kit: "bright",
    tip: ["節奏和第 1 課一樣，速度提高到 70 BPM：第 1、3 拍打大鼓，第 2、4 拍打小鼓。跟穩後可試著把第 1 拍打重一點，力度不計分。",
      "Use the rhythm from lesson 1 at 70 BPM: kick on 1 and 3, snare on 2 and 4. Once steady, try hitting beat 1 a little harder. Hit strength does not affect your score."] },
  { title: ["每拍加上 Hi-hat，雙手一起打", "Add hi-hat on every beat"], bpm: 55, beat: ["04", "26", "0246"],
    tip: ["先用右手食指敲 Hi-hat：數 1、2、3、4，每拍敲一下，「&」跳過。熟了再加左手：第 1、3 拍敲大鼓，第 2、4 拍敲小鼓，都要跟右手一起落下。直接敲螢幕時，可以先把手機平放在兩手自然落下的位置，再讓左右手各從一側敲。",
      "Tap the hi-hat with your right index finger on 1, 2, 3 and 4. Skip the “ands.” Then add your left hand: kick on 1 and 3, snare on 2 and 4. Both hands should land together. On a touchscreen, try laying the phone flat within easy reach and letting each hand approach from its own side."] },
  { title: ["Hi-hat 打八分，大鼓小鼓照舊", "Play eighth-note hi-hats over the same beat"], bpm: 60, beat: ["04", "26", "01234567"],
    tip: ["數「1-and-2-and-3-and-4-and」，右手每個字打一下，左手只在整拍出現。",
      "Count “1-and-2-and-3-and-4-and.” Tap every count with your right hand and play with your left hand only on the numbered beats."] },
  { title: ["最後半拍不打 Hi-hat", "Skip the last hi-hat"], bpm: 65, beat: ["04", "26", "0123456"],
    tip: ["第 4 拍一起打小鼓和 Hi-hat，最後一個 and 右手停一下。",
      "Play the snare and hi-hat together on beat 4, then rest your right hand on the final “and.”"] },
  { title: ["大鼓在 3 和 3-and 連打", "Play two kicks on 3 and the “and” of 3"], bpm: 55, beat: ["045", "26", "01234567"],
    tip: ["先單練大鼓 3、3-and 連打。右手加回來後保持每一下等距。",
      "Practice the kicks on 3 and the “and” of 3 by themselves. Add your right hand back in and keep those strokes evenly spaced."] },
  { title: ["第二下大鼓移到 2-and", "Move the second kick to the “and” of 2"], bpm: 60, beat: ["03", "26", "01234567"],
    tip: ["第二顆大鼓落在 2-and；小鼓留在 2 和 4。先只打左手再合起來。",
      "The second kick lands on the “and” of 2. Leave the snare on 2 and 4. Practice with your left hand alone before putting both hands together."] },
  { title: ["大鼓在 2-and 和 3 連打", "Play two kicks on the “and” of 2 and on 3"], bpm: 65, beat: ["034", "26", "01234567"],
    tip: ["大鼓在 2-and、3 連打兩下；慢速練到不會連帶加快右手。",
      "Play the kick on the “and” of 2 and on 3. Practice slowly until the two hits no longer make your right hand speed up."] },
  { title: ["4-and 換成小鼓", "Swap hi-hat for snare on the “and” of 4"], bpm: 60, beat: ["04", "267", "0123456"],
    tip: ["第 4 拍照常同打小鼓和 Hi-hat。4-and 不打 Hi-hat，改打一下小鼓，再接回下一輪的第 1 拍。",
      "Play the snare and hi-hat together on beat 4 as usual. On the “and” of 4, play a snare instead of the hi-hat, then return to beat 1."] },
  { title: ["每四小節打一次過門", "Play a fill every four bars"], bpm: 65, beat: ["04", "26", "01234567"], fill: ["04", "267", "0123456"],
    tip: ["前三小節照常打。第 4 小節的 4-and 改打小鼓，回到第 1 小節時維持原速度。",
      "Play the first three bars as usual. In bar 4, play a snare instead on the final “and.” Keep the same tempo as you return to bar 1."] },
  { title: ["連打大鼓，第 4 小節接過門", "Play double kicks and a fourth-bar fill"], bpm: 70, beat: ["034", "26", "01234567"], fill: ["04", "267", "0123456"],
    tip: ["前三小節在 2-and、3 連打大鼓。第 4 小節的大鼓回到第 1、3 拍，4-and 改打小鼓，再接回下一輪。熟了可在 MPC 錄四小節回聽。",
      "In the first three bars, play kicks on the “and” of 2 and on 3. In bar 4, play kicks on 1 and 3, then swap the last hi-hat for a snare before looping. Once comfortable, try recording four bars on your MPC and listen back."] },
];

export function getBar(lesson, barIndex) {
  return lesson.fill && barIndex % 4 === 3 ? lesson.fill : lesson.beat;
}

export function lessonTargets(lesson, barIndex) {
  const bar = getBar(lesson, barIndex);
  return counts.flatMap((_, step) => sounds.flatMap(({ id }, lane) =>
    bar[lane].includes(step) ? [{ tick: step * ppqn / 2, id }] : []));
}

export const challengeBars = 2;
export const challengeSteps = challengeBars * counts.length;
export const challengeTarget = 3;
export const challengeAccuracy = 90;

export function createChallenge(lesson, initialPassedRounds = 0) {
  const bars = new Map();
  let nextRound = 0;
  let passedRounds = initialPassedRounds;

  return {
    record(position, pad, correct) {
      const barIndex = Math.floor(position / counts.length);
      if (barIndex < nextRound * challengeBars) return;
      const bar = bars.get(barIndex) ?? { hits: new Set(), extras: 0 };
      const key = `${position}:${pad}`;
      if (correct && !bar.hits.has(key)) bar.hits.add(key);
      else bar.extras++;
      bars.set(barIndex, bar);
    },
    finish(position) {
      if (position < (nextRound + 1) * challengeSteps || passedRounds >= challengeTarget) return;
      let accuracy;
      while (position >= (nextRound + 1) * challengeSteps && passedRounds < challengeTarget) {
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

export function judgeHit(lesson, padMap, pad, elapsed, stepDuration) {
  const position = Math.round(elapsed / stepDuration);
  if (position < 0) return null;

  const bar = getBar(lesson, Math.floor(position / 8));
  const expected = padMap.filter((_, index) => bar[index].includes(position % 8));
  const offsetMs = Math.round((elapsed - position * stepDuration) * 1000);
  if (!expected.length) return { result: "rest", expected };
  if (!expected.includes(pad)) return { result: "wrong-pad", expected };

  // 快速曲目仍保留相鄰拍點的界線。
  const result = timingResult(offsetMs, stepDuration * 490);
  return { result, offsetMs, expected };
}
