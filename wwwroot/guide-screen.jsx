import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FillScreen, MpcScreen, SampleRecordScreen, VinylStrip } from "./mpc-screen.jsx";
import { padIds } from "./lesson-controls.js";
import { mainPattern } from "./learn-sequences.js";
import { createSimulatorAudio } from "./learn-simulator-audio.js";
import { soundLibrary, tutorialPads } from "./audio/sound-library.js";
import { TrimScreen, SampleName, StartControl, EndControl, LoopControl, Tab } from "./trim-screen.js";
import { t } from "./i18n.js";
import { midiSetupLesson } from "./course-plan.js";

const projectKeys = ["shift", "pad-16", "encoder", "b1"];
const bankSounds = ["demo-kick", "demo-snare", "demo-hat", "low-perc", "high-perc", "deep-kick", "bright-snare", "tight-hat"];
function padSound(pad, bank) {
  if (!bank) return tutorialPads[(pad - 1) % tutorialPads.length];
  return bankSounds[("ABCDEFGH".indexOf(bank) + pad - 1) % bankSounds.length];
}
const keys = {
  "midi-setup": ["shift", "pad-8", "encoder"],
  "tutorial-05": projectKeys,
  i02: projectKeys,
  "tutorial-06": ["sample-record", "stop", "k1", ...padIds],
  "tutorial-07": ["shift", "sample", "loop", "k1", "k2", "encoder", ...padIds],
  "tutorial-08": ["shift", "pad-fx", "knob-fx", "seq", "encoder", "minus", "plus", "k1", "k2", "k3", "play", "stop", "pad-1", "pad-2", "pad-4"],
};
const sources = ["Mic", "Rear", "Rear L", "Resample", "USB", "USB L", "USB R"];
const channels = Array.from({length: 16}, (_, i) => String(i + 1));
const sync = ["Off", "Midi Clock", "MTC"];
const midiOptions = [["External", "USB"], ["All", ...channels], channels, ["Off", "On"], ["Never", "Always", "Empty"], sync, sync];
const menus = {
  projects: ["Demos", "Kits", "User"],
  kits: ["Deep Kit"],
  midi: ["MIDI Port", "MIDI In Channel", "MIDI Out Channel", "Pad MIDI In", "Pad MIDI Out", "MIDI Sync In", "MIDI Sync Out"],
  project: ["Load Project", "Save Project", "New Project", "SD Card Access"],
  fader: ["Pad Volume", "Pad Pan", "Pad Tune", "Pad Amp Attack", "Pad Amp Decay", "Pad Filter Cutoff", "Kit Volume"],
  select: ["LP Filter", "BP Filter", "Bus Compressor", "Limiter", "Pumper", "Transient"],
};

// 對照 Akai Project、Fader、Knob FX 的可見選項。沒有實機圖的子頁不代入其他畫面。
export function useGuideScreen(lessonId, panel, studio) {
  const allowed = keys[lessonId];
  const bankLesson = lessonId === "i01" && studio?.enabled;
  const [bank, setBank] = useState("A");
  const [sampleBank, setSampleBank] = useState();
  const firstBank = useRef(null);
  const sampleLesson = lessonId === "tutorial-06";
  const [view, setView] = useState(sampleLesson && studio?.step > 0 ? 0 : null);
  const [row, setRow] = useState(0);
  const projectStep = lessonId === "tutorial-05" ? studio?.step : undefined;
  const kitStep = lessonId === "i02" && studio?.enabled ? studio.step : -1;
  const heardKit = useRef(new Set());
  const [loadedKit,setLoadedKit] = useState(false);
  const [draft,setDraft] = useState("Project");
  const [cursor,setCursor] = useState(0);
  useLayoutEffect(() => {
    if (kitStep < 0) return;
    heardKit.current.clear();
    setLoadedKit(kitStep >= 2);
    if (kitStep === 3 && view === "trim") return;
    open([null,"project","kits",null,"project"][kitStep]);
    if (kitStep === 4) setRow(1);
  },[kitStep]);
  useEffect(() => {
    if (view !== "loadingKit" || kitStep !== 1) return;
    const timer = setTimeout(() => {
      setLoadedKit(true);
      setView("kits");
      studio.verifyGuide(true);
    },500);
    return () => clearTimeout(timer);
  },[view,kitStep]);
  useLayoutEffect(() => {
    if (lessonId === "i02" && studio?.enabled && studio.step === 0) {
      studio.verifyGuide(view === "project" && menus.project[row] === "Load Project");
    }
    if (kitStep === 4) studio.verifyGuide(view === "projects" && menus.projects[row] === "User");
  }, [lessonId, studio?.enabled, studio?.step, view, row]);
  useLayoutEffect(() => {
    if (projectStep == null) return;
    // 接續進度或退回上一步時，還原該步操作前的選單。
    setView([null, "project", "project", "confirm"][projectStep]);
    setRow([0, 0, 1, 2][projectStep]);
    remainder.current = 0;
  }, [projectStep]);
  const [shifted, setShifted] = useState(false);
  const [input, setInput] = useState(0);
  const [sourceTurned, setSourceTurned] = useState(false);
  const [padStopped, setPadStopped] = useState(false);
  useLayoutEffect(() => {
    if (!sampleLesson) return;
    setSourceTurned(false);
    setPadStopped(false);
  }, [sampleLesson, studio?.step]);
  useLayoutEffect(() => {
    if (!sampleLesson) return;
    const ready = view === 0;
    const mic = sources[input] === "Mic";
    studio.verifyGuide([
      ready,
      ready && sourceTurned && mic,
      view > 0 && mic,
      ready && padStopped && mic,
    ][studio.step]);
  }, [sampleLesson, studio?.step, view, input, sourceTurned, padStopped]);
  const [phaser, setPhaser] = useState([.53, .4, .53]);
  const [pressure, setPressure] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [heardFx, setHeardFx] = useState(false);
  const [changed, setChanged] = useState(0);
  const playback = useRef(0);
  const fxStep = lessonId === "tutorial-08" && studio?.step === 1;
  const vinylStep = lessonId === "tutorial-08" && studio?.enabled && studio.step === 2;
  const [vinyl,setVinyl]=useState(null);
  useLayoutEffect(()=>{
    setVinyl(null);
    if (vinylStep) void sample(4,false);
  },[vinylStep]);
  useEffect(()=>{
    if (vinyl !== "popup") return;
    const timer=setTimeout(()=>setVinyl("on"),1400);
    return ()=>clearTimeout(timer);
  },[vinyl]);
  const selectStep = lessonId === "tutorial-08" && studio?.step === 4;
  const [browsedFx, setBrowsedFx] = useState(false);
  useLayoutEffect(() => {
    if (selectStep) studio.verifyGuide(view === "select" && browsedFx && menus.select[row] === "BP Filter");
    else setBrowsedFx(false);
  }, [selectStep, view, row, browsedFx]);
  const flexStep = lessonId === "tutorial-08" && studio?.step >= 5;
  const [flex, setFlex] = useState({ loop: false, mix: .5, active: false, adjusted: false, cleared: false });
  const flexLive = useRef(flex);
  const [beat, setBeat] = useState(0);
  useLayoutEffect(() => {
    flexLive.current = flex;
    if (!flexStep) return;
    const passed = studio.step === 5 ? flex.loop && flex.active && flex.adjusted && flex.mix > 0 : flex.cleared;
    studio.verifyGuide(view === "flex" && playing && passed);
  }, [flex, playing, flexStep, view, studio?.step]);
  useLayoutEffect(() => {
    if (!flex.active || flex.loop) return;
    // 示範節奏為 120 BPM，One Shot 播放一小節。
    const timer = setTimeout(() => setFlex(old => ({ ...old, active: false })), 2000);
    return () => clearTimeout(timer);
  }, [flex.active, flex.loop]);
  useLayoutEffect(() => {
    if (lessonId !== "tutorial-08") return;
    if (studio.step === 0) studio.verifyGuide(view === "effects");
    if (fxStep) studio.verifyGuide(view === "effects" && heardFx && !pressure && changed === 7);
  }, [lessonId, studio?.step, view, heardFx, pressure, changed]);
  useLayoutEffect(() => {
    if (playing && view === "effects") audio.current.setPhaser(pressure, phaser);
  }, [playing, pressure, phaser, view]);
  function stopBeat() {
    playback.current++;
    audio.current?.stop();
    setPlaying(false);
    setBeat(0);
    setFlex(old => ({ ...old, active: false, adjusted: false, cleared: false }));
    setPressure(0);
  }
  useLayoutEffect(() => {
    if (lessonId === "tutorial-08") {
      if (fxStep && view !== "effects") setView("effects");
      stopBeat();
      setChanged(0);
      setHeardFx(false);
    }
  }, [lessonId, fxStep, flexStep, view]);
  async function playBeat() {
    if (playing) return;
    const token = ++playback.current;
    try {
      const player = audio.current ??= createSimulatorAudio(.45, false);
      if (bankLesson) {
        await player.play(pad => ({ id: tutorialPads[pad - 1], level: .7 }), null, {
          getFrame: step => ({ step, pads: mainPattern[step] }),
          onFrame: frame => setBeat(frame.step),
        });
      } else if (view === "flex") {
        // 以原鼓組重觸小鼓示範 Snare Repeat；0 代表濕聲。
        await player.play(pad => {
          const { active, mix } = flexLive.current;
          const level = pad === 0 ? mix : active ? 1 - mix : 1;
          return { id: tutorialPads[pad === 0 ? 1 : pad - 1], level: .7 * level };
        }, null, {
          getFrame: step => ({ step, pads: flexLive.current.active ? [...mainPattern[step], 0] : mainPattern[step] }),
          onFrame: frame => setBeat(frame.step + 1),
        });
      } else await player.play(pad => ({ id: tutorialPads[pad - 1], level: .7 }), () => {});
      if (token === playback.current && audio.current === player) {
        setAudioError(false);
        setPlaying(true);
      }
    } catch {
      if (token === playback.current) setAudioError(true);
    }
  }
  const [filter, setFilter] = useState([1, 0]);
  const [midi, setMidi] = useState([0, 0, 0, 0, 1, 0, 0]);
  const [editing, setEditing] = useState(false);
  const drag = useRef(null);
  const remainder = useRef(0);
  const midiStep = lessonId === "midi-setup" && studio?.enabled ? studio.step : null;
  const previousMidiStep = useRef(null);
  useLayoutEffect(() => {
    const previous = previousMidiStep.current;
    previousMidiStep.current = midiStep;
    if (midiStep == null) return;
    remainder.current = 0;
    if (previous !== null && midiStep === previous + 1) return;
    // 返回或重開時，還原這一步開始前的選列、數值和編輯狀態。
    const values = [0, 0, 0, 0, 1, 0, 0];
    let selected = 0;
    midiSetupLesson.settings.forEach(([name,target],i) => {
      if (midiStep >= 4*i+2) selected = menus.midi.indexOf(name);
      if (midiStep >= 4*i+4) values[selected] = midiOptions[selected].indexOf(target);
    });
    setMidi(values);
    setRow(selected);
    setView(midiStep ? "midi" : null);
    setEditing(midiStep > 0 && (midiStep-1)%4 >= 2);
  }, [midiStep]);
  const knobTravel = useRef(0);
  const audio = useRef(null);
  const [waves, setWaves] = useState(null);
  const [trimPad, setTrimPad] = useState(1);
  const tuneStep = lessonId === "tutorial-07" && studio?.enabled ? studio.step : -1;
  const [tuning,setTuning] = useState(false);
  const [fader,setFader] = useState(50);
  const firstPitch = useRef(null);
  useLayoutEffect(() => {
    firstPitch.current = null;
    if (tuneStep === 5) {
      setView("fader");
      setRow(2);
      setTuning(true);
    } else if (tuneStep === 4) {
      setTuning(false);
      setFader(50);
      setView("trim");
    }
  }, [tuneStep]);
  useLayoutEffect(() => {
    if (tuneStep === 4) studio.verifyGuide(view === "fader" && tuning && row === 2);
  }, [tuneStep,view,tuning,row]);
  const [ranges, setRanges] = useState({});
  const trim = ranges[trimPad] ?? { start: 0, end: 1 };
  const kitSound = pad => kitStep >= 2 && loadedKit ? bankSounds[(pad+4)%bankSounds.length] : null;
  const soundId = kitSound(trimPad) ?? padSound(trimPad, sampleBank);
  const [audioError, setAudioError] = useState(false);
  const [loopPads, setLoopPads] = useState({});
  const loops = useRef(new Map());
  const stoppedPad = useRef(null);
  useLayoutEffect(() => {
    stoppedPad.current = null;
    return () => {
      for (const entry of loops.current.values()) entry.stop?.();
      loops.current.clear();
    };
  }, [studio?.step]);
  useLayoutEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);
  const [audition, setAudition] = useState(null);
  useLayoutEffect(() => {
    if (lessonId !== "tutorial-07" || studio?.step > 2) return;
    const adjusted = trim.start > 0 && trim.end < 1;
    const heard = audition?.step === studio.step && audition.pad === trimPad && audition.range === ranges[trimPad];
    studio.verifyGuide(view === "trim" && (studio.step === 0 ? heard : adjusted && (studio.step === 1 || heard)));
  }, [lessonId, studio?.step, view, trimPad, ranges, audition]);

  async function sample(pad, play, selectedBank, semitones) {
    if (semitones === undefined) open("trim");
    setSampleBank(selectedBank);
    setTrimPad(pad);
    setAudioError(false);
    const looping = play && loopPads[pad];
    if (looping && loops.current.has(pad)) {
      const entry = loops.current.get(pad);
      entry.stop?.();
      loops.current.delete(pad);
      stoppedPad.current = entry.stop ? pad : null;
      return;
    }
    const entry = {};
    if (looping) {
      stoppedPad.current = null;
      loops.current.set(pad, entry);
    }
    try {
      const player = audio.current ??= createSimulatorAudio(.65, false);
      const id = kitSound(pad) ?? padSound(pad, selectedBank);
      const [paths, stop] = await Promise.all([waves ?? player.waveforms(),
        play && player.hit({ id, trim: { ...ranges[pad], loop: looping, semitones } })]);
      if (looping) {
        // 載入期間可能已停止或離開課程。
        if (loops.current.get(pad) !== entry) return stop?.();
        if (!stop) throw new Error("無法啟動循環");
        entry.stop = stop;
      }
      if (audio.current !== player) return;
      if (semitones !== undefined) {
        firstPitch.current ??= semitones;
        if (semitones !== firstPitch.current) studio.verifyGuide(true);
      }
      setWaves(paths);
      // 單次鼓聲播放成功時不回傳停止函式。
      if (kitStep === 2 && play && stop !== false) {
        heardKit.current.add(pad);
        studio.verifyGuide(heardKit.current.has(1) && heardKit.current.has(2));
      }
      if (bankLesson && studio.step === 3 && play && pad === 1) {
        firstBank.current ??= selectedBank;
        studio.verifyGuide(firstBank.current !== selectedBank);
      }
      if (play) setAudition({ step: studio.step, pad, range: ranges[pad] });
    } catch {
      if (loops.current.get(pad) === entry) loops.current.delete(pad);
      setAudioError(true);
    }
  }
  useLayoutEffect(() => {
    for (const id of allowed ?? []) {
      const key = panel.current.querySelector(`#${id}`);
      key.dataset.guideKey = id;
      key.setAttribute("role", "button");
      key.setAttribute("aria-label", id.replace("-", " ").toUpperCase());
      key.setAttribute("tabindex", "0");
    }
  }, [allowed]);
  useLayoutEffect(() => {
    if (allowed?.includes("shift")) panel.current.querySelector("#shift").setAttribute("aria-pressed", String(shifted));
  }, [allowed, shifted]);

  function open(name) {
    if (projectStep != null && name === "project") studio.verifyGuide(projectStep === 0);
    if (selectStep) setBrowsedFx(false);
    knobTravel.current = 0;
    setEditing(false);
    remainder.current = 0;
    setRow(0);
    setView(name);
  }
  function turn(amount, id = "encoder", fromButton = false) {
    if (view === "flex" && amount) {
      if (id === "k1") setFlex(old => ({ ...old, loop: amount > 0 }));
      if (id === "k3") setFlex(old => {
        const mix = Math.max(0, Math.min(1, old.mix + amount / 100));
        return { ...old, mix, adjusted: old.adjusted || (old.active && old.loop && mix !== old.mix) };
      });
      return;
    }
    if (view === "trim" && (id === "k1" || id === "k2")) {
      setRanges(old => {
        const { start = 0, end = 1 } = old[trimPad] ?? {};
        const next = id === "k1"
          ? { start: Math.max(0, Math.min(end - .01, start + amount / 100)), end }
          : { start, end: Math.min(1, Math.max(start + .01, end + amount / 100)) };
        return { ...old, [trimPad]: { ...next, active: id } };
      });
      return;
    }
    if (id !== "encoder") {
      const source = view === 0 && id === "k1";
      if (source || (view === "effects" && id === "k2")) {
        // 依旋轉距離換檔，避免同一次拖曳因事件數不同而跳格。
        const interval = source ? 8 : 10;
        if (amount * knobTravel.current < 0) knobTravel.current = 0;
        knobTravel.current += amount;
        const steps = Math.trunc(knobTravel.current / interval);
        if (!steps) return;
        if (!source && heardFx && playing && (steps > 0 ? phaser[1] < 1 : phaser[1] > 0)) setChanged(mask => mask | 2);
        knobTravel.current -= steps * interval;
        if (source) {
          setSourceTurned(true);
          setInput(old => Math.max(0, Math.min(sources.length - 1, old + steps)));
        }
        else setPhaser(([feedback, speed, range]) => [feedback, Math.max(0, Math.min(10, Math.round(speed * 10) + steps)) / 10, range]);
      } else if (view === "select" && (id === "k1" || id === "k2")) {
        const knob = id === "k1" ? 0 : 1;
        setFilter(old => old.map((value, i) => i === knob
          ? Math.max(0, Math.min(1, value + amount / 100)) : value));
      } else if (view === "effects") {
        const knob = Number(id.slice(1)) - 1;
        if (heardFx && playing && amount && (amount > 0 ? phaser[knob] < 1 : phaser[knob] > 0)) setChanged(mask => mask | (1 << knob));
        setPhaser(old => old.map((value, i) => i === knob
          ? Math.max(0, Math.min(1, value + amount / 100)) : value));
      }
      return;
    }
    if (!menus[view]) return;
    if (amount * remainder.current < 0) remainder.current = 0;
    remainder.current += amount;
    const steps = Math.trunc(remainder.current + Math.sign(remainder.current) * .00001);
    remainder.current -= steps;
    if (!steps) return;
    if (view === "midi" && editing) {
      const value = Math.max(0, Math.min(midiOptions[row].length - 1, midi[row] + steps));
      setMidi(old => old.map((previous, i) => i === row ? value : previous));
      return value;
    }
    const next = Math.max(0, Math.min(menus[view].length - 1, row + steps));
    if (projectStep === 1) studio.verifyGuide(menus.project[next] === "Save Project");
    if (selectStep && view === "select" && next !== row) setBrowsedFx(!fromButton);
    setRow(next);
    return next;
  }
  useLayoutEffect(() => {
    if (!bankLesson) return;
    firstBank.current = null;
    if (studio.step < 3) setView(null);
    if (studio.step !== 1) stopBeat();
  }, [bankLesson, studio?.step]);
  useLayoutEffect(() => {
    if (!bankLesson) return;
    if (studio.step === 0) studio.verifyGuide(playing);
    if (studio.step === 2) studio.verifyGuide(view === "trim" && !!waves && !audioError);
  }, [bankLesson, studio?.step, playing, view, waves, audioError]);
  function control({ id, gesture, shift, delta, value, source, velocity, bank: nextBank }, settings, step) {
    if (vinylStep) {
      if (shift || gesture === "up" || gesture === "cancel") return;
      if (id === "knob-fx" && !vinyl) setVinyl("popup");
      if (id === "seq" && vinyl) {
        setVinyl("sequence");
        studio.verifyGuide(true);
      }
      return;
    }
    if (kitStep >= 3) {
      if (gesture === "up" || gesture === "cancel") return;
      if (shift && id === "pad-16") {
        studio.verifyGuide(false);
        open("project");
        return;
      }
      if (shift) return;
      if (view === "projectName") {
        if (id === "b1") {
          open("project");
          setRow(1);
          studio.verifyGuide(draft !== "Project");
        } else if (id === "encoder" && gesture === "turn") {
          const amount = delta/.15;
          if (amount * remainder.current < 0) remainder.current = 0;
          remainder.current += amount;
          const steps = Math.trunc(remainder.current + Math.sign(remainder.current)*.00001);
          remainder.current -= steps;
          if (!steps) return;
          const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
          setDraft(old => old.slice(0,cursor) + chars.at((chars.indexOf(old[cursor])+steps)%chars.length) + old.slice(cursor+1));
        } else if (id === "plus" || id === "minus" || (id === "encoder" && gesture === "press")) {
          remainder.current = 0;
          setCursor(Math.max(0,Math.min(draft.length-1,cursor+(id==="minus"?-1:1))));
        }
        return;
      }
      if (id !== "encoder") return;
      if (gesture === "turn") {
        if (kitStep === 3) studio.verifyGuide(false);
        return turn(delta/.15);
      }
      if (gesture !== "press" || view !== "project") return;
      if (kitStep === 3 && row === 1) {
        studio.verifyGuide(false);
        setDraft("Project");
        setCursor(0);
        open("projectName");
      }
      if (kitStep === 4 && row === 0) open("projects");
      return;
    }
    if (kitStep === 1 || kitStep === 2) {
      if (shift || gesture === "up" || view === "loadingKit") return;
      if (kitStep === 2) {
        if (id === "sample") void sample(1,false);
        if (view === "trim" && padIds.includes(id)) void sample(Number(id.slice(4)),true);
        return;
      }
      if (id === "encoder" && gesture === "turn") return turn(delta/.15);
      if (id === "encoder" && gesture === "press") {
        if (view === "project" && row === 0) open("projects");
        if (view === "projects" && row === 1) open("kits");
      }
      if (id === "b1" && view === "kits") {
        studio.verifyGuide(false);
        open("projects");
        setRow(1);
      }
      if (id === "b3" && view === "kits" && !loadedKit) open("loadingKit");
      else if (id === "b3" && view === "kits") studio.verifyGuide(true);
      return;
    }
    if (tuneStep === 5) {
      if (id === "fader" && Number.isFinite(value)) setFader(value);
      if (id === `pad-${trimPad}` && gesture === "down" && !shift)
        void sample(trimPad,true,undefined,Math.round((fader-50)*24/50));
      return;
    }
    if (tuneStep === 4 && view === "fader" && id === "encoder" && gesture === "press") {
      if (row === 2) setTuning(true);
      return;
    }
    if (bankLesson) {
      if (gesture === "up") return;
      if (id === "play" && step <= 1) {
        if (step === 1) studio.verifyGuide(false);
        void playBeat();
      }
      if (id === "stop" && step <= 1) {
        if (step === 1 && playing) studio.verifyGuide(true);
        stopBeat();
      }
      if (id === "sample" && step >= 2) void sample(trimPad, false, bank);
      if (step === 3 && id === "pad-bank" && nextBank) setBank(nextBank);
      if (step === 3 && padIds.includes(id)) void sample(Number(id.slice(4)), true, bank);
      return;
    }
    if (lessonId === "tutorial-08" && view === "effects" && id === "pad-4") {
      if (gesture === "up") setPressure(0);
      else if (playing && !shift) {
        if (gesture === "pressure" && Math.abs(velocity - 100) >= 10) setHeardFx(true);
        setPressure((velocity ?? 100) / 127);
      }
      return;
    }
    if (!allowed?.includes(id) || gesture === "up") return;
    if (midiStep > 0 && id !== "encoder") return false;
    if (id === "encoder" && lessonId === "midi-setup" && step > 0) {
      if (view !== "midi") return false;
      const [name, target] = settings[Math.floor((step - 1) / 4)];
      const phase = (step - 1) % 4;
      if (gesture === "turn") {
        const next = turn(delta / .15);
        if (next == null) return false;
        return editing ? phase === 2 && menus.midi[row] === name && midiOptions[row][next] === target
          : phase === 0 && menus.midi[next] === name;
      }
      if (phase === 0 || phase === 2) return false;
      remainder.current = 0;
      const valid = menus.midi[row] === name && (editing
        ? phase === 3 && midiOptions[row][midi[row]] === target : phase === 1);
      if (valid) setEditing(!editing);
      return valid;
    }
    if (gesture === "turn") return turn(id === "encoder" ? delta / .15 : delta, id);
    if (id === "shift") {
      if (!source) setShifted(value => !value);
      return;
    }
    setShifted(false);
    if (shift || shifted) {
      if (id === "pad-8") open("midi");
      if (id === "pad-16") open("project");
      if (id === "pad-9") open("fader");
      if (id === "knob-fx") open("select");
      if (id === "pad-fx") open("flex");
      return;
    }
    if (id === "sample") void sample(trimPad, false);
    if (id === "loop") {
      const enabled = !loopPads[trimPad];
      if (view !== "trim") void sample(trimPad, false);
      loops.current.get(trimPad)?.stop?.();
      loops.current.delete(trimPad);
      setLoopPads(old => ({ ...old, [trimPad]: enabled }));
      if (studio.step === 3) studio.verifyGuide(!enabled && stoppedPad.current === trimPad && !loops.current.size);
      stoppedPad.current = null;
    }
    if (view === "trim" && padIds.includes(id)) void sample(Number(id.slice(4)), true);
    if (id === "encoder" && view === "midi") {
      remainder.current = 0;
      setEditing(value => !value);
    }
    if (id === "encoder" && view === "project" && row === 2) {
      setView("confirm");
      if (projectStep != null) studio.verifyGuide(projectStep === 2);
    }
    if (id === "b1" && view === "confirm") {
      setView("project");
      if (projectStep != null) studio.verifyGuide(projectStep === 3);
    }
    if (id === "pad-fx") open("effects");
    if (view === "flex" && playing) {
      if (id === "pad-2") setFlex(old => ({ ...old, active: true, cleared: false }));
      if (id === "pad-1") setFlex(old => ({ ...old, active: false, adjusted: false, cleared: old.active || old.cleared }));
    }
    if (lessonId === "tutorial-08" && id === "play") {
      if ((fxStep && view === "effects") || view === "flex") void playBeat();
    }
    if (lessonId === "tutorial-08" && id === "stop") stopBeat();
    if (id === "plus" || id === "minus") turn(id === "plus" ? 1 : -1, "encoder", true);
    if (sampleLesson && (id === "sample-record" || id === "stop")) {
      setPadStopped(false);
      setSourceTurned(false);
      if (id === "sample-record") open(view > 0 ? null : 0);
      else if (typeof view === "number") open(0);
    }
    if (typeof view === "number" && id.startsWith("pad-")) {
      const pad = Number(id.slice(4));
      if (!view || view === pad) {
        setPadStopped(view === pad);
        open(view ? 0 : pad);
      }
    }
  }
  function press(event) {
    const id = event.target.closest("[data-guide-key]")?.id;
    if (!id) return;
    if (view === "effects" && id === "pad-4") return;
    if (event.type === "click" && id === "encoder" && drag.current?.moved) {
      drag.current = null;
      return;
    }
    if (event.type === "keydown") {
      if ((id === "encoder" || /^k[123]$/.test(id)) && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        const increment = view === 0 && id === "k1" ? 8 : view === "effects" && id === "k2" ? 10 : 1;
        return turn(event.key === "ArrowRight" ? increment : -increment, id);
      }
      if (!["Enter", " "].includes(event.key) || event.repeat) return;
    }
    event.preventDefault();
    control({ id, shift: event.shiftKey });
  }
  function start(event) {
    const pad = event.target.closest('[data-guide-key="pad-4"]');
    if (view === "effects" && pad && event.button === 0) {
      pad.setPointerCapture(event.pointerId);
      drag.current = { id: event.pointerId, key: "pad-4", y: event.clientY };
      control({ id: "pad-4", gesture: "down" });
      return;
    }
    const knob = event.target.closest('[data-guide-key="encoder"],[data-guide-key^="k"]:not(#knob-fx)');
    if (!knob || event.button !== 0) return;
    const box = knob.querySelector("use, circle").getBoundingClientRect();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    knob.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, key: knob.id, x, y, angle: Math.atan2(event.clientY - y, event.clientX - x) };
  }
  function rotate(event) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId || !event.buttons) return;
    if (d.key === "pad-4") {
      control({ id: d.key, gesture: "pressure", velocity: Math.max(1, Math.min(127, 100 + (d.y - event.clientY) * 2)) });
      return;
    }
    const angle = Math.atan2(event.clientY - d.y, event.clientX - d.x);
    const diff = angle - d.angle;
    const steps = Math.atan2(Math.sin(diff), Math.cos(diff)) * 10 / Math.PI;
    if (!d.moved && Math.abs(steps) < .4) return;
    d.moved = true;
    d.angle = angle;
    turn(d.key === "encoder" ? steps : steps * 5, d.key);
  }
  return {
    control,
    fader: tuneStep >= 4 ? fader : undefined,
    tunePad: tuneStep === 5 ? `pad-${trimPad}` : null,
    bank: bankLesson ? bank : undefined,
    recordingPad: sampleLesson && view > 0 ? `pad-${view}` : null,
    handlers: allowed ? { onClick: press, onKeyDown: press, onPointerDown: start, onPointerMove: rotate,
      onPointerUp: () => { if (drag.current?.key === "pad-4") setPressure(0); },
      onPointerCancel: () => { drag.current = null; setPressure(0); } } : {},
    // gr2d83eiwRw 369 秒：只重現停止時的 A01、004.02.845。
    screen: vinylStep && vinyl === "sequence" ? <FillScreen vinylStopped active={1} tick={26} tempo={86} setup/> :
      view === "projectName" ? <ProjectName name={draft} cursor={cursor}/> :
      ["projects","kits","loadingKit"].includes(view) ? <KitBrowser view={view} row={row} loaded={loadedKit}/> :
      view === "trim" ? (audioError ? <span role="alert">{t("simulationAudioError")}</span> :
      <TrimDisplay vinyl={vinylStep && vinyl} bank={sampleBank} pad={trimPad} name={soundLibrary[soundId].name} wave={waves?.get(soundId)} trim={trim} loop={loopPads[trimPad]} />) :
      bankLesson ? (audioError ? <span role="alert">{t("simulationAudioError")}</span> :
        <FillScreen active={1} tick={beat} playing={playing} bars={1} tempo={120} />) :
      typeof view === "number" ? <SampleRecordScreen pad={view} source={sources[input]} /> :
      view && (audioError ? <span role="alert">{t("simulationAudioError")}</span> :
        <GuideScreen view={view} row={row} midi={midi} phaser={phaser} filter={filter} pressure={pressure} flex={flex} beat={beat} tuning={tuning} />),
  };
}

export function TrimDisplay({ pad, bank = "A", name, wave, trim, loop, slice, regions=4, showRegions, shifted, vinyl }) {
  const channel = path => <>
    <rect width="292" height="49" stroke="#8d6700" fill="none" />
    {slice && <><rect width="292" height="49" fill="#25252b"/><rect x={(slice-1)*292/regions} width={292/regions} height="49" fill="black"/></>}
    {path && <path d={path} transform="scale(1.825 1.63)" fill="#ffbb00" />}
    {(slice ? Array.from({length:regions+1},(_,i)=>i/regions) : [trim.start, trim.end]).map(value => <path key={value} d={`M${292 * value} 0v49`} stroke="white" strokeWidth="2" />)}
  </>;
  return <MpcScreen view={slice ? "chop" : "trim"}>
    <TrimScreen className="guide-display" parts={{
      sample: <SampleName pad={`${bank}${String(pad).padStart(2,"0")}`} name={name} />,
      left: channel(wave?.left), right: channel(wave?.right),
      start: <StartControl value={trim.start} active={!loop && trim.active !== "k2"} />,
      end: <EndControl value={trim.end} active={!loop && trim.active === "k2"} />,
      loop: <LoopControl active={loop} value={trim.start} />,
      ...(vinyl && {start:null,end:null,loop:null,lock:null,shift:<g transform="translate(-309 -230)">
        {vinyl==="popup" && <g data-popup="vinyl">
          <rect width="320" height="202" fill="black" opacity=".78"/>
          <rect x="50" y="72" width="220" height="76" fill="black" stroke="white" strokeWidth="2"/>
          <text x="74" y="97">Knob FX</text>
          <text x="74" y="132" fill="#ffb900">▣ Vinyl Emulator</text>
        </g>}
        <VinylStrip/>
      </g>}),
      ...(slice && {
        trim: <Tab label="Chop" selected width={88} pages={[[26,15,3,"white"],[44,7,2,"#45454d"],[55,6,2,"#45454d"]]} />,
        note:null, arrow:null, frame:null, lock:null,
        levels:<text x="11" y="14" fontSize="18" fill="#ffbb00">{slice}</text>,
        loop:<g><text y="19">{showRegions ? `Regions ${regions}` : "Chop Type"}</text>{[0,1,2,3,4].map(i =>
          <rect key={i} x={i*15} y="28" width="13" height="4" fill={i===Math.log2(regions)-1?"white":"#45454d"}/>)}</g>,
        ...(shifted && {
          trim:<text x="12" y="18" fill="#ffbb00">Extract</text>,
          tune:<text x="20" y="18">Split</text>, filter:<text x="20" y="18">Merge</text>,
          start:<text y="19">Zoom Start</text>,end:<text y="19">Zoom End</text>
        }),
      }),
      ...(loop && { frame: <g>
        <rect width="24" height="19" fill="#36b2ff" />
        <path d="M6 15V5h12v9h-5m2-3-3 3 3 3" fill="none" stroke="black" strokeWidth="2" />
      </g> }),
    }} />
  </MpcScreen>;
}

function ProjectName({name,cursor}) {
  return <MpcScreen view="projectName">
    <svg className="guide-display" viewBox="0 0 320 240" fill="white" fontFamily="monospace" fontSize="13">
      <rect width="320" height="240" fill="black"/>
      <path d="M0 2H320" stroke="#2e2e33" strokeWidth="4"/>
      <text x="30" y="28">Cancel</text><text x="137" y="28" fill="#da164d">Erase</text><text x="246" y="28" fill="#36b2ff">Do It!</text>
      <path d="M18 88l3-7 9-9 4 4-10 10z"/><text x="38" y="87">Create name</text>
      <rect x="16" y="95" width="288" height="63" fill="#101525" stroke="white"/>
      <rect x={21+cursor*25} y="100" width="25" height="53"/>
      <text x="21" y="141" fontSize="41">{[...name].map((ch,i)=><tspan key={i} x={21+i*25} fill={cursor===i?"black":"white"}>{ch}</tspan>)}</text>
      <path d="M211 211v12m-5-5 5 5 5-5m-13 4v4h16v-4" stroke="white" fill="none" strokeWidth="2"/>
      <text x="231" y="226">Internal</text>
    </svg>
  </MpcScreen>;
}

function KitBrowser({view,row,loaded}) {
  const kits = view === "kits";
  return <MpcScreen view={view}>
    <svg className="guide-display" viewBox="0 0 320 240" fill="white" fontFamily="monospace" fontSize="13">
      <rect width="320" height="240" fill="black"/>
      <path d="M0 2H320" stroke="#2e2e33" strokeWidth="4"/>
      <path d="M0 2H126" stroke="#00ffa7" strokeWidth="4"/>
      {view === "loadingKit" ? <>
        <rect x="32" y="108" width="256" height="23" fill="none" stroke="white"/>
        {Array.from({length:16},(_,i)=><path key={i} d={`M${37+i*16} 129l7-19`} stroke="white" strokeWidth="7"/>)}
        <text x="32" y="150">Loading Project:</text><text x="32" y="166">{menus.kits[0]}</text>
      </> : <>
        {kits && <><text x="14" y="29">‹ Back</text><text x="237" y="29">Load Kit</text></>}
        <rect x="116" y="11" width="88" height="23" fill="white"/>
        <text x="129" y="28" fill="black">Internal</text>
        {menus[view].map((label,i)=><g key={label} transform={`translate(8 ${45+i*26})`} data-selected={row===i}>
          {row===i && <rect width="290" height="26" fill="#2e2e33"/>}
          <path d={kits?"M9 7h14v13H9zM12 10h8v4h-8z":"M8 7h7l3 3h7v9H8zM8 10h10"} stroke="white" fill="none"/>
          <text x="38" y="18" fill={kits && loaded?"#36b2ff":"white"}>{label}</text>
        </g>)}
        <text x="12" y="225">Projects{kits && "/Kits"}</text>
      </>}
    </svg>
  </MpcScreen>;
}

function GuideScreen({ view, row, midi, phaser, filter, pressure, flex, beat, tuning }) {
  const project = view === "project";
  const fx = view === "select";
  const height = project ? 37 : fx ? 26 : 28;
  return <MpcScreen view={view}>
    <svg className="guide-display" viewBox="0 0 320 240" preserveAspectRatio="none" fill="white" fontFamily="monospace" fontSize="11">
      <rect width="320" height="240" fill="black" />
      <path d="M0 2H320" stroke="#2e2e33" strokeWidth="4" />
      <path data-beat={beat} d={`M0 2H${beat ? beat * 40 : 4}`} stroke="#00ffa7" strokeWidth="4" />
      {menus[view] && <>
        {fx ? <>
          <text x="13" y="29" fill="#ff8700" fontSize="14">LP Filter</text>
          <text x="129" y="27">All Pads</text>
          <rect x="220" y="10" width="90" height="26" fill="none" stroke="white" rx="2" />
          <text x="243" y="28">Bypass</text>
          <text x="15" y="222">Frequency</text><text x="122" y="222">Resonance</text><text x="228" y="222">–</text>
          <path d="M15 232h74m32 0h74m33 0h74" stroke="#44444c" strokeWidth="4" />
          {["Frequency", "Resonance"].map((name, i) =>
            <path key={name} data-parameter={name} d={`M${15 + i * 106} 232h${4 + Math.round(70 * filter[i])}`} stroke="white" strokeWidth="4" />)}
        </> : <><path d="M21 17l-6 6 6 6" fill="none" stroke="white" strokeWidth="2" /><text x="44" y="28">Back</text></>}
        {view === "fader" && <><rect x="224" y="9" width="87" height="27" fill="white" rx="2"/><text x="260" y="28" fill="black">ON</text></>}
        {menus[view].map((name, index) => <g key={name} data-selected={row === index}
          transform={`translate(${project ? 25 : 4} ${(project ? 49 : 42) + index * height})`}>
          {row === index && <rect width={project ? 271 : fx || view === "midi" ? 291 : 310} height={height} fill="#2e2e33" />}
          <text x="10" y={height / 2 + 4}>{view === "midi" ? (index < 3 ? "⚙" : index < 5 ? "⇨" : "◴") : project ? ["▣", "▣", "□", "▱"][index] : fx ? "↕" : ["◖))", "◀▶", "♫", "◿", "◹", "◹", "◖))"][index]}</text>
          <text x={project ? 47 : 46} y={height / 2 + 4} fill={fx && !index ? "#ff8700" : view === "fader" && index === (tuning ? 2 : 0) ? "#36b2ff" : "white"}>{name}</text>
          {view === "midi" && <text x="283" y="18" textAnchor="end">{midiOptions[index][midi[index]]}</text>}
        </g>)}
        {view === "midi" && <>
          <text x="243" y="28">v1.2.0</text>
          <path d="M304 48v-5h10v5m-5 0v83m-5 103v5h10v-5" stroke="white" fill="none"/>
        </>}
      </>}
      {view === "confirm" && <>
        <text x="46" y="28">No</text><text x="256" y="28" fill="#2cc7ff">Yes</text>
        <path d="M7 51h307v145H7zM31 104h260" fill="none" stroke="white" />
        <text x="31" y="84" fontSize="16">New Project</text><text x="31" y="130" fontSize="16">Clear everything?</text>
      </>}
      {(view === "effects" || view === "flex") && <EffectGrid flex={view === "flex" && flex} phaser={phaser} pressure={pressure} />}
    </svg>
  </MpcScreen>;
}

const padEffects = ["Beat Repeat","Rev Stepper","Delay","Reverb","Ring Mod","LoFi","Color","Granulator","Comb Filter","LP Filter","HP Filter","BP Filter","Half Speed","Chorus","Flanger","Phaser"];
const flexShapes = [
  "M8 9h8l8 20V9h16l8 10V9h15", "M8 9h16v20h8V9h16v10h8V9h8", "M8 9h8v5h8v5h8v5h8V9h16v5h8V9",
  "M10 9h4v20h4V9h4v20h4V9h4v20h4V9h4v20h4V9h4v20h4V9h4v20h4V9h4v20",
  "M8 9h8v10h8V9h16v20h8V9h16", "M8 9h8v5h8v5h8V9h8v10h8V9h16", "M8 9h8v10h8V9h8v15h8V9h8v20h8V9h8",
  "M8 9h8v10h8V9h8v5h8v5h8v5h8V9h8", "M8 9h8v20h8V9h8l8 20V9h8v10h8V9h8",
  "M8 9h8v5h8v5h8v5h8V9h16v5h8V9", "M10 9h6v20h6V9h6v20h6V9h6v20h6V9h6v20h6V9h6v20",
  "M9 9Q19 28 64 29", "M10 18h54", "M8 9h8v5h8v5h8V9h8v10h8V9h16", "M8 9h8v10h8V9h8v20h8V9h16v10h8V9", "M8 9h8v10h8V9h8v5h8v5h8V9h16",
];
function EffectGrid({ flex, phaser, pressure }) {
  const color = flex ? "#ef00ff" : "#ff8700";
  return <>
    {flex && <text x="12" y="29" fill={color} fontSize="16">{flex.active ? "Snare Repeat" : "Empty"}</text>}
    <rect x={flex ? 221 : 9} y="10" width="89" height="26" rx="2" fill="none" stroke="white"/>
    <text x={flex ? 237 : 34} y="28">{flex ? "Quantize" : "Latch"}</text>
    {padEffects.map((name, i) => <g key={name} transform={`translate(${4 + 79 * (i % 4)} ${42 + 40 * Math.floor(i / 4)})`}>
      <rect width="75" height="36" fill={flex && i === (flex.active ? 13 : 12) ? "#511459" : "#19191d"}/>
      {!flex && i === 15 && <><rect data-parameter="Phaser" width={Math.round(75 * pressure)} height="36" fill="#66390d"/><rect width="75" height="36" stroke={color} fill="none"/></>}
      {flex ? <path d={flexShapes[i]} stroke={i === 12 ? "#777780" : color} strokeWidth="2" fill="none"/> :
        <text x="37" y="22" textAnchor="middle" fill={color}>{name}</text>}
    </g>)}
    {(flex ? [flex.loop ? "Loop" : "One Shot","","Mix"] : ["Feedback","Speed","Range"]).map((name,i) => name &&
      <g key={name} transform={`translate(${15 + 106*i} 222)`}>
        <text>{name}</text><path d="M0 10h74" stroke="#44444c" strokeWidth="4"/>
        <path data-parameter={name} d={`M${flex && !i && flex.loop ? 39 : 0} 10h${flex ? (i ? 74 * flex.mix : 35) : 74 * phaser[i]}`} stroke="white" strokeWidth="4"/>
      </g>)}
  </>;
}
