import { challengeAccuracy, challengeBars, challengeTarget, createChallenge, padNumbers, getBar, judgeHit, lessonTargets, sixteenths as BAR_COUNTS } from "./lessons.js";
import { catalogs, course, multiBar } from "./practice-course.js";
import { grooveClock } from "./lessons/boom-bap.js";
import { lofiProgress } from "./lessons/lofi.js";
import { ppqn, toMs, scheduleAudio } from "./rhythm.js";
import { mountStudio } from "./studio.jsx";
import { BarFeedback, barsPerPage } from "./practice-bar-feedback.js";
import { flashPad, setupMidi } from "./midi.js";
import { mountPractice } from "./practice.jsx";
import { effects } from "./practice-effects.js";
import { lessonScore } from "./beat-score.js";
import { setupDiagnostics } from "./diagnostics.js";
import { loadSoundBank } from "./audio/sound-bank.js";
import { metronomeKit, practiceKits } from "./audio/sound-library.js";
import { onLanguageChange, setCopy, t } from "./i18n.js";

const { sounds, lessons, counts } = course;
const steps = counts.length;
const division = steps / 4;
const view = mountPractice();
const byId = (id) => document.getElementById(id);
const diagnostics = setupDiagnostics(byId("pads"), byId("export-diagnostics"), byId("diagnostics-storage-note"));
const storageKey = course.storageKey;
const storageError = byId("storage-error");
function readProgress(catalog) {
  try {
    return JSON.parse(localStorage.getItem(catalog.storageKey)) ?? {};
  } catch {
    setCopy(storageError, "storageRead");
    return {};
  }
}

const saved = readProgress(course);
function courseProgress(catalog, data) {
  if (catalog.weeks) return null;
  if (catalog.id === "lofi") return lofiProgress(data);
  return data.byId && typeof data.byId === "object" && !Array.isArray(data.byId) ? data : { byId: {} };
}
const progress = courseProgress(course, saved);
let current = multiBar ? Math.max(0, lessons.findIndex(item => item.id === progress.lesson))
  : Number.isInteger(saved.lesson) && lessons[saved.lesson] ? saved.lesson : 0;
let lastBar = (lessons[current].bars?.length ?? 4) - 1;
let selectedBar = 0;
let rangeStart = 0;
let rangeEnd = lastBar;
let gridLesson = null;
let gridBar = -1;
const rangeDraft = { start: 0, end: lastBar };
function completedLessons(catalog, data, byId) {
  const done = new Set();
  catalog.lessons.forEach(({ id }, index) => {
    const entry = byId?.[id];
    const passed = byId ? entry?.completed === true : Array.isArray(data.completed) && data.completed.includes(index);
    const rounds = byId ? entry?.rounds : data.challengeRounds?.[index];
    if (passed || (Number.isInteger(rounds) && rounds >= challengeTarget)) done.add(index);
  });
  return done;
}
const completed = completedLessons(course, saved, progress?.byId);
const challengeRounds = lessons.map(({ id }, index) => {
  const rounds = multiBar ? progress.byId[id]?.rounds : saved.challengeRounds?.[index];
  if (completed.has(index) || !Number.isInteger(rounds) || rounds <= 0) return 0;
  return rounds;
});
const smallTouchScreen = navigator.maxTouchPoints > 0 && matchMedia("(max-width: 960px)").matches;
const mobilePads = [1, 2, 7];
function lessonPads(lesson) {
  const pads = multiBar ? progress.byId[lesson.id]?.pads : saved.pads;
  const count = lesson.defaultPads?.length ?? sounds.length;
  if (Array.isArray(pads) && pads.length === count && new Set(pads).size === count &&
      pads.every(number => padNumbers.includes(number))) return [...pads];
  return [...(lesson.defaultPads ?? (smallTouchScreen ? mobilePads : [1, 2, 5]))];
}
let padMap = lessonPads(lessons[current]);

const stepStrip = byId("steps");
const tempo = byId("tempo");
const groove = byId("groove");
const play = byId("play");
const stop = byId("stop");
const hitFeedback = byId("hit-feedback");
const courseDialog = byId("practice-course-dialog");
const challengeResult = byId("challenge-result");
let browsing = course;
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
    if (multiBar) {
      progress.lesson = lessons[current].id;
      progress.byId[progress.lesson] = {
        completed: completed.has(current), rounds: challengeRounds[current], pads: [...padMap],
      };
    }
    localStorage.setItem(storageKey, JSON.stringify(progress ?? {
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
  const lights = byId("practice-challenge-lights");
  for (const [index, light] of [...lights.children].entries()) {
    light.classList.toggle("on", index < reached);
  }
  setCopy(lights, label, counts, "copyLabel");
  setCopy(byId("practice-challenge-summary"), label, counts);
}

function renderProgress(accuracy) {
  const total = lessons.filter((_, index) => completed.has(index)).length;
  const passed = completed.has(current);
  const tally = { total, count: lessons.length };
  byId("complete").checked = passed;
  renderChallenge();
  const summary = passed ? (total === lessons.length ? "allPassed" : "challengePassed") : "empty";
  if (accuracy === undefined) setCopy(challengeResult, summary, tally);
  else setCopy(challengeResult, "challengeWithAccuracy", () => ({
    summary: t(summary, tally), accuracy: t("finalAccuracy", { accuracy }),
  }));
  if (!courseDialog.open || browsing === course) renderCatalog(course);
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

const STEP_NAMES = counts.map((value, i) => i % division ? `${Math.floor(i / division) + 1}${value}` : value);
const lanes = sounds.map((sound, index) => ({ ...sound, index }));
if (!multiBar) lanes.reverse();
let gridLanes = lanes.slice(0, padMap.length);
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
    : (rangeStart !== 0 || rangeEnd !== lastBar ? t("practiceBarRangePrefix", { start: rangeStart + 1, end: rangeEnd + 1 }) : "");
  if (multiBar) return rangeStart === 0 && rangeEnd === lastBar
    ? t("lofiLoop", { bars: lastBar + 1 }) : t("lofiPartial");
  const hasFill = Boolean(lesson.fill) && JSON.stringify(lesson.fill) !== JSON.stringify(lesson.beat);
  const base = !hasFill ? t("practiceBarHintSame")
    : index === 3 ? t("practiceBarHintFillBar4") : t("practiceBarHintFillOther");
  return prefix + base;
}
function padBeatLabel(lesson, barIndex, padNumber, compact = false) {
  const soundIndex = padMap.indexOf(padNumber);
  let soundId;
  if (soundIndex >= 0) soundId = sounds[soundIndex].id;
  const lane = gridLanes.find((item) => item.id === soundId);
  if (!lane) return "";
  const positions = [...getBar(lesson, barIndex)[lane.index]].map(Number);
  if (!positions.length) return "";
  if (positions.length === steps) return multiBar ? "1～4a" : "1&～4&";
  if (compact && positions.length >= 5) return `${STEP_NAMES[positions[0]]}～${STEP_NAMES[positions[positions.length - 1]]}`;
  return positions.map((pos) => STEP_NAMES[pos]).join("・");
}

function renderStepGrid(lesson, barIndex) {
  const grid = byId("practice-grid");
  if (!grid) return;
  const bar = getBar(lesson, barIndex);
  const header = `<span class="lane-label" aria-hidden="true"></span>` +
    BAR_COUNTS.map((label, col) =>
      `<span class="col-label${col % 4 === 0 ? " beat" : ""}${lesson.accents?.[barIndex]?.includes(col) ? " accent" : ""}" data-step="${col}">${label}</span>`).join("");
  const rows = gridLanes.map(({ id, index, label }) => {
    const pad = padMap[index];
    const cells = BAR_COUNTS.map((_, col) => {
      const step = col * steps / BAR_COUNTS.length;
      const hit = Number.isInteger(step) && bar[index].includes(step);
      return `<span class="grid-step${hit ? " hit" : ""}" data-sound="${id}" data-step="${col}" data-pad="${pad}"></span>`;
    }).join("");
    return `<button type="button" class="lane-label" data-pad-label="${pad}" aria-label="PAD ${pad} ${label}">
      <span class="padno"><span>PAD </span>${padTwo(pad)}</span><span class="snd">${label}</span></button>${cells}`;
  }).join("");
  grid.innerHTML = header + rows;
  setCopy(grid, "practiceGridLabel", undefined, "copyLabel");
  gridLesson = lesson;
  gridBar = barIndex;
}

function markStepGrid(step, barIndex) {
  const grid = byId("practice-grid");
  if (!grid) return;
  const column = step * BAR_COUNTS.length / steps;
  for (const cell of grid.querySelectorAll(".grid-step, .col-label")) {
    cell.classList.toggle("now", step >= 0 && Number(cell.dataset.step) === column);
  }
}

function updateNowCard(lesson, barIndex, step) {
  const bar = getBar(lesson, barIndex);
  const hits = gridLanes.filter(({ index }) => step >= 0 && bar[index].includes(step));
  const target = byId("practice-now-target");
  const beat = byId("practice-now-beat");
  if (target) {
    target.textContent = hits.length
      ? hits.map(({ label, index }) => `${label} ${padTwo(padMap[index])}`).join("＋")
      : t("practiceRest");
  }
  if (beat) beat.textContent = t("practiceBeatLabel", { beat: Math.floor(Math.max(step, 0) / division) + 1 });
}

function updatePadSummary(lesson, barIndex) {
  const list = byId("practice-pad-summary");
  if (!list) return;
  list.innerHTML = gridLanes.map(({ id, index, label }) => {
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
  if (multiBar) tabs.style.setProperty("--bar-count", lastBar + 1);
  // 播放跨小節時保留按鈕，避免鍵盤焦點掉回頁面。
  if (tabs.childElementCount !== lastBar + 1) {
    tabs.innerHTML = Array.from({ length: lastBar + 1 }, (_, index) =>
      `<button type="button" role="tab" data-bar="${index}"><span class="bar-name"></span><span class="bar-tag"></span></button>`).join("");
  }
  Array.from(tabs.children).forEach((button, index) => {
    button.setAttribute("aria-selected", String(index === activeBar));
    button.dataset.outside = String(index < rangeStart || index > rangeEnd);
    button.firstElementChild.textContent = t("practiceBarLabel", { bar: index + 1 });
    button.lastElementChild.textContent = barTagLabel(lesson, index);
  });
  tabs.setAttribute("aria-label", t("practiceBars"));
  if (multiBar && lastBar >= 4) {
    const active = tabs.children[activeBar];
    tabs.scrollLeft = active.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - active.clientWidth) / 2;
  }
  byId("practice-barhint").textContent = barHintText(lesson, activeBar);
  const rangeButton = byId("practice-range-open");
  rangeButton.textContent = rangeText();
  rangeButton.dataset.limited = String(rangeStart !== 0 || rangeEnd !== lastBar);
}

function renderRangeDialog() {
  const list = byId("practice-range-list");
  if (!list) return;
  const bar = selectedBar;
  const options = multiBar ? [
    ...(lastBar ? [{ start: bar, end: bar, label: t("practiceRangeSingle", { bar: bar + 1 }) }] : []),
    { start: 0, end: lastBar, label: t("lofiLoop", { bars: lastBar + 1 }) },
  ] : [
    { start: bar, end: bar, label: t("practiceRangeSingle", { bar: bar + 1 }) },
    { start: 0, end: 1, label: t("practiceRange1to2") },
    { start: 0, end: 2, label: t("practiceRange1to3") },
    { start: 0, end: 3, label: t("practiceRange1to4") },
  ];
  list.innerHTML = options.filter(({ end }) => end <= lastBar).map(({ start, end, label }) => {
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
  if (position < steps) return { countIn: true, barIndex: 0, actualBar: state.rangeStart, actualStep: position };
  const cycle = (position - steps) % (state.rangeBars * steps);
  const actualBar = state.rangeStart + Math.floor(cycle / steps);
  return {
    countIn: false,
    barIndex: Math.floor((position - steps) / steps),
    actualBar,
    actualStep: cycle % steps,
  };
}

function selectLesson(index) {
  stopRun();
  current = index;
  const lesson = lessons[index];
  lastBar = (lesson.bars?.length ?? 4) - 1;
  rangeDraft.start = 0;
  rangeDraft.end = lastBar;
  if (lesson.chapter) byId("chapter-link").href = `https://youtu.be/-lZxNa63SFM?t=${lesson.chapter}`;
  if (multiBar) {
    padMap = lessonPads(lesson);
    gridLanes = lanes.slice(0, padMap.length);
    syncPadMapping();
    renderPads();
    byId("lofi-fingers").replaceChildren(...lesson.fingers.map((finger, i) => {
      const row = document.createElement("div");
      const sound = document.createElement("strong");
      const hand = document.createElement("span");
      sound.textContent = `${padTwo(lesson.defaultPads[i])}  ${sounds[i].label}`;
      setCopy(hand, finger);
      row.append(sound, hand);
      return row;
    }));
  }
  for (const rule of document.querySelectorAll(".challenge-rule")) {
    setCopy(rule, "challengeRule", { bars: lesson.bars?.length ?? challengeBars, target: challengeTarget, accuracy: challengeAccuracy });
  }
  selectedBar = 0;
  rangeStart = 0;
  rangeEnd = lastBar;
  gridLesson = null;
  gridBar = -1;
  setCopy(byId("audio-error"), "empty");
  setCopy(byId("info-name"), lesson.title);
  setCopy(byId("info-meta"), "lessonMeta", { number: padTwo(index + 1), bpm: lesson.bpm, bars: lastBar + 1 });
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

function renderCatalog(catalog) {
  browsing = catalog;
  const selected = `tab-${catalog.id}`;
  for (const tab of courseDialog.querySelectorAll('[role="tab"]')) {
    tab.setAttribute("aria-selected", String(tab.id === selected));
    tab.tabIndex = tab.id === selected ? 0 : -1;
  }
  byId("course-list").setAttribute("aria-labelledby", selected);
  const data = catalog === course ? saved : readProgress(catalog);
  const done = catalog === course ? completed : completedLessons(catalog, data, courseProgress(catalog, data)?.byId);
  view.renderCourse({ catalog, done, active: catalog === course ? current : -1, choose(index) {
    if (catalog === course) {
      switchLesson(index);
      courseDialog.close();
      return;
    }
    const url = new URL(location.href);
    if (!catalog.weeks) url.searchParams.set("course", catalog.id);
    else url.searchParams.delete("course");
    url.searchParams.set("pick", catalog.lessons[index].id ?? index);
    location.assign(url);
  } });
}

function showCatalog(catalog) {
  renderCatalog(catalog);
  const list = byId("weeks");
  list.scrollTop = 0;
  for (const week of list.querySelectorAll("details")) {
    week.open = !!week.querySelector('[aria-current="true"]');
  }
  list.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
}
byId("practice-course").addEventListener("click", () => {
  courseDialog.showModal();
  showCatalog(course);
});
for (const catalog of catalogs) {
  byId(`tab-${catalog.id}`).addEventListener("click", () => showCatalog(catalog));
}
courseDialog.querySelector(".course-tabs").addEventListener("keydown", event => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const next = catalogs.indexOf(browsing) + (event.key === "ArrowLeft" ? -1 : 1);
  const index = event.key === "Home" ? 0 : event.key === "End" ? -1 : next % catalogs.length;
  showCatalog(catalogs.at(index));
  byId(`tab-${browsing.id}`).focus();
});

function switchLesson(index) {
  if (index === current || !lessons[index]) return;
  selectLesson(index);
  save();
}

let swipeStart;
lessonDisplay.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") swipeStart = event.isPrimary && !event.target.closest(".practice-top-actions") ? event : undefined;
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
  selects.forEach((select, index) => {
    select.parentElement.hidden = index >= padMap.length;
    select.value = padMap[index] ?? "";
  });
  setCopy(applyMobilePads, multiBar ? "lofiReset" : mobilePads.every((pad, index) => padMap[index] === pad)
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
  padMap = [...(lessons[current].defaultPads ?? mobilePads)];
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
    const kit = lesson.voices ?? practiceKits[lesson.kit ?? "default"];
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
  const mapped = position >= steps ? mapRunStep(state, position) : null;
  const bar = mapped ? getBar(state.lesson, mapped.actualBar) : null;
  const step = position % steps;
  const pads = byId("pads").children;
  for (const [soundIndex, padNumber] of padMap.entries()) {
    const hit = bar !== null && bar[soundIndex].includes(step);
    pads[padNumbers.indexOf(padNumber)].classList.toggle("hit", hit);
    if (hit) effects.current?.cue(state.lesson.fingers[soundIndex], state.duration * 1000);
  }
}

// 內建課鼓譜跟著實際播放位置換小節；計數拍沿用第 1 小節，停播回到第 1 小節。
function renderScore(position) {
  const lesson = lessons[current];
  let barIndex = selectedBar;
  let step;
  if (position >= 0) {
    if (position < steps) {
      step = position;
    } else if (run) {
      const mapped = mapRunStep(run, position);
      barIndex = mapped.actualBar;
      step = mapped.actualStep;
    } else {
      barIndex = Math.floor((position - steps) / steps);
      step = position % steps;
    }
  }
  const score = lessonScore(lesson, barIndex, padMap, position < 0 ? undefined : step);
  const bar = (multiBar ? barIndex : barIndex % 4) + 1;
  const key = position < 0 ? "practiceBar" : position < steps ? "practiceCountIn"
    : score.fill ? "practiceFill" : score.preview ? "practicePreview" : "practiceBar";
  view.renderScore(score, t(key, { bar }));
}

function showStep(state, position) {
  const mapped = position >= steps ? mapRunStep(state, position) : null;
  if (mapped) {
    selectedBar = mapped.actualBar;
    if (gridLesson !== state.lesson || gridBar !== selectedBar) {
      renderPracticeBarArea(state.lesson, selectedBar);
      renderStepGrid(state.lesson, selectedBar);
      updatePadSummary(state.lesson, selectedBar);
    }
  }
  renderScore(position);
  if (position < 0) {
    markStepGrid(-1);
    updateNowCard(lessons[current], selectedBar, 0);
  } else {
    const step = position % steps;
    markStepGrid(step);
    updateNowCard(state.lesson, selectedBar, step);
  }
  if (pauseStepDisplay) return;
  const countIn = position < steps;
  const step = position < 0 ? -1 : position % steps;
  const measure = countIn ? 0 : (mapped?.actualBar ?? 0);
  const bar = getBar(state.lesson, measure);
  for (const [index, cell] of [...stepStrip.children].entries()) {
    cell.classList.toggle("current", index === step);
  }
  const tables = byId("notation").querySelectorAll("table");
  for (const [index, table] of tables.entries()) {
    table.classList.toggle("measure-current", !countIn && index === (multiBar ? measure : Number(bar === state.lesson.fill)));
  }
  setCopy(byId("playhead"), position < 0 ? "ready" : countIn ? "countIn" : "playingBar", {
    bar: (multiBar ? measure : measure % barsPerPage) + 1, count: multiBar ? STEP_NAMES[step] : `${Math.floor(step / 2) + 1}${step % 2 ? " &" : ""}`,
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
    duration: toMs(ppqn / division, tempo.valueAsNumber) / 1000, next: 0, visibleStep: -1, cuePosition: -1,
    clock: groove?.checked ? grooveClock(lessons[current], rangeStart, rangeEnd) : null,
    challenge: !multiBar || (rangeStart === 0 && rangeEnd === lastBar)
      ? createChallenge(lessons[current], challengeRounds[current]) : null,
    feedback: new BarFeedback(hitFeedback, lessons[current], rangeStart, rangeEnd),
    rangeStart, rangeEnd, rangeBars: rangeEnd - rangeStart + 1,
  };
  if (groove) groove.disabled = true;
  const timeAt = position => state.start + state.duration *
    (state.clock ? steps + state.clock.timeAt(position - steps) : position);
  const stepAt = time => {
    const elapsed = (time - state.start) / state.duration;
    return state.clock ? steps + state.clock.stepAt(elapsed - steps) : elapsed;
  };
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
    const next = Math.ceil(stepAt(now - 0.02));
    if (next > state.next) {
      diagnostics.record("schedule-skip", { runId: state.id, from: state.next, to: next });
      state.next = next;
    }
    while (timeAt(state.next) < horizon) {
      const position = state.next++;
      const step = position % steps;
      const time = Math.max(now, timeAt(position));
      if (step % division === 0 && metronome.checked) {
        // 鼓聲可以搶拍，節拍器仍落在原本的四分音符上。
        const clickTime = Math.max(now, state.start + position * state.duration);
        playSound(bank, step === 0 ? metronomeKit.downbeat : metronomeKit.beat, clickTime, clickOutput, "metronome", position);
      }
      if (position >= steps && byId("demo").checked) {
        const barIndex = mapRunStep(state, position).actualBar;
        if (barIndex !== state.demoBar) {
          state.demoBar = barIndex;
          state.targets = lessonTargets(state.lesson, barIndex);
        }
        for (const { tick, id } of state.targets) {
          if (tick === step * ppqn / division) playSound(bank, kit[id], time, output, "demo", position);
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
    const elapsed = stepAt(audioTime);
    const position = Math.floor(elapsed);
    const cuePosition = position >= steps && elapsed - position < 0.92 ? position : -1;
    if (cuePosition !== state.cuePosition) {
      state.cuePosition = cuePosition;
      showPadCues(state, cuePosition);
    }
    if (position !== state.visibleStep) {
      const result = !completed.has(current) && state.challenge?.finish(position - steps);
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
      if (position >= steps) state.feedback.render(position, padMap);
      showStep(state, position);
      diagnostics.record("playback-step", { runId: state.id, position, audioMs: Math.round(audioTime * 1000) });
    }
  };
  state.cancel = scheduleAudio(audio, schedule, draw);
}

function showHitFeedback(pad, timeStamp, source, velocity = 92) {
  if (effects.current) {
    const lane = padMap.indexOf(pad);
    if (lane >= 0) effects.current.hit(lane, lessons[current].fingers[lane], velocity, pad);
  }
  if (!run) return;
  const receivedAt = audio.currentTime - (performance.now() - timeStamp) / 1000;
  const elapsed = receivedAt - run.start - steps * run.duration;
  const step = elapsed / run.duration;
  const position = Math.round(run.clock ? run.clock.stepAt(step) : step);
  const hit = judgeHit(run.lesson, padMap, pad, elapsed, run.duration,
    mapRunStep(run, Math.max(0, position) + steps).actualBar, run.clock);
  diagnostics.record("hit-judge", {
    runId: run.id, source, pad, inputMs: timeStamp, position: run.visibleStep,
    playbackMs: Math.round(elapsed * 1000), result: hit?.result ?? null, offsetMs: hit?.offsetMs,
  });
  if (!hit || (elapsed < 0 && hit.result !== "correct")) return;
  if (!completed.has(current) && hit.result !== "early" && hit.result !== "late") {
    run.challenge?.record(position, pad, hit.result === "correct");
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
  if (groove) groove.disabled = false;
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
  rangeDraft.start = Math.min(lastBar, rangeDraft.start + 1);
  if (rangeDraft.start > rangeDraft.end) rangeDraft.end = rangeDraft.start;
  renderRangeDialog();
});
byId("range-end-minus").addEventListener("click", () => {
  rangeDraft.end = Math.max(0, rangeDraft.end - 1);
  if (rangeDraft.end < rangeDraft.start) rangeDraft.start = rangeDraft.end;
  renderRangeDialog();
});
byId("range-end-plus").addEventListener("click", () => { rangeDraft.end = Math.min(lastBar, rangeDraft.end + 1); renderRangeDialog(); });
byId("range-apply").addEventListener("click", () => {
  applyRange(rangeDraft.start, rangeDraft.end);
  rangeDialog.close();
});

if (!multiBar) renderPads();
selectLesson(current);
// 跨系列選課只在首次載入套用，重新整理仍從原有進度恢復。
const entryUrl = new URL(location.href);
if (entryUrl.searchParams.has("pick")) {
  const pick = entryUrl.searchParams.get("pick");
  switchLesson(lessons.findIndex((item, index) => String(item.id ?? index) === pick));
  entryUrl.searchParams.delete("pick");
  history.replaceState(history.state, "", entryUrl);
}
view.setStopHandler(stopRun);
// 圖鑑試聽沿用既有 audio、master；開不起音訊時把拒絕傳回圖鑑，讓它清掉試聽狀態。
view.setPreviewAudio(async (action) => {
  await openAudio();
  action(audio, master);
});
onLanguageChange(() => {
  renderCatalog(browsing);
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
