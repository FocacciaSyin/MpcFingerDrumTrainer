import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { integrationLessons, practiceBlocks, songPracticeLessons, tutorialLessons, tutorialUrl } from "./course-plan.js";
import { blocksEn, lessonsEn } from "./course-en.js";
import { getLanguage, initLanguage, onLanguageChange, refreshCopy, t } from "./i18n.js";
import { playMeterDemo } from "./learn-meter.js";
import { TutorialMachine } from "./learn-simulator.jsx";
import topPanel from "../docs/media/diagrams/mpc-sample-top.svg?raw";
import rearPanel from "../docs/media/diagrams/mpc-sample-rear.svg?raw";
import "./style.css";

const storageKey = "mpc-learn-v1";
const recordingLessonId = "tutorial-04";
const banks = [..."ABCDEFGH"];
const meterChannels = ["left", "right"];
const lessonGroups = [
  { label: "officialBeginner", hint: "officialBeginnerHint", lessons: tutorialLessons },
  { label: "guidedPractice", hint: "guidedPracticeHint", lessons: integrationLessons.slice(0, 3) },
  { label: "songPractice", hint: "songPracticeHint", lessons: songPracticeLessons },
];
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

function Machine({ targets, bank, onBankChange, referenceOnly }) {
  const panel = useRef(null);
  const meterSegments = useRef([]);
  const stopDemo = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const showRear = targets.includes("power");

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
      {!referenceOnly && <div className="learn-actions learn-panel-actions">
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
        <div dangerouslySetInnerHTML={topMarkup} />
        {showRear && <div dangerouslySetInnerHTML={rearMarkup} />}
        <figcaption>{t(referenceOnly ? "songPracticePanelHint" : "highlightHint")}</figcaption>
      </figure>
    </>
  );
}

function Teaches({ language }) {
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
  const tutorial = Boolean(lesson.officialTitle);
  const songPractice = group?.label === "songPractice";
  const step = group && Number.isInteger(state.step) ? Math.max(0, Math.min(state.step, lesson.steps.length - 1)) : 0;
  const current = lesson.steps[step];
  const sequenceLesson = lesson.id === "tutorial-03";
  const recordingLesson = lesson.id === recordingLessonId;
  const interactiveSequence = sequenceLesson || recordingLesson;
  const needsAction = interactiveSequence && !realHardware && verifiedStep !== step;
  const english = language === "en";
  const copy = english ? lessonsEn[lesson.id] : lesson;
  const stepCopy = copy.steps[step];
  const last = step === lesson.steps.length - 1;
  const done = new Set(state.done);
  const finished = done.has(lesson.id);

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

  function selectLesson(id) {
    setVerifiedStep(null);
    setPracticeRun((run) => run + 1);
    save({
      ...state,
      lesson: id,
      step: id === lesson.id || id === recordingLessonId ? 0 : state.steps[id],
      steps: { ...state.steps, [lesson.id]: step },
    });
    showMobileInstruction();
  }

  function move(delta) {
    setVerifiedStep(null);
    if (delta < 0 && !recordingLesson) setPracticeRun((run) => run + 1);
    save({ ...state, lesson: lesson.id, step: step + delta });
    showMobileInstruction();
  }

  function complete() {
    save({ ...state, lesson: lesson.id, step: tutorial || songPractice ? step : 0, done: [...done, lesson.id] });
  }

  function jumpToLesson(id) {
    chapterDialog.current.close();
    selectLesson(id);
  }

  function renderLessonMenu(onSelect, showProgress = false) {
    return lessonGroups.map(({ label, hint, lessons: options }) => (
      <nav key={label} className="learn-nav" aria-label={t(label)}>
        <p>{t(label)}
          {showProgress && <> · {t("chapterGroupProgress", { done: options.filter(({ id }) => done.has(id)).length, count: options.length })}</>}
          <br /><span className="learn-nav-hint">{t(hint)}</span>
        </p>
        {options.map((item, index) => (
          <button key={item.id} type="button" aria-current={item.id === lesson.id}
            onClick={() => onSelect(item.id)}>
            {String(index + 1).padStart(2, "0")} {english ? lessonsEn[item.id].title : item.title}{done.has(item.id) ? " ✓" : ""}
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
    <main className="learn">
      <header className="intro">
        <div className="intro-top">
          <p className="eyebrow">{t("learnEyebrow")}</p>
          <h1 className="learn-mobile-only">{t("learnPageTitle")}</h1>
          <div data-language-switch />
        </div>
        <h1>{t("learnHeading")}</h1>
        <p className="learn-intro-wide">{t("learnIntro")}</p>
      </header>

      <div className="learn-desktop-nav">{renderLessonMenu(selectLesson)}</div>
      <dialog ref={chapterDialog} className="learn-chapters" id="learn-chapters" aria-labelledby="learn-chapters-title">
        <header>
          <h2 id="learn-chapters-title">{t("chapterHistory")}</h2>
          <form method="dialog"><button type="submit">{t("closePracticeSettings")}</button></form>
        </header>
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
          <div className="learn-ruler-ticks" style={{ "--chapter": lessonIndex }}>
            {lessons.map((item, index) => {
              const number = String(index + 1).padStart(2, "0");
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
          data-sample-lesson={lesson.id === "tutorial-02" ? "true" : undefined}>
          {tutorial
            ? <TutorialMachine key={interactiveSequence ? `${lesson.id}-${practiceRun}` : "samples"}
                targets={current.targets} topMarkup={topMarkup} rearMarkup={rearMarkup}
                sequenceLesson={sequenceLesson} recordingLesson={recordingLesson}
                step={step} sequenceCheck={current.sequenceCheck}
                startInSequence={recordingLesson || (sequenceLesson && step > 0)}
                startPad={sequenceLesson && step === 4 ? 2 : 1} practice={sequenceLesson && last && !realHardware}
                onSequenceAction={(action) => { if (action === current.sequenceCheck) setVerifiedStep(step); }} />
            : <Machine key={songPractice ? "reference" : "demo"} referenceOnly={songPractice}
                targets={current.targets} bank={state.bank} onBankChange={(bank) => save({ ...state, bank })} />}
          <div className="learn-card">
            <div ref={instruction} className="learn-cue" id="learn-instruction"
              tabIndex={tutorial || songPractice ? -1 : undefined} aria-label={t("currentStep")} aria-live="polite">
              <p className="eyebrow">
                {t(tutorial ? "tutorialStepProgress" : "stepProgress", { lesson: String(lessonIndex + 1).padStart(2, "0"), step: step + 1, count: lesson.steps.length })}
              </p>
              <h2>{copy.title}</h2>
              <div className="learn-overview">{overview}</div>
              <p className="learn-press" key={`${lesson.id}-${step}`}>
                {tutorial && <span className="learn-action-label">{t("doNow")}</span>}
                {stepCopy.press ?? current.press}
              </p>
              <div className="learn-outcome">{outcome}</div>
              <div className="learn-overview">{lessonCheck}</div>
              <div className="learn-step-lights" aria-hidden="true">
                {lesson.steps.map((_, index) => <span key={index} data-state={index === step ? "current" : index < step ? "past" : undefined} />)}
              </div>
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

              <div className="learn-actions learn-step-nav">
                <button type="button" onClick={() => move(-1)} disabled={step === 0}>{t("previousStep")}</button>
                {last
                  ? <button type="button" className="primary" onClick={complete} disabled={finished || needsAction}>
                      {finished ? <><span className="learn-overview">{t("lessonComplete")}</span><span className="learn-mobile-only">{t("chapterDoneShort")}</span></> : t("finishLesson")}
                    </button>
                  : <button type="button" className="primary" onClick={() => move(1)} disabled={needsAction}>
                      {t("sequenceNext")}
                    </button>}
                {!last && !tutorial && !songPractice && <button type="button" onClick={() => move(1)}>{t("skipStep")}</button>}
                {finished && (!songPractice || last) && lessonIndex < lessons.length - 1 &&
                  <button type="button" className="primary" onClick={() => selectLesson(lessons[lessonIndex + 1].id)}>{t("nextLesson")}</button>}
                {recordingLesson && finished && <a className="learn-continue" href="#learn-instruction"
                  onClick={() => selectLesson(songPracticeLessons[0].id)}>{t("startSongPractice")}</a>}
              </div>

              <div className="learn-support">
                {tutorial && <div className="learn-step-links">
                  <a className="learn-jump" href="#learn-machine">{t("seeControl")}</a>
                  {sequenceLesson && last && !realHardware &&
                    <a className="learn-jump" href="#sequence-practice">{t("sequencePractice")}</a>}
                </div>}

                <details className={`learn-details${tutorial || songPractice ? "" : " learn-mobile-only"}`} key={`${lesson.id}-${step}`}>
                  <summary>{t("operationDetails")}</summary>
                  <div className="learn-mobile-only">{overview}<div className="learn-outcome-details">{outcome}</div>{lessonCheck}</div>
                  {stepCopy.detail && <p>{stepCopy.detail}</p>}
                  {tutorial && <><a href={tutorialUrl} target="_blank" rel="noreferrer">{t("officialTutorial")}</a>{" · "}</>}
                  <a href={current.guideUrl ?? lesson.guideUrl} target="_blank" rel="noreferrer">{t("officialOperation")}</a>
                  {sequenceLesson && last && <>{" · "}
                    <a href="https://github.com/FocacciaSyin/MpcFingerDrumTrainer/blob/main/docs/guides/mpc-sample-tutorial.md#加練一小節做三種-sequence-變化"
                      target="_blank" rel="noreferrer">{t("sequenceHardwareGuide")}</a>
                  </>}
                </details>

                <p className="learn-progress">
                  {t(tutorial ? "tutorialProgress" : "learnProgress", { done: lessons.filter(({ id }) => done.has(id)).length, count: lessons.length })}
                  {" · "}<a href="./index.html">{t("backToPractice")}</a>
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
