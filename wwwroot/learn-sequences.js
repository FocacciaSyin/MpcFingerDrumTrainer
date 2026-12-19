export const sequenceNames = ["sequenceMain", "sequenceFill", "sequencePush", "sequenceRest"];
export const sequenceBpm = 80;
export const barLengths = [1, 2, 4, 8, 16, 32, 64, 128];

export function stepBars(current, steps) {
  const index = barLengths.indexOf(current);
  if (index < 0) return barLengths[0];
  return barLengths[Math.max(0, Math.min(barLengths.length - 1, index + Math.trunc(steps)))];
}

export function quantizedQuarterStep(elapsed, bpm, bars = 1) {
  return elapsed < 0 ? null : (Math.round(elapsed * bpm / 60) % (4 * bars)) * 2;
}

export const mainPattern = [[1, 3], [3], [2, 3], [3], [1, 3], [3], [2, 3], [3]];
// SEQ 02 的示範主段只含大鼓與小鼓，方便聽出過門新增的第四拍大鼓。
export const demoTake = [[1], [], [2], [], [1], [], [2], []];

export function recordHit(pattern, step, pad) {
  const hits = pattern[step];
  if (!hits || hits.includes(pad)) return false;
  pattern[step] = [...hits, pad];
  return true;
}

// 縮短小節數時保留既有音符，之後加長仍可回聽；加長才補空白格。
export function resizePattern(stored, length) {
  if (stored && stored.length >= length) return stored;
  return Array.from({ length }, (_, index) => stored?.[index] ? [...stored[index]] : []);
}

export function sequenceFrame(pattern, active, step) {
  return { active, step, pads: pattern?.[step % pattern.length] ?? [] };
}
export const sequencePatterns = [
  mainPattern,
  [...mainPattern.slice(0, 7), [2, 3]],
  [...mainPattern.slice(0, 3), [1, 3], ...mainPattern.slice(4)],
  [...mainPattern.slice(0, 6), [], []],
];

// 按住 SHIFT＋ERASE 時建立；取消手勢時直接丟棄，不寫入段落。
export function beginSequenceCopy(source, pattern) {
  const held = new Set(["shift", "erase"]);
  const destinations = new Set();
  return {
    toggle(pad) {
      if (held.size !== 2 || pad === source) return false;
      if (destinations.delete(pad)) return false;
      destinations.add(pad);
      return true;
    },
    release(key, recordings) {
      if (!held.delete(key) || held.size) return;
      for (const pad of destinations) {
        recordings.set(pad, pattern.map(hits => [...hits]));
      }
    },
  };
}

export function createSequencePlayer() {
  let active = 1;
  let queued = null;

  return {
    select(pad, playing) {
      if (playing) queued = pad === active ? null : pad;
      else active = pad;
    },
    frame(step) {
      if (step === 0 && queued !== null) {
        active = queued;
        queued = null;
      }
      return active;
    },
    stop() {
      queued = null;
    },
    get active() { return active; },
    get queued() { return queued; },
  };
}
