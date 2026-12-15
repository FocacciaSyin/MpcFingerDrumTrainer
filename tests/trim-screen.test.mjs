import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TrimScreen, Waveform, trimParts } from "../wwwroot/trim-screen.js";
import { trimWaveforms } from "../wwwroot/trim-waveforms.js";

const ids = Object.keys(trimParts);
assert.equal(ids.length, 20);
const base = renderToStaticMarkup(React.createElement(TrimScreen));
for (const id of ids) assert.ok(base.includes(`data-part="${id}"`), id);
for (const text of ["Trim", "Tune", "Filter", "A01", "BoomBap-Kik-BTB MD", "Start", "End", "Loop"]) {
  assert.ok(base.includes(text), text);
}
assert.ok(!base.includes("<input") && !base.includes("<button"));

const customPath = "M1.5 4v20";
const replaced = renderToStaticMarkup(React.createElement(TrimScreen, {
  parts: { left: React.createElement(Waveform, { path: customPath }) },
}));
function segments(markup) {
  return Object.fromEntries(markup.split('<g data-part="').slice(1).map((segment) => {
    const id = segment.slice(0, segment.indexOf('"'));
    return [id, segment];
  }));
}
const original = segments(base);
const changed = segments(replaced);
assert.notEqual(changed.left, original.left);
assert.ok(changed.left.includes(customPath));
assert.ok(original.left.includes(trimWaveforms.left));
for (const id of ids.filter((id) => id !== "left")) {
  assert.equal(changed[id], original[id], id);
}
