// 依步驟目標與操作敘述推導手勢標籤、是否需同時關注螢幕，以及是否為實機對照步驟。

const screenLessons = new Set([
  "midi-setup",
  "tutorial-02",
  "tutorial-03",
  "tutorial-04",
  "rhythm-bpm",
  "rhythm-bars",
  "seq-events",
  "seq-loop",
]);

const holdKeys = new Set(["shift", "b1", "erase"]);
const turnControls = new Set(["main-volume", "k1", "k2", "k3", "encoder"]);

export function deriveStepHints({ lessonId, step, hasPanel }) {
  const targets = step?.targets ?? [];
  const press = step?.press ?? "";
  const pressEn = step?.pressEn ?? "";
  const isRear = targets.includes("power");

  let gesture = "tap";
  if (targets.length > 1 && targets.some((id) => holdKeys.has(id))) {
    gesture = "combo";
  } else if (/^Turn /i.test(pressEn) || (targets.some((id) => turnControls.has(id)) && /轉|調高|調低|選\s*\d/.test(press))) {
    gesture = "turn";
  } else if (targets.length === 1 && targets[0] === "encoder") {
    gesture = "press";
  } else if (targets.includes("fader")) {
    gesture = "fader";
  } else if (targets.includes("pads") || targets.filter((id) => id.startsWith("pad-")).length > 1) {
    gesture = "pads";
  }

  const watchScreen = !isRear && screenLessons.has(lessonId);
  const hardwareOnly = !hasPanel && lessonId !== "midi-setup";

  return { gesture, watchScreen, hardwareOnly, isRear };
}
