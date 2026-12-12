export const banks = "ABCDEFGH";
export const ppqn = 960;
export const barTicks = 4 * ppqn;
export const toTicks = (ms, bpm) => ms * bpm * ppqn / 60000;
export const toMs = (ticks, bpm) => ticks * 60000 / (bpm * ppqn);

export function timingResult(offset, earlyWindow, lateWindow = earlyWindow) {
  if (offset < -Math.min(200, earlyWindow)) return "early";
  if (offset > Math.min(200, lateWindow)) return "late";
  return "correct";
}

// 依實測首音連號推算；保留原始音符，對照修正不必改錄製檔。
export function padNote(bank, pad) {
  return (36 + banks.indexOf(bank) * 16 + pad - 1) % 128;
}

export function notePad(note) {
  const index = (note + 92) % 128;
  return { bank: banks[Math.floor(index / 16)], pad: index % 16 + 1 };
}

export function padName(note) {
  const { bank, pad } = notePad(note);
  return bank + String(pad).padStart(2, "0");
}

export const maxHits = 100000;
export const maxTime = 3600000;

export function recorder(bpm, start) {
  const events = [];
  return {
    hit({ note, channel, velocity }, time) {
      if (time >= start && time <= start + maxTime && events.length < maxHits) {
        events.push({ timeMs: time - start, note, channel, velocity });
      }
      return events.length;
    },
    finish(time) {
      if (!events.length) return null;
      events.sort((a, b) => a.timeMs - b.timeMs);
      const duration = Math.max(1, events.at(-1).timeMs, Math.min(maxTime, time - start));
      return { bpm, events, duration };
    },
  };
}

// 音訊提前排程，畫面只反映當前音訊時間。
export function scheduleAudio(audio, schedule, draw) {
  const queue = () => schedule(audio.currentTime, audio.currentTime + 0.09);
  const timer = setInterval(queue, 25);
  let frame;
  function update(time) {
    frame = requestAnimationFrame(update);
    draw(time);
  }
  queue();
  frame = requestAnimationFrame(update);
  return () => {
    clearInterval(timer);
    cancelAnimationFrame(frame);
  };
}
