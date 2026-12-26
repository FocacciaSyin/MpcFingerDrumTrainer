import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { firstStepsLessons, integrationLessons, midiSetupLesson, practiceBlocks, seqBasicsLessons, songPracticeLessons, tutorialLessons, tutorialUrl } from "./course-plan.js";
import { rhythmLessons } from "./course-plan.js";
import { RhythmDemo } from "./rhythm-demo.jsx";
import { blocksEn, lessonsEn } from "./course-en.js";
import { getLanguage, initLanguage, onLanguageChange, refreshCopy, t } from "./i18n.js";
import { playMeterDemo } from "./learn-meter.js";
import { createSimulatorAudio } from "./learn-simulator-audio.js";
import { beginSequenceCopy, createSequencePlayer, demoTake, mainPattern, recordHit, sequenceBpm, sequenceFrame } from "./learn-sequences.js";
import { tutorialPads } from "./audio/sound-library.js";
import { TutorialMachine } from "./learn-simulator.jsx";
import { Studio, StudioPanel, StudioTools } from "./learn-studio.jsx";
import { controlsForLesson, lessonHasPanel } from "./lesson-controls.js";
import { deriveStepHints } from "./step-hints.js";
import topPanel from "../docs/media/diagrams/mpc-sample-top.svg?raw";
import rearPanel from "../docs/media/diagrams/mpc-sample-rear.svg?raw";
import "./style.css";

const storageKey = "mpc-learn-v1";
const recordingLessonId = "tutorial-04";
const sequenceLessonId = "tutorial-03";
// 舊版以位置儲存第 03 節的進度，原順序固定留作轉換。
const legacySequenceSteps = ["seq", "selectMain", "playMain", "switchFill", "switchMain", "playEdit"];
const sequenceStepKey = ({ id, sequenceCheck }) => id ?? sequenceCheck;
const banks = [..."ABCDEFGH"];
const meterChannels = ["left", "right"];
const lessonGroups = [
  { label: "firstSteps", hint: "firstStepsHint", lessons: firstStepsLessons },
  { label: "beforeFirstLesson", hint: "midiSetupHint", lessons: [midiSetupLesson] },
  { label: "officialBeginner", hint: "officialBeginnerHint", lessons: tutorialLessons },
  { label: "rhythmBasics", hint: "rhythmHint", lessons: rhythmLessons },
  { label: "seqBasics", hint: "seqBasicsHint", lessons: seqBasicsLessons },
  { label: "guidedPractice", hint: "guidedPracticeHint", lessons: integrationLessons.slice(0, 3) },
  { label: "songPractice", hint: "songPracticeHint", lessons: songPracticeLessons },
];
const beginnerChapters = [midiSetupLesson, ...tutorialLessons];
const chapterNumber = (lesson, index) => lesson === midiSetupLesson ? "00" : String(index + 1).padStart(2, "0");
const topMarkup = { __html: topPanel };
const rearMarkup = { __html: rearPanel };

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (stored && typeof stored === "object") {
      return {
        lesson: stored.lesson,
        step: stored.lesson === recordingLessonId ? 0 : stored.step,
        steps: stored.steps && typeof stored.steps === "object" ? stored.steps : {},
        done: Array.isArray(stored.done) ? stored.done : [],
        bank: banks.includes(stored.bank) ? stored.bank : "A",
      };
    }
  } catch {
    // 讀不到就從第一堂第一步開始。
  }
  return { step: 0, steps: {}, done: [], bank: "A" };
}

function SequencePreview({ project, english, step }) {
  const audio = useRef(null);
  const [player] = useState(createSequencePlayer);
  const [active, setActive] = useState(1);
  const [queued, setQueued] = useState(null);
  const [fill, setFill] = useState(null);
  const [armed, setArmed] = useState(false);
  const [added, setAdded] = useState(false);
  const [beat, setBeat] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const pattern = project.recordings.get(project.lastPad);
  const source = pattern ? `PAD ${project.lastPad}` : english ? "Demo" : "示範";
  const main = pattern ?? demoTake;
  const mainBars = project.bars?.get(project.lastPad) ?? main.length / mainPattern.length;

  function copy() {
    const segments = new Map();
    const gesture = beginSequenceCopy(1, main);
    gesture.toggle(2);
    gesture.release("erase", segments);
    gesture.release("shift", segments);
    setFill(segments.get(2));
  }

  function select(number) {
    player.select(number, playing);
    setQueued(player.queued);
    setActive(player.active);
  }

  function kick() {
    const engine = audio.current;
    const index = engine?.recordStep();
    if (!armed || !Number.isInteger(index)) return;
    if (recordHit(fill, index, 1)) setAdded(true);
    engine.hit({ id: tutorialPads[0], level: 1 }).catch(() => {
      if (audio.current === engine) setError(true);
    });
  }

  function stop() {
    audio.current?.close();
    audio.current = null;
    player.stop();
    setBeat(null);
    setQueued(null);
    setArmed(false);
    setPlaying(false);
    setAdded(false);
    setError(false);
  }

  useEffect(() => {
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      audio.current?.close();
      audio.current = null;
    };
  }, []);

  async function play() {
    if (audio.current) return;
    setError(false);
    let player;
    try {
      player = createSimulatorAudio(0.35, armed);
      audio.current = player;
      setPlaying(true);
      await player.play(pad => ({ id: tutorialPads[(pad - 1) % tutorialPads.length], level: 1 }), () => {}, {
        bpm: sequenceBpm, bars: mainBars, click: armed,
        getFrame: nextFrame,
        onFrame: frame => {
          if (frame.step % 2 === 0) setBeat((frame.step / 2) % 4 + 1);
          if (frame.step === 0) {
            setActive(frame.active);
            setQueued(null);
          }
        },
      });
    } catch {
      if (player && audio.current !== player) return;
      stop();
      setError(true);
    }
  }

  function nextFrame(index) {
    const current = player.frame(index);
    return sequenceFrame(current === 1 ? main : fill, current, index);
  }

  const label = active === 1 ? "A" : "B";
  return <div className="learn-fill" aria-label={english ? "Web practice" : "網頁練習"}>
    <button type="button" onClick={playing ? stop : play}>
      {english ? (playing ? "Stop" : "Play") : (playing ? "停止" : "試聽")} {label}{!english && " 段"}{active === 1 && ` · ${source}`}
    </button>
    {!fill && step > 0 && <button type="button" disabled={playing} onClick={copy}>{english ? "Copy A → B" : "複製 A → B"}</button>}
    {fill && <>
      {!armed && [1, 2].map(number => <button type="button" key={number} aria-pressed={active === number}
        onClick={() => select(number)}>{number === 1 ? "A" : "B"}{queued === number && (english ? " queued" : " 排隊")}</button>)}
      {active === 2 && !playing && <button type="button" aria-pressed={armed} onClick={() => setArmed(!armed)}>
        {armed ? (english ? "Cancel" : "取消待錄") : (english ? "Arm B" : "待錄 B")}</button>}
      {armed && playing && <button type="button" onClick={kick}>{english ? "Kick" : "大鼓"}{added && " ✓"}</button>}
      {armed && beat && <span className="fill-beat">{english ? `Beat ${beat}` : `第 ${beat} 拍`}</span>}
    </>}
    {error && <span role="status">{t("simulationAudioError")}</span>}
  </div>;
}

function Machine({ lessonId, project, targets, bank, onBankChange, referenceOnly, screen, rhythm, hint = referenceOnly && !rhythm ? "songPracticePanelHint" : "highlightHint" }) {
  const studio = React.useContext(Studio);
  const panel = useRef(null);
  const meterSegments = useRef([]);
  const stopDemo = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const showRear = targets.includes("power");
  const hasPanel = lessonHasPanel(lessonId);

  function updateMeters(levels) {
    meterSegments.current.forEach((segments, channel) => {
      segments.forEach((segment, index) => {
        const active = String(index < levels[channel]);
        if (segment.dataset.active !== active) segment.dataset.active = active;
      });
    });
  }

  useLayoutEffect(() => {
    meterSegments.current = meterChannels.map((channel) =>
      [...panel.current.querySelectorAll(`#meter-${channel} rect`)]);
    updateMeters([0, 0]);
  }, []);

  useLayoutEffect(() => {
    for (const light of panel.current.querySelectorAll("#bank-indicators tspan")) {
      light.dataset.active = String(light.textContent === bank);
    }
  }, [bank]);

  useLayoutEffect(() => {
    const highlighted = targets.map((id) => panel.current.querySelector(`#${id}`));
    for (const part of highlighted) part?.classList.add("is-lit");
    return () => {
      for (const part of highlighted) part?.classList.remove("is-lit");
    };
  }, [targets]);

  useEffect(() => () => stopDemo.current?.(), []);

  useLayoutEffect(() => refreshCopy(panel.current), [showRear]);

  function finishDemo(failed = false) {
    stopDemo.current = null;
    updateMeters([0, 0]);
    setPlaying(false);
    setError(failed);
  }

  function toggleDemo() {
    if (stopDemo.current) {
      stopDemo.current();
      finishDemo();
      return;
    }
    try {
      stopDemo.current = playMeterDemo(updateMeters, finishDemo);
      setError(false);
      setPlaying(true);
    } catch {
      finishDemo(true);
    }
  }

  return (
    <>
      {!referenceOnly && controlsForLesson(lessonId) && <div className="learn-actions learn-panel-actions">
        <label>
          {t("panelBank")}{" "}
          <select value={bank} onChange={(event) => onBankChange(event.target.value)}>
            {banks.map((unit) => <option key={unit}>{unit}</option>)}
          </select>
        </label>
        <button type="button" onClick={toggleDemo}>{t(playing ? "stopMeter" : "playMeter")}</button>
      </div>}
      {error && <p role="status">{t("meterError")}</p>}
      <figure ref={panel} className="mp">
        {hasPanel ? <TutorialMachine embedded lessonId={lessonId} targets={targets} project={project}
          topMarkup={topMarkup} rhythm={rhythm} startInSequence={["seq-fill","i06","rhythm-bpm","rhythm-bars"].includes(lessonId)} />
        : <div className="learn-reference-panel">
          <div dangerouslySetInnerHTML={topMarkup} />
          <StudioPanel targets={targets} bank={bank} onControl={event => {
            if (event.bank && event.bank !== bank) onBankChange?.(event.bank);
          }} />
          {screen && <div className="learn-reference-screen" aria-hidden="true">{screen}</div>}
        </div>}
        {showRear && !studio?.enabled && <div dangerouslySetInnerHTML={rearMarkup} />}
        <figcaption>{t(hint)}</figcaption>
      </figure>
    </>
  );
}

function Teaches({ language }) {
  const panel = useRef(null);
  const frameStore = useRef(null);
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem("mpc-learn-panel") === "3D"; } catch { return false; }
  });
  const [error, setError] = useState(false);
  const toggle = React.useCallback((next, failed = false) => {
    setEnabled(next);
    setError(failed);
    try { localStorage.setItem("mpc-learn-panel", next ? "3D" : "2D"); } catch { /* 僅在本頁生效 */ }
  }, []);
  const [feedback, setFeedback] = useState(null);
  const [project] = useState(() => ({ recordings: new Map(), lastPad: null, bars: new Map() }));
  const [state, setState] = useState(readProgress);
  const [verifiedStep, setVerifiedStep] = useState(null);
  const [practiceRun, setPracticeRun] = useState(0);
  const [realHardware, setRealHardware] = useState(false);
  const chapterDialog = useRef(null);
  const instruction = useRef(null);
  const ruler = useRef(null);
  const group = lessonGroups.find(({ lessons }) => lessons.some(({ id }) => id === state.lesson));
  const { lessons } = group ?? lessonGroups[0];
  const lessonIndex = Math.max(0, lessons.findIndex(({ id }) => id === state.lesson));
  const lesson = lessons[lessonIndex];
  const nextLesson = lessons[lessonIndex + 1] ?? (lessons === firstStepsLessons ? midiSetupLesson : null);
  const midiSetup = lesson === midiSetupLesson;
  const tutorial = lessonHasPanel(lesson.id) && Boolean(lesson.officialTitle);
  const rulerLessons = midiSetup || tutorial ? beginnerChapters : lessons;
  const rhythm = lessonHasPanel(lesson.id) && lessons === rhythmLessons;
  const basics = rhythm || lessons === firstStepsLessons || lessons === seqBasicsLessons;
  const songPractice = group?.label === "songPractice";
  const selfPractice = songPractice || basics;
  const guided = group?.label === "guidedPractice";
  useLayoutEffect(() => {
    const cue = instruction.current;
    const stage = cue.closest(".learn-stage");
    const nav = stage.querySelector(".learn-step-nav");
    const machine = stage.querySelector(".mp");
    // 保留實際提示與換頁列高度，手機工具列伸縮時由 100dvh 調整剩餘空間。
    function fit() {
      if (!ruler.current.offsetWidth || getComputedStyle(cue.parentElement).display !== "contents") return;
      const reserve = nav.getBoundingClientRect().bottom + window.scrollY - machine.getBoundingClientRect().height;
      stage.style.setProperty("--lesson-reserve", `${Math.ceil(reserve + 8)}px`);
    }
    const observer = new ResizeObserver(fit);
    observer.observe(stage.closest("main").querySelector(".intro"));
    for (const item of stage.querySelectorAll(".learn-cue, .learn-step-nav, .rhythm-console, .learn-panel-actions")) observer.observe(item);
    window.addEventListener("resize", fit);
    fit();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
      stage.style.removeProperty("--lesson-reserve");
    };
  }, [lesson.id, practiceRun]);
  const sequenceLesson = lesson.id === sequenceLessonId;
  const savedStep = sequenceLesson && Number.isInteger(state.step)
    ? legacySequenceSteps[Math.max(0, Math.min(state.step, legacySequenceSteps.length - 1))]
    : state.step;
  const step = sequenceLesson
    ? Math.max(0, lesson.steps.findIndex((item) => sequenceStepKey(item) === savedStep))
    : group && Number.isInteger(savedStep) ? Math.max(0, Math.min(savedStep, lesson.steps.length - 1)) : 0;
  const current = lesson.steps[step];
  const editSequence = sequenceLesson && current.sequenceCheck === "playEdit";
  const recordingLesson = lesson.id === recordingLessonId;
  const interactiveSequence = sequenceLesson || recordingLesson;
  const studioPractice = enabled && lessonHasPanel(lesson.id) && lesson.id !== "tutorial-01" && !interactiveSequence;
  const needsAction = (studioPractice || (interactiveSequence && current.sequenceCheck)) && !realHardware && verifiedStep !== step;
  const english = language === "en";
  const copy = english ? lessonsEn[lesson.id] : lesson;
  const stepCopy = (english && current.en) || copy.steps?.[step] || copy;
  const last = step === lesson.steps.length - 1;
  const done = new Set(state.done);
  const finished = done.has(lesson.id);
  const hints = deriveStepHints({ lessonId: lesson.id, step: current, hasPanel: lessonHasPanel(lesson.id) });
  const gestureKey = {
    tap: "hintGestureTap",
    turn: "hintGestureTurn",
    press: "hintGesturePress",
    combo: "hintGestureCombo",
    fader: "hintGestureFader",
    pads: "hintGesturePads",
  }[hints.gesture];
  const studio = {
    enabled, error, toggle, panel, frameStore, lessonId: lesson.id, step, sequenceCheck: current.sequenceCheck,
    watchScreen: hints.watchScreen,
    outcome(key, quiet = false) {
      const result = panel.current?.outcome(key);
      if (!result || (!result.matched && quiet)) return;
      if (result.passed) setVerifiedStep(step);
      const text = result.passed ? t("studioStepDone") : result.matched
        ? `${t("studioMatched")} ${result.count}/${result.total}` : t("studioRetry");
      setFeedback({ lesson, step, text });
    },
    report(result, event) {
      if (!result || event.id === "shift") return;
      if (result.passed && !last) {
        move(1);
        return;
      }
      const text = result.passed ? t("studioPassed")
        : result.count ? `${result.count}/3` : t("studioRetry");
      setFeedback({ lesson, step, text });
    },
  };
  useEffect(() => setFeedback(null), [lesson, step, enabled]);

  function save(next) {
    setState(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // 無法寫入時仍可繼續上課，只是無法接續進度。
    }
  }

  function showMobileInstruction() {
    if (ruler.current.offsetWidth && instruction.current.getBoundingClientRect().top < 8) {
      instruction.current.scrollIntoView({ block: "start" });
    }
  }

  function stepForStorage(index) {
    return sequenceLesson ? sequenceStepKey(lesson.steps[index]) : index;
  }

  function selectLesson(id) {
    setVerifiedStep(null);
    setRealHardware(false);
    setPracticeRun((run) => run + 1);
    save({
      ...state,
      lesson: id,
      step: id === lesson.id || id === recordingLessonId ? 0 : state.steps[id],
      steps: { ...state.steps, [lesson.id]: stepForStorage(step) },
    });
    showMobileInstruction();
  }

  function move(delta) {
    setVerifiedStep(null);
    if (delta < 0 && !recordingLesson) setPracticeRun((run) => run + 1);
    save({ ...state, lesson: lesson.id, step: stepForStorage(step + delta) });
    showMobileInstruction();
  }

  function complete() {
    save({ ...state, lesson: lesson.id, step: tutorial || selfPractice ? stepForStorage(step) : 0, done: [...done, lesson.id] });
  }

  function jumpToLesson(id) {
    chapterDialog.current.close();
    selectLesson(id);
  }

  function renderLessonMenu(onSelect, showProgress = false) {
    return lessonGroups.map(({ label, hint, lessons: options }) => (
      <nav key={label} className="learn-nav" aria-label={t(label)}>
        <p>{t(label)}
          {showProgress && label !== "beforeFirstLesson" && <> · {t("chapterGroupProgress", { done: options.filter(({ id }) => done.has(id)).length, count: options.length })}</>}
          <br /><span className="learn-nav-hint">{t(hint)}</span>
        </p>
        {options.map((item, index) => (
          <button key={item.id} type="button" aria-current={item.id === lesson.id}
            onClick={() => onSelect(item.id)}>
            {chapterNumber(item, index)} {english ? lessonsEn[item.id].title : item.title}{done.has(item.id) ? " ✓" : ""}
          </button>
        ))}
      </nav>
    ));
  }

  const overview = <>
    {tutorial && <p className="learn-source-title" lang="en">{lesson.officialTitle}</p>}
    <p className="learn-goal">{copy.goal}</p>
  </>;
  const outcome = <p className="learn-expect">{stepCopy.expect}</p>;
  const lessonCheck = last && <p className="learn-check">{t("lessonCheck", { check: copy.check })}</p>;

  return (
    <main className={enabled ? "learn with-studio" : "learn"}>
      <header className="intro">
        <div className="intro-top">
          <h1>{t("learnPageTitle")}</h1>
          <StudioTools studio={studio} />
          <div data-language-switch />
        </div>
      </header>

      <dialog ref={chapterDialog} className="learn-chapters" id="learn-chapters" aria-labelledby="learn-chapters-title">
        <header>
          <h2 id="learn-chapters-title">{t("chapterHistory")}</h2>
          <form method="dialog"><button type="submit">{t("closePracticeSettings")}</button></form>
        </header>
        <p className="learn-intro-wide">{t("learnIntro")}</p>
        {renderLessonMenu(jumpToLesson, true)}
      </dialog>

      <div className="learn-workspace">
        <nav ref={ruler} className="learn-ruler" aria-label={t("chapterRuler")}>
          <button type="button" className="learn-ruler-open" aria-haspopup="dialog" aria-controls="learn-chapters"
            aria-label={t("chapterHistory")} onClick={() => {
              chapterDialog.current.showModal();
              chapterDialog.current.querySelector('[aria-current="true"]').focus();
            }}>
            {t("chapters")}
          </button>
          <div className="learn-ruler-ticks" style={{ "--chapter": rulerLessons.indexOf(lesson) }}>
            {rulerLessons.map((item, index) => {
              const number = chapterNumber(item, rulerLessons === beginnerChapters ? index - 1 : index);
              const active = item.id === lesson.id;
              const completed = done.has(item.id);
              return (
                <button key={item.id} type="button" aria-current={active}
                  aria-label={`${number} ${english ? lessonsEn[item.id].title : item.title}${completed ? ` · ${t("lessonComplete")}` : ""}`}
                  onClick={() => jumpToLesson(item.id)}>
                  <span>{number}</span>
                  <small aria-hidden="true">{completed ? "✓" : active ? t("currentChapter") : ""}</small>
                </button>
              );
            })}
            <span className="learn-ruler-pointer" aria-hidden="true" />
          </div>
        </nav>

        <section className={tutorial ? "learn-stage learn-tutorial" : "learn-stage"}
          data-rhythm={rhythm ? "" : undefined}
          data-song-practice={songPractice ? "" : undefined}
          data-midi-setup={midiSetup ? "" : undefined}
          data-basics={basics ? "" : undefined}
          data-sample-lesson={lesson.id === "tutorial-02" ? "true" : undefined}>
          <Studio.Provider value={studio}>
          {enabled && <div hidden ref={frameStore} />}
          {tutorial
            ? <TutorialMachine key={`${lesson.id}-${practiceRun}`} lessonId={lesson.id}
                targets={current.targets} topMarkup={topMarkup} rearMarkup={rearMarkup}
                sequenceLesson={sequenceLesson} recordingLesson={recordingLesson}
                step={step} sequenceCheck={current.sequenceCheck}
                startInSequence={recordingLesson || Boolean(current.resumePad)}
                startPad={current.resumePad ?? 1} practice={editSequence && !realHardware}
                onSequenceAction={(action) => { if (!enabled && action === current.sequenceCheck) setVerifiedStep(step); }} />
            : rhythm ? <RhythmDemo key={lesson.id} lesson={lesson.id} step={step} english={english} onOutcome={studio.outcome}>
                {demo => <Machine referenceOnly lessonId={lesson.id} targets={current.targets} bank={state.bank} rhythm={demo} />}
              </RhythmDemo>
            : <Machine key={lesson.id} lessonId={lesson.id} project={lesson.id === "seq-loop" ? project : undefined} referenceOnly={selfPractice || midiSetup}
                hint={midiSetup ? "highlightHint" : undefined}
                screen={midiSetup && <>
                  <b>MIDI CONFIG</b>
                  {lesson.settings.map(([label, value]) =>
                    <span key={label} className="learn-midi-row"><span>{label}</span><span>{value}</span></span>)}
                </>}
                targets={current.targets} bank={state.bank} onBankChange={(bank) => save({ ...state, bank })} />}
          </Studio.Provider>
          <div className="learn-card">
            <div ref={instruction} className="learn-cue" id="learn-instruction"
              tabIndex={tutorial || selfPractice ? -1 : undefined} aria-label={t("currentStep")} aria-live="polite">
              <p className="eyebrow">{midiSetup ? `00 · ${t("beforeFirstLesson")} · ${step + 1}/${lesson.steps.length}`
                : t(tutorial ? "tutorialStepProgress" : "stepProgress", { lesson: chapterNumber(lesson, lessonIndex), step: step + 1, count: lesson.steps.length })}</p>
              <h2>{copy.title}</h2>
              {midiSetup ? <p>{copy.goal}</p> : <div className="learn-overview">{overview}</div>}
              <div className="learn-hints" aria-label={t("doNow")}>
                <span className="learn-hint-pill" data-kind={hints.gesture}>{t(gestureKey)}</span>
                {hints.watchScreen && <span className="learn-hint-pill" data-kind="screen">{t("hintWatchScreen")}</span>}
                {hints.hardwareOnly && <span className="learn-hint-pill" data-kind="hardware">{t("hintHardwareOnly")}</span>}
              </div>
              <p className="learn-press" key={`${lesson.id}-${step}`}>
                {tutorial && <span className="learn-action-label">{t("doNow")}</span>}
                {(english && current.pressEn) || stepCopy.press || current.press}
                {enabled && feedback?.lesson === lesson && feedback.step === step && <small> · {feedback.text}</small>}
              </p>
              {midiSetup ? <>
                <div className="learn-midi-screen">
                  <p>MIDI CONFIG <small>{t("midiScreenPreview")}</small></p>
                  <div className="learn-midi-row"><span>{lesson.settings[0][0]}</span><strong>{lesson.settings[0][1]}</strong></div>
                  <ol>
                    {lesson.settings.slice(1).map(([label, value]) => <li key={label}><div className="learn-midi-row">
                      <span>{label}</span><strong>{value}</strong>
                    </div></li>)}
                  </ol>
                </div>
                <p className="learn-midi-hint">{t("midiEnableBoth")}</p>
              </> : <>
                <div className="learn-outcome">{outcome}</div>
                {lesson.id === "seq-fill" && <SequencePreview project={project} english={english} step={step} />}
                <div className="learn-overview">{lessonCheck}</div>
                <div className="learn-step-lights" aria-hidden="true">
                  {lesson.steps.map((_, index) => <span key={index} data-state={index === step ? "current" : index < step ? "past" : undefined} />)}
                </div>
              </>}
            </div>

            <div className="learn-controls">
              {interactiveSequence && <div className="learn-sequence-progress">
                <label><input type="checkbox" checked={realHardware}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    if (recordingLesson && !checked) selectLesson(lesson.id);
                    setRealHardware(checked);
                  }} /> {t("sequenceHardware")}</label>
                {!realHardware && <p role="status">{t(needsAction
                  ? (recordingLesson ? "recordingTryFirst" : "sequenceTryFirst")
                  : "sequenceVerified")}</p>}
              </div>}

              {midiSetup ? <div className="learn-actions learn-step-nav">
                <button type="button" onClick={() => move(-1)} disabled={!step}>{t("previousStep")}</button>
                {last
                  ? <button type="button" className="primary" onClick={() => selectLesson(tutorialLessons[0].id)}>{t("startOfficialTutorial")}</button>
                  : <button type="button" className="primary" onClick={() => move(1)}>{t("sequenceNext")} · {step + 1}/{lesson.steps.length}</button>}
              </div> : <div className="learn-actions learn-step-nav">
                <button type="button" onClick={() => move(-1)} disabled={step === 0}>{t("previousStep")}</button>
                {last
                  ? <button type="button" className="primary" onClick={complete} disabled={finished || needsAction}>
                      {finished ? <><span className="learn-overview">{t("lessonComplete")}</span><span className="learn-mobile-only">{t("chapterDoneShort")}</span></> : t("finishLesson")}
                    </button>
                  : <button type="button" className="primary" onClick={() => move(1)} disabled={needsAction}>
                      {t("sequenceNext")}
                    </button>}
                {!last && !tutorial && !selfPractice && <button type="button" onClick={() => move(1)}>{t("skipStep")}</button>}
                {finished && (!selfPractice || last) && nextLesson &&
                  <button type="button" className="primary" onClick={() => selectLesson(nextLesson.id)}>{t("nextChapter")}</button>}
                {recordingLesson && finished && <a className="learn-continue" href="#learn-instruction"
                  onClick={() => selectLesson(songPracticeLessons[0].id)}>{t("startSongPractice")}</a>}
              </div>}

              <div className="learn-support">
                {(songPractice || guided) && <p className="learn-mobile-only">{t(songPractice ? "songPracticePanelHint" : "highlightHint")}</p>}
                {studioPractice && <label>
                  <input type="checkbox" checked={realHardware} onChange={event => setRealHardware(event.target.checked)} />
                  {t("sequenceHardware")}
                </label>}
                {tutorial && <div className="learn-step-links">
                  <a className="learn-jump" href="#learn-machine">{t("seeControl")}</a>
                  {editSequence && !realHardware &&
                    <a className="learn-jump" href="#sequence-practice">{t("sequencePractice")}</a>}
                </div>}

                {midiSetup && <p><a className="learn-continue" href="./midi-debug.html">{t("midiDebugTitle")}</a>{t("midiSetupVerify", { instruction: copy.expect })}</p>}
                <details className={`learn-details${tutorial || selfPractice || midiSetup ? "" : " learn-mobile-only"}`} key={`${lesson.id}-${step}`}>
                  <summary>{t("operationDetails")}</summary>
                  {midiSetup ? lessonCheck : <div className="learn-mobile-only">{overview}<div className="learn-outcome-details">{outcome}</div>{lessonCheck}</div>}
                  {(midiSetup ? copy.detail : stepCopy.detail) && <p>{midiSetup ? copy.detail : stepCopy.detail}</p>}
                  {tutorial && <><a href={tutorialUrl} target="_blank" rel="noreferrer">{t("officialTutorial")}</a>{" · "}</>}
                  <a href={current.guideUrl ?? lesson.guideUrl} target="_blank" rel="noreferrer">{t("officialOperation")}</a>
                  {editSequence && <>{" · "}
                    <a href="https://github.com/FocacciaSyin/MpcFingerDrumTrainer/blob/main/docs/guides/mpc-sample-tutorial.md#加練一小節做三種-sequence-變化"
                      target="_blank" rel="noreferrer">{t("sequenceHardwareGuide")}</a>
                  </>}
                </details>

                <p className="learn-progress">
                  {!midiSetup && <>{t(tutorial ? "tutorialProgress" : "learnProgress", { done: lessons.filter(({ id }) => done.has(id)).length, count: lessons.length })}{" · "}</>}
                  <a href="./index.html">{t("backToPractice")}</a>
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <details className="learn-extension">
        <summary><h2 id="learn-skills">{t("skillPractice")}</h2></summary>
        <div className="learn-blocks">
          {practiceBlocks.map((block) => {
            const description = english ? blocksEn[block.id] : block;
            return <article key={block.id} className="learn-block">
              <h3>{description.title}</h3>
              <ol>
                {description.levels.map((level, index) => <li key={index}>{level}</li>)}
              </ol>
              {block.lessonId && <a href="#learn-instruction" onClick={() => selectLesson(block.lessonId)}>
                {t("openPracticeLesson")}
              </a>}
            </article>;
          })}
        </div>
      </details>
    </main>
  );
}

const root = createRoot(document.getElementById("root"));
function render() {
  flushSync(() => root.render(<Teaches language={getLanguage()} />));
}
render();
onLanguageChange(render);
initLanguage();
