import assert from "node:assert/strict";
import { integrationLessons, machineControls, practiceBlocks } from "../wwwroot/course-plan.js";
import { challengeSteps, createChallenge, getBar, judgeHit, lessons, sounds, weeks } from "../wwwroot/lessons.js";

const pads = [1, 2, 5];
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

const challenge = createChallenge({ beat: ["0", "2", ""], fill: ["0", "26", ""] });
const roundHits = [0, 2, 8, 10, 16, 18, 24, 26, 30];
function recordRound(round, misses) {
  const start = round * challengeSteps;
  for (const step of roundHits.slice(misses)) challenge.record(start + step, 1, true);
  challenge.record(start + 30, 1, true);
  return challenge.finish(start + challengeSteps);
}
assert.equal(challenge.finish(challengeSteps - 1), undefined);
assert.deepEqual(recordRound(0, 0), { accuracy: 90, streak: 1 });
assert.deepEqual(recordRound(1, 1), { accuracy: 80, streak: 0 });
for (let round = 2; round <= 6; round++) {
  assert.deepEqual(recordRound(round, 0), { accuracy: 90, streak: round - 1 });
}
assert.equal(challenge.finish(8 * challengeSteps), undefined);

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

// 機身示意圖只認得 machineControls 內的 id，避免步驟標到不存在的按鍵。
for (const lesson of integrationLessons) {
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
