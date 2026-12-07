export const sounds = [
  { id: "kick", name: "大鼓", label: "KICK" },
  { id: "snare", name: "小鼓", label: "SNARE" },
  { id: "hat", name: "閉合 Hi-hat", label: "HI-HAT" },
];

export const counts = ["1", "&", "2", "&", "3", "&", "4", "&"];
export const padNumbers = [13, 14, 15, 16, 9, 10, 11, 12, 5, 6, 7, 8, 1, 2, 3, 4];
export const weeks = ["打穩基本拍", "加入 Hi-hat", "移動大鼓", "打出小過門"];

// 每組依序記錄大鼓、小鼓、Hi-hat 在一小節內的八分音符位置（0–7）。
export const lessons = [
  { title: "大鼓與小鼓輪流打", bpm: 60, beat: ["04", "26", ""], tip: "左手食指敲大鼓，中指敲小鼓。先念 1、2、3、4，每一拍只打一顆。" },
  { title: "在空拍保持節奏", bpm: 60, beat: ["0", "26", ""], tip: "第 3 拍不敲，繼續數 3；第 4 拍再敲小鼓。" },
  { title: "聽第一拍的重音", bpm: 70, beat: ["04", "26", ""], tip: "兩個大鼓都要準時。第 1 拍打得稍重，第 3 拍放輕一點。" },
  { title: "右手打四分音符", bpm: 55, beat: ["04", "26", "0246"], tip: "先用右手食指敲 Hi-hat：數 1、2、3、4，每拍敲一下，「&」跳過。熟了再加左手：第 1、3 拍敲大鼓，第 2、4 拍敲小鼓，都要跟右手一起落下。手機上建議右手食指從上方敲 Hi-hat，左手拇指從下方輪流敲大鼓和小鼓，兩手比較不會碰到。" },
  { title: "右手打八分音符", bpm: 60, beat: ["04", "26", "01234567"], tip: "數「1-and-2-and-3-and-4-and」，右手每個字打一下，左手只在整拍出現。" },
  { title: "在尾端留一點空間", bpm: 65, beat: ["04", "26", "0123456"], tip: "第 4 拍一起打小鼓和 Hi-hat，最後一個 and 右手停一下。" },
  { title: "加上第 3 拍的反拍", bpm: 55, beat: ["045", "26", "01234567"], tip: "先單練大鼓 3、3-and 連打。右手加回來後保持每一下等距。" },
  { title: "把大鼓從正拍移開", bpm: 60, beat: ["03", "26", "01234567"], tip: "第二顆大鼓落在 2-and；小鼓留在 2 和 4。先只打左手再合起來。" },
  { title: "連打兩下大鼓", bpm: 65, beat: ["034", "26", "01234567"], tip: "大鼓在 2-and、3 連打兩下；慢速練到不會連帶加快右手。" },
  { title: "在小節尾端加一下", bpm: 60, beat: ["04", "267", "0123456"], tip: "第 4 拍像平常一樣打小鼓，4-and 再補一下小鼓，接回下一輪的第 1 拍。" },
  { title: "每四小節打一次過門", bpm: 65, beat: ["04", "26", "01234567"], fill: ["04", "267", "0123456"], tip: "前三小節照常打。第 4 小節的 4-and 改打小鼓，回到第 1 小節時維持原速度。" },
  { title: "錄下四小節，回聽手感", bpm: 70, beat: ["034", "26", "01234567"], fill: ["04", "267", "0123456"], tip: "跟打熟了後，在實機錄一段 4 小節 Sequence。回聽小鼓的拍點與過門後第一顆大鼓。" },
];

export function getBar(lesson, barIndex) {
  return lesson.fill && barIndex % 4 === 3 ? lesson.fill : lesson.beat;
}

export const challengeSteps = 32;
export const challengeTarget = 5;

export function createChallenge(lesson) {
  const expected = lesson.beat.reduce((count, hits) => count + hits.length, 0) * 3
    + getBar(lesson, 3).reduce((count, hits) => count + hits.length, 0);
  const rounds = new Map();
  let nextRound = 0;
  let streak = 0;

  return {
    record(position, pad, correct) {
      const roundIndex = Math.floor(position / challengeSteps);
      if (roundIndex < nextRound) return;
      const round = rounds.get(roundIndex) ?? { hits: new Set(), extras: 0 };
      const key = `${position}:${pad}`;
      if (correct && !round.hits.has(key)) round.hits.add(key);
      else round.extras++;
      rounds.set(roundIndex, round);
    },
    finish(position) {
      if (position < (nextRound + 1) * challengeSteps || streak >= challengeTarget) return;
      let accuracy;
      while (position >= (nextRound + 1) * challengeSteps && streak < challengeTarget) {
        const round = rounds.get(nextRound);
        accuracy = Math.floor(100 * (round?.hits.size ?? 0) / (expected + (round?.extras ?? 0)));
        streak = accuracy >= 90 ? streak + 1 : 0;
        rounds.delete(nextRound++);
      }
      return { accuracy, streak };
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
  const tolerance = Math.min(200, stepDuration * 490);
  const result = offsetMs < -tolerance ? "early" : offsetMs > tolerance ? "late" : "correct";
  return { result, offsetMs, expected };
}
