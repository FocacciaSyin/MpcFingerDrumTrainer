import assert from "node:assert/strict";
import { getBar, lessons, sounds, weeks } from "../wwwroot/lessons.js";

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
