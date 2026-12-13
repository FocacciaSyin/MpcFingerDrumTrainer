import assert from "node:assert/strict";
import { createJudge, loopJudge, patternFor, timeline } from "../wwwroot/pattern.js";
import { readPractice, writeJson, writeMidi, maxBytes, barsOf, originalBars } from "../wwwroot/practice-files.js";
import { recorder, maxHits, banks, padNote, notePad, padName, ppqn, toMs, toTicks } from "../wwwroot/rhythm.js";
import { lessons, lessonTargets, sounds } from "../wwwroot/lessons.js";

const recording = recorder(90, 1000);
// 空錄製不建立演奏；錄製器本身不碰音訊，無聲也能記錄。
assert.equal(recording.finish(1010), null);
const kick = { note: 36, channel: 1, velocity: 60 };
const longHits = [0, 1960, 2000, 254000].map(timeMs => ({ ...kick, timeMs }));
const indexed = originalBars({ bpm: 120, duration: 254000, events: longHits });
assert.equal(indexed.length, 128);
assert.deepEqual(indexed.map(bar => bar.length), [2, 1, ...Array(125).fill(0), 1]);
assert.deepEqual(indexed.flat(), longHits);
recording.hit(kick, 1100);
recording.hit({ ...kick, note: 52 }, 1100);
recording.hit({ ...kick, velocity: 110 }, 1140);
const take = recording.finish(1800);
// 尾端休止保留到停止時間，而不是最後一擊。
assert.equal(take.duration, 800);
assert.deepEqual(take.events.map(e => [e.timeMs, e.velocity]), [[100,60],[100,60],[140,110]]);
const full = recorder(120, 0);
for (let i = 0; i <= maxHits; i++) full.hit(kick, i);
assert.equal(full.finish(maxHits).events.length, maxHits);

const midi = writeMidi(take);
const restored = readPractice(midi).take;
assert.ok(Math.abs(restored.duration - take.duration) < 1);
assert.ok(Math.abs(restored.bpm - 90) < 0.001);
for (const [index, hit] of take.events.entries()) {
  const { timeMs, ...actual } = restored.events[index];
  assert.deepEqual({ ...actual, timeMs: hit.timeMs }, hit);
  assert.ok(Math.abs(timeMs - hit.timeMs) < 60000 / 90 / 960);
}
// 獨立的兩軌 SMF：第一軌給 100 BPM，第二軌使用延續狀態。
const multi = Uint8Array.from([
  77,84,104,100,0,0,0,6,0,1,0,2,1,224,
  77,84,114,107,0,0,0,11,0,255,81,3,9,39,192,0,255,47,0,
  77,84,114,107,0,0,0,12,0,153,36,32,131,96,52,60,0,255,47,0,
]);
assert.deepEqual(readPractice(multi).take.events[1], { timeMs: 600, channel: 10, note: 52, velocity: 60 });
const json = data => new TextEncoder().encode(JSON.stringify(data));
const settings = { name: "測試", first: 1, last: 1, mapping: { 36: "kick" }, grid: 240, speed: 50 };
const project = { take: full.finish(maxHits), settings };
const bytes = new TextEncoder().encode(writeJson(project));
assert.ok(bytes.length <= maxBytes);
assert.deepEqual(readPractice(bytes), project);
assert.throws(() => readPractice(midi.slice(0, -1)), /invalid/);
assert.throws(() => readPractice(new Uint8Array(maxBytes + 1)), /size/);
assert.throws(() => readPractice(json({version: 3})), /version/);
assert.throws(() => readPractice(json({version: 1, settings, take: {...take, events: [[0,128,1,80]]}})), /invalid/);
const waltz = midi.slice();
waltz[33] = 3;
assert.throws(() => readPractice(waltz), /meter/);
const change = multi.slice();
change[22] = 1;
assert.throws(() => readPractice(change), /tempo/);
const source = { bpm: 120, duration: 4000, events: [0, 125, 130, 1990].map(timeMs => ({ ...kick, timeMs })) };
assert.equal(barsOf(source), 2);
assert.equal(patternFor(source, { ...settings, grid: 960 }).events.length, 1);
const pattern = patternFor(source, { ...settings, grid: 240, last: 2 });
assert.equal(pattern.duration, 8000);
assert.deepEqual(pattern.events.map(e => e.timeMs), [0,250,4000]);
assert.equal(patternFor(source, { ...settings, first: 2, last: 2 }).events.length, 0);
assert.deepEqual(patternFor(source, { ...settings, grid: 0, speed: 100 }).events, source.events);
const visit = timeline(pattern, true);
const seen = [];
for (const time of [0, 100, 3000, 7999, 8000, 8001]) visit(time, (_, at) => seen.push(at));
assert.deepEqual(seen, [0,250,4000,8000]);
assert.ok(patternFor(take, settings).conflict);
const judge = createJudge({ duration: 1000, events: [kick, {...kick,note:37}].map(e => ({...e,timeMs:0})) });
assert.equal(judge.hit(52, 0), false);
assert.equal(judge.hit(37, 0), true);
assert.equal(judge.hit(37, 1), false);
judge.expire(250);
assert.deepEqual(judge.score, { correct: 1, wrong: 2, missed: 1 });
const loop = loopJudge({ duration: 1000, events: [{...kick, timeMs:100}, {...kick, timeMs:960}] });
assert.equal(loop(1001, 36).correct, true);
assert.equal(loop(1080, 36).round, 1);
assert.equal(loop(1090).score.correct, 1);

const chord = [36, 37].map(note => ({ note, timeMs: 0 }));
const tracked = loopJudge({ duration: 2000, events: chord }, true);
const firstRound = tracked(0, 52);
assert.deepEqual(firstRound.feedback.wrong, [{ note: 52, timeMs: 0 }]);
assert.equal(tracked(10, 37).feedback.marks.get(chord[1]), "correct");
assert.equal(tracked(200).feedback.marks.has(chord[0]), false);
assert.equal(tracked(201).feedback.marks.get(chord[0]), "missed");
assert.deepEqual(firstRound.score, { correct: 1, wrong: 1, missed: 1 });
assert.equal(tracked(1900, 36).round, 1);
assert.equal(tracked(2000).feedback.marks.get(chord[0]), "correct");
assert.deepEqual(tracked(2000).score, { correct: 1, wrong: 0, missed: 0 });
const rapid = [500,540].map(timeMs => ({ note:36, timeMs }));
const rapidJudge = loopJudge({ duration:2000, events:rapid }, true);
const rapidFeedback = rapidJudge(450).feedback;
assert.deepEqual(rapid.map(event => rapidFeedback.canHit(event,450)), [true,false]);
assert.equal(rapidFeedback.canHit(rapid[1],520), true);
const tail = [500,1950].map(timeMs => ({ note:36, timeMs }));
const lateJudge = loopJudge({ duration:2000, events:tail }, true);
const late = lateJudge(2050,36);
assert.equal(late.round,0);
assert.equal(lateJudge(2200).round,1);
assert.equal(late.feedback.marks.get(tail[1]),"correct");
const lateMiss = loopJudge({ duration:4000, events:tail }, true);
assert.equal(lateMiss(2000).feedback.marks.has(tail[1]),false);
assert.equal(lateMiss(2151).feedback.marks.get(tail[1]),"missed");

const notes = new Set();
for (const bank of banks) {
  for (let pad = 1; pad <= 16; pad++) {
    const note = padNote(bank, pad);
    assert.deepEqual(notePad(note), { bank, pad });
    notes.add(note);
  }
}
assert.equal(notes.size, 128);
assert.deepEqual([36, 52, 127, 0, 35].map(padName), ["A01", "B01", "F12", "F13", "H16"]);
assert.equal(ppqn, 960);
assert.equal(toTicks(500, 120), 960);
for (const lesson of lessons) {
  for (let bar = 0; bar < 8; bar++) {
    const targets = lessonTargets(lesson, bar);
    const pattern = bar % 4 === 3 && lesson.fill ? lesson.fill : lesson.beat;
    sounds.forEach(({ id }, i) => {
      assert.deepEqual(targets.filter(t => t.id === id).map(t => t.tick), [...pattern[i]].map(Number).map(step => step * 480));
    });
    assert.ok(Math.abs(toMs(480, lesson.bpm) - 30000 / lesson.bpm) < 1e-9);
  }
}
