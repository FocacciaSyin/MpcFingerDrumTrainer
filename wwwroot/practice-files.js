import { maxHits, maxTime, ppqn, toMs, toTicks, barTicks } from "./rhythm.js";
import { soundLibrary } from "./audio/sound-library.js";

export const maxBytes = 5 * 1024 * 1024;
export const errors = {
  invalid: ["檔案損壞或欄位無效，請換檔再試。", "Corrupt file or invalid fields. Try another file."],
  size: ["上限 5 MiB、10 萬擊、60 分鐘", "Limit: 5 MiB, 100,000 hits, 60 minutes"],
  version: ["不支援此 JSON 版本", "Unsupported JSON version"],
  format: ["請改用格式 0 或 1、以 PPQN 計時的 MIDI。", "Use a format 0 or 1 MIDI file with PPQN timing."],
  tempo: ["無法匯入變速 MIDI。請改用固定速度，原演奏仍保留。", "Tempo changes detected. Use a fixed-tempo MIDI file. Your take is unchanged."],
  meter: ["請改用 4/4 拍的檔案。", "Use a file in 4/4 time."],
  empty: ["檔案沒有敲擊，請換檔再試。", "No hits in this file. Try another file."],
};

function check(valid, code = "invalid") {
  if (!valid) throw new Error(code);
}

export function barsOf(take) {
  return Math.max(1, Math.ceil(toTicks(take.duration, take.bpm) / barTicks - 1e-9),
    1 + Math.floor(toTicks(take.events.at(-1).timeMs, take.bpm) / barTicks));
}

export function originalBars(take) {
  const bars = Array.from({ length: barsOf(take) }, () => []);
  for (const hit of take.events) {
    bars[Math.floor(toTicks(hit.timeMs, take.bpm) / barTicks)].push(hit);
  }
  return bars;
}

export function writeJson({ take, settings }) {
  const events = take.events.map(e => [e.timeMs, e.note, e.channel, e.velocity]);
  return JSON.stringify({ version: 1, take: { ...take, events }, settings });
}

const between = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

function readJson(bytes) {
  const { version, take, settings } = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  check(version === 1, "version");
  const { bpm, duration, events } = take;
  check(Number.isFinite(bpm) && bpm >= 60000000 / 0xffffff && bpm <= 1000);
  check(Number.isFinite(duration) && duration > 0 && Array.isArray(events));
  check(duration <= maxTime && events.length <= maxHits, "size");
  check(events.length, "empty");
  let previous = 0;
  const hits = events.map(row => {
    check(Array.isArray(row) && row.length === 4);
    const [timeMs, note, channel, velocity] = row;
    check(Number.isFinite(timeMs) && timeMs >= previous && timeMs <= duration);
    check(between(note, 0, 127) && between(channel, 1, 16) && between(velocity, 1, 127));
    previous = timeMs;
    return { timeMs, note, channel, velocity };
  });
  const result = { bpm, duration, events: hits };
  const { name, mapping, first, last, grid, speed } = settings;
  check(typeof name === "string" && name.length <= 80);
  check(mapping && typeof mapping === "object" && !Array.isArray(mapping));
  for (const [key, id] of Object.entries(mapping)) {
    check(String(Number(key)) === key && between(Number(key), 0, 127) && typeof id === "string" && Object.hasOwn(soundLibrary, id));
  }
  check(between(first, 1, barsOf(result)) && between(last, first, barsOf(result)));
  check([0, 960, 480, 240].includes(grid) && between(speed, 25, 200));
  return { take: result, settings: { name, mapping, first, last, grid, speed } };
}

export function readPractice(bytes) {
  check(bytes.length <= maxBytes, "size");
  try {
    return bytes[0] === 77 ? { take: readMidi(bytes) } : readJson(bytes);
  } catch (error) {
    throw Object.hasOwn(errors, error.message) ? error : new Error("invalid");
  }
}

function word(n) {
  return [n >>> 8 & 255, n & 255];
}

export function writeMidi({ bpm, duration, events }) {
  const tempo = Math.round(60000000 / bpm);
  const tick = ms => Math.round(ms * 1000 * ppqn / tempo);
  const end = tick(duration);
  const track = [0,255,81,3,tempo >>> 16,...word(tempo), 0,255,88,4,4,2,24,8];
  let cursor = 0;
  function delta(at) {
    let value = at - cursor;
    check(between(value, 0, 0x0fffffff), "size");
    const bytes = [value & 127];
    while (value >>= 7) bytes.unshift(128 | (value & 127));
    track.push(...bytes);
    cursor = at;
  }
  const messages = [];
  const pending = new Map();
  for (const { timeMs, note, channel, velocity } of events) {
    const at = tick(timeMs);
    const key = channel * 128 + note;
    const previous = pending.get(key);
    if (previous) previous.at = Math.min(previous.at, at);
    const off = { at: Math.min(end, at + 60), data: [127 + channel, note, 0] };
    messages.push({ at, data: [143 + channel, note, velocity] }, off);
    pending.set(key, off);
  }
  for (const { at, data } of messages.sort((a, b) => a.at - b.at)) {
    delta(at);
    track.push(...data);
  }
  delta(end);
  track.push(255,47,0);
  return Uint8Array.from([77,84,104,100,0,0,0,6,0,0,0,1,...word(ppqn),
    77,84,114,107,...word(track.length >>> 16),...word(track.length),...track]);
}

function readMidi(bytes) {
  let pos = 0;
  let limit = bytes.length;
  function read(size = 1) {
    check(pos + size <= limit);
    let n = 0;
    while (size--) n = n * 256 + bytes[pos++];
    return n;
  }
  function variable() {
    let n = 0;
    for (let i = 0; i < 4; i++) {
      const b = read();
      n = n * 128 + (b & 127);
      if (b < 128) return n;
    }
    throw new Error("invalid");
  }
  check(read(4) === 0x4d546864 && read(4) === 6);
  const format = read(2);
  const tracks = read(2);
  const division = read(2);
  check(format <= 1 && division > 0 && division < 32768, "format");
  check(tracks && (format || tracks === 1));
  let tempo;
  let end = 0;
  const events = [];
  for (let i = 0; i < tracks; i++) {
    check(read(4) === 0x4d54726b);
    const length = read(4);
    limit = pos + length;
    check(limit <= bytes.length);
    let at = 0;
    let running;
    while (true) {
      at += variable();
      const status = bytes[pos] >= 128 ? read() : running;
      running = status < 240 ? status : undefined;
      if (status === 255) {
        const type = read();
        const size = variable();
        check(pos + size <= limit);
        if (type === 47) {
          check(!size && pos === limit);
          break;
        }
        if (type === 81) {
          check(size === 3);
          const value = read(3);
          check(value > 0);
          check(value === (tempo ?? (at ? 500000 : value)), "tempo");
          tempo = value;
        } else if (type === 88) {
          check(size === 4 && read() === 4 && read() === 2, "meter");
          pos += 2;
        } else pos += size;
      } else if (status === 240 || status === 247) {
        const size = variable();
        check(pos + size <= limit);
        pos += size;
      } else {
        check(status >= 128 && status < 240);
        const kind = status >> 4;
        const note = read();
        const velocity = kind === 12 || kind === 13 ? 0 : read();
        check(note < 128 && velocity < 128);
        if (kind === 9 && velocity) {
          check(events.length < maxHits, "size");
          events.push({ at, note, channel: (status & 15) + 1, velocity });
        }
      }
    }
    end = Math.max(end, at);
    limit = bytes.length;
  }
  check(pos === limit);
  check(events.length, "empty");
  const bpm = 60000000 / (tempo ?? 500000);
  check(bpm <= 1000);
  const ms = at => toMs(at * ppqn / division, bpm);
  const duration = Math.max(1, ms(end));
  check(duration <= maxTime + 30000 / (bpm * ppqn), "size");
  return { bpm, duration: Math.min(duration, maxTime), events: events.sort((a, b) => a.at - b.at)
    .map(({ at, ...event }) => ({ ...event, timeMs: Math.min(ms(at), maxTime) })) };
}
