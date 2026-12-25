import assert from "node:assert/strict";
import test from "node:test";
import { firstStepsLessons, integrationLessons, midiSetupLesson, rhythmLessons, seqBasicsLessons, songPracticeLessons, tutorialLessons } from "../wwwroot/course-plan.js";
import { lessonHasPanel } from "../wwwroot/lesson-controls.js";
import { deriveStepHints } from "../wwwroot/step-hints.js";

test("USB MIDI 設定區分組合鍵、轉動與按下 ENCODER，且標記留意螢幕", () => {
  const first = deriveStepHints({ lessonId: "midi-setup", step: midiSetupLesson.steps[0], hasPanel: false });
  assert.equal(first.gesture, "combo");
  assert.equal(first.watchScreen, true);
  assert.equal(first.hardwareOnly, false);

  const turn = deriveStepHints({ lessonId: "midi-setup", step: midiSetupLesson.steps[1], hasPanel: false });
  assert.equal(turn.gesture, "turn");
  assert.equal(turn.watchScreen, true);

  const press = deriveStepHints({ lessonId: "midi-setup", step: midiSetupLesson.steps[2], hasPanel: false });
  assert.equal(press.gesture, "press");
  assert.equal(press.watchScreen, true);
});

test("官方 01 背面 POWER 不啟用看螢幕，官方 02 換音色啟用看螢幕", () => {
  const power = deriveStepHints({ lessonId: "tutorial-01", step: tutorialLessons[0].steps[0], hasPanel: true });
  assert.equal(power.isRear, true);
  assert.equal(power.watchScreen, false);
  assert.equal(power.gesture, "tap");

  const vol = deriveStepHints({ lessonId: "tutorial-01", step: tutorialLessons[0].steps[1], hasPanel: true });
  assert.equal(vol.gesture, "turn");
  assert.equal(vol.watchScreen, false);

  const browse = deriveStepHints({ lessonId: "tutorial-02", step: tutorialLessons[1].steps[2], hasPanel: true });
  assert.equal(browse.gesture, "turn");
  assert.equal(browse.watchScreen, true);
});

test("實機對照課標記 hardwareOnly，互動課不標記", () => {
  const i05 = deriveStepHints({ lessonId: "i05", step: songPracticeLessons[0].steps[0], hasPanel: lessonHasPanel("i05") });
  assert.equal(i05.hardwareOnly, true);

  const beat = deriveStepHints({ lessonId: "rhythm-beat", step: rhythmLessons[0].steps[0], hasPanel: lessonHasPanel("rhythm-beat") });
  assert.equal(beat.hardwareOnly, false);
  assert.equal(beat.gesture, "tap");
});

test("全部 20 堂課每個步驟皆能推導出有效手勢類型", () => {
  const valid = new Set(["tap", "turn", "press", "combo", "fader", "pads"]);
  const all = [
    ...firstStepsLessons, midiSetupLesson, ...tutorialLessons, ...rhythmLessons,
    ...seqBasicsLessons, ...integrationLessons, ...songPracticeLessons,
  ];
  for (const lesson of all) {
    for (const step of lesson.steps) {
      const hints = deriveStepHints({ lessonId: lesson.id, step, hasPanel: lessonHasPanel(lesson.id) });
      assert.ok(valid.has(hints.gesture), `${lesson.id}: unexpected gesture ${hints.gesture}`);
    }
  }
});
