import assert from "node:assert/strict";
import {
  capacity, handForSound, lessonScore, patternTargets, projectScore, scoreWindow, snapTick, tickAt, windowTargets,
} from "../wwwroot/beat-score.js";
import { lessons, lessonTargets, sounds } from "../wwwroot/lessons.js";
import { createJudge, patternFor } from "../wwwroot/pattern.js";
import { notePad, ppqn, toMs, toTicks } from "../wwwroot/rhythm.js";

const pads = [1, 2, 5];
const label = (id) => String(pads[sounds.findIndex((sound) => sound.id === id)]).padStart(2, "0");
const flatItems = (score) => score.rows.flatMap((row) => row.cells.flatMap((cell) => cell.items));
const cellsOf = (score, hand) => score.rows.find((row) => row.hand === hand).cells;

// 視窗：整小節八分音符與半小節十六分音符，前後半以文字標明。
const whole = projectScore({ tick: 0, division: 2, targets: [] });
assert.deepEqual(whole.labels, ["1", "&", "2", "&", "3", "&", "4", "&"]);
assert.equal(whole.part, null);
assert.equal(whole.now, 0);
assert.equal(whole.rows.length, 1);
assert.equal(whole.rows[0].hand, null);
assert.ok(whole.rows[0].cells.every((cell) => cell.items.length === 0));

const first = projectScore({ tick: 0, division: 4, targets: [] });
assert.deepEqual(first.labels, ["1", "e", "&", "a", "2", "e", "&", "a"]);
assert.equal(first.part, "first");
const third = projectScore({ tick: 2 * ppqn, division: 4, targets: [] });
assert.deepEqual(third.labels, ["3", "e", "&", "a", "4", "e", "&", "a"]);
assert.equal(third.part, "second");
assert.equal(third.now, 0);
assert.equal(scoreWindow(ppqn - 1, 4).start, 0);
assert.equal(scoreWindow(2 * ppqn + 1, 4).start, 2 * ppqn);

// 邊界以向下取整換格；邊界前的事件留在前一格，不提前跳格。
const justBefore = projectScore({ tick: 2 * ppqn - 0.5, division: 4,
  targets: [{ tick: 2 * ppqn - 0.5, label: "A01" }] });
assert.equal(justBefore.start, 0);
assert.equal(justBefore.now, 7);
assert.deepEqual(justBefore.rows[0].cells[7].items.map((item) => item.label), ["A01"]);
assert.equal(justBefore.rows[0].cells[0].items.length, 0);
const boundary = projectScore({ tick: 2 * ppqn, division: 4, targets: [{ tick: 2 * ppqn, label: "A01" }] });
assert.equal(boundary.start, 2 * ppqn);
assert.equal(boundary.now, 0);
assert.deepEqual(boundary.rows[0].cells[0].items.map((item) => item.label), ["A01"]);

// 只吸附浮點誤差：真正落在格線前的未量化事件仍留在前一格。
assert.equal(snapTick(1919.9999999999998), 1920);
assert.equal(snapTick(1919.4), 1919.4);
const beforeBoundary = projectScore({ tick: 1919.4, division: 4, targets: [
  { tick: 1919.4, label: "A01" },
  { tick: 1919.9999999999998, label: "B01" },
] });
assert.deepEqual(beforeBoundary.rows[0].cells[7].items.map((item) => item.label), ["A01"]);
const snappedBoundary = projectScore({ tick: 1919.9999999999998, division: 4, targets: [
  { tick: 1919.9999999999998, label: "B01" },
] });
assert.equal(snappedBoundary.start, 2 * ppqn);
assert.equal(snappedBoundary.now, 0);
assert.deepEqual(snappedBoundary.rows[0].cells[0].items.map((item) => item.label), ["B01"]);

// 十二課所有目標都出現在對應手別與格位，內建課不因投影漏音或超量。
for (const lesson of lessons) {
  for (let barIndex = 0; barIndex < 8; barIndex++) {
    const view = lessonScore(lesson, barIndex, pads);
    for (const { tick, id } of lessonTargets(lesson, barIndex)) {
      const step = tick / (ppqn / 2);
      const cell = cellsOf(lessonScore(lesson, barIndex, pads, step), handForSound[id])[step];
      assert.ok(cell.items.some((item) => item.label === label(id) && item.change !== "remove"),
        `lesson ${lesson.title[0]} bar ${barIndex} step ${step} ${id}`);
    }
    if (!view.fill) {
      assert.equal(flatItems(view).length, lessonTargets(lesson, barIndex).length);
      assert.equal(view.overflow, 0);
      assert.ok(flatItems(view).every((item) => !item.change));
    }
    assert.equal(view.rows.length, 2);
    assert.deepEqual(view.rows.map((row) => row.hand), ["right", "left"]);
  }
}

// 第 11、12 課：第 3 小節預告，第 4 小節標出取消的右手 Hi-hat 與新增的左手小鼓，第 1 小節恢復。
for (const index of [10, 11]) {
  const lesson = lessons[index];
  assert.equal(lessonScore(lesson, 2, pads).preview, true);
  const fill = lessonScore(lesson, 3, pads);
  assert.equal(fill.fill, true);
  assert.equal(fill.preview, false);
  assert.deepEqual(cellsOf(fill, "left")[7].items.map((item) => `${item.change}:${item.label}`), ["add:02"]);
  assert.deepEqual(cellsOf(fill, "right")[7].items.map((item) => `${item.change}:${item.label}`), ["remove:05"]);
  assert.equal(fill.overflow, 0);
  const looped = lessonScore(lesson, 4, pads);
  assert.equal(looped.fill, false);
  assert.ok(flatItems(looped).every((item) => !item.change));
}

// 改配 Pad 後，鼓譜跟著目前對應顯示編號。
const remapped = lessonScore(lessons[0], 0, [3, 4, 8]);
assert.deepEqual(cellsOf(remapped, "left")[0].items.map((item) => item.label), ["03"]);
assert.deepEqual(cellsOf(remapped, "left")[2].items.map((item) => item.label), ["04"]);
assert.deepEqual(lessonScore(lessons[3], 0, [3, 4, 8]).rows.length, 2);

// 十六分音符第三拍：第三拍開頭與 3a 落在同一個後半視窗。
const dotted = [
  { tick: 1800, label: "A01" },
  { tick: 2 * ppqn, label: "B05" },
  { tick: 2 * ppqn + 3 * ppqn / 4, label: "A01" },
];
const sixteenth = projectScore({ tick: 2 * ppqn, division: 4, targets: dotted });
assert.deepEqual(sixteenth.labels, ["3", "e", "&", "a", "4", "e", "&", "a"]);
assert.equal(sixteenth.now, 0);
assert.deepEqual(sixteenth.rows[0].cells[0].items.map((item) => item.label), ["B05"]);
assert.deepEqual(sixteenth.rows[0].cells[3].items.map((item) => item.label), ["A01"]);
assert.ok(sixteenth.rows[0].cells[1].items.length === 0);

// 無手別為單列，同格可放兩個位置；超過容量保留前兩個並標示剩餘數。
const neutral = projectScore({ tick: 0, division: 4, targets: [
  { tick: 1, label: "A01" }, { tick: 1, label: "B01" },
  { tick: 1, label: "C01" }, { tick: 240, label: "D01" },
] });
assert.equal(neutral.rows.length, 1);
assert.equal(neutral.rows[0].cells[0].items.length, capacity);
assert.deepEqual(neutral.rows[0].cells[0].items.map((item) => item.label), ["A01", "B01"]);
assert.equal(neutral.rows[0].cells[0].more, 1);
assert.equal(neutral.overflow, 1);
assert.deepEqual(neutral.rows[0].cells[1].items.map((item) => item.label), ["D01"]);
assert.equal(neutral.list.length, 4);
assert.deepEqual(neutral.list.map((item) => [item.tick, item.label]),
  [[1, "A01"], [1, "B01"], [1, "C01"], [240, "D01"]]);

// 有手別與無手別混用時，無手別另立中性列，不併入右手。
const mixed = projectScore({ tick: 0, division: 4, targets: [
  { tick: 0, label: "A01" },
  { tick: 0, label: "B05", hand: "right" },
] });
assert.deepEqual(mixed.rows.map((row) => row.hand), ["right", "left", null]);
assert.deepEqual(mixed.rows[0].cells[0].items.map((item) => item.label), ["B05"]);
assert.equal(mixed.rows[1].cells[0].items.length, 0);
assert.deepEqual(mixed.rows[2].cells[0].items.map((item) => item.label), ["A01"]);

// 格內保留原始 tick：同 tick 才是同時，8 ms 之差仍是先後兩擊。
const timing = projectScore({ tick: 0, division: 4, targets: [
  { tick: 0, label: "A01" }, { tick: 0, label: "B01" },
  { tick: 240, label: "A02" }, { tick: 255, label: "B02" },
] });
assert.deepEqual(timing.rows[0].cells[0].items.map((item) => item.tick), [0, 0]);
assert.deepEqual(timing.rows[0].cells[1].items.map((item) => item.tick), [240, 255]);
assert.deepEqual(timing.list.map((item) => [item.index, item.tick]), [[0, 0], [0, 0], [1, 240], [1, 255]]);

// 自訂演奏：跨 Bank 標全名、保留未量化先後，判定仍依原始事件。
const source = {
  bpm: 120,
  duration: 8000,
  events: [
    { timeMs: 0, note: 36, channel: 10, velocity: 100 },
    { timeMs: 0, note: 52, channel: 10, velocity: 100 },
    { timeMs: 1000, note: 37, channel: 10, velocity: 100 },
    { timeMs: 1008, note: 38, channel: 10, velocity: 100 },
  ],
};
const sequence = patternFor(source, { first: 1, last: 4, grid: 0, speed: 100 });
const targets = patternTargets(sequence);
assert.equal(targets.length, source.events.length);
assert.deepEqual(targets.map((target) => target.tick), sequence.events.map((event) => toTicks(event.timeMs, sequence.bpm)));
assert.deepEqual(targets.map((target) => target.offsetMs), [0, 0, 0, 8]);
assert.deepEqual(targets.slice(0, 2).map((target) => target.label), ["A01", "B01"]);
assert.deepEqual(targets.slice(2).map((target) => target.label), ["A02", "A03"]);
assert.deepEqual([36, 52, 37, 38].map(notePad), [{ bank: "A", pad: 1 }, { bank: "B", pad: 1 }, { bank: "A", pad: 2 }, { bank: "A", pad: 3 }]);

const opening = projectScore({ tick: 0, division: 4, targets });
assert.equal(opening.rows.length, 1);
assert.equal(opening.rows[0].hand, null);
assert.deepEqual(opening.rows[0].cells[0].items.map((item) => item.label), ["A01", "B01"]);
// 全休止的所選範圍仍投影出八格休止，不取用不存在的第一擊。
const rests = projectScore({ tick: 0, division: 4, targets: [] });
assert.equal(rests.list.length, 0);
assert.ok(rests.rows.every((row) => row.cells.every((cell) => cell.items.length === 0)));
const thirdBeat = projectScore({ tick: 2 * ppqn, division: 4, targets });
assert.deepEqual(thirdBeat.rows[0].cells[0].items.map((item) => item.label), ["A02", "A03"]);
assert.equal(thirdBeat.overflow, 0);
assert.deepEqual(thirdBeat.list.map((item) => [item.label, item.offsetMs]), [["A02", 0], ["A03", 8]]);

// 長演奏先分窗：每格只投影當前視窗，不必掃描全部事件。
const windows = windowTargets(targets, 4);
assert.deepEqual([...windows.keys()], [0, 2 * ppqn]);
assert.deepEqual(windows.get(0).map((target) => target.label), ["A01", "B01"]);
assert.deepEqual(windows.get(2 * ppqn).map((target) => target.label), ["A02", "A03"]);

// 實際管線：非整數 BPM 量化到第 3 拍時的浮點誤差，不得被排進前半最後一格。
for (const bpm of [73, 98, 112]) {
  const hitMs = toMs(2 * ppqn, bpm);
  const take = {
    bpm,
    duration: toMs(16 * ppqn, bpm),
    events: [{ timeMs: hitMs, note: 36, channel: 10, velocity: 100 }],
  };
  const quantized = patternFor(take, { first: 1, last: 4, grid: ppqn / 4, speed: 100 });
  const [target] = patternTargets(quantized);
  assert.equal(target.tick, 2 * ppqn, `bpm ${bpm} tick`);
  assert.equal(target.offsetMs, 0, `bpm ${bpm} offset`);
  assert.deepEqual([...windowTargets([target], 4).keys()], [2 * ppqn], `bpm ${bpm} window`);
  assert.equal(tickAt(quantized, quantized.events[0].timeMs), 2 * ppqn, `bpm ${bpm} tickAt`);
  const view = projectScore({ tick: tickAt(quantized, quantized.events[0].timeMs), division: 4, targets: [target] });
  assert.equal(view.part, "second", `bpm ${bpm} part`);
  assert.equal(view.now, 0, `bpm ${bpm} now`);
  assert.equal(view.rows[0].hand, null, `bpm ${bpm} neutral`);
  assert.deepEqual(view.rows[0].cells[0].items.map((item) => item.label), ["A01"]);
  assert.equal(view.rows[0].cells[7].items.length, 0, `bpm ${bpm} not in first half`);
  assert.equal(view.list[0].offsetMs, 0, `bpm ${bpm} list offset`);
}

const judge = createJudge(sequence);
for (const event of sequence.events) assert.equal(judge.hit(event.note, event.timeMs), true);
judge.expire(20000);
assert.deepEqual(judge.score, { correct: sequence.events.length, wrong: 0, missed: 0 });

// 播放換算：循環時取餘數，負值留在第一格由呼叫端處理。
const loop = { bpm: 120, duration: 4000, events: [] };
assert.equal(tickAt(loop, 0), 0);
assert.equal(tickAt(loop, 500), ppqn);
assert.equal(tickAt(loop, 4500), ppqn);
assert.equal(tickAt(loop, -500), toTicks(3500, 120));
