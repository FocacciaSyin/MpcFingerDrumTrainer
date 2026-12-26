import React from "react";
import { trimWaveforms } from "./trim-waveforms.js";

const h = React.createElement;
const r = (props, ...children) => h("rect", props, ...children);
const g = (props, ...children) => h("g", props, ...children);
const t = (props, text) => h("text", props, text);

const yellow = "#ffbb00";
const muted = "#45454d";
const icon = "#5e5e66";

export function Progress({ fraction = 51 / 320 }) {
  return g(null,
    r({ width: 320, height: 4, fill: "#2e2e33" }),
    r({ width: 320 * fraction, height: 4, fill: "#00ffa7" }));
}

export function Tab({ label, selected = false, width = 85, textWidth = 28, pages = [] }) {
  return g(null,
    selected && r({ width, height: 20, fill: "#fff" }),
    t({ x: width / 2, y: 13.5, textAnchor: "middle", textLength: textWidth, lengthAdjust: "spacingAndGlyphs", fill: selected ? "#000" : "#fff" }, label),
    ...pages.map(([x, w, height, fill]) => r({ key: x, x, y: 24, width: w, height, fill })));
}

export function SampleName({ pad = "A01", name = "BoomBap-Kik-BTB MD" }) {
  return g(null,
    t({ y: 13.5, fill: yellow, textLength: 22, lengthAdjust: "spacingAndGlyphs" }, pad),
    t({ x: 42, y: 13.5, fill: yellow, textLength: 141, lengthAdjust: "spacingAndGlyphs" }, name));
}

export function Pixels({ runs, fill = icon }) {
  return runs.map(([x, y, width, height], index) => r({ key: index, x, y, width, height, fill }));
}

export function Indicator({ runs }) {
  return g(null,
    r({ x: 1, y: 1, width: 22, height: 17, fill: "none", stroke: icon, strokeWidth: 2 }),
    h(Pixels, { runs }));
}

const tickXs = [18, 38, 56, 74, 93, 111, 129, 147, 165, 183, 201, 219, 238, 256, 274, 292, 308];
const tickWidths = [2, 2, 2, 2, 1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2];
export function Ruler({ bottom = false }) {
  return tickXs.map((x, index) => {
    const tall = index % 2 === 0;
    return r({
      key: x, x: x - 18,
      y: bottom ? 0 : tall ? 0 : 2,
      width: tickWidths[index],
      height: bottom ? (tall ? 3 : 2) : (tall ? 3 : 1),
      fill: index % 8 === 0 ? "#fff" : icon,
    });
  });
}

export function Waveform({ path = trimWaveforms.left }) {
  return g(null,
    r({ x: 0.5, y: 0.5, width: 291, height: 48, fill: "none", stroke: "#8d6700" }),
    h("path", { d: path, fill: "none", stroke: yellow, strokeWidth: 1 }));
}

export function Meter({ y = 55, height = 45 }) {
  return g(null,
    r({ width: 4, height: 100, fill: muted }),
    r({ y, width: 4, height, fill: "#fff" }));
}

export function Lock() {
  const runs = [[3, 0, 4, 2], [1, 2, 2, 3], [7, 2, 2, 3], [0, 5, 10, 2], [0, 7, 4, 4], [6, 7, 4, 4], [2, 11, 6, 2]];
  return h(Pixels, { runs, fill: "#fff" });
}

export function Arrow() {
  const runs = [[3, 0, 2, 1], [2, 1, 4, 1], [1, 2, 6, 1], [0, 3, 8, 1], [2, 4, 4, 2], [2, 7, 4, 1]];
  return h(Pixels, { runs, fill: "#fff" });
}

export function StartControl({ value = 0, active = true }) {
  return g(null,
    active && h("path", { d: "M1 12V1H97V12", stroke: "#fff", strokeWidth: 2, fill: "none" }),
    t({ x: 13, y: 19.5, textLength: 34, lengthAdjust: "spacingAndGlyphs" }, "Start"),
    r({ x: 11, y: 28, width: 74, height: 4, fill: muted }),
    r({ x: 11, y: 28, width: 4 + 70 * value, height: 4, fill: "#fff" }));
}

export function EndControl({ value = 1, active = false }) {
  return g(null,
    active && h("path", { d: "M-10 12V1H86V12", stroke: "#fff", strokeWidth: 2, fill: "none" }),
    t({ x: 2, y: 19.5, textLength: 20, lengthAdjust: "spacingAndGlyphs" }, "End"),
    r({ y: 28, width: 75, height: 4, fill: muted }),
    r({ y: 28, width: 4 + 71 * value, height: 4, fill: "#fff" }));
}

export function LoopControl({ active = false, value = 0 }) {
  return g(null,
    active && h("path", { d: "M-10 12V1H86V12", stroke: "#fff", strokeWidth: 2, fill: "none" }),
    t({ x: 2, y: 19.5, textLength: 27, lengthAdjust: "spacingAndGlyphs", fill: "#36b2ff" }, "Loop"),
    r({ y: 28, width: 74, height: 4, fill: muted }),
    r({ x: 70 * value, y: 28, width: 4, height: 4, fill: "#36b2ff" }));
}

// 每個具名區塊各自使用局部座標，替換內容不影響鄰近區塊。
export const trimParts = {
  progress: [4, 4, h(Progress)],
  trim: [13, 14, h(Tab, { label: "Trim", selected: true, width: 88, textWidth: 28, pages: [[26, 15, 3, "#fff"], [44, 7, 2, muted], [55, 6, 2, muted]] })],
  tune: [120, 14, h(Tab, { label: "Tune", width: 85, textWidth: 28, pages: [[34, 7, 2, muted], [45, 7, 2, muted]] })],
  filter: [227, 14, h(Tab, { label: "Filter", width: 85, textWidth: 42, pages: [[34, 7, 2, muted], [45, 7, 2, muted]] })],
  sample: [16, 55, h(SampleName)],
  note: [206, 55, h(Indicator, { runs: [[13, 1, 2, 7], [9, 8, 6, 6]] })],
  arrow: [234, 55, h(Indicator, { runs: [[9, 3, 2, 2], [7, 5, 4, 2], [5, 7, 14, 2], [7, 9, 4, 2], [9, 11, 2, 2]] })],
  frame: [262, 55, h(Indicator, { runs: [[4, 2, 16, 2], [4, 4, 2, 4], [18, 4, 2, 4], [4, 8, 2, 2], [14, 8, 2, 2], [18, 8, 2, 2], [4, 10, 2, 2], [12, 10, 2, 2], [18, 10, 2, 2], [4, 12, 4, 2], [10, 12, 10, 2]] })],
  levels: [290, 55, h(Indicator, { runs: [[7, 2, 2, 1], [5, 3, 4, 2], [7, 5, 2, 9], [13, 2, 5, 2], [12, 4, 2, 4], [14, 7, 3, 1], [12, 8, 7, 1], [12, 9, 2, 3], [17, 9, 2, 3], [12, 12, 7, 1], [14, 13, 3, 1]] })],
  upperRuler: [18, 82, h(Ruler)],
  left: [18, 93, h(Waveform, { path: trimWaveforms.left })],
  right: [18, 144, h(Waveform, { path: trimWaveforms.right })],
  leftMeter: [9, 93, h(Meter, { y: 55, height: 45 })],
  rightMeter: [315, 93, h(Meter, { y: 48, height: 4 })],
  lowerRuler: [18, 200, h(Ruler, { bottom: true })],
  start: [8, 206, h(StartControl)],
  end: [125, 206, h(EndControl)],
  loop: [232, 206, h(LoopControl)],
  lock: [295, 213, h(Lock)],
  shift: [313, 234, h(Arrow)],
};

export function TrimScreen({ parts = {}, className }) {
  return h("svg", {
    className, viewBox: "0 0 328 248", role: "img", "aria-label": "MPC Sample Trim",
    fill: "#fff", fontFamily: "'DejaVu Sans Mono', Consolas, monospace", fontSize: 13,
  },
  r({ width: 328, height: 248, rx: 6, fill: "#221f20" }),
  r({ x: 4, y: 4, width: 320, height: 240, rx: 2, fill: "#000" }),
  ...Object.entries(trimParts).map(([id, [x, y, original]]) => g({
    key: id, "data-part": id, transform: `translate(${x} ${y})`,
  }, Object.hasOwn(parts, id) ? parts[id] : original)));
}
