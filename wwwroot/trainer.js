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
  for (const [index, light] of [...challengeProgress.children].entries()) {
    light.classList.toggle("on", index < reached);
  }
  const label = passed ? "challengeComplete" : "challengeRounds";
  const counts = { reached, target: challengeTarget };
  setCopy(challengeProgress, label, counts, "copyLabel");
  setCopy(challengeCount, label, counts);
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

function selectLesson(index) {
  stopRun();
  current = index;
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
  const target = lessonDisplay.closest(".practice-focus")
    ? lessonDisplay
    : byId("exercise-title").closest("summary");
  target.focus();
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
  const bar = position >= 8 ? getBar(state.lesson, Math.floor((position - 8) / 8)) : null;
  const step = position % 8;
  const pads = byId("pads").children;
  for (const [soundIndex, padNumber] of padMap.entries()) {
    pads[padNumbers.indexOf(padNumber)].classList.toggle("hit", bar !== null && bar[soundIndex].includes(step));
  }
}

// 內建課鼓譜跟著實際播放位置換小節；計數拍沿用第 1 小節，停播回到第 1 小節。
function renderScore(position) {
  const lesson = lessons[current];
  const barIndex = position < 8 ? 0 : Math.floor((position - 8) / 8);
  const score = lessonScore(lesson, barIndex, padMap, position < 0 ? undefined : position % 8);
  const bar = barIndex % 4 + 1;
  const key = position < 0 ? "practiceBar" : position < 8 ? "practiceCountIn"
    : score.fill ? "practiceFill" : score.preview ? "practicePreview" : "practiceBar";
  view.renderScore(score, t(key, { bar }));
}

function showStep(state, position) {
  renderScore(position);
  if (pauseStepDisplay) return;
  const countIn = position < 8;
  const step = position < 0 ? -1 : position % 8;
  const measure = countIn ? 0 : Math.floor((position - 8) / 8);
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
  };
  // 每個拍點只亮前半拍或 150 ms，連打同一顆 Pad 時也能分辨。
  const cueDuration = Math.min(state.duration / 2, 0.15);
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
        const barIndex = Math.floor((position - 8) / 8);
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
  const hit = judgeHit(run.lesson, padMap, pad, elapsed, run.duration);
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

renderPads();
selectLesson(current);
view.setStopHandler(stopRun);
// 圖鑑試聽沿用既有 audio、master；開不起音訊時把拒絕傳回圖鑑，讓它清掉試聽狀態。
view.setPreviewAudio(async (action) => {
  await openAudio();
  action(audio, master);
});
onLanguageChange(() => renderScore(run ? run.visibleStep : -1));
// 自由打擊沿用同一個 MIDI 接收器；先建立控制物件，再交給工作區顯示狀態。
let studio;
const midi = setupMidi(sounds, {
  hit: event => studio.input("hit", event),
  start: () => studio.input("start") || requestStart(true),
  stop: () => studio.input("stop") || stopRun(),
}, showHitFeedback, diagnostics);
// 自由打擊只借用既有音訊輸出，不載入內建課音色。
studio = mountStudio(stopRun, async () => {
  await openAudio();
  return { audio, master };
}, midi);
byId("midi-usb").addEventListener("click", () => withAudio(lessons[current], () => {}));
