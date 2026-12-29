import { lofiSounds, sixteenths } from "../lessons.js";
import { practiceKits, soundLibrary } from "../audio/sound-library.js";

export function lofiLessons(files) {
  const ids = new Set();
  return Object.keys(files).sort().map(path => {
    const lesson = files[path];
    const { id, defaultPads, fingers, bars, bpm, kit } = lesson;
    const check = (ok, field) => {
      if (!ok) throw new Error(`${path}：請檢查 ${field}`);
    };
    check(typeof id === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && !ids.has(id), "id");
    ids.add(id);
    for (const key of ["title", "tip"]) {
      const pair = lesson[key];
      check(Array.isArray(pair) && pair.length === 2 && pair.every(s => typeof s === "string" && s.trim()), key);
    }
    check(Number.isInteger(bpm) && bpm >= 40 && bpm <= 140, "bpm");
    const voices = typeof kit === "string" ? practiceKits[kit] : kit;
    check(Array.isArray(defaultPads) && [3, 4, 5].includes(defaultPads.length) && new Set(defaultPads).size === defaultPads.length &&
      defaultPads.every(n => Number.isInteger(n) && n >= 1 && n <= 16), "defaultPads");
    const sounds = lofiSounds.slice(0, defaultPads.length);
    check(sounds.every(sound => Object.hasOwn(soundLibrary, voices?.[sound.id])), "kit");
    check(Array.isArray(fingers) && fingers.length === sounds.length &&
      fingers.every(f => ["leftIndex", "leftMiddle", "rightIndex", "rightMiddle"].includes(f)), "fingers");
    check(Array.isArray(bars) && bars.length && bars.flat(2).length, "bars");
    for (const [i, bar] of bars.entries()) {
      check(Array.isArray(bar) && bar.length === sounds.length && bar.every(row => Array.isArray(row) &&
        row.every((step, j) => Number.isInteger(step) && step >= 0 && step < 16 && (!j || step > row[j - 1]))),
      `第 ${i + 1} 小節`);
    }
    return { ...lesson, voices, sounds, counts: sixteenths };
  });
}

export function lofiProgress(saved) {
  if (saved.byId && typeof saved.byId === "object" && !Array.isArray(saved.byId)) return saved;
  // 舊版只有 Ghost Jam，不能把舊索引 0 的進度交給新插入的第一課。
  const oldLayout = !saved.layoutVersion && JSON.stringify(saved.pads) === "[1,2,7,5,6]";
  return {
    lesson: saved.lesson === 0 || saved.pads || saved.challengeRounds || saved.completed ? "ghost-jam" : null,
    byId: {
      "ghost-jam": {
        pads: oldLayout ? undefined : saved.pads,
        completed: Array.isArray(saved.completed) && saved.completed.includes(0),
        rounds: saved.challengeRounds?.[0],
      },
    },
  };
}
