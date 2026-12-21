import { barTicks, padName, ppqn, toMs, toTicks } from "./rhythm.js";
import { getBar, sounds } from "./lessons.js";

// 每格每手最多顯示兩個位置，其餘以剩餘數標示；列高在樣式預留兩行。
export const capacity = 2;

// 教學標註的手別：大鼓、小鼓由左手，Hi-hat 由右手。
export const handForSound = { kick: "left", snare: "left", hat: "right", openHat: "right", perc: "right" };

const subdivisions = ["", "e", "&", "a"];

// 只吸附整數 tick 附近的浮點誤差（如 1919.9999999999998）；真正落在格線間的事件保持原值。
const EPSILON = 1e-6;

export function snapTick(tick) {
  const nearest = Math.round(tick);
  return Math.abs(tick - nearest) < EPSILON ? nearest : tick;
}

export function scoreWindow(tick = 0, division = 2) {
  const span = 8 * ppqn / division;
  const start = Math.floor(Math.max(0, snapTick(tick)) / span) * span;
  return {
    start,
    span,
    cell: ppqn / division,
    division,
    part: division === 4 ? (Math.floor(start % barTicks / (2 * ppqn)) ? "second" : "first") : null,
  };
}

function cellLabel(index, start, division) {
  const beat = Math.floor((start + index * ppqn / division) / ppqn) % 4 + 1;
  if (division === 2) return index % 2 ? "&" : String(beat);
  return index % 4 ? subdivisions[index % 4] : String(beat);
}

// 換格一律向下取整；整數附近的浮點誤差先吸附，邊界事件留給下一個視窗，不提前顯示。
const cellIndex = (tick, window) => Math.floor((snapTick(tick) - window.start) / window.cell);
const itemKey = (hand, index, label) => `${hand ?? ""}|${index}|${label}`;
const isHanded = (target) => target.hand === "right" || target.hand === "left";

// 將播放目標投影成固定八格：目前視窗、手別列、同時與依序、新增與取消的變化。
// 長演奏請先用 windowTargets() 分窗，每次換格只投影當前視窗，不必掃描或重排全部事件。
export function projectScore({ tick = 0, division = 2, targets = [], expected } = {}) {
  const window = scoreWindow(tick, division);
  const now = Number.isFinite(tick) ? cellIndex(tick, window) : null;
  const labels = Array.from({ length: 8 }, (_, index) => cellLabel(index, window.start, division));
  const all = [...targets, ...(expected ?? [])];
  const handed = all.some(isHanded);
  const loose = all.some((target) => !isHanded(target));
  const hands = handed ? (loose ? ["right", "left", null] : ["right", "left"]) : [null];
  const rows = hands.map((hand) => ({
    hand,
    cells: Array.from({ length: 8 }, () => ({ items: [], more: 0 })),
  }));
  const rowFor = (hand) => {
    if (!handed) return rows[0];
    const key = hand === "right" || hand === "left" ? hand : null;
    const index = hands.indexOf(key);
    return index === -1 ? rows[0] : rows[index];
  };
  const known = new Set();
  for (const target of expected ?? []) {
    const index = cellIndex(target.tick, window);
    if (index >= 0 && index <= 7) known.add(itemKey(target.hand, index, target.label));
  }
  const present = new Set();
  const list = [];
  let overflow = 0;

  function place(target, change) {
    const at = snapTick(target.tick);
    const index = cellIndex(at, window);
    if (index < 0 || index > 7) return;
    present.add(itemKey(target.hand, index, target.label));
    list.push({ label: target.label, tick: at, offsetMs: target.offsetMs, hand: target.hand, index, change });
    const cell = rowFor(target.hand).cells[index];
    if (cell.items.length >= capacity) {
      cell.more++;
      overflow++;
      return;
    }
    cell.items.push({ label: target.label, tick: at, offsetMs: target.offsetMs, change });
  }

  for (const target of [...targets].sort((a, b) => a.tick - b.tick)) {
    const at = snapTick(target.tick);
    place(target, expected && !known.has(itemKey(target.hand, cellIndex(at, window), target.label)) ? "add" : "");
  }
  for (const target of expected ?? []) {
    const index = cellIndex(target.tick, window);
    if (index < 0 || index > 7 || present.has(itemKey(target.hand, index, target.label))) continue;
    place(target, "remove");
  }
  list.sort((a, b) => a.tick - b.tick);
  return { ...window, labels, now, rows, list, overflow };
}

// 長演奏依半小節（或整小節）分窗一次，之後每格只投影當前視窗的事件。
export function windowTargets(targets, division = 4) {
  const span = 8 * ppqn / division;
  const windows = new Map();
  for (const target of targets) {
    const start = Math.floor(snapTick(target.tick) / span) * span;
    let list = windows.get(start);
    if (!list) windows.set(start, list = []);
    list.push(target);
  }
  return windows;
}

// 自訂演奏：以現有事件換算絕對 tick，保留格內原始偏移。
export function patternTargets({ events, bpm }) {
  const cell = ppqn / 4;
  return events.map((event) => {
    const tick = snapTick(toTicks(event.timeMs, bpm));
    return {
      tick,
      label: padName(event.note),
      offsetMs: Math.round(event.timeMs - toMs(Math.floor(tick / cell) * cell, bpm)),
    };
  }).sort((a, b) => a.tick - b.tick);
}

export function tickAt({ duration, bpm }, elapsed) {
  const time = ((elapsed % duration) + duration) % duration;
  return snapTick(toTicks(time, bpm));
}

export function barTargets(bar, padMap, lanes = sounds, division = 2) {
  return lanes.flatMap(({ id }, lane) => [...(bar[lane] ?? "")].map((step) => ({
    tick: Number(step) * ppqn / division,
    hand: handForSound[id],
    label: padMap?.[lane] === undefined ? id : String(padMap[lane]).padStart(2, "0"),
  }))).sort((a, b) => a.tick - b.tick);
}

// 內建課：整小節八格，過門列與普通小節的差集；前一拍先提示下節過門。
export function lessonScore(lesson, barIndex, padMap, step) {
  const fill = Boolean(lesson.fill) && barIndex % 4 === 3;
  const blank = step === undefined || step === null;
  const division = lesson.counts ? lesson.counts.length / 4 : 2;
  const tick = barIndex * barTicks + (blank ? 0 : step * ppqn / division);
  const offset = barIndex * barTicks;
  const shifted = (list) => list.map((target) => ({ ...target, tick: target.tick + offset }));
  const score = projectScore({
    tick,
    division,
    targets: shifted(barTargets(getBar(lesson, barIndex), padMap, lesson.sounds, division)),
    expected: fill ? shifted(barTargets(lesson.beat, padMap)) : undefined,
  });
  if (blank) score.now = null;
  return { ...score, fill, preview: Boolean(lesson.fill) && barIndex % 4 === 2 };
}
