import { sounds, counts, padNumbers, weeks, lessons, getBar } from "./lessons.js";
import { setupMidi } from "./midi.js?v=transport";

const byId = (id) => document.getElementById(id);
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
const previousLesson = byId("previous-lesson");
const nextLesson = byId("next-lesson");
const lessonDisplay = byId("lesson-display");
const volume = byId("volume");
const metronome = byId("click");
let audio;
let master;
let noise;
let run;
let pendingStart;

for (const count of counts) {
  stepStrip.append(document.createElement("span"));
  stepStrip.lastElementChild.textContent = count;
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ lesson: current, completed: [...completed], pads: padMap }));
    storageError.textContent = "";
  } catch {
    storageError.textContent = "瀏覽器無法保存進度，關頁後可能遺失。";
  }
}

function renderProgress() {
  const total = lessons.filter((_, index) => completed.has(index)).length;
  byId("progress").value = total;
  byId("progress-label").textContent = `${total} / ${lessons.length} 堂`;
  byId("complete").checked = completed.has(current);
  for (const [index, button] of [...byId("weeks").querySelectorAll("button")].entries()) {
    button.setAttribute("aria-current", String(index === current));
    button.lastElementChild.textContent = completed.has(index) ? "已完成" : "";
  }
}

function renderPads() {
  const pads = byId("pads");
  pads.replaceChildren();
  for (const number of padNumbers) {
    const soundIndex = padMap.indexOf(number);
    const sound = sounds[soundIndex];
    const pad = document.createElement(sound ? "button" : "div");
    pad.className = sound ? `pad ${sound.id}` : "pad";
    pad.dataset.pad = number;
    const label = document.createElement("span");
    label.textContent = String(number).padStart(2, "0");
    pad.append(label);
    if (sound) {
      pad.type = "button";
      pad.setAttribute("aria-label", `Pad ${number} ${sound.name}`);
      const name = document.createElement("strong");
      name.textContent = sound.label;
      pad.append(name);
      pad.addEventListener("click", () => withAudio(() => playSound(soundIndex, audio.currentTime, master)));
    }
    pads.append(pad);
  }
}

function appendNotation(bar, title) {
  const table = document.createElement("table");
  table.createCaption().textContent = title;
  const header = table.createTHead().insertRow();
  const body = table.createTBody();
  for (const text of ["拍子", ...counts]) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = text;
    header.append(cell);
  }
  for (const [soundIndex, sound] of sounds.entries()) {
    const row = body.insertRow();
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = sound.label;
    row.append(label);
    for (const step of counts.keys()) {
      const cell = row.insertCell();
      const hit = bar[soundIndex].includes(step);
      cell.textContent = hit ? "●" : "·";
      cell.classList.toggle("note", hit);
    }
  }
  byId("notation").append(table);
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
  byId("instruction").textContent = lesson.tip;
  byId("goal").textContent = index === lessons.length - 1
    ? "過關：回聽一段自己錄的四小節，能指出過門落在哪一拍。"
    : "過關：連續跟打四小節，中間不斷拍。";
  tempo.value = lesson.bpm;
  byId("notation").replaceChildren();
  appendNotation(lesson.beat, lesson.fill ? "第 1～3 小節" : "單小節循環");
  if (lesson.fill) appendNotation(lesson.fill, "第 4 小節 · 過門");
  renderProgress();
}

for (const [week, title] of weeks.entries()) {
  const group = document.createElement("details");
  group.className = "week";
  const summary = document.createElement("summary");
  summary.textContent = `第 ${week + 1} 週｜${title}`;
  group.append(summary);
  for (const [offset, lesson] of lessons.slice(week * 3, week * 3 + 3).entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = lesson.title;
    const status = document.createElement("span");
    status.className = "lesson-done";
    button.append(status);
    button.addEventListener("click", () => switchLesson(week * 3 + offset));
    group.append(button);
  }
  byId("weeks").append(group);
}

function switchLesson(index) {
  if (index === current || !lessons[index]) return;
  selectLesson(index);
  save();
}

previousLesson.addEventListener("click", () => switchLesson(current - 1));
nextLesson.addEventListener("click", () => switchLesson(current + 1));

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

const mappingFields = byId("mapping-fields");
const selects = sounds.map((sound, index) => {
  const label = document.createElement("label");
  label.textContent = sound.name;
  const select = document.createElement("select");
  for (let number = 1; number <= 16; number++) {
    const option = document.createElement("option");
    option.value = number;
    option.textContent = `Pad ${number}`;
    select.append(option);
  }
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
  label.append(select);
  mappingFields.append(label);
  return select;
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
});
byId("complete").addEventListener("change", (event) => {
  if (event.target.checked) completed.add(current);
  else completed.delete(current);
  renderProgress();
  save();
});

async function withAudio(action) {
  try {
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.gain.value = volume.valueAsNumber / 100;
      master.connect(audio.destination);
    }
    if (audio.state !== "running") await audio.resume();
    byId("audio-error").textContent = "";
    action();
  } catch {
    byId("audio-error").textContent = "無法啟動音訊。請確認瀏覽器允許音訊後再按一次。";
  }
}

function playSound(soundIndex, time, output) {
  const gain = audio.createGain();
  const useNoise = soundIndex === 1 || soundIndex === 2;
  const source = useNoise ? audio.createBufferSource() : audio.createOscillator();
  const duration = [0.19, 0.13, 0.045, 0.045, 0.045][soundIndex];
  const volume = [0.54, 0.32, 0.22, 0.09, 0.15][soundIndex];
  if (useNoise) {
    if (!noise) {
      noise = audio.createBuffer(1, Math.ceil(audio.sampleRate / 4), audio.sampleRate);
      const samples = noise.getChannelData(0);
      for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
    }
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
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
  gain.connect(output);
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
  };
  run = state;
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
      state.visibleStep = position;
      showStep(state, position);
    }
    state.frame = requestAnimationFrame(draw);
  };
  schedule();
  state.timer = setInterval(schedule, 25);
  state.frame = requestAnimationFrame(draw);
}

function stopRun() {
  pendingStart = undefined;
  if (run) {
    clearInterval(run.timer);
    cancelAnimationFrame(run.frame);
    run.output.disconnect();
    showStep(run, -1);
    run = undefined;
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
setupMidi(sounds, { start: () => requestStart(true), stop: stopRun });
byId("midi-usb").addEventListener("click", () => withAudio(() => {}));
