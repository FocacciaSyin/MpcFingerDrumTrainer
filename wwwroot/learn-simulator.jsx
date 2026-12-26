import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { refreshCopy, t } from "./i18n.js";
import { Studio, StudioPanel } from "./learn-studio.jsx";
import { BrowserScreen, FillScreen, SampleScreen, SequenceScreen } from "./mpc-screen.jsx";
import { createSimulatorAudio } from "./learn-simulator-audio.js";
import { SequenceEditor } from "./sequence-editor.jsx";
import { barLengths, createSequencePlayer, recordHit, resizePattern, sequenceBpm, sequenceFrame, sequenceNames, sequencePatterns, stepBars } from "./learn-sequences.js";
import { canUseControl, controlsForLesson, lessonHasPanel, padIds } from "./lesson-controls.js";
import { soundLibrary, tutorialFolders, tutorialPads } from "./audio/sound-library.js";


const controls = {
  seq: "SEQ", "seq-record": "SEQ RECORD",
  "main-volume": "MAIN VOLUME", play: "PLAY", stop: "STOP", sample: "SAMPLE",
  "sample-select": "SAMPLE SELECT", encoder: "ENCODER",
  b1: "B1", b2: "B2 Internal / External", b3: "B3 Preview", k1: "K1 Volume",
  fader: "Pad volume fader", minus: "−", plus: "+",
  ...Object.fromEntries(padIds.map((id, index) => [id, `PAD ${index + 1}`])),
};
const knobs = ["main-volume", "encoder", "k1"];
const browserKeys = ["b1", "b2", "b3", "minus", "plus"];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const muteDb = -75;
const maxPadDb = 6;

function knobAngle(event, drag) {
  const x = event.clientX - drag.centerX;
  const y = event.clientY - drag.centerY;
  return Math.hypot(x, y) < drag.deadRadius ? null : Math.atan2(y, x) * 180 / Math.PI;
}

const recordingPad = 9;

export function TutorialMachine({ targets, topMarkup, rearMarkup, sequenceLesson, recordingLesson, startInSequence, startPad,
  step, sequenceCheck, practice, onSequenceAction = () => {}, embedded, lessonId, rhythm, project }) {
  const panel = useRef(null);
  const studio = React.useContext(Studio);
  const turnRemainder = useRef({ encoder: 0, k1: 0 });
  const sound = useRef(null);
  const gesture = useRef(null);
  const holdPointer = useRef(null);
  const holdKey = useRef(null);
  const flashes = useRef(new Map());
  const assignments = useRef({});
  const padLevels = useRef({});
  const [player] = useState(createSequencePlayer);
  const patterns = useRef(sequencePatterns);
  const recordings = useRef(project?.recordings ?? new Map());
  const segmentBars = useRef(project?.bars ?? new Map());
  const [recordedHits, setRecordedHits] = useState(0);
  const [armed, setArmed] = useState(false);
  const edited = useRef(new Set());
  const lastPlayed = useRef(null);
  const report = useRef(onSequenceAction);
  const outcome = useRef(null);
  const loopStarted = useRef(false);
  const replayed = useRef(false);
  const previousStep = useRef(step);
  const startInSequenceRef = useRef(startInSequence);
  const startPadRef = useRef(startPad);
  startInSequenceRef.current = startInSequence;
  startPadRef.current = startPad;
  const [seqMode, setSeqMode] = useState(Boolean(startInSequence));
  const seqModeRef = useRef(seqMode);
  const [position, setPosition] = useState({ active: startPad ?? 1, queued: null, step: 0 });
  // 初始選段沿用開啟時的 startPad；離頁重置時改讀 ref 的最新值。
  const [draft, setDraft] = useState(sequencePatterns);
  const [volume, setVolume] = useState(35);
  const [padVolumes, setPadVolumes] = useState({});
  const [bars, setBars] = useState(1);
  const [turn, setTurn] = useState(0);
  const [pad, setPad] = useState(lessonId === "tutorial-02" ? 2 : 1);
  const [browser, setBrowser] = useState(false);
  const [externalDrive, setExternalDrive] = useState(false);
  const [folder, setFolder] = useState(null);
  const [selection, setSelection] = useState(0);
  const [preview, setPreview] = useState(true);
  const [localPlaying, setPlaying] = useState(false);
  const playing = rhythm?.playing ?? localPlaying;
  const { active, queued } = position;
  const studioRecording = recordingLesson && studio?.enabled;
  const studioSequence = studioRecording || (sequenceLesson && studio?.enabled && seqMode);
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    if (!studioSequence || armed || (playing && !queued)) return;
    const timer = setInterval(() => setBlink(value => !value), 400);
    return () => clearInterval(timer);
  }, [studioSequence, playing, queued, armed]);
  const sequenceLights = studioSequence && !armed ? Array.from({length:studioRecording ? 16 : sequenceNames.length},(_,i) => {
    if (i+1 === queued || (!playing && i+1 === active)) return blink ? 0x00d642 : 0x003316;
    if (studioRecording && i+1 !== active) return 0x003316;
    return i+1 === active ? 0x00d642 : 0x00591a;
  }) : undefined;
  const tutorialRecording = lessonId === "tutorial-04";
  const seqBarsLesson = lessonId === "seq-loop";
  const sequenceRecording = recordingLesson || seqBarsLesson;
  const barsLesson = lessonId === "rhythm-bars";
  const section = `A${String(active).padStart(2,"0")}`;
  const sectionName = sequenceNames[active-1] ? t(sequenceNames[active-1]) : section;
  const [notice, setNotice] = useState(null);
  const [waveforms, setWaveforms] = useState(null);
  const rear = targets.includes("power");
  const isRecordSlot = (padNumber) => tutorialRecording ? padNumber === recordingPad : seqBarsLesson ? padNumber > sequenceNames.length : false;
  const recordingSlot = isRecordSlot(position.active);
  const recordingView = tutorialRecording || (recordingSlot && (seqMode || armed || playing));
  const tempoText = `${sequenceBpm} BPM · ${bars} Bar${bars === 1 ? "" : "s"}`;
  const sampleView = !recordingView && !browser && !seqMode;
  const padDb = padVolumes[pad] ?? 0;
  const padDbText = padDb === muteDb ? "−INF" : `${padDb > 0 ? "+" : ""}${padDb} dB`;
  const driveFolders = tutorialFolders[externalDrive ? "external" : "internal"];
  const items = folder === null ? driveFolders : driveFolders[folder].samples;
  const getSample = (number) => {
    const id = assignments.current[number] ?? tutorialPads[(number - 1) % tutorialPads.length];
    return { id, name: soundLibrary[id].name, level: padLevels.current[number] ?? 1 };
  };
  const sample = getSample(pad);
  const waveform = waveforms?.get(sample.id);
  const replace = studio?.enabled && lessonId === "tutorial-02";
  const [previewed, setPreviewed] = useState(null);
  useLayoutEffect(() => {
    if (!replace) return;
    const snares = browser && !externalDrive && driveFolders[folder]?.name === "Snares";
    if (step === 1) studio.verifyGuide(browser && folder === null && !externalDrive);
    if (step === 2) studio.verifyGuide(browser && folder === null && !externalDrive && items[selection]?.name === "Snares");
    if (step === 3) studio.verifyGuide(snares);
    if (step === 4) studio.verifyGuide(snares && preview && previewed === items[selection]?.id);
    if (step === 5) studio.verifyGuide(snares && pad === 2 && sample.id === items[selection]?.id);
    if (step === 6) studio.verifyGuide(sampleView && soundLibrary[sample.id].folder === "Snares");
  }, [replace,step,browser,folder,externalDrive,selection,preview,previewed,pad,sample.id,sampleView]);
  const intro = studio?.enabled && lessonId === "tutorial-01";
  const firstPad = useRef(null);
  const initialVolume = useRef(volume);
  const [heardPad,setHeardPad] = useState(null);
  useLayoutEffect(() => {
    firstPad.current = null;
    initialVolume.current = volume;
    setHeardPad(null);
  }, [step, intro]);
  useLayoutEffect(() => {
    if (!intro || step !== 5 || !sampleView || !waveform || heardPad !== pad) return;
    firstPad.current ??= pad;
    if (firstPad.current !== pad) studio.verifyGuide(true);
  }, [intro, step, sampleView, waveform, heardPad, pad]);

  function hitsFor(padNumber) {
    const pattern = recordings.current.get(padNumber);
    return pattern ? pattern.reduce((count, hits) => count + hits.length, 0) : 0;
  }

  function ensureRecording(padNumber, count = bars) {
    const length = count * sequencePatterns[0].length;
    const stored = recordings.current.get(padNumber);
    const pattern = resizePattern(stored, length);
    if (pattern !== stored) recordings.current.set(padNumber, pattern);
    return pattern;
  }

  function syncRecordedHits(padNumber = player.active) {
    setRecordedHits(hitsFor(padNumber));
  }

  function chooseBars(next) {
    if (!seqBarsLesson) return;
    const value = barLengths.includes(next) ? next : barLengths[0];
    if (value === bars) return;
    if (playing) {
      stopPlayback();
      setArmed(false);
      setSeqMode(true);
    }
    segmentBars.current.set(player.active, value);
    if (project?.bars) project.bars.set(player.active, value);
    if (recordings.current.has(player.active)) {
      ensureRecording(player.active, value);
      if (project && !hitsFor(player.active) && project.lastPad === player.active) project.lastPad = null;
    }
    setBars(value);
    syncRecordedHits();
  }

  function releaseHold(pointerId) {
    if (pointerId !== undefined && holdPointer.current !== null && holdPointer.current !== pointerId) return;
    holdPointer.current = null;
    holdKey.current = null;
    rhythm?.setHoldingB1(false);
  }

  function controlFromEvent(event) {
    const control = event.target.closest?.("[data-sim-control]");
    return control && canUseControl(lessonId, control.id) ? control : null;
  }

  useLayoutEffect(() => {
    if (!rhythm?.hitPad) return;
    rhythm.hitPad.current = () => activate("pad-1");
    return () => { rhythm.hitPad.current = null; };
  });

  useLayoutEffect(() => {
    const keys = lessonHasPanel(lessonId) ? controlsForLesson(lessonId) ?? [] : [];
    for (const [id, name] of Object.entries(controls)) {
      const control = panel.current.querySelector(`#${id}`);
      if (!control) continue;
      if (!keys.includes(id)) {
        delete control.dataset.simControl;
        for (const attr of ["role","tabindex","aria-label"]) control.removeAttribute(attr);
        continue;
      }
      control.dataset.simControl = id;
      control.setAttribute("role", ["main-volume", "k1", "fader"].includes(id) ? "slider" : "button");
      control.setAttribute("tabindex", "0");
      control.setAttribute("aria-label", name);
    }
    panel.current.querySelector("svg")?.setAttribute("role", "group");
  }, [lessonId]);

  useLayoutEffect(() => {
    player.select(startPad ?? 1, false);
  }, []);

  useLayoutEffect(() => {
    outcome.current = intro ? key => {
      if (step === 2 && key === "looped") studio.verifyGuide(true);
    } : studio?.enabled ? studio.outcome : null;
    report.current = action => {
      outcome.current?.(action, true);
      onSequenceAction(action);
    };
    seqModeRef.current = seqMode;
  }, [onSequenceAction, seqMode, studio]);

  useLayoutEffect(() => {
    const goingBack = step < previousStep.current;
    previousStep.current = step;
    if (!tutorialRecording || !goingBack) return;
    stopPlayback();
    const readyToRecord = sequenceCheck === "recordHit";
    setArmed(readyToRecord);
    setSeqMode(!readyToRecord);
    syncRecordedHits();
  }, [step, sequenceCheck, tutorialRecording]);

  useLayoutEffect(() => {
    refreshCopy(panel.current);
    const highlighted = targets.map((id) => panel.current.querySelector(`#${id}`));
    highlighted.forEach((control) => control?.classList.add("is-lit"));
    return () => highlighted.forEach((control) => control?.classList.remove("is-lit"));
  }, [targets]);

  useLayoutEffect(() => {
    const figure = panel.current;
    const knob = figure.querySelector("#main-volume");
    knob.setAttribute("aria-valuemin", "0");
    knob.setAttribute("aria-valuemax", "100");
    knob.setAttribute("aria-valuenow", volume);
    figure.querySelector("#main-volume-cap").setAttribute("transform", `rotate(${volume * 2.7 - 135})`);
    figure.querySelector("#encoder-cap").setAttribute("transform", `rotate(${turn})`);
    figure.querySelector("#play").setAttribute("aria-pressed", playing);
    figure.querySelector("#sample-select").setAttribute("aria-pressed", browser);
    figure.querySelector("#b3").setAttribute("aria-pressed", browser && folder !== null && preview);
    figure.querySelector("#b1").setAttribute("aria-label", rhythm?.speed ? "B1 BPM" : "B1 Back");
    for (const id of browserKeys) {
      const key = figure.querySelector(`#${id}`);
      if (!key.dataset.simControl) continue;
      const enabled = (id === "b1" && rhythm?.speed) || (browser && (folder !== null || (id !== "b1" && id !== "b3")));
      if (enabled) {
        key.setAttribute("role", "button");
        key.setAttribute("tabindex", "0");
      } else {
        key.removeAttribute("role");
        key.removeAttribute("tabindex");
      }
      key.setAttribute("aria-disabled", !enabled);
    }
    if (barsLesson || seqBarsLesson) {
      const slider = figure.querySelector("#k1");
      slider.setAttribute("aria-label","K1 Bars");
      slider.setAttribute("aria-valuemin",1);
      slider.setAttribute("aria-valuemax",128);
      slider.setAttribute("aria-valuenow", barsLesson ? rhythm.count : bars);
      slider.setAttribute("aria-disabled","false");
    }
    const levelPosition = (padDb - muteDb) / (maxPadDb - muteDb);
    figure.querySelector("#fader-thumb").setAttribute("transform", sampleView ? `translate(0 ${(0.5 - levelPosition) * 148})` : "");
    const fader = figure.querySelector("#fader");
    fader.setAttribute("aria-orientation", "vertical");
    fader.setAttribute("aria-valuemin", muteDb);
    fader.setAttribute("aria-valuemax", maxPadDb);
    fader.setAttribute("aria-valuenow", padDb);
    fader.setAttribute("aria-valuetext", padDbText);
  }, [volume, turn, playing, browser, folder, preview, sampleView, padDb, rhythm?.count, rhythm?.speed, seqMode, bars]);

  useLayoutEffect(() => {
    panel.current.querySelector("#sample").setAttribute("aria-pressed", !seqMode && !browser);
    if (sequenceRecording) {
      const figure = panel.current;
      const record = figure.querySelector("#seq-record");
      record.setAttribute("aria-pressed", armed);
      record.dataset.recordArmed = armed && !playing;
      for (const id of ["sample", "seq"]) {
        figure.querySelector(`#${id}`).toggleAttribute("data-sample-seq", armed);
      }
    }
    panel.current.querySelector("#seq").setAttribute("aria-pressed", seqMode);
    padIds.forEach((_, index) => {
      const control = panel.current.querySelector(`#pad-${index + 1}`);
      const number = index + 1;
      if (!seqMode || !control.dataset.simControl) delete control.dataset.sequenceLight;
      else if (number === queued || (!playing && number === active)) control.dataset.sequenceLight = "queued";
      else if (playing && number === active) control.dataset.sequenceLight = "active";
      else {
        const hasContent = sequenceRecording
          ? (tutorialRecording ? number === recordingPad && hitsFor(number) > 0 : hitsFor(number) > 0 || number <= sequenceNames.length)
          : number <= sequenceNames.length;
        control.dataset.sequenceLight = hasContent ? "ready" : "empty";
      }
    });
  }, [lessonId, sequenceRecording, tutorialRecording, seqMode, active, queued, playing, armed, browser, recordedHits, bars]);

  useEffect(() => {
    const activeFlashes = flashes.current;
    function clearInput() {
      gesture.current = null;
      holdPointer.current = null;
      holdKey.current = null;
      rhythm?.setHoldingB1(false);
    }
    function resetSequenceState() {
      patterns.current = sequencePatterns;
      edited.current.clear();
      lastPlayed.current = null;
      if (!project) recordings.current.clear();
      segmentBars.current.clear();
      assignments.current = {};
      padLevels.current = {};
      setPadVolumes({});
      setPad(lessonId === "tutorial-02" ? 2 : 1);
      setExternalDrive(false);
      setPreview(true);
      player.stop();
      player.select(startPadRef.current ?? 1, false);
      setDraft(sequencePatterns);
      setRecordedHits(0);
      setBars(1);
      setNotice(null);
      setBrowser(false);
      setFolder(null);
      setSelection(0);
      setPosition({ active: startPadRef.current ?? 1, queued: null, step: 0 });
    }
    function hide() {
      clearInput();
      stopPlayback();
      setArmed(false);
      setSeqMode(Boolean(startInSequenceRef.current));
      resetSequenceState();
    }
    window.addEventListener("blur", clearInput);
    window.addEventListener("pagehide", hide);
    return () => {
      window.removeEventListener("blur", clearInput);
      window.removeEventListener("pagehide", hide);
      clearInput();
      sound.current?.close();
      sound.current = null;
      for (const timer of activeFlashes.values()) clearTimeout(timer);
      activeFlashes.clear();
    };
  }, []);

  function flashPad(number) {
    studio?.panel.current?.flash(number);
    const control = panel.current.querySelector(`#pad-${number}`);
    if (!control) return;
    clearTimeout(flashes.current.get(control));
    control.dataset.simFlash = "";
    flashes.current.set(control, setTimeout(() => {
      delete control.dataset.simFlash;
      flashes.current.delete(control);
    }, 95));
  }

  function withSound(action) {
    try {
      if (!sound.current) {
        const audio = sound.current = createSimulatorAudio(volume / 100, sequenceRecording);
        audio.waveforms().then((paths) => {
          if (sound.current === audio) setWaveforms(paths);
        }).catch(() => {
          // 音訊載入錯誤由下方的播放操作呈現。
        });
      }
      const audio = sound.current;
      action(audio).catch(() => {
        if (sound.current === audio) setNotice("simulationAudioError");
      });
    } catch {
      setNotice("simulationAudioError");
    }
  }

  function changeVolume(value) {
    const next = clamp(value, 0, 100);
    setVolume(next);
    sound.current?.setVolume(next / 100);
  }

  function changePadVolume(value) {
    const next = clamp(value, muteDb, maxPadDb);
    padLevels.current[pad] = next === muteDb ? 0 : 10 ** (next / 20);
    setPadVolumes((previous) => ({ ...previous, [pad]: next }));
  }

  function turnEncoder(direction) {
    if (rhythm?.speed) {
      if (rhythm.holdingB1) rhythm.choose(clamp(rhythm.bpm+direction,60,120));
      return;
    }
    if (!canUseControl(lessonId, "encoder")) return;
    setTurn((angle) => angle + direction * 18);
    browseSamples(direction);
  }

  function browseSamples(direction) {
    if (!browser || !items.length) return;
    const next = clamp(selection + direction, 0, items.length - 1);
    if (next === selection) return;
    setSelection(next);
    if (folder === null && items[next].name === "Snares") outcome.current?.("snares");
    if (folder !== null && preview) withSound(async audio => {
      await audio.hit(items[next]);
      if (replace && step === 4 && sound.current === audio && driveFolders[folder].name === "Snares") {
        setPreviewed(items[next].id);
      }
    });
  }

  function toggleBrowser(open) {
    setBrowser(open);
    setFolder(null);
    setSelection(0);
  }

  function updateSequencePosition(step) {
    setPosition((old) => ({ active: player.active, queued: player.queued, step: step ?? old.step }));
  }

  function onSequenceFrame({ active, step, pads }) {
    updateSequencePosition(step);
    if (step === 0) {
      if (loopStarted.current) {
        outcome.current?.("looped", true);
        if (studioRecording && seqModeRef.current && hitsFor(active)) report.current("replayRecording");
      }
      loopStarted.current = true;
    }
    if (sequenceRecording) {
      pads.forEach(flashPad);
      if (!studioRecording && seqModeRef.current && pads.length) report.current("replayRecording");
      if (!seqModeRef.current && pads.includes(1)) replayed.current = true;
      return;
    }
    if (!seqModeRef.current) {
      pads.forEach(flashPad);
      return;
    }
    if (step === 7 && edited.current.has(active)) report.current("playEdit");
    if (step !== 0) return;
    const previous = lastPlayed.current;
    lastPlayed.current = active;
    if (previous === null && active === 1) report.current("playMain");
    if (previous === 1 && active === 2) report.current("switchFill");
    if (previous === 2 && active === 1) report.current("switchMain");
  }

  function updatePattern(padNumber, changed) {
    patterns.current = patterns.current.map((pattern, index) => index === padNumber - 1 ? changed : pattern);
    const original = sequencePatterns[padNumber-1];
    if (changed.some((hits,i) => hits.length !== original[i].length || hits.some(hit => !original[i].includes(hit)))) edited.current.add(padNumber);
    else edited.current.delete(padNumber);
    setDraft(patterns.current);
  }

  function stopPlayback() {
    sound.current?.stop();
    setPlaying(false);
    player.stop();
    lastPlayed.current = null;
    updateSequencePosition(0);
    for (const [control, timer] of flashes.current) {
      clearTimeout(timer);
      delete control.dataset.simFlash;
    }
    flashes.current.clear();
  }

  function activate(id, velocity = 127) {
    if (!lessonHasPanel(lessonId) || !canUseControl(lessonId, id)) return;
    if (panel.current.querySelector(`#${id}`)?.getAttribute("aria-disabled") === "true") return;
    if (id.startsWith("pad-")) {
      const number = Number(id.slice(4));
      if (browser || (sequenceLesson && !seqMode)) return;
      if (seqMode) {
        if (sequenceRecording && playing) return;
        if (tutorialRecording && number !== recordingPad) return;
        player.select(number, playing);
        if (seqBarsLesson) {
          const pattern = recordings.current.get(number);
          setBars(segmentBars.current.get(number) ?? (pattern ? pattern.length / sequencePatterns[0].length : 1));
        }
        updateSequencePosition();
        if (sequenceRecording) syncRecordedHits();
        if (seqBarsLesson && isRecordSlot(number) && !hitsFor(number)) outcome.current?.("empty");
        if (tutorialRecording && number === recordingPad) report.current("selectEmpty");
        if (number === 1 && !playing) report.current("selectMain");
        return;
      }
      if (tutorialRecording && number === recordingPad) return;
      const recordIndex = armed ? sound.current?.recordStep() : null;
      if (Number.isInteger(recordIndex)) {
        const pattern = ensureRecording(player.active);
        if (recordHit(pattern, recordIndex, number)) {
          if (project) project.lastPad = player.active;
          setRecordedHits((count) => count + 1);
          // 疊錄課只計大鼓重播後新錄到的小鼓，避免第二下大鼓提前解鎖。
          if (seqBarsLesson && replayed.current && number === 2) report.current("overdub");
          if (!studioRecording || [1,2].every(n => pattern.some(hits => hits.includes(n)))) report.current("recordHit");
        }
      }
      setPad(number);
      if (rhythm?.playing && number === 1) outcome.current?.("beatHit");
      else if (!armed) outcome.current?.(id);
      setNotice(null);
      if (!studio?.enabled) flashPad(number);
      rhythm?.onHit(number);
      const hit = getSample(number);
      withSound(async audio => {
        await audio.hit({ ...hit, level: hit.level * velocity / 127 });
        if (intro && step === 5 && sound.current === audio) setHeardPad(number);
      });
      return;
    }
    switch (id) {
      case "seq-record":
        if (!sequenceRecording || playing || !isRecordSlot(player.active)) break;
        setArmed(true);
        setSeqMode(false);
        report.current("armRecording");
        break;
      case "play":
        if (rhythm) return !playing && rhythm.play();
        if (playing) break;
        if (intro && (step === 3 || step === 4)) studio.verifyGuide(false);
        if (tutorialRecording && !isRecordSlot(player.active)) break;
        if (isRecordSlot(player.active) && !armed && hitsFor(player.active) === 0) break;
        withSound(async (audio) => {
          loopStarted.current = false;
          replayed.current = false;
          setPlaying(true);
          try {
            await audio.play(getSample, flashPad, {
              bpm: sequenceBpm,
              bars,
              click: armed,
              getFrame(step) {
                const active = player.frame(step);
                const pattern = isRecordSlot(active) ? recordings.current.get(active) : patterns.current[active - 1];
                return sequenceFrame(pattern, active, step);
              },
              onFrame: onSequenceFrame,
            });
            if (sound.current === audio) outcome.current?.(armed ? "recordStart" : "playback", true);
          } catch (error) {
            setPlaying(false);
            throw error;
          }
        });
        break;
      case "stop":
        if (rhythm) return rhythm.stop();
        if (intro && step === 2) studio.verifyGuide(false);
        if (intro && step === 3 && playing) studio.verifyGuide(true);
        outcome.current?.("stop");
        stopPlayback();
        if (sequenceRecording) {
          setArmed(false);
          setSeqMode(true);
          if (recordedHits) report.current("stopRecording");
        }
        break;
      case "sample":
        if (intro && step === 4 && !playing) studio.verifyGuide(true);
        outcome.current?.("sample");
        setSeqMode(false);
        toggleBrowser(false);
        setNotice(null);
        break;
      case "seq":
        if (sequenceRecording && armed) break;
        setSeqMode(true);
        toggleBrowser(false);
        report.current("seq");
        break;
      case "sample-select":
        outcome.current?.(browser ? "closeBrowser" : "openBrowser");
        setSeqMode(false);
        toggleBrowser(!browser);
        setNotice(null);
        break;
      case "b1":
        if (rhythm?.speed) break;
        if (browser && folder !== null) {
          setSelection(folder);
          setFolder(null);
        }
        break;
      case "b2":
        if (browser) {
          setExternalDrive(!externalDrive);
          toggleBrowser(true);
        }
        break;
      case "b3":
        if (browser && folder !== null) setPreview(!preview);
        break;
      case "minus":
        browseSamples(-1);
        break;
      case "plus":
        browseSamples(1);
        break;
      case "encoder":
        if (lessonId === "mpc-controls") outcome.current?.("encoder");
        if (!browser || !items.length) break;
        if (replace && folder !== null && step < 5) break;
        if (folder === null) {
          if (driveFolders[selection].name === "Snares") outcome.current?.("openSnares");
          setFolder(selection);
          setSelection(0);
          if (preview) withSound((audio) => audio.hit(driveFolders[selection].samples[0]));
        } else {
          assignments.current[pad] = items[selection].id;
          if (driveFolders[folder].name === "Snares" && pad === 2) outcome.current?.("loadSnare");
          setNotice("simulationLoaded");
        }
        break;
    }
  }

  function capture(control, pointerId) {
    try {
      control.setPointerCapture(pointerId);
    } catch {
      // 合成事件沒有作用中的指標時仍保留按下滑鼠或鍵盤狀態。
    }
  }

  function startGesture(event) {
    const control = controlFromEvent(event);
    if (!control || event.button !== 0) return;
    const id = control.id;
    if (id === "b1" && rhythm?.speed) {
      holdPointer.current = event.pointerId;
      rhythm.setHoldingB1(true);
      capture(control, event.pointerId);
      return;
    }
    if (id.startsWith("pad-")) {
      activate(id);
      return;
    }
    if (id === "fader" && sampleView) {
      const { top, height } = control.querySelector("rect:nth-of-type(2)").getBoundingClientRect();
      gesture.current = { id: event.pointerId, control: "fader", top, height, moved: true };
      capture(control, event.pointerId);
      dragGesture(event);
      return;
    }
    if (!knobs.includes(id) || (id === "k1" && !(barsLesson || seqBarsLesson))) return;
    const face = control.querySelector("use, circle");
    const { left, top, width, height } = face.getBoundingClientRect();
    const drag = {
      id: event.pointerId, control: id,
      x: event.clientX, y: event.clientY,
      centerX: left + width / 2, centerY: top + height / 2,
      deadRadius: Math.max(4, Math.min(width, height) * 0.15),
      volume: id === "k1" ? padDb : volume, remainder: 0, moved: false,
      released: false, cancelled: false,
    };
    drag.angle = knobAngle(event, drag);
    gesture.current = drag;
    capture(control, event.pointerId);
  }

  function dragGesture(event) {
    const drag = gesture.current;
    if (!drag || drag.released || event.pointerId !== drag.id) return;
    if (drag.control === "fader") {
      const fraction = (event.clientY - drag.top) / drag.height;
      changePadVolume(Math.round(maxPadDb - fraction * (maxPadDb - muteDb)));
      return;
    }
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4) return;
    drag.moved = true;
    const previous = drag.angle;
    drag.angle = knobAngle(event, drag);
    if (previous === null || drag.angle === null) return;
    // 跨過 ±180° 時仍沿原方向繼續轉，避免數值突然跳動。
    const degrees = (drag.angle - previous + 540) % 360 - 180;
    if (drag.control === "main-volume") {
      drag.volume = clamp(drag.volume + degrees / 2.7, 0, 100);
      changeVolume(Math.round(drag.volume));
      return;
    }
    drag.remainder += degrees;
    const steps = Math.trunc(drag.remainder / 18);
    if (!steps) return;
    drag.remainder -= steps * 18;
    if (drag.control === "k1") {
      if (barsLesson) rhythm.choose(stepBars(rhythm.count, steps));
      else chooseBars(stepBars(bars, steps));
    } else turnEncoder(steps);
  }

  function click(event) {
    const control = controlFromEvent(event);
    const id = control?.id;
    if (!id) return;
    if (id.startsWith("pad-") && event.detail > 0) return;
    const drag = gesture.current;
    if (drag?.control === id && drag.released) {
      gesture.current = null;
      if (drag.moved || drag.cancelled) return;
    }
    activate(id);
  }

  function keydown(event) {
    const control = controlFromEvent(event);
    const id = control?.id;
    if (!id) return;
    if (id === "b1" && rhythm?.speed) {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (!event.repeat) {
          holdKey.current = event.key;
          rhythm.setHoldingB1(true);
        }
      } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        turnEncoder(event.key === "ArrowRight" ? 1 : -1);
      }
      return;
    }
    const directions = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 };
    const direction = directions[event.key];
    if (id === "main-volume" && (direction || event.key === "Home" || event.key === "End")) {
      event.preventDefault();
      changeVolume(direction ? volume + direction * 5 : event.key === "Home" ? 0 : 100);
    } else if (id === "fader" && sampleView && (direction || event.key === "Home" || event.key === "End")) {
      event.preventDefault();
      changePadVolume(direction ? padDb + direction * 3 : event.key === "Home" ? muteDb : maxPadDb);
    } else if (id === "k1" && (barsLesson || seqBarsLesson) && (direction || event.key === "Home" || event.key === "End")) {
      event.preventDefault();
      const next = direction ? stepBars(barsLesson ? rhythm.count : bars, direction) : event.key === "Home" ? 1 : 128;
      if (barsLesson) rhythm.choose(next);
      else chooseBars(next);
    } else if (id === "encoder" && direction) {
      event.preventDefault();
      turnEncoder(direction);
    } else if (id !== "main-volume" && id !== "fader" && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (!event.repeat) activate(id);
    }
  }

  function keyup(event) {
    if (event.key !== holdKey.current) return;
    releaseHold();
  }

  function focusOut(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) releaseHold();
  }

  function pointerUp(event) {
    if (gesture.current?.id === event.pointerId) gesture.current.released = true;
    if (holdPointer.current === event.pointerId) releaseHold(event.pointerId);
  }

  function pointerCancel(event) {
    if (gesture.current?.id === event.pointerId) {
      gesture.current.released = true;
      gesture.current.cancelled = true;
    }
    if (holdPointer.current === event.pointerId) releaseHold(event.pointerId);
  }

  function lostCapture(event) {
    if (event.target.id === "b1") releaseHold();
    const drag = gesture.current;
    if (drag && drag.id === event.pointerId && !drag.released) {
      drag.released = true;
      drag.cancelled = true;
    }
  }

  function studioControl({ id, gesture, delta, value, velocity, shift }) {
    if (!canUseControl(lessonId, id) || shift) return;
    if (id === "b1" && rhythm?.speed) {
      rhythm.setHoldingB1(gesture === "down");
      return;
    }
    if (gesture === "up" || (gesture === "down" && id === "b1")) return;
    if (gesture !== "turn") {
      activate(id, velocity);
      return;
    }
    if (id === "main-volume") {
      const next = Math.round(value);
      if (intro && step === 1) studio.verifyGuide(next > initialVolume.current);
      if (next !== volume) outcome.current?.(next > volume ? "louder" : "quieter");
      changeVolume(next);
    }
    if (id === "fader" && sampleView) changePadVolume(Math.round(muteDb + value / 100 * (maxPadDb - muteDb)));
    if (id !== "encoder" && id !== "k1") return;
    const turns = turnRemainder.current;
    if (id === "encoder" && rhythm?.speed && !rhythm.holdingB1) return;
    // 反向轉動時，不讓上一次未滿一格的位移抵消第一格。
    if (turns[id] * delta < 0) turns[id] = 0;
    turns[id] += delta / (id === "encoder" ? 0.15 : 6);
    const steps = Math.trunc(turns[id] + Math.sign(turns[id]) * 0.00001);
    if (!steps) return;
    turns[id] -= steps;
    if (id === "encoder") {
      if (lessonId === "mpc-controls") outcome.current?.("encoder");
      if (rhythm?.holdingB1 && clamp(rhythm.bpm+steps,60,120) !== rhythm.bpm) outcome.current?.("bpmTurn");
      turnEncoder(steps);
    } else if (barsLesson) {
      const next = stepBars(rhythm.count, steps);
      if (next !== rhythm.count && seqMode) outcome.current?.("barsTurn");
      rhythm.choose(next);
    } else if (seqBarsLesson) {
      const next = stepBars(bars, steps);
      if (seqMode && recordingSlot && !recordedHits && next === 1) outcome.current?.("oneBar");
      chooseBars(next);
    }
  }

  const surface = (
      <div ref={embedded ? panel : undefined} className={embedded ? "learn-sim-panel learn-reference-panel" : "learn-sim-panel"} hidden={rear && !embedded && !studio?.enabled}>
        <div dangerouslySetInnerHTML={topMarkup} onClick={click} onKeyDown={keydown}
          onPointerDown={startGesture} onPointerMove={dragGesture}
          onLostPointerCapture={lostCapture} onKeyUp={keyup} onBlur={focusOut}
          onPointerUp={pointerUp} onPointerCancel={pointerCancel} />
        <StudioPanel targets={targets} volume={volume} onControl={studioControl} sequenceLights={sequenceLights}
          fader={sampleView ? (padDb - muteDb) * 100 / (maxPadDb - muteDb) : 50} />
        {rhythm?.screen || (studioSequence
          ? <FillScreen active={active} tick={position.step} playing={playing} armed={armed} bars={1} tempo={sequenceBpm} setup quantization={studioRecording ? "1/4" : "1/16"} />
          : recordingView || seqMode
          ? <SequenceScreen position={position} playing={playing} tempo={tempoText} name={sectionName}
              recording={recordingView && { section: recordingSlot ? null : section, armed, hits: recordedHits }} />
          : browser
            ? <BrowserScreen inFolder={folder !== null} external={externalDrive} preview={preview} items={items} selection={selection} loaded={assignments.current[pad]} />
            : <SampleScreen pad={pad} name={sample.name} waveform={waveform} level={(padDb - muteDb) / (maxPadDb - muteDb)} />)}
        {embedded && notice && <span role="status">{t(notice)}</span>}
      </div>
  );
  if (embedded) return surface;
  return (
    <div className="learn-simulator">
    <figure ref={panel} className="mp" id="learn-machine" tabIndex={-1} aria-describedby="learn-machine-hint">
      {surface}
      {rear && !studio?.enabled && <div dangerouslySetInnerHTML={rearMarkup} />}
    </figure>
      <div className="learn-sim-notes">
        <p id="learn-machine-hint">{t(recordingLesson ? "recordingPracticeHint" : rear ? "highlightHint" : "simulationHint")}</p>
        {!rear && <p role="status" className="learn-sim-status" data-recorded-hits={recordingLesson ? recordedHits : undefined}>
          {t(playing ? "simulationPlaying" : "simulationStopped", { volume })}
          {" · "}{recordingLesson ? t(armed ? (playing ? "sequenceRecording" : "sequenceArmed") : "sequenceRecorded", { count: recordedHits }) : seqMode
            ? t("sequenceCurrent", { name: sectionName })
            : browser ? t("simulationSelected", {
              drive: t(externalDrive ? "simulationExternal" : "simulationInternal"), sample: items[selection]?.name ?? "—",
            }) : t("simulationPad", { pad, sample: sample.name })}
          {seqMode && position.queued && ` · ${t("sequenceQueued", { pad: position.queued })}`}
          {sampleView && ` · ${t("simulationPadVolume", { level: padDbText })}`}
          {notice && ` · ${t(notice, { pad, sample: sample.name })}`}
        </p>}
        <a className="learn-jump" href="#learn-instruction">{t("seeInstruction")}</a>
      </div>
      {sequenceLesson && <SequenceEditor visible={practice} patterns={draft} playing={playing}
        position={position} onChange={updatePattern} />}
    </div>
  );
}
