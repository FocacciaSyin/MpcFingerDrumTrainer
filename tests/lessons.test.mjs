import assert from "node:assert/strict";
import { rhythmLessons } from "../wwwroot/course-plan.js";
import { blocksEn, lessonsEn } from "../wwwroot/course-en.js";
import { firstStepsLessons, integrationLessons, machineControls, midiSetupLesson, practiceBlocks, seqBasicsLessons, songPracticeLessons, tutorialLessons, tutorialUrl } from "../wwwroot/course-plan.js";
import { loadSoundBank } from "../wwwroot/audio/sound-bank.js";
import { metronomeKit, practiceKits, soundLibrary, tutorialFolders, tutorialPads } from "../wwwroot/audio/sound-library.js";
import { barLengths, beginSequenceCopy, createSequencePlayer, demoTake, quantizedQuarterStep, recordHit, resizePattern, sequenceFrame, sequencePatterns, stepBars } from "../wwwroot/learn-sequences.js";
import { canUseControl, controlsForLesson, interactiveLessons, lessonControls, lessonHasPanel } from "../wwwroot/lesson-controls.js";
import { messages } from "../wwwroot/messages.js";
import { challengeSteps, createChallenge, getBar, judgeHit, lessons, sounds, weeks, lessonTargets } from "../wwwroot/lessons.js";
import { lofiLessons, lofiProgress } from "../wwwroot/lessons/lofi.js";
import { boomBapLessons, grooveClock } from "../wwwroot/lessons/boom-bap.js";
import { readdirSync } from "node:fs";

const folder = new URL("../wwwroot/lessons/lofi/", import.meta.url);
const files = {};
for (const file of readdirSync(folder).filter(name => name.endsWith(".js"))) {
  files[file] = (await import(new URL(file, folder))).default;
}
const ghost = lofiLessons(files).find(lesson => lesson.id === "ghost-jam");

assert.deepEqual(boomBapLessons.map(item => item.bars.length), [2, 2, 4, 2, 4, 4]);
for (const lesson of boomBapLessons) {
  const clock = grooveClock(lesson, 0, lesson.bars.length - 1);
  const challenge = createChallenge(lesson);
  const length = lesson.bars.length * 16;
  const duration = 15 / lesson.bpm;
  for (let step = 0; step < length; step++) {
    const time = clock.timeAt(step);
    assert.ok(time < clock.timeAt(step + 1));
    assert.equal(clock.stepAt(time), step);
    if (step % 4 === 0) {
      const offset = lesson.id === "pattern-4" && step === 28 ? -96 : 0;
      assert.equal(Math.round((time - step) * duration * 1000), offset);
    }
    const bar = Math.floor(step / 16);
    const single = grooveClock(lesson, bar, bar);
    assert.ok(Math.abs(single.timeAt(16 + step % 16) - (time - bar * 16 + 16)) < 1e-9);
    for (const [lane, hits] of lesson.bars[bar].entries()) {
      if (!hits.includes(step % 16)) continue;
      const pad = lesson.defaultPads[lane];
      const hit = judgeHit(lesson, lesson.defaultPads, pad, time * duration, duration, bar, clock);
      assert.equal(hit.result, "correct");
      assert.ok(Math.abs(hit.offsetMs) === 0);
      challenge.record(step, pad, true);
    }
  }
  assert.deepEqual(challenge.finish(length), { accuracy: 100, passedRounds: 1 });
}
assert.deepEqual(boomBapLessons[0].bars.map(bar => bar[2].includes(14)), [true, false]);
assert.deepEqual(boomBapLessons[5].bars[3][1], [4, 13, 14]);
const doubleClock = grooveClock(boomBapLessons[0], 0, 1);
assert.equal(Math.round((doubleClock.timeAt(8) - doubleClock.timeAt(7)) * 15000 / 95), 122);

const extra = { ...ghost, id: "other", bars: [...ghost.bars, ghost.bars[0]] };
const [other, ghostJam] = lofiLessons({ "02": ghost, "01": extra });
assert.equal(other.id, "other");
assert.throws(() => lofiLessons({ a: ghost, b: ghost }), /id/);
assert.throws(() => lofiLessons({ a: { ...ghost, bars: [[[16], [], [], [], []]] } }), /小節/);
const migrated = lofiProgress({ lesson: 0, challengeRounds: [2], pads: [1, 2, 7, 9, 6] });
assert.equal(migrated.byId[ghostJam.id].rounds, 2);
assert.equal(migrated.byId[other.id], undefined);
assert.equal(migrated.lesson, ghostJam.id);
assert.deepEqual(lofiProgress(migrated), migrated);
const longer = createChallenge(other);
assert.equal(longer.finish(47), undefined);
assert.equal(longer.finish(48).accuracy, 0);

const lofiPads = ghostJam.defaultPads;
assert.deepEqual(lofiPads, [1, 2, 3, 8, 4]);
const lofiChallenge = createChallenge(ghostJam);
const hitsByPad = [[1, 24], [9, 25], [1, 5, 9, 13, 17, 21, 25, 29], [32], [4, 8, 12, 16, 20, 24, 28]];
for (let i = 0; i < 32; i++) {
  const expected = lofiPads.filter((_, lane) => hitsByPad[lane].includes(i + 1));
  const hit = judgeHit(ghostJam, lofiPads, expected[0], i * 0.1875, 0.1875);
  assert.deepEqual(hit.expected, expected);
  for (const pad of expected) lofiChallenge.record(i, pad, hit.result === "correct");
}
assert.equal(lessonTargets(ghostJam, 1).at(-1).id, "openHat");
assert.equal(lofiChallenge.finish(31), undefined);
assert.deepEqual(lofiChallenge.finish(32), { accuracy: 100, passedRounds: 1 });

const pads = [1, 2, 5];
const metronomeIds = Object.values(metronomeKit);
const practiceSoundIds = Object.values(practiceKits).flatMap((kit) => Object.values(kit));
assert.ok(metronomeIds.every((id) => !tutorialPads.includes(id) && !practiceSoundIds.includes(id)));
for (const id of [...metronomeIds, ...practiceSoundIds, ...tutorialPads]) assert.ok(soundLibrary[id], id);
for (const kit of Object.values(practiceKits)) {
  assert.ok(sounds.every(({ id }) => Object.hasOwn(kit, id)));
}
for (const lesson of lessons) assert.ok(Object.hasOwn(practiceKits, lesson.kit ?? "default"), lesson.title[0]);
for (const { samples } of [...tutorialFolders.internal, ...tutorialFolders.external]) {
  assert.ok(samples.every(({ id, name }) => soundLibrary[id]?.name === name));
}

// 同一份立體聲取樣要用於播放和波形；變速後波形應反映實際播放時長。
const sampleChannels = [new Float32Array(200), new Float32Array(200)];
sampleChannels[0][20] = 0.5;
sampleChannels[1][150] = 0.8;
const sampleBuffer = { sampleRate: 1000, duration: 0.2, numberOfChannels: 2, getChannelData: (channel) => sampleChannels[channel] };
const source = { playbackRate: {}, connect() {}, addEventListener() {}, start(...args) { this.started = args; } };
const audio = {
  decodeAudioData(bytes) {
    assert.equal(bytes.byteLength, 1);
    return sampleBuffer;
  },
  createBufferSource: () => source,
};
const bank = await loadSoundBank(audio, ["test-snare"], {
  "test-snare": { url: "data:application/octet-stream;base64,AA==", synth: "snare", rate: 0.5 },
});
bank.play("test-snare", 1, {});
assert.equal(source.buffer, sampleBuffer);
assert.equal(source.playbackRate.value, 0.5);
assert.deepEqual(source.started, [1, 0, sampleBuffer.duration]);
const { left, right, width } = bank.waveforms().get("test-snare");
assert.notEqual(left, right);
assert.ok(!`${left}${right}`.includes("NaN"));
assert.equal(width, 1);
await assert.rejects(loadSoundBank(audio, ["test-snare"], {
  "test-snare": { synth: "snare", rate: 0 },
}), /test-snare.*播放速率/);

assert.deepEqual(judgeHit(lessons[0], pads, 1, 0.1, 0.5), { result: "correct", offsetMs: 100, expected: [1] });
assert.deepEqual(judgeHit(lessons[0], pads, 2, 0.8, 0.5), { result: "correct", offsetMs: -200, expected: [2] });
assert.deepEqual(judgeHit(lessons[0], pads, 2, 1.2, 0.5), { result: "correct", offsetMs: 200, expected: [2] });
assert.deepEqual(judgeHit(lessons[0], pads, 2, 0.79, 0.5), { result: "early", offsetMs: -210, expected: [2] });
assert.deepEqual(judgeHit(lessons[0], pads, 2, 1.21, 0.5), { result: "late", offsetMs: 210, expected: [2] });
assert.deepEqual(judgeHit(lessons[0], pads, 1, -0.18, 0.5), { result: "correct", offsetMs: -180, expected: [1] });
assert.equal(judgeHit(lessons[4], pads, 5, 0.106, 30 / 140).result, "late");
// 同一拍要多打一顆時，判定結果要帶回整拍應打的 Pad，畫面才能顯示還差哪一顆。
assert.deepEqual(judgeHit(lessons[4], pads, 5, 0.106, 30 / 140).expected, [1, 5]);
assert.deepEqual(judgeHit(lessons[0], pads, 2, 0.05, 0.5), { result: "wrong-pad", expected: [1] });
assert.deepEqual(judgeHit(lessons[0], pads, 1, 0.5, 0.5), { result: "rest", expected: [] });
assert.deepEqual(judgeHit(lessons[4], pads, 5, 0, 0.5).expected, [1, 5]);
assert.equal(judgeHit(lessons[10], pads, 2, 15.5, 0.5).result, "correct");

const challengeLesson = { beat: ["0246", "1357", "01"], fill: ["0246", "1357", "012"] };
const challenge = createChallenge(challengeLesson);
function recordBar(challenge, barIndex, misses = 0) {
  const hits = getBar(challengeLesson, barIndex).flatMap((steps, sound) =>
    [...steps].map((step) => [barIndex * 8 + Number(step), pads[sound]]));
  for (const [step, pad] of hits.slice(misses)) challenge.record(step, pad, true);
}

recordBar(challenge, 0, 1);
recordBar(challenge, 1);
assert.equal(challenge.finish(15), undefined);
assert.deepEqual(challenge.finish(16), { accuracy: 90, passedRounds: 1 });
assert.equal(challenge.finish(16), undefined);

recordBar(challenge, 2, 2);
recordBar(challenge, 3);
assert.deepEqual(challenge.finish(32), { accuracy: 80, passedRounds: 1 });
recordBar(challenge, 4);
recordBar(challenge, 5);
challenge.record(40, 1, true);
assert.deepEqual(challenge.finish(48), { accuracy: 90, passedRounds: 2 });
recordBar(challenge, 6);
recordBar(challenge, 7, 1);
assert.deepEqual(challenge.finish(64), { accuracy: 90, passedRounds: 3 });
assert.equal(challenge.finish(8 * challengeSteps), undefined);

const resumedChallenge = createChallenge(challengeLesson, 2);
assert.deepEqual(resumedChallenge.finish(challengeSteps), { accuracy: 0, passedRounds: 2 });
recordBar(resumedChallenge, 2);
recordBar(resumedChallenge, 3);
assert.deepEqual(resumedChallenge.finish(32), { accuracy: 100, passedRounds: 3 });

assert.equal(lessons.length, weeks.length * 3);
for (const lesson of lessons) {
  for (const bar of [lesson.beat, ...(lesson.fill ? [lesson.fill] : [])]) {
    assert.equal(bar.length, sounds.length);
    assert.ok(bar.every((hits) => /^[0-7]*$/.test(hits)));
  }
  const twoRounds = Array.from({ length: 8 }, (_, index) => getBar(lesson, index));
  assert.deepEqual(twoRounds, Array.from({ length: 8 }, (_, index) =>
    lesson.fill && (index === 3 || index === 7) ? lesson.fill : lesson.beat));
}

// 課綱資料：每堂都有可照做的按鍵步驟與過關條件，分塊練習各有三個難度。
assert.equal(new Set(integrationLessons.map(({ id }) => id)).size, integrationLessons.length);
for (const lesson of integrationLessons) {
  assert.match(lesson.id, /^i\d\d$/);
  assert.ok(lesson.title && lesson.goal && lesson.check);
  assert.ok(lesson.steps.length >= 3);
  assert.ok(lesson.steps.every(({ press, expect }) => press && expect));
  assert.match(lesson.video, /^https:\/\//);
}

const basics = [...firstStepsLessons, ...rhythmLessons, ...seqBasicsLessons];
for (const lesson of basics) {
  assert.ok(lesson.steps.length <= 10, `${lesson.id} 每課最多 10 步`);
}
const allLearnLessons = [midiSetupLesson, ...tutorialLessons, ...basics, ...integrationLessons, ...songPracticeLessons];
assert.equal(new Set(allLearnLessons.map(({ id }) => id)).size, allLearnLessons.length);
assert.match(tutorialUrl, /^https:\/\/www\.akaipro\.com\/.*\/tutorial\.htm$/);
assert.deepEqual(tutorialLessons.map(({ officialTitle }) => officialTitle), ["Playing Sounds", "Exploring Samples", "Playing Sequences", "Recording a Sequence", "Starting a New Project", "Recording a Sample", "Editing a Sample", "Using FX"]);
for (const lesson of [midiSetupLesson, ...tutorialLessons, ...basics, ...songPracticeLessons]) {
  assert.match(lesson.guideUrl, /^https:\/\/www\.akaipro\.com\/guides\/mpc-sample\//);
  assert.ok(lesson.steps.every(({ press, expect }) => press && (expect || lesson.expect)), lesson.id);
}
assert.deepEqual(songPracticeLessons.map(({ id }) => id), ["i05", "overdub", "i06"]);
assert.deepEqual(midiSetupLesson.settings, [["MIDI Port", "USB"], ["Pad MIDI Out", "Always"], ["MIDI Sync Out", "Midi Clock"]]);
assert.equal(midiSetupLesson.steps.length, 13);
assert.deepEqual(midiSetupLesson.steps[0].targets, ["shift", "pad-8"]);
assert.deepEqual(midiSetupLesson.steps[1].targets, ["encoder"]);
assert.equal(midiSetupLesson.steps[1].press, "轉動 ENCODER，找到 MIDI Port");
assert.equal(midiSetupLesson.steps.at(-1).pressEn, "Press ENCODER to confirm Midi Clock");
for (const step of [integrationLessons.find(({ id }) => id === "i03").steps[4],
  seqBasicsLessons.find(({ id }) => id === "seq-fill").steps[1],
  songPracticeLessons.find(({ id }) => id === "overdub").steps[0]]) {
  assert.deepEqual(step.targets, ["shift", "erase", "pads"]);
  assert.match(step.press, /按住 SHIFT \+ ERASE，再敲 Pad/);
  assert.match(step.pressEn, /Hold SHIFT \+ ERASE and tap Pad/);
}
for (const { lessonId } of practiceBlocks.filter((block) => block.lessonId)) {
  assert.ok(songPracticeLessons.some(({ id }) => id === lessonId), lessonId);
}

const player = createSequencePlayer();
// 單一目的段：四小節播完才換段，B 的疊錄不回寫 A。
{
  const source = Array.from({ length: 4 }, () => demoTake).flat();
  const segments = new Map([[1, source]]);
  const copyToB = beginSequenceCopy(1, source);
  copyToB.toggle(2);
  copyToB.release("shift", segments);
  assert.equal(segments.has(2), false);
  copyToB.release("erase", segments);
  const fill = segments.get(2);
  const beat = quantizedQuarterStep(15 * 60 / 80, 80, 4);
  assert.equal(recordHit(fill, beat, 1), true);
  assert.equal(recordHit(fill, beat, 1), false);
  const transport = createSequencePlayer();
  for (const [from, to] of [[1, 2], [2, 1]]) {
    for (let step = 0; step < 32; step++) {
      if (step === 2) transport.select(to, true);
      const active = transport.frame(step);
      assert.equal(active, from);
      const frame = sequenceFrame(segments.get(active), active, step);
      if (step === 30) assert.deepEqual(frame.pads, from === 1 ? [2] : [2, 1]);
    }
  }
  assert.equal(transport.frame(0), 1);
  assert.deepEqual(source[30], [2]);
}
for (const [first, last] of [["shift", "erase"], ["erase", "shift"]]) {
  const source = Array.from({ length: 32 }, () => []);
  source[30].push(2);
  const segments = new Map([[1, source]]);
  const copying = beginSequenceCopy(1, source);
  assert.equal(copying.toggle(1), false);
  for (const pad of [5, 6, 7]) assert.equal(copying.toggle(pad), true);
  assert.equal(copying.toggle(6), false);
  copying.release(first, segments);
  assert.equal(segments.size, 1);
  copying.release(last, segments);
  assert.deepEqual([...segments.keys()], [1, 5, 7]);
  segments.get(5)[30].push(1);
  assert.deepEqual(source[30], [2]);
  assert.deepEqual(segments.get(7)[30], [2]);
}
player.select(2, true);
assert.equal(player.queued, 2);
for (let step = 1; step < 8; step++) assert.equal(player.frame(step), 1);
assert.equal(player.frame(0), 2);
assert.equal(player.queued, null);
player.select(1, true);
assert.equal(player.frame(7), 2);
assert.equal(player.frame(0), 1);
player.select(3, true);
player.stop();
assert.equal(player.frame(0), 1);
player.select(4, false);
assert.equal(player.frame(0), 4);
assert.ok(sequencePatterns.every((pattern) => pattern.length === 8));
assert.deepEqual(sequencePatterns[1][7], [2, 3]);
assert.deepEqual(sequencePatterns[2][3], [1, 3]);
assert.deepEqual(sequencePatterns[3].slice(6), [[], []]);
assert.deepEqual([-0.01, 0, 0.36, 0.38, 2.25, 2.8, 3.75].map((time) => quantizedQuarterStep(time, 80)),
  [null, 0, 0, 2, 6, 0, 2]);

// 機身示意圖只認得 machineControls 內的 id，避免步驟標到不存在的按鍵。
for (const lesson of allLearnLessons) {
  for (const { targets } of lesson.steps) {
    assert.ok(Array.isArray(targets) && targets.length, `${lesson.id} 步驟缺少 targets`);
    assert.ok(targets.every((id) => machineControls.includes(id)), `${lesson.id} 標到未知控制項`);
  }
}
assert.equal(new Set(practiceBlocks.map(({ id }) => id)).size, practiceBlocks.length);
for (const block of practiceBlocks) {
  assert.ok(block.title);
  assert.equal(block.levels.length, 3);
  assert.ok(block.levels.every(Boolean));
}

// 翻譯漏掉步驟或插值時應在建置前發現。
const pairIsComplete = (pair) => pair.length === 2 && pair.every((text) => typeof text === "string" && text.trim());
for (const [key, pair] of Object.entries(messages)) {
  if (key !== "empty") assert.ok(pairIsComplete(pair), key);
  const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g))].sort();
  assert.deepEqual(placeholders(pair[0]), placeholders(pair[1]), key);
}
assert.ok(weeks.every(pairIsComplete));
assert.ok(lessons.every(({ title, tip }) => pairIsComplete(title) && pairIsComplete(tip)));
for (const lesson of allLearnLessons) {
  const copy = lessonsEn[lesson.id];
  assert.ok(copy?.title && copy.goal && copy.check, lesson.id);
  if (lesson === midiSetupLesson) {
    assert.ok(copy.expect && copy.detail && lesson.steps.every(({ pressEn }) => pressEn));
    continue;
  }
  if (lesson.id === "tutorial-03") {
    const keys = lesson.steps.map(({ id, sequenceCheck }) => id ?? sequenceCheck);
    assert.ok(keys.every(Boolean));
    assert.equal(new Set(keys).size, keys.length);
  } else {
    assert.equal(copy.steps.length, lesson.steps.length, lesson.id);
  }
  lesson.steps.forEach((step, index) => {
    const { expect, press, detail } = step.en ?? copy.steps?.[index] ?? {};
    assert.ok(expect && (press || step.pressEn || !/\p{Script=Han}/u.test(step.press)), `${lesson.id} step ${index + 1}`);
    assert.equal(Boolean(detail), Boolean(step.detail), `${lesson.id} step ${index + 1} detail`);
  });
}
for (const block of practiceBlocks) {
  assert.ok(blocksEn[block.id]?.title, block.id);
  assert.equal(blocksEn[block.id].levels.length, block.levels.length, block.id);
  assert.ok(blocksEn[block.id].levels.every(Boolean), block.id);
}

// 共用按鍵權限表：20 課皆有定義、未知課程只供對照，面板與測試查同一份表。
const allPads = Array.from({ length: 16 }, (_, index) => `pad-${index + 1}`);
const transport = ["play", "stop"];
const copy = [...allPads, ...allPads.map(id => `shift+erase+${id}`)];
const expectedControls = {
  "mpc-controls": ["main-volume", "fader", "encoder", ...transport, "pad-1", "pad-2"],
  "mpc-sound": ["sample", "main-volume", "fader", ...allPads],
  "mpc-beat": ["sample", ...allPads],
  "midi-setup": ["shift+pad-8", "encoder"],
  "tutorial-01": ["sample", "main-volume", "fader", ...transport, ...allPads],
  "tutorial-02": ["pad-2", "sample-select", "encoder", "minus", "plus", "b1", "b2", "b3", ...transport],
  "tutorial-03": ["seq", "pad-1", "pad-2", "pad-3", "pad-4", ...transport],
  "tutorial-04": ["seq", "pad-9", "seq-record", ...transport, "pad-1", "pad-2"],
  "rhythm-beat": ["sample", "pad-1", ...transport],
  "rhythm-bpm": ["seq", "b1", "encoder", ...transport],
  "rhythm-bars": ["seq", "k1", ...transport],
  "seq-events": ["sample", "seq", "pad-1", ...transport],
  "seq-loop": ["sample", "seq", "k1", "seq-record", ...transport, ...allPads],
  "seq-fill": [...copy, "seq", "seq-record", ...transport],
  i01: [...transport, "sample", "pad-bank", ...allPads],
  i02: ["shift+pad-16", "encoder", ...allPads],
  i03: ["seq", "k1", "b1+encoder", "shift+pad-4", ...copy, "seq-record", ...transport],
  i05: ["sample", "sample-select", "encoder", "b2", "chop", "k3", "shift+b1", "seq", "k1", "seq-record", ...transport, ...allPads],
  overdub: [...copy, "seq-record", ...transport],
  i06: [...copy, "shift+seq", "encoder", "minus", "plus", "shift+pad-12", "b1", "b2", "b3", ...transport],
};
assert.deepEqual(Object.keys(lessonControls).sort(), Object.keys(expectedControls).sort());
for (const [id, expected] of Object.entries(expectedControls)) {
  const actual = controlsForLesson(id);
  assert.equal(new Set(actual).size, actual.length, `${id} 控制項重複`);
  assert.deepEqual(new Set(actual), new Set(expected), id);
  assert.ok(actual.flatMap(action => action.split("+")).every(control => machineControls.includes(control)), `${id} 未知控制項`);
}
for (const id of interactiveLessons) assert.ok(Object.hasOwn(expectedControls, id), id);
assert.equal(controlsForLesson("unknown-lesson"), null);
assert.equal(lessonHasPanel("unknown-lesson"), false);
assert.equal(canUseControl("unknown-lesson", "pad-1"), false);
for (const [lesson, key] of [["midi-setup", "pad-8"], ["i05", "b1"], ["i06", "seq"]]) {
  assert.equal(canUseControl(lesson, key), false);
  assert.equal(canUseControl(lesson, `shift+${key}`), true);
}
assert.equal(canUseControl("rhythm-beat", "pad-2"), false);
assert.equal(canUseControl("rhythm-beat", "seq"), false);
assert.equal(canUseControl("rhythm-bpm", "k1"), false);
assert.equal(canUseControl("rhythm-bars", "encoder"), false);
assert.equal(canUseControl("tutorial-04", "pad-9"), true);
assert.equal(canUseControl("seq-loop", "seq-record"), true);
assert.equal(canUseControl("seq-loop", "k2"), false);
assert.deepEqual(barLengths, [1, 2, 4, 8, 16, 32, 64, 128]);
// 縮短小節數保留已錄音符，加長才補空白格。
{
  const twoBars = Array.from({ length: 16 }, (_, index) => index === 10 ? [2] : []);
  assert.equal(resizePattern(twoBars, 8), twoBars);
  assert.deepEqual(twoBars[10], [2]);
  const grown = resizePattern(twoBars, 32);
  assert.equal(grown.length, 32);
  assert.deepEqual(grown[10], [2]);
  assert.notEqual(grown[10], twoBars[10]);
  const fresh = resizePattern(undefined, 8);
  assert.equal(fresh.length, 8);
  assert.ok(fresh.every(hits => Array.isArray(hits) && hits.length === 0));
}
assert.equal(stepBars(1, 1), 2);
assert.equal(stepBars(64, 1), 128);
assert.equal(stepBars(128, 2), 128);
assert.equal(stepBars(2, -1), 1);
assert.equal(stepBars(1, -1), 1);
assert.equal(quantizedQuarterStep(3, 80), 0);
assert.equal(quantizedQuarterStep(3, 80, 2), 8);
assert.equal(quantizedQuarterStep(6, 80, 2), 0);
