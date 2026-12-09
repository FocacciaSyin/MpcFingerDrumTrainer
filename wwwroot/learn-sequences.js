export const sequenceNames = ["sequenceMain", "sequenceFill", "sequencePush", "sequenceRest"];
export const sequenceBpm = 80;
export function quantizedQuarterStep(elapsed, bpm) {
  return elapsed < 0 ? null : (Math.round(elapsed * bpm / 60) % 4) * 2;
}

export const mainPattern = [[1, 3], [3], [2, 3], [3], [1, 3], [3], [2, 3], [3]];
export const sequencePatterns = [
  mainPattern,
  [...mainPattern.slice(0, 7), [2, 3]],
  [...mainPattern.slice(0, 3), [1, 3], ...mainPattern.slice(4)],
  [...mainPattern.slice(0, 6), [], []],
];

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
