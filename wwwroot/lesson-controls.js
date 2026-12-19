// 逐課按鍵權限對照表：面板與單元測試共用，不從步驟亮框推導。
export const padIds = Array.from({ length: 16 }, (_, index) => `pad-${index + 1}`);

const pads = padIds;
const transport = ["play", "stop"];
const sample = ["sample"];
const copy = pads.map(id => `shift+erase+${id}`);
const unique = (...lists) => [...new Set(lists.flat())];

export const lessonControls = {
  // 第一次
  "mpc-controls": ["main-volume", "fader", "encoder", ...transport, "pad-1", "pad-2"],
  "mpc-sound": unique(sample, "main-volume", "fader", pads),
  "mpc-beat": unique(sample, pads),
  // USB MIDI 設定
  "midi-setup": ["shift+pad-8", "encoder"],
  // 跟著官方入門
  "tutorial-01": unique(sample, "main-volume", "fader", transport, pads),
  "tutorial-02": ["pad-2", "sample-select", "encoder", "minus", "plus", "b1", "b2", "b3", ...transport],
  "tutorial-03": ["seq", "pad-1", "pad-2", "pad-3", "pad-4", ...transport],
  "tutorial-04": ["seq", "pad-9", "seq-record", ...transport, "pad-1", "pad-2"],
  // 節奏基礎
  "rhythm-beat": unique(sample, "pad-1", transport),
  "rhythm-bpm": ["seq", "b1", "encoder", ...transport],
  "rhythm-bars": ["seq", "k1", ...transport],
  // SEQ 基礎
  "seq-events": ["sample", "seq", "pad-1", ...transport],
  "seq-loop": unique(sample, "seq", "k1", "seq-record", transport, pads),
  "seq-fill": unique(["seq"], copy, ["seq-record"], transport, pads),
  // 實機演練
  i01: unique(transport, sample, ["pad-bank"], pads),
  i02: unique(["shift+pad-16", "encoder"], pads),
  i03: unique(["seq", "k1", "b1+encoder", "shift+pad-4"], copy, ["seq-record"], transport, pads),
  // 切片與成歌
  i05: unique(["sample", "sample-select", "encoder", "b2", "chop", "k3", "shift+b1", "seq", "k1", "seq-record"], transport, pads),
  overdub: unique(copy, ["seq-record"], transport, pads),
  i06: unique(copy, ["shift+seq", "encoder", "minus", "plus", "shift+pad-12"], pads, ["b1", "b2", "b3"], transport),
};

// 已完成畫面依據並接上互動的課程；其餘課程只呈現對照圖。
export const interactiveLessons = new Set([
  "mpc-controls", "mpc-sound", "mpc-beat",
  "tutorial-01", "tutorial-02", "tutorial-03", "tutorial-04",
  "rhythm-beat", "rhythm-bpm", "rhythm-bars",
  "seq-events", "seq-loop",
]);

export function controlsForLesson(lessonId) {
  return Object.hasOwn(lessonControls, lessonId) ? lessonControls[lessonId] : null;
}

export function lessonHasPanel(lessonId) {
  return interactiveLessons.has(lessonId);
}

export function canUseControl(lessonId, controlId) {
  const controls = controlsForLesson(lessonId);
  return controls ? controls.includes(controlId) : false;
}
