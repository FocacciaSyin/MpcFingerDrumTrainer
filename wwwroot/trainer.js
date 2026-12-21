import { challengeAccuracy, challengeTarget, createChallenge, sounds, padNumbers, lessons, getBar, judgeHit, lessonTargets } from "./lessons.js";
import { ppqn, toMs, scheduleAudio } from "./rhythm.js";
import { mountStudio } from "./studio.jsx";
import { BarFeedback, barsPerPage } from "./practice-bar-feedback.js";
import { flashPad, setupMidi } from "./midi.js";
import { mountPractice } from "./practice.jsx";
import { lessonScore } from "./beat-score.js";
import { setupDiagnostics } from "./diagnostics.js";
import { loadSoundBank } from "./audio/sound-bank.js";
import { metronomeKit, practiceKits } from "./audio/sound-library.js";
import { onLanguageChange, setCopy, t } from "./i18n.js";

const view = mountPractice();
const byId = (id) => document.getElementById(id);
const diagnostics = setupDiagnostics(byId("pads"), byId("export-diagnostics"), byId("diagnostics-storage-note"));
const storageKey = "mpc-finger-drums-v1";
const storageError = byId("storage-error");
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(storageKey)) ?? {};
} catch {
  setCopy(storageError, "storageRead");
}

let current = Number.isInteger(saved.lesson) && lessons[saved.lesson] ? saved.lesson : 0;
let selectedBar = 0;
let rangeStart = 0;
let rangeEnd = 3;
let gridLesson = null;
let gridBar = -1;
const rangeDraft = { start: 0, end: 3 };
const completed = new Set(Array.isArray(saved.completed) ? saved.completed : []);
const challengeRounds = lessons.map((_, index) => {
  const rounds = saved.challengeRounds?.[index];
  if (completed.has(index) || !Number.isInteger(rounds) || rounds <= 0) return 0;
  if (rounds < challengeTarget) return rounds;
  completed.add(index);
  return 0;
});
const mobilePads = [1, 2, 7];
const smallTouchScreen = navigator.maxTouchPoints > 0 && matchMedia("(max-width: 960px)").matches;
let padMap = smallTouchScreen ? [...mobilePads] : [1, 2, 5];
if (Array.isArray(saved.pads) && saved.pads.length === sounds.length &&
    new Set(saved.pads).size === sounds.length && saved.pads.every((number) => padNumbers.includes(number))) {
  padMap = saved.pads;
}

const stepStrip = byId("steps");
const tempo = byId("tempo");
const play = byId("play");
const stop = byId("stop");
const hitFeedback = byId("hit-feedback");
const previousLesson = byId("previous-lesson");
const nextLesson = byId("next-lesson");
const courseDialog = byId("practice-course-dialog");
const challengeNext = byId("challenge-next");
const challengeResult = byId("challenge-result");
const challengeProgress = byId("challenge-progress");
const challengeCount = byId("challenge-count");
const lessonDisplay = byId("lesson-display");
const volume = byId("volume");
const metronome = byId("click");
const debugFlags = import.meta.env.DEV
  ? (new URLSearchParams(location.search).get("debug") ?? "").split(",")
  : [];
const pauseStepDisplay = debugFlags.includes("static-steps");
if (debugFlags.length) setCopy(byId("playhead"), "diagnosticsMode", { flags: debugFlags.join(", ") });
let audio;
let master;
const soundBanks = new Map();
let run;
let pendingStart;
let runId = 0;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      lesson: current, completed: [...completed], pads: padMap, challengeRounds,
    }));
    setCopy(storageError, "empty");
  } catch {
    setCopy(storageError, "storageWrite");
  }
}

function renderChallenge() {
  const passed = completed.has(current);
  const reached = passed ? challengeTarget : challengeRounds[current];
  const label = passed ? "challengeComplete" : "challengeRounds";
  const counts = { reached, target: challengeTarget };
  for (const lights of [challengeProgress, byId("practice-challenge-lights")]) {
    if (!lights) continue;
    for (const [index, light] of [...lights.children].entries()) {
      light.classList.toggle("on", index < reached);
    }
    setCopy(lights, label, counts, "copyLabel");
  }
  setCopy(challengeCount, label, counts);
  setCopy(byId("practice-challenge-summary"), label, counts);
}

function renderProgress(accuracy) {
  const total = lessons.filter((_, index) => completed.has(index)).length;
  const passed = completed.has(current);
  byId("progress").value = total;
  const tally = { total, count: lessons.length };
  setCopy(byId("progress-label"), "lessonTally", tally);
  byId("complete").checked = passed;
  renderChallenge();
  const summary = passed ? (total === lessons.length ? "allPassed" : "challengePassed") : "empty";
  if (accuracy === undefined) setCopy(challengeResult, summary, tally);
  else setCopy(challengeResult, "challengeWithAccuracy", () => ({
    summary: t(summary, tally), accuracy: t("finalAccuracy", { accuracy }),
  }));
  const next = lessons[current + 1];
  challengeNext.hidden = !passed || total === lessons.length || !next;
  if (next) {
    const values = () => ({ title: t(next.title) });
    // 專注模式顯示短標籤，完整課名留在無障礙名稱。
    setCopy(challengeNext.querySelector(".next-full"), "challengeNext", values);
    setCopy(challengeNext.querySelector(".next-short"), "challengeNextShort");
    setCopy(challengeNext, "challengeNext", values, "copyLabel");
  }
  for (const [index, button] of [...byId("weeks").querySelectorAll("button")].entries()) {
    button.setAttribute("aria-current", String(index === current));
    setCopy(button.lastElementChild, completed.has(index) ? "complete" : "empty");
  }
}

function renderPads() {
  view.renderPads(padMap, (soundIndex, pad, timeStamp) => {
    const number = Number(pad.dataset.pad);
    diagnostics.record("screen-hit", { pad: number, inputMs: timeStamp, runId: run?.id });
    flashPad(pad);
    diagnostics.record("pad-flash", { source: "screen", pad: number, inputMs: timeStamp });
    showHitFeedback(number, timeStamp, "screen");
    withAudio(lessons[current], (kit, bank) =>
      playSound(bank, kit[sounds[soundIndex].id], audio.currentTime, master, "preview"));
  });
}

const BAR_COUNTS = ["1", "e", "&", "a", "2", "e", "&", "a", "3", "e", "&", "a", "4", "e", "&", "a"];
const STEP_NAMES = ["1", "1&", "2", "2&", "3", "3&", "4", "4&"];
const GRID_LANES = [
  { id: "hat", index: 2, label: "HI-HAT" },
  { id: "snare", index: 1, label: "SNARE" },
  { id: "kick", index: 0, label: "KICK" },
];
const padTwo = (number) => String(number).padStart(2, "0");

function barTagLabel(lesson, index) {
  if (index === 0) return t("practiceBarTagMain");
  if (JSON.stringify(getBar(lesson, index)) === JSON.stringify(getBar(lesson, 0))) return t("practiceBarTagSame");
  return lesson.fill && index === 3 ? t("practiceBarTagFill") : t("practiceBarTagVariation");
}
function rangeText(start = rangeStart, end = rangeEnd) {
  if (start === end) return t("practiceRangeSingle", { bar: start + 1 });
  return `${t("practiceRange")} ${start + 1}–${end + 1}`;
}
function barHintText(lesson, index) {
  const prefix = rangeStart === rangeEnd
    ? t("practiceBarSinglePrefix", { bar: index + 1 })
    : (rangeStart !== 0 || rangeEnd !== 3 ? t("practiceBarRangePrefix", { start: rangeStart + 1, end: rangeEnd + 1 }) : "");
  const hasFill = Boolean(lesson.fill) && JSON.stringify(lesson.fill) !== JSON.stringify(lesson.beat);
  const base = !hasFill ? t("practiceBarHintSame")
    : index === 3 ? t("practiceBarHintFillBar4") : t("practiceBarHintFillOther");
  return prefix + base;
}
function padBeatLabel(lesson, barIndex, padNumber, compact = false) {
  const soundIndex = padMap.indexOf(padNumber);
  let soundId;
  if (soundIndex >= 0) soundId = sounds[soundIndex].id;
  const lane = GRID_LANES.find((item) => item.id === soundId);
  if (!lane) return "";
  const positions = [...getBar(lesson, barIndex)[lane.index]].map(Number);
  if (!positions.length) return "";
  if (positions.length === 8) return "1&～4&";
  if (compact && positions.length >= 5) return `${STEP_NAMES[positions[0]]}～${STEP_NAMES[positions[positions.length - 1]]}`;
  return positions.map((pos) => STEP_NAMES[pos]).join("・");
}

function renderStepGrid(lesson, barIndex) {
  const grid = byId("practice-grid");
  if (!grid) return;
  const bar = getBar(lesson, barIndex);
  const header = `<span class="lane-label" aria-hidden="true"></span>` +
    BAR_COUNTS.map((label, col) =>
      `<span class="col-label${col % 4 === 0 ? " beat" : ""}" data-step="${col}">${label}</span>`).join("");
  const rows = GRID_LANES.map(({ id, index, label }) => {
    const pad = padMap[index];
    const cells = BAR_COUNTS.map((_, col) => {
      const hit = col % 2 === 0 && bar[index].includes(String(col / 2));
      return `<span class="grid-step${hit ? " hit" : ""}" data-sound="${id}" data-step="${col}" data-pad="${pad}"></span>`;
    }).join("");
    return `<button type="button" class="lane-label" data-pad-label="${pad}" aria-label="PAD ${pad} ${label}">
      <span class="padno">PAD ${padTwo(pad)}</span><span class="snd">${label}</span></button>${cells}`;
  }).join("");
  grid.innerHTML = header + rows;
  setCopy(grid, "practiceGridLabel", undefined, "copyLabel");
  gridLesson = lesson;
  gridBar = barIndex;
}

function markStepGrid(step, barIndex) {
  const grid = byId("practice-grid");
  if (!grid) return;
  // 課程拍點以八分音符（8 步）記錄，鼓譜每步畫成兩格十六分音符；游標要亮整對。
  for (const cell of grid.querySelectorAll(".grid-step, .col-label")) {
    cell.classList.toggle("now", step >= 0 && Math.floor(Number(cell.dataset.step) / 2) === step);
  }
}

function updateNowCard(lesson, barIndex, step) {
  const bar = getBar(lesson, barIndex);
  const hits = GRID_LANES.filter(({ index }) => step >= 0 && bar[index].includes(String(step)));
  const target = byId("practice-now-target");
  const beat = byId("practice-now-beat");
  if (target) {
    target.textContent = hits.length
      ? hits.map(({ label, index }) => `${label} ${padTwo(padMap[index])}`).join("＋")
      : t("practiceRest");
  }
  if (beat) beat.textContent = t("practiceBeatLabel", { beat: Math.floor(Math.max(step, 0) / 2) + 1 });
}

function updatePadSummary(lesson, barIndex) {
  const list = byId("practice-pad-summary");
  if (!list) return;
  list.innerHTML = GRID_LANES.map(({ id, index, label }) => {
    const pad = padMap[index];
    const where = padBeatLabel(lesson, barIndex, pad);
    return where
      ? `<div class="padrow" data-sound="${id}"><span class="dot"></span><b>PAD ${padTwo(pad)}</b><span class="snd">${label}</span><span class="where">${where} 拍</span></div>`
      : "";
  }).join("");
}

function renderPracticeBarArea(lesson, activeBar) {
  const tabs = byId("practice-bar-tabs");
  if (!tabs) return;
  tabs.innerHTML = [0, 1, 2, 3].map((index) =>
    `<button type="button" role="tab" data-bar="${index}" aria-selected="${index === activeBar}" data-outside="${index < rangeStart || index > rangeEnd}">` +
    `<span class="bar-name">${t("practiceBarLabel", { bar: index + 1 })}</span>` +
    `<span class="bar-tag">${barTagLabel(lesson, index)}</span></button>`).join("");
  tabs.setAttribute("aria-label", t("practiceBars"));
  byId("practice-barhint").textContent = barHintText(lesson, activeBar);
  const rangeButton = byId("practice-range-open");
  rangeButton.textContent = rangeText();
  rangeButton.dataset.limited = String(rangeStart !== 0 || rangeEnd !== 3);
}

function renderRangeDialog() {
  const list = byId("practice-range-list");
  if (!list) return;
  const bar = selectedBar;
  const options = [
    { start: bar, end: bar, label: t("practiceRangeSingle", { bar: bar + 1 }) },
    { start: 0, end: 1, label: t("practiceRange1to2") },
    { start: 0, end: 2, label: t("practiceRange1to3") },
    { start: 0, end: 3, label: t("practiceRange1to4") },
  ];
  list.innerHTML = options.map(({ start, end, label }) => {
    const active = start === rangeStart && end === rangeEnd;
    return `<button type="button" data-start="${start}" data-end="${end}" ${active ? 'aria-current="true"' : ""}>` +
      `<span>${label}</span><span>${active ? "✓" : ""}</span></button>`;
  }).join("");
  byId("range-start-value").textContent = String(rangeDraft.start + 1);
  byId("range-end-value").textContent = String(rangeDraft.end + 1);
  byId("range-summary").textContent = rangeDraft.start === rangeDraft.end
    ? t("practiceRangeSummarySingle", { bar: rangeDraft.start + 1 })
    : t("practiceRangeSummary", { start: rangeDraft.start + 1, end: rangeDraft.end + 1 });
}

function renderPracticeUI() {
  const lesson = lessons[current];
  renderPracticeBarArea(lesson, selectedBar);
  renderStepGrid(lesson, selectedBar);
  markStepGrid(-1);
  updateNowCard(lesson, selectedBar, 0);
  updatePadSummary(lesson, selectedBar);
  const tip = byId("practice-tip-summary");
  if (tip) tip.textContent = t(lesson.tip);
  renderRangeDialog();
}

function applyRange(start, end) {
  if (run) stopRun();
  rangeStart = start;
  rangeEnd = end;
  selectedBar = Math.min(Math.max(selectedBar, rangeStart), rangeEnd);
  renderPracticeUI();
}

function mapRunStep(state, position) {
  if (position < 8) return { countIn: true, barIndex: 0, actualBar: state.rangeStart, actualStep: position };
  const cycle = (position - 8) % (state.rangeBars * 8);
  const actualBar = state.rangeStart + Math.floor(cycle / 8);
  return {
    countIn: false,
    barIndex: Math.floor((position - 8) / 8),
    actualBar,
    actualStep: cycle % 8,
  };
}

function selectLesson(index) {
  stopRun();
  current = index;
  selectedBar = 0;
  rangeStart = 0;
  rangeEnd = 3;
  gridLesson = null;
  gridBar = -1;
  const lesson = lessons[index];
  setCopy(byId("audio-error"), "empty");
  previousLesson.disabled = index === 0;
  nextLesson.disabled = index === lessons.length - 1;
  byId("weeks").children[Math.floor(index / 3)].open = true;
  setCopy(byId("lesson-number"), "lessonNumber", { number: String(index + 1).padStart(2, "0") });
  setCopy(byId("lesson-title"), lesson.title);
  setCopy(hitFeedback, "hitWaiting");
  setCopy(hitFeedback, "hitFeedback", undefined, "copyLabel");
  setCopy(byId("instruction"), lesson.tip);
  setCopy(byId("practice-guide-tip"), lesson.tip);
  byId("practice-guide-fill").hidden = !lesson.fill;
  tempo.value = lesson.bpm;
  view.renderNotation(lesson);
  renderScore(-1);
  renderPracticeUI();
  renderProgress();
}

byId("weeks").querySelectorAll("button").forEach((button, index) => {
  button.addEventListener("click", () => {
    switchLesson(index);
    if (courseDialog.open) courseDialog.close();
  });
});

function switchLesson(index) {
  if (index === current || !lessons[index]) return;
  selectLesson(index);
  save();
}

previousLesson.addEventListener("click", () => switchLesson(current - 1));
nextLesson.addEventListener("click", () => switchLesson(current + 1));
challengeNext.addEventListener("click", () => {
  switchLesson(current + 1);
  courseDialog.close();
  lessonDisplay.focus({ preventScroll: true });
});

let swipeStart;
lessonDisplay.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") swipeStart = event.isPrimary && !event.target.closest("button") ? event : undefined;
});
lessonDisplay.addEventListener("pointercancel", () => { swipeStart = undefined; });
lessonDisplay.addEventListener("pointerup", (event) => {
  if (swipeStart?.pointerId !== event.pointerId) return;
  const distanceX = event.clientX - swipeStart.clientX;
  const distanceY = event.clientY - swipeStart.clientY;
  swipeStart = undefined;
  if (Math.abs(distanceX) >= 45 && Math.abs(distanceX) > Math.abs(distanceY) * 1.4) {
    switchLesson(current + (distanceX < 0 ? 1 : -1));
  }
});

const selects = [...byId("mapping-fields").querySelectorAll("select")];
const applyMobilePads = byId("apply-mobile-pads");

function syncPadMapping() {
  selects.forEach((select, index) => { select.value = padMap[index]; });
  setCopy(applyMobilePads, mobilePads.every((pad, index) => padMap[index] === pad)
    ? "mobilePadsApplied" : "applyMobilePads");
}

function updatePadMapping() {
  syncPadMapping();
  renderPads();
  gridLesson = null;
  gridBar = -1;
  renderPracticeUI();
  renderScore(run ? run.visibleStep : -1);
  if (run) {
    showPadCues(run, run.cuePosition);
    run.feedback.render(run.visibleStep, padMap);
  }
  save();
}

syncPadMapping();
selects.forEach((select, index) => {
  select.addEventListener("change", () => {
    const newPad = Number(select.value);
    const other = padMap.indexOf(newPad);
    if (other !== -1 && other !== index) {
      padMap[other] = padMap[index];
    }
    padMap[index] = newPad;
    updatePadMapping();
  });
});
applyMobilePads.addEventListener("click", () => {
  padMap = [...mobilePads];
  updatePadMapping();
});

function setTempo(value) {
  tempo.value = Math.min(140, Math.max(40, Math.round(value || lessons[current].bpm)));
}

tempo.addEventListener("change", () => setTempo(tempo.valueAsNumber));
byId("slower").addEventListener("click", () => setTempo(tempo.valueAsNumber - 5));
byId("faster").addEventListener("click", () => setTempo(tempo.valueAsNumber + 5));
volume.addEventListener("input", () => {
  if (master) master.gain.value = volume.valueAsNumber / 100;
});
metronome.addEventListener("change", () => {
  if (run) run.clickOutput.gain.value = Number(metronome.checked);
  diagnostics.record("metronome", { enabled: metronome.checked });
});
byId("demo").addEventListener("change", (event) => diagnostics.record("demo", { enabled: event.target.checked }));
byId("complete").addEventListener("change", (event) => {
  if (event.target.checked) completed.add(current);
  else completed.delete(current);
  challengeRounds[current] = 0;
  stopRun();
  renderProgress();
  save();
});

// 共用同一個音訊輸出；跟打與圖鑑試聽都走這裡，不另開播放器。
async function openAudio() {
  if (!audio) {
    audio = new AudioContext();
    diagnostics.record("audio-context", {
      state: audio.state, sampleRate: audio.sampleRate,
      baseLatency: audio.baseLatency, outputLatency: audio.outputLatency,
    }, true);
    audio.addEventListener("statechange", () => diagnostics.record("audio-state", {
      state: audio.state, audioMs: Math.round(audio.currentTime * 1000),
    }, true));
    master = audio.createGain();
    master.gain.value = volume.valueAsNumber / 100;
    master.connect(audio.destination);
  }
  if (audio.state !== "running") await audio.resume();
}

async function withAudio(lesson, action) {
  try {
    await openAudio();
    const kit = practiceKits[lesson.kit ?? "default"];
    if (!soundBanks.has(kit)) {
      diagnostics.record("audio-sound-bank-start", { sampleRate: audio.sampleRate });
      const started = performance.now();
      const loading = loadSoundBank(audio, [...Object.values(kit), ...Object.values(metronomeKit)]).then((bank) => {
        diagnostics.record("audio-sound-bank", { ready: true, durationMs: Math.round(performance.now() - started) });
        return bank;
      }).catch((error) => {
        soundBanks.delete(kit);
        throw error;
      });
      soundBanks.set(kit, loading);
    }
    const bank = await soundBanks.get(kit);
    if (lesson !== lessons[current]) return;
    setCopy(byId("audio-error"), "empty");
    action(kit, bank);
  } catch (error) {
    diagnostics.recordError("audio-error", error);
    if (lesson === lessons[current]) setCopy(byId("audio-error"), "audioFailed");
  }
}

function playSound(bank, soundId, time, output, source, position) {
  diagnostics.record("audio-cue", {
    runId: run?.id, source, position, soundId,
    scheduledAudioMs: Math.round(time * 1000), audioMs: Math.round(audio.currentTime * 1000),
  });
  bank.play(soundId, time, output);
}

function showPadCues(state, position) {
  const mapped = position >= 8 ? mapRunStep(state, position) : null;
  const bar = mapped ? getBar(state.lesson, mapped.actualBar) : null;
  const step = position % 8;
  const pads = byId("pads").children;
  for (const [soundIndex, padNumber] of padMap.entries()) {
    pads[padNumbers.indexOf(padNumber)].classList.toggle("hit", bar !== null && bar[soundIndex].includes(step));
  }
}

// 內建課鼓譜跟著實際播放位置換小節；計數拍沿用第 1 小節，停播回到第 1 小節。
function renderScore(position) {
  const lesson = lessons[current];
  let barIndex = selectedBar;
  let step;
  if (position >= 0) {
    if (position < 8) {
      step = position;
    } else if (run) {
      const mapped = mapRunStep(run, position);
      barIndex = mapped.actualBar;
      step = mapped.actualStep;
    } else {
      barIndex = Math.floor((position - 8) / 8);
      step = position % 8;
    }
  }
  const score = lessonScore(lesson, barIndex, padMap, position < 0 ? undefined : step);
  const bar = barIndex % 4 + 1;
  const key = position < 0 ? "practiceBar" : position < 8 ? "practiceCountIn"
    : score.fill ? "practiceFill" : score.preview ? "practicePreview" : "practiceBar";
  view.renderScore(score, t(key, { bar }));
}

function showStep(state, position) {
  const mapped = position >= 8 ? mapRunStep(state, position) : null;
  if (mapped) {
    selectedBar = mapped.actualBar;
    renderPracticeBarArea(state.lesson, selectedBar);
    if (gridLesson !== state.lesson || gridBar !== selectedBar) {
      renderStepGrid(state.lesson, selectedBar);
      updatePadSummary(state.lesson, selectedBar);
    }
  }
  renderScore(position);
  if (position < 0) {
    markStepGrid(-1);
    updateNowCard(lessons[current], selectedBar, 0);
  } else {
    const step = position % 8;
    markStepGrid(step);
    updateNowCard(state.lesson, selectedBar, step);
  }
  if (pauseStepDisplay) return;
  const countIn = position < 8;
  const step = position < 0 ? -1 : position % 8;
  const measure = countIn ? 0 : (mapped?.actualBar ?? 0);
  const bar = getBar(state.lesson, measure);
  for (const [index, cell] of [...stepStrip.children].entries()) {
    cell.classList.toggle("current", index === step);
  }
  const tables = byId("notation").querySelectorAll("table");
  for (const [index, table] of tables.entries()) {
    table.classList.toggle("measure-current", !countIn && index === Number(bar === state.lesson.fill));
  }
  setCopy(byId("playhead"), position < 0 ? "ready" : countIn ? "countIn" : "playingBar", {
    bar: measure % barsPerPage + 1, count: `${Math.floor(step / 2) + 1}${step % 2 ? " &" : ""}`,
  });
}

function startRun(focusStop, kit, bank) {
  if (run) return;
  setTempo(tempo.valueAsNumber);
  const output = audio.createGain();
  output.connect(master);
  const clickOutput = audio.createGain();
  clickOutput.gain.value = Number(metronome.checked);
  clickOutput.connect(output);
  const state = {
    id: ++runId,
    lesson: lessons[current], output, clickOutput, start: audio.currentTime + 0.06,
    duration: toMs(ppqn / 2, tempo.valueAsNumber) / 1000, next: 0, visibleStep: -1, cuePosition: -1,
    challenge: createChallenge(lessons[current], challengeRounds[current]),
    feedback: new BarFeedback(hitFeedback, lessons[current]),
    rangeStart, rangeEnd, rangeBars: rangeEnd - rangeStart + 1,
  };
  // 跟打提示在整個八分音符期間保持亮起，讓 Pad 上的亮框清楚可見。
  const cueDuration = state.duration * 0.92;
  run = state;
  diagnostics.record("play", {
    runId: state.id, source: focusStop ? "screen" : "midi",
    lesson: current + 1, bpm: tempo.valueAsNumber, demo: byId("demo").checked, metronome: metronome.checked,
    startAudioMs: Math.round(state.start * 1000), padMap: [...padMap], stepDisplay: !pauseStepDisplay,
    debug: debugFlags.join(","),
  }, true);
  state.feedback.render(state.visibleStep, padMap);
  for (const control of [play, tempo, byId("slower"), byId("faster")]) control.disabled = true;
  stop.disabled = false;
  if (focusStop) stop.focus();
  const schedule = (now, horizon) => {
    // 音訊時鐘負責節拍；跳過延遲時已經錯過的拍，避免背景切回時一次發聲。
    const next = Math.ceil((now - state.start - 0.02) / state.duration);
    if (next > state.next) {
      diagnostics.record("schedule-skip", { runId: state.id, from: state.next, to: next });
      state.next = next;
    }
    while (state.start + state.next * state.duration < horizon) {
      const position = state.next++;
      const step = position % 8;
      const time = Math.max(now, state.start + position * state.duration);
      if (step % 2 === 0 && metronome.checked) {
        playSound(bank, step === 0 ? metronomeKit.downbeat : metronomeKit.beat, time, clickOutput, "metronome", position);
      }
      if (position >= 8 && byId("demo").checked) {
        const barIndex = mapRunStep(state, position).actualBar;
        if (barIndex !== state.demoBar) {
          state.demoBar = barIndex;
          state.targets = lessonTargets(state.lesson, barIndex);
        }
        for (const { tick, id } of state.targets) {
          if (tick === step * ppqn / 2) playSound(bank, kit[id], time, output, "demo", position);
        }
      }
    }
  };
  let lastFrame;
  const draw = (frameTime) => {
    if (lastFrame !== undefined && frameTime - lastFrame >= 100) {
      diagnostics.record("frame-gap", { runId: state.id, gapMs: Math.round(frameTime - lastFrame) });
    }
    lastFrame = frameTime;
    const audioTime = audio.currentTime;
    const elapsed = audioTime - state.start;
    const position = Math.floor(elapsed / state.duration);
    const cuePosition = position >= 8 && elapsed - position * state.duration < cueDuration ? position : -1;
    if (cuePosition !== state.cuePosition) {
      state.cuePosition = cuePosition;
      showPadCues(state, cuePosition);
    }
    if (position !== state.visibleStep) {
      const result = !completed.has(current) && state.challenge.finish(position - 8);
      if (result) {
        diagnostics.record("round", { runId: state.id, position, ...result }, true);
        if (result.passedRounds === challengeTarget) {
          completed.add(current);
          challengeRounds[current] = 0;
          renderProgress(result.accuracy);
          save();
        } else {
          if (result.passedRounds !== challengeRounds[current]) {
            challengeRounds[current] = result.passedRounds;
            renderChallenge();
            save();
          }
          setCopy(challengeResult, result.accuracy >= challengeAccuracy ? "roundPassed" : "roundMissed", result);
        }
      }
      state.visibleStep = position;
      if (position >= 8) state.feedback.render(position, padMap);
      showStep(state, position);
      diagnostics.record("playback-step", { runId: state.id, position, audioMs: Math.round(audioTime * 1000) });
    }
  };
  state.cancel = scheduleAudio(audio, schedule, draw);
}

function showHitFeedback(pad, timeStamp, source) {
  if (!run) return;
  const receivedAt = audio.currentTime - (performance.now() - timeStamp) / 1000;
  const elapsed = receivedAt - run.start - 8 * run.duration;
  const judgedPosition = Math.max(0, Math.round(elapsed / run.duration));
  const hit = judgeHit(run.lesson, padMap, pad, elapsed, run.duration,
    mapRunStep(run, judgedPosition + 8).actualBar);
  diagnostics.record("hit-judge", {
    runId: run.id, source, pad, inputMs: timeStamp, position: run.visibleStep,
    playbackMs: Math.round(elapsed * 1000), result: hit?.result ?? null, offsetMs: hit?.offsetMs,
  });
  if (!hit || (elapsed < 0 && hit.result !== "correct")) return;
  const position = Math.round(elapsed / run.duration);
  if (!completed.has(current) && hit.result !== "early" && hit.result !== "late") {
    run.challenge.record(position, pad, hit.result === "correct");
  }
  if (hit.result === "rest") return;
  run.feedback.recordHit(position, pad, hit);
  run.feedback.render(run.visibleStep, padMap);
}

function stopRun() {
  pendingStart = undefined;
  if (run) {
    diagnostics.record("stop", { runId: run.id, step: run.visibleStep }, true);
    run.cancel();
    run.output.disconnect();
    showPadCues(run, -1);
    showStep(run, -1);
    run.feedback.stop();
    run = undefined;
    if (!completed.has(current)) {
      renderChallenge();
      setCopy(challengeResult, "empty");
    }
  }
  selectedBar = Math.min(Math.max(selectedBar, rangeStart), rangeEnd);
  renderPracticeUI();
  for (const control of [play, tempo, byId("slower"), byId("faster")]) control.disabled = false;
  stop.disabled = true;
}

async function requestStart(fromMidi = false) {
  if (run || pendingStart) return;
  diagnostics.record("play-request", {
    source: fromMidi ? "midi" : "screen", audioState: audio?.state ?? "not-created",
  }, true);
  if (fromMidi && audio?.state !== "running" && !navigator.userActivation?.hasBeenActive) {
    diagnostics.record("play-blocked", { reason: "audio-activation-required" }, true);
    setCopy(byId("audio-error"), "audioActivation");
    return;
  }

  const request = {};
  pendingStart = request;
  try {
    await withAudio(lessons[current], (kit, bank) => {
      if (pendingStart === request) startRun(!fromMidi, kit, bank);
    });
  } finally {
    if (pendingStart === request) pendingStart = undefined;
  }
}

play.addEventListener("click", () => requestStart());
stop.addEventListener("click", () => {
  stopRun();
  play.focus();
});

// 小節格：預覽各小節；點到範圍外會自動擴充範圍，單節模式則改練被點的小節。
byId("practice-bar-tabs").addEventListener("click", (event) => {
  const button = event.target.closest("[data-bar]");
  if (!button) return;
  const index = Number(button.dataset.bar);
  if (run) stopRun();
  selectedBar = index;
  if (rangeStart === rangeEnd) {
    rangeStart = index;
    rangeEnd = index;
  } else {
    if (index < rangeStart) rangeStart = index;
    if (index > rangeEnd) rangeEnd = index;
  }
  renderPracticeUI();
});

// 點鼓譜左側 PAD 編號，下方對應 Pad 閃一下。
byId("practice-grid").addEventListener("click", (event) => {
  const label = event.target.closest("[data-pad-label]");
  if (!label) return;
  const pad = byId("pads").querySelector(`[data-pad="${label.dataset.padLabel}"]`);
  if (!pad) return;
  flashPad(pad);
});

// 練習範圍面板。
const rangeDialog = byId("practice-range-dialog");
byId("practice-range-open").addEventListener("click", () => {
  rangeDraft.start = rangeStart;
  rangeDraft.end = rangeEnd;
  renderRangeDialog();
});
byId("practice-range-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-start]");
  if (!button) return;
  applyRange(Number(button.dataset.start), Number(button.dataset.end));
  rangeDialog.close();
});
byId("range-start-minus").addEventListener("click", () => { rangeDraft.start = Math.max(0, rangeDraft.start - 1); renderRangeDialog(); });
byId("range-start-plus").addEventListener("click", () => {
  rangeDraft.start = Math.min(3, rangeDraft.start + 1);
  if (rangeDraft.start > rangeDraft.end) rangeDraft.end = rangeDraft.start;
  renderRangeDialog();
});
byId("range-end-minus").addEventListener("click", () => {
  rangeDraft.end = Math.max(0, rangeDraft.end - 1);
  if (rangeDraft.end < rangeDraft.start) rangeDraft.start = rangeDraft.end;
  renderRangeDialog();
});
byId("range-end-plus").addEventListener("click", () => { rangeDraft.end = Math.min(3, rangeDraft.end + 1); renderRangeDialog(); });
byId("range-apply").addEventListener("click", () => {
  applyRange(rangeDraft.start, rangeDraft.end);
  rangeDialog.close();
});

renderPads();
selectLesson(current);
view.setStopHandler(stopRun);
// 圖鑑試聽沿用既有 audio、master；開不起音訊時把拒絕傳回圖鑑，讓它清掉試聽狀態。
view.setPreviewAudio(async (action) => {
  await openAudio();
  action(audio, master);
});
onLanguageChange(() => {
  renderScore(run ? run.visibleStep : -1);
  if (!run) renderPracticeUI();
  renderRangeDialog();
});
// 自由打擊沿用同一個 MIDI 接收器；先建立控制物件，再交給工作區顯示狀態。
let studio;
const midi = setupMidi(sounds, {
  hit: event => studio.input("hit", event),
  start: () => studio.input("start") || requestStart(true),
  stop: () => studio.input("stop") || stopRun(),
}, showHitFeedback, diagnostics);
// 主畫面只顯示精簡的 MPC 連線狀態，完整 MIDI 控制收在連線面板。
midi.subscribe?.((state) => {
  const chip = byId("practice-midi-chip");
  const text = byId("practice-midi-chip-text");
  if (!chip || !text) return;
  const key = state.status;
  // 主畫面只放短狀態；完整處理方式留在連線面板，title 保留全文。
  const shortKeys = {
    midiNoInput: "midiNoInputShort", midiOpenFailed: "midiOpenFailedShort",
    midiUnavailable: "midiUnavailableShort", midiPermission: "midiPermissionShort",
  };
  setCopy(text, shortKeys[key] ?? key, state.values);
  setCopy(chip, key, state.values, "copyTitle");
  const connected = ["midiConnected", "midiAutoConnected"].includes(key);
  const error = Boolean(shortKeys[key]);
  chip.dataset.state = connected ? "connected" : error ? "error" : "idle";
});
// 自由打擊只借用既有音訊輸出，不載入內建課音色。
studio = mountStudio(stopRun, async () => {
  await openAudio();
  return { audio, master };
}, midi);
byId("midi-usb").addEventListener("click", () => withAudio(lessons[current], () => {}));
byId("open-studio").addEventListener("click", () => {
  byId("practice-settings-dialog").close();
  document.querySelector(".studio-open")?.click();
});
