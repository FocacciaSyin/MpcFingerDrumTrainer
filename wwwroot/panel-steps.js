// 一列就是一步；hold 與 control 同時亮，下一列才是下一個動作。
const verbs = {
  tap: ["敲", "Tap"],
  turn: ["轉動", "Turn"],
  press: ["按下", "Press"],
};

function controlLabel(id) {
  return id === "pads" ? "Pad" : id.replaceAll("-", " ").toUpperCase();
}

export function panelStep({ action, control, hold = [], cue = ["", ""] }) {
  const [zh, en] = verbs[action];
  const held = Array.isArray(hold) ? hold : [hold];
  const heldLabel = held.map(controlLabel).join(" + ");
  const label = controlLabel(control);
  return {
    targets: [...held, control],
    press: `${held.length ? `按住 ${heldLabel}，再` : ""}${zh} ${label}${cue[0]}`,
    pressEn: `${held.length ? `Hold ${heldLabel} and ${en.toLowerCase()}` : en} ${label}${cue[1]}`,
  };
}

export const openProjectMenu = panelStep({ hold: "shift", action: "tap", control: "pad-16" });
export const copySequence = panelStep({
  hold: ["shift", "erase"], action: "tap", control: "pads",
  cue: ["（空白目的段落），再放開兩鍵", " (empty destination), then release both buttons"],
});
