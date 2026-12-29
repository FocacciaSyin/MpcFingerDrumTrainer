import wasmUrl from "./practice-effects.wasm?url";

// 瀏覽器只轉交跟打時鐘與手別，像素、動作和液滴相位由 Blood 計算。
export const effects = { current: null };

export function attachEffects(theme) {
  const machine = document.querySelector(".practice-machine");
  const area = document.getElementById("practice-pad-area");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  let frame, api, previous = -Infinity, duration = 180, interval = 32;
  const started = performance.now();
  const hits = { leftIndex: -Infinity, leftMiddle: -Infinity, rightIndex: -Infinity, rightMiddle: -Infinity };
  const poses = {};
  const pulses = Array.from({ length: 3 }, () => ({ time: -1000, peak: 0 }));
  const layers = ["liquid", "stain", "left", "right", "top", "bottom", "west", "east"].map((name, i) => {
    const canvas = document.createElement("canvas");
    canvas.className = `blood-fx fx-${name}`;
    canvas.setAttribute("aria-hidden", "true");
    canvas.width = i < 2 ? 208 : i < 4 ? 160 : i < 6 ? 512 : 10;
    canvas.height = i < 2 ? 112 : i < 4 ? 160 : i < 6 ? 10 : 512;
    (i === 2 || i === 3 ? area : machine).append(canvas);
    return canvas.getContext("2d");
  });
  function pixels(layer, pointer, count) {
    const ctx = layers[layer];
    const data = new Uint8ClampedArray(api.memory.buffer, Number(pointer), Number(count));
    ctx.putImageData(new ImageData(data, ctx.canvas.width), 0, 0);
  }
  function draw(now) {
    if (now - previous >= interval || reduced.matches) {
      const begin = performance.now();
      previous = now;
      const ms = reduced.matches ? 0 : now - started;
      api.draw(0, api.phase(ms), 0);
      const age = pulses.map(p => Math.max(0, now - p.time));
      const strength = pulses.map((p, i) => {
        const value = reduced.matches ? 0 : api.energy(i, age[i], p.peak);
        if (p.pad) {
          if (value) p.pad.style.setProperty("--impact", value);
          else {
            p.pad.style.removeProperty("--impact");
            p.pad = null;
          }
        }
        return value;
      });
      api.edges(ms, strength[0], age[0], strength[1], age[1], strength[2]);
      for (const side of ["left", "right"]) {
        const index = side + "Index", middle = side + "Middle";
        const a = reduced.matches ? 0 : api.strike(now - hits[index], duration);
        const b = reduced.matches ? 0 : api.strike(now - hits[middle], duration);
        if (a !== poses[index] || b !== poses[middle]) api.draw(side === "left" ? 2 : 3, a, b);
        poses[index] = a;
        poses[middle] = b;
      }
      const cost = performance.now() - begin;
      if (cost > 8) interval = 64;
      else if (cost < 4) interval = 32;
    }
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function restart() {
    cancelAnimationFrame(frame);
    draw(performance.now());
  }
  function dispose() {
    effects.current = null;
    controller.abort();
    cancelAnimationFrame(frame);
    pulses.forEach(p => p.pad?.style.removeProperty("--impact"));
    layers.forEach(ctx => ctx.canvas.remove());
  }
  const { signal } = controller;
  fetch(wasmUrl, { signal }).then(response => response.arrayBuffer())
    .then(bytes => WebAssembly.instantiate(bytes, { env: { pixels } }))
    .then(({ instance }) => {
      if (signal.aborted) return;
      api = instance.exports;
      effects.current = {
        cue(finger, stepMs) {
          duration = stepMs;
          hits[finger] = performance.now();
        },
        hit(lane, finger, velocity, number) {
          if (reduced.matches) return;
          const now = performance.now();
          hits[finger] = now;
          const p = pulses[lane];
          if (!p) return;
          p.peak = api.impulse(api.energy(lane, now - p.time, p.peak), velocity);
          p.time = now;
          p.pad?.style.removeProperty("--impact");
          p.pad = area.querySelector(`[data-pad="${number}"]`);
          cancelAnimationFrame(frame);
          previous = -Infinity;
          frame = requestAnimationFrame(draw);
        },
      };
      if (theme === "vintage") api.draw(1, 0, 0);
      reduced.addEventListener("change", restart, { signal });
      restart();
    }).catch(error => {
      if (signal.aborted) return;
      dispose();
      console.warn("Blood 特效載入失敗", error);
    });
  return dispose;
}
