import { barTicks, notePad, timingResult, toMs, toTicks } from "./rhythm.js";

export function patternFor(take, { first, last, grid, speed }) {
  const offset = (first - 1) * barTicks;
  const length = (last - first + 1) * barTicks;
  const bpm = take.bpm * speed / 100;
  const events = [];
  const cells = new Map();
  const simultaneous = new Map();
  let conflict = false;
  for (const hit of take.events) {
    const tick = toTicks(hit.timeMs, take.bpm) - offset;
    if (tick < 0 || tick >= length) continue;
    const position = grid ? Math.round(tick / grid) * grid % length : tick;
    const key = position * 128 + hit.note;
    const previous = grid && cells.get(key);
    if (previous) {
      previous.velocity = Math.max(hit.velocity, previous.velocity);
      continue;
    }
    const bank = notePad(hit.note).bank;
    if (simultaneous.has(position) && simultaneous.get(position) !== bank) conflict = true;
    simultaneous.set(position, bank);
    const target = { ...hit, timeMs: toMs(position, bpm) };
    if (grid) cells.set(key, target);
    events.push(target);
  }
  events.sort((a, b) => a.timeMs - b.timeMs);
  return { events, duration: toMs(length, bpm), conflict, bpm };
}

// 不展開整首循環；音訊和提示各自保留讀取位置。
export function timeline({ events, duration }, loop) {
  let index = 0;
  let round = 0;
  return (until, visit) => {
    if (loop && until > (round + 2) * duration) {
      round = Math.floor(until / duration);
      index = 0;
    }
    while (index < events.length) {
      const event = events[index];
      const time = round * duration + event.timeMs;
      if (time > until) break;
      visit(event, time, index);
      if (++index === events.length && loop) {
        index = 0;
        round++;
      }
    }
  };
}

export function createJudge({ events, duration }, feedback) {
  const lanes = new Map();
  const expiry = [];
  for (const event of events) {
    if (!lanes.has(event.note)) lanes.set(event.note, []);
    lanes.get(event.note).push(event);
  }
  for (const lane of lanes.values()) {
    lane.forEach((event, i) => {
      const { timeMs } = event;
      const before = lane[i - 1]?.timeMs ?? lane.at(-1).timeMs - duration;
      const after = lane[i + 1]?.timeMs ?? lane[0].timeMs + duration;
      lane[i] = { event, timeMs, left: Math.min(200, (timeMs - before) / 2),
        right: Math.min(200, (after - timeMs) / 2), used: false };
      expiry.push(lane[i]);
    });
  }
  expiry.sort((a, b) => (a.timeMs + a.right) - (b.timeMs + b.right));
  let next = 0;
  const score = { correct: 0, wrong: 0, missed: 0 };
  const eligible = (target, time) => !target.used &&
    timingResult(time - target.timeMs, target.left, target.right) === "correct";
  if (feedback) {
    const windows = new Map(expiry.map(target => [target.event, target]));
    feedback.canHit = (event, time) => eligible(windows.get(event), time);
  }
  return {
    score,
    hit(note, time) {
      const lane = lanes.get(note);
      const target = lane?.find(t => eligible(t, time));
      if (!target) {
        score.wrong++;
        feedback?.wrong.push({ note, timeMs: time });
        return false;
      }
      target.used = true;
      feedback?.marks.set(target.event, "correct");
      score.correct++;
      return true;
    },
    expire(time) {
      while (next < expiry.length && expiry[next].timeMs + expiry[next].right < time) {
        const t = expiry[next++];
        if (!t.used) {
          score.missed++;
          feedback?.marks.set(t.event, "missed");
        }
        t.used = true;
      }
    },
  };
}

// 將輪次分界放在最後一擊和下一輪首擊之間，避免尾音被截斷或提早敲首拍算錯輪。
export function loopJudge(sequence, track = false) {
  const { duration, events } = sequence;
  const split = Math.max(-200, Math.min(200, (events.at(-1).timeMs + events[0].timeMs - duration) / 2));
  let round = -1;
  let judge;
  let feedback;
  return (elapsed, note) => {
    const current = Math.max(0, Math.floor((elapsed - split) / duration));
    if (current > round) {
      // 分界後舊輪不再接收輸入，補齊尚未結算的尾擊。
      if (track) judge?.expire(Infinity);
      round = current;
      if (track) feedback = { marks: new Map(), wrong: [] };
      judge = createJudge(sequence, feedback);
    }
    const time = elapsed - round * duration;
    const correct = note !== undefined && elapsed >= -200 ? judge.hit(note, time) : undefined;
    judge.expire(time);
    return { round, correct, score: judge.score, feedback };
  };
}
