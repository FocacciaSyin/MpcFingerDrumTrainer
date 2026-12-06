import { challengeTarget, createChallenge, sounds, padNumbers, lessons, getBar, judgeHit } from "./lessons.js";
import { flashPad, setupMidi } from "./midi.js";
import { mountPractice } from "./practice.jsx";
import { setupDiagnostics } from "./diagnostics.js";

const view = mountPractice();
const byId = (id) => document.getElementById(id);
const diagnostics = setupDiagnostics(byId("pads"), byId("export-diagnostics"), byId("diagnostics-storage-note"));
const storageKey = "mpc-finger-drums-v1";
const storageError = byId("storage-error");
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(storageKey)) ?? {};
} catch {
  storageError.textContent = "讀不到上次的進度或 Pad 配置。";
}

let current = Number.isInteger(saved.lesson) && lessons[saved.lesson] ? saved.lesson : 0;
const completed = new Set(Array.isArray(saved.completed) ? saved.completed : []);
let padMap = [1, 2, 5];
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
const challengeNext = byId("challenge-next");
const challengeResult = byId("challenge-result");
const challengeProgress = byId("challenge-progress");
const challengeCount = byId("challenge-count");
const lessonDisplay = byId("lesson-display");
const volume = byId("volume");
const metronome = byId("click");
let audio;
let master;
let soundBank;
let soundBankPreparation;
const soundSlot = 0.25;
const soundDurations = [0.19, 0.13, 0.045, 0.045, 0.045];
let run;
let pendingStart;

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ lesson: current, completed: [...completed], pads: padMap }));
    storageError.textContent = "";
  } catch {
    storageError.textContent = "瀏覽器無法保存進度，關頁後可能遺失。";
  }
}

function renderChallenge(streak = 0) {
  const passed = completed.has(current);
  challengeProgress.value = passed ? challengeTarget : streak;
  challengeCount.textContent = passed ? "本關已完成" : `連續達標：${streak} / ${challengeTarget} 輪`;
}

function renderProgress() {
  const total = lessons.filter((_, index) => completed.has(index)).length;
  const passed = completed.has(current);
  byId("progress").value = total;
  byId("progress-label").textContent = `${total} / ${lessons.length} 堂`;
  byId("complete").checked = passed;
  renderChallenge();
  challengeResult.textContent = passed
    ? (total === lessons.length ? "全關通過！" : `本關通過！已完成 ${total} / ${lessons.length} 關。`)
    : "";
  challengeNext.hidden = !passed || total === lessons.length || current === lessons.length - 1;
  for (const [index, button] of [...byId("weeks").querySelectorAll("button")].entries()) {
    button.setAttribute("aria-current", String(index === current));
    button.lastElementChild.textContent = completed.has(index) ? "已完成" : "";
  }
}

function renderPads() {
  view.renderPads(padMap, (soundIndex, pad, timeStamp) => {
    flashPad(pad);
    showHitFeedback(Number(pad.dataset.pad), timeStamp);
    withAudio(() => playSound(soundIndex, audio.currentTime, master));
  });
}

function selectLesson(index) {
  stopRun();
  current = index;
  const lesson = lessons[index];
  previousLesson.disabled = index === 0;
  nextLesson.disabled = index === lessons.length - 1;
  byId("weeks").children[Math.floor(index / 3)].open = true;
  byId("lesson-number").textContent = `LESSON ${String(index + 1).padStart(2, "0")}`;
  byId("lesson-title").textContent = lesson.title;
  hitFeedback.textContent = "跟打判定：開始後會顯示敲擊結果。";
  byId("instruction").textContent = lesson.tip;
  tempo.value = lesson.bpm;
  view.renderNotation(lesson);
  renderProgress();
}

byId("weeks").querySelectorAll("button").forEach((button, index) => {
  button.addEventListener("click", () => switchLesson(index));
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
  byId("exercise-title").closest("summary").focus();
});

let swipeStart;
lessonDisplay.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch") swipeStart = event.isPrimary ? event : undefined;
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
selects.forEach((select, index) => {
  select.value = padMap[index];
  select.addEventListener("change", () => {
    const newPad = Number(select.value);
    const other = padMap.indexOf(newPad);
    if (other !== -1 && other !== index) {
      padMap[other] = padMap[index];
      selects[other].value = padMap[other];
    }
    padMap[index] = newPad;
    renderPads();
    if (run) showStep(run, run.visibleStep);
    save();
  });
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
  stopRun();
  renderProgress();
  save();
});

async function withAudio(action) {
  try {
    if (!audio) {
      audio = new AudioContext();
      audio.addEventListener("statechange", () => diagnostics.record("audio-state", { state: audio.state }));
      master = audio.createGain();
      master.gain.value = volume.valueAsNumber / 100;
      master.connect(audio.destination);
    }
    if (audio.state !== "running") await audio.resume();
    if (!soundBank) {
      await (soundBankPreparation ??= renderSoundBank(audio.sampleRate).then((buffer) => {
        soundBank = buffer;
        diagnostics.record("audio-sound-bank", { ready: true });
      }).finally(() => {
        soundBankPreparation = undefined;
      }));
    }
    byId("audio-error").textContent = "";
    action();
  } catch (error) {
    diagnostics.recordError("audio-error", error);
    byId("audio-error").textContent = "無法啟動音訊。請確認瀏覽器允許音訊後再按一次。";
  }
}

function playSound(soundIndex, time, output) {
  const source = audio.createBufferSource();
  source.buffer = soundBank;
  source.connect(output);
  source.addEventListener("ended", () => source.disconnect(), { once: true });
  source.start(time, soundIndex * soundSlot, soundDurations[soundIndex]);
}

async function renderSoundBank(sampleRate) {
  // 播放與敲擊只讀取預先合成的音色，不反覆建立即時濾波器與音量包絡。
  const context = new OfflineAudioContext(1, Math.ceil(sampleRate * soundSlot * soundDurations.length), sampleRate);
  const noise = context.createBuffer(1, Math.ceil(sampleRate * soundSlot), sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  soundDurations.forEach((duration, soundIndex) => {
    renderSound(context, noise, soundIndex, soundIndex * soundSlot, duration);
  });
  return context.startRendering();
}

function renderSound(context, noise, soundIndex, time, duration) {
  const gain = context.createGain();
  const useNoise = soundIndex === 1 || soundIndex === 2;
  const source = useNoise ? context.createBufferSource() : context.createOscillator();
  const volume = [0.54, 0.32, 0.22, 0.09, 0.15][soundIndex];
  if (useNoise) {
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = soundIndex === 1 ? 950 : 6200;
    source.connect(filter).connect(gain);
  } else {
    source.frequency.setValueAtTime(soundIndex === 0 ? 148 : soundIndex === 3 ? 880 : 1320, time);
    if (soundIndex === 0) source.frequency.exponentialRampToValueAtTime(46, time + 0.10);
    source.connect(gain);
  }
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
  gain.connect(context.destination);
  source.start(time);
  source.stop(time + duration);
}

function showStep(state, position) {
  const countIn = position < 8;
  const step = position < 0 ? -1 : position % 8;
  const measure = countIn ? 0 : Math.floor((position - 8) / 8);
  const bar = getBar(state.lesson, measure);
  for (const [index, cell] of [...stepStrip.children].entries()) {
    cell.classList.toggle("current", index === step);
  }
  const pads = byId("pads").children;
  for (const [soundIndex, padNumber] of padMap.entries()) {
    pads[padNumbers.indexOf(padNumber)].classList.toggle("hit", !countIn && bar[soundIndex].includes(step));
  }
  const tables = byId("notation").querySelectorAll("table");
  for (const [index, table] of tables.entries()) {
    table.classList.toggle("measure-current", !countIn && index === Number(bar === state.lesson.fill));
  }
  byId("playhead").textContent = position < 0
    ? "準備跟打"
    : `${countIn ? "預備" : `第 ${measure + 1} 小節`} · ${Math.floor(step / 2) + 1}${step % 2 ? " &" : ""}`;
}

function startRun(focusStop) {
  if (run) return;
  setTempo(tempo.valueAsNumber);
  const output = audio.createGain();
  output.connect(master);
  const clickOutput = audio.createGain();
  clickOutput.gain.value = Number(metronome.checked);
  clickOutput.connect(output);
  const state = {
    lesson: lessons[current], output, clickOutput, start: audio.currentTime + 0.06,
    duration: 30 / tempo.valueAsNumber, next: 0, visibleStep: -1,
    challenge: createChallenge(lessons[current]),
  };
  run = state;
  diagnostics.record("play", {
    lesson: current + 1, bpm: tempo.valueAsNumber, demo: byId("demo").checked, metronome: metronome.checked,
  }, true);
  hitFeedback.textContent = "跟打判定：待四拍預備結束後開始。";
  for (const control of [play, tempo, byId("slower"), byId("faster")]) control.disabled = true;
  stop.disabled = false;
  if (focusStop) stop.focus();
  const schedule = () => {
    // 音訊時鐘負責節拍；跳過延遲時已經錯過的拍，避免背景切回時一次發聲。
    const now = audio.currentTime;
    state.next = Math.max(state.next, Math.ceil((now - state.start - 0.02) / state.duration));
    while (state.start + state.next * state.duration < now + 0.09) {
      const position = state.next++;
      const step = position % 8;
      const time = Math.max(now, state.start + position * state.duration);
      if (step % 2 === 0 && metronome.checked) {
        playSound(step === 0 ? 4 : 3, time, clickOutput);
      }
      if (position >= 8 && byId("demo").checked) {
        const barIndex = Math.floor((position - 8) / 8);
        for (const [soundIndex, hits] of getBar(state.lesson, barIndex).entries()) {
          if (hits.includes(step)) playSound(soundIndex, time, output);
        }
      }
    }
  };
  const draw = () => {
    const position = Math.floor((audio.currentTime - state.start) / state.duration);
    if (position !== state.visibleStep) {
      const result = !completed.has(current) && state.challenge.finish(position - 8);
      if (result) {
        diagnostics.record("round", result);
        if (result.streak === challengeTarget) {
          completed.add(current);
          renderProgress();
          challengeResult.textContent += `最後一輪準確率 ${result.accuracy}%。`;
          save();
        } else {
          renderChallenge(result.streak);
          challengeResult.textContent = `上一輪準確率 ${result.accuracy}%${result.streak ? "，達標！" : "，連續進度歸零。"}`;
        }
      }
      if (position >= 8 && state.visibleStep < 8 && !state.hasHit) {
        hitFeedback.textContent = "跟打判定：等待敲擊。";
      }
      state.visibleStep = position;
      showStep(state, position);
    }
    state.frame = requestAnimationFrame(draw);
  };
  schedule();
  state.timer = setInterval(schedule, 25);
  state.frame = requestAnimationFrame(draw);
}

function showHitFeedback(pad, timeStamp) {
  if (!run) return;
  const receivedAt = audio.currentTime - (performance.now() - timeStamp) / 1000;
  const elapsed = receivedAt - run.start - 8 * run.duration;
  const hit = judgeHit(run.lesson, padMap, pad, elapsed, run.duration);
  if (!hit || (elapsed < 0 && hit.result !== "correct")) return;
  if (!completed.has(current) && hit.result !== "early" && hit.result !== "late") {
    run.challenge.record(Math.round(elapsed / run.duration), pad, hit.result === "correct");
  }
  run.hasHit = true;
  const padLabel = (number) => `Pad ${String(number).padStart(2, "0")}`;
  const messages = {
    correct: "打對了",
    early: `太早 ${Math.abs(hit.offsetMs)} ms`,
    late: `太晚 ${hit.offsetMs} ms`,
    "wrong-pad": "打錯 Pad",
    rest: "這個拍點不用敲",
  };
  const expected = hit.expected?.length ? `；應打 ${hit.expected.map(padLabel).join("、")}` : "";
  hitFeedback.textContent = `${padLabel(pad)}：${messages[hit.result]}${expected}`;
}

function stopRun() {
  pendingStart = undefined;
  if (run) {
    diagnostics.record("stop", { step: run.visibleStep }, true);
    clearInterval(run.timer);
    cancelAnimationFrame(run.frame);
    run.output.disconnect();
    showStep(run, -1);
    run = undefined;
    if (!completed.has(current)) {
      renderChallenge();
      challengeResult.textContent = "";
    }
  }
  for (const control of [play, tempo, byId("slower"), byId("faster")]) control.disabled = false;
  stop.disabled = true;
}

async function requestStart(fromMidi = false) {
  if (run || pendingStart) return;
  if (fromMidi && audio?.state !== "running" && !navigator.userActivation?.hasBeenActive) {
    byId("audio-error").textContent = "請先在本頁按一次「連接 USB MIDI」開啟音訊，再按 MPC 的 PLAY。";
    return;
  }

  const request = {};
  pendingStart = request;
  try {
    await withAudio(() => {
      if (pendingStart === request) startRun(!fromMidi);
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
setupMidi(sounds, { start: () => requestStart(true), stop: stopRun }, showHitFeedback);
byId("midi-usb").addEventListener("click", () => withAudio(() => {}));
