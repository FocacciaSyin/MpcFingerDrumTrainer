import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { integrationLessons, practiceBlocks } from "./course-plan.js";
import { blocksEn, lessonsEn } from "./course-en.js";
import { getLanguage, initLanguage, onLanguageChange, refreshCopy, t } from "./i18n.js";
import { playMeterDemo } from "./learn-meter.js";
import topPanel from "../docs/media/diagrams/mpc-sample-top.svg?raw";
import rearPanel from "../docs/media/diagrams/mpc-sample-rear.svg?raw";
import "./style.css";

const storageKey = "mpc-learn-v1";
const banks = [..."ABCDEFGH"];
const meterChannels = ["left", "right"];
// 先只教已核對過按鍵的 01–03，其餘等實機確認再放進來。
const taught = integrationLessons.slice(0, 3);
const topMarkup = { __html: topPanel };
const rearMarkup = { __html: rearPanel };

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (stored && typeof stored === "object") {
      return {
        lesson: stored.lesson,
        step: stored.step ?? 0,
        done: stored.done ?? [],
        bank: banks.includes(stored.bank) ? stored.bank : "A",
      };
    }
  } catch {
    // 讀不到就從第一堂第一步開始。
  }
  return { step: 0, done: [], bank: "A" };
}

function Machine({ targets, bank, onBankChange }) {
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
    <div>
      <div className="learn-actions learn-panel-actions">
        <label>
          {t("panelBank")}{" "}
          <select value={bank} onChange={(event) => onBankChange(event.target.value)}>
            {banks.map((unit) => <option key={unit}>{unit}</option>)}
          </select>
        </label>
        <button type="button" onClick={toggleDemo}>{t(playing ? "stopMeter" : "playMeter")}</button>
      </div>
      {error && <p role="status">{t("meterError")}</p>}
      <figure ref={panel} className="mp">
        <div dangerouslySetInnerHTML={topMarkup} />
        {showRear && <div dangerouslySetInnerHTML={rearMarkup} />}
        <figcaption>{t("highlightHint")}</figcaption>
      </figure>
    </div>
  );
}

function Teaches({ language }) {
  const [state, setState] = useState(readProgress);
  const found = taught.findIndex(({ id }) => id === state.lesson);
  const lessonIndex = found < 0 ? 0 : found;
  const lesson = taught[lessonIndex];
  const step = Math.min(state.step, lesson.steps.length - 1);
  const current = lesson.steps[step];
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

  function selectLesson(index) {
    save({ ...state, lesson: taught[index].id, step: 0 });
  }

  function move(delta) {
    save({ ...state, lesson: lesson.id, step: step + delta });
  }

  function complete() {
    save({ ...state, lesson: lesson.id, step: 0, done: [...done, lesson.id] });
  }

  return (
    <main className="learn">
      <header className="intro">
        <div className="intro-top">
          <p className="eyebrow">{t("learnEyebrow")}</p>
          <div data-language-switch />
        </div>
        <h1>{t("learnHeading")}</h1>
        <p>{t("learnIntro")}</p>
      </header>

      <nav className="learn-nav" aria-label={t("guidedPractice")}>
        {taught.map((item, index) => (
          <button key={item.id} type="button" aria-current={index === lessonIndex}
            onClick={() => selectLesson(index)}>
            {String(index + 1).padStart(2, "0")} {english ? lessonsEn[item.id].title : item.title}{done.has(item.id) ? " ✓" : ""}
          </button>
        ))}
      </nav>

      <section className="learn-stage">
        <Machine targets={current.targets} bank={state.bank} onBankChange={(bank) => save({ ...state, bank })} />
        <div className="learn-card" aria-live="polite" aria-label={t("currentStep")}>
        <p className="eyebrow">
          {t("stepProgress", { lesson: String(lessonIndex + 1).padStart(2, "0"), step: step + 1, count: lesson.steps.length })}
        </p>
        <h2>{copy.title}</h2>
        <p className="learn-goal">{copy.goal}</p>
        <p className="learn-press">{stepCopy.press ?? current.press}</p>
        <p className="learn-expect">{t("expectedResult", { result: stepCopy.expect })}</p>
        {last && <p className="learn-check">{t("lessonCheck", { check: copy.check })}</p>}

        <div className="learn-actions">
          <button type="button" onClick={() => move(-1)} disabled={step === 0}>{t("previousStep")}</button>
          {last
            ? <button type="button" className="primary" onClick={complete} disabled={finished}>
                {t(finished ? "lessonComplete" : "finishLesson")}
              </button>
            : <button type="button" className="primary" onClick={() => move(1)}>{t("stepDone")}</button>}
          {!last && <button type="button" onClick={() => move(1)}>{t("skipStep")}</button>}
          {finished && lessonIndex < taught.length - 1 &&
            <button type="button" className="primary" onClick={() => selectLesson(lessonIndex + 1)}>{t("nextLesson")}</button>}
        </div>

        <p className="learn-progress">
          {t("learnProgress", { done: taught.filter(({ id }) => done.has(id)).length, count: taught.length })}
          {" · "}<a href="./index.html">{t("backToPractice")}</a>
        </p>
        </div>
      </section>

      <section className="learn-blocks" aria-label={t("skillPractice")}>
        {practiceBlocks.map((block) => {
          const description = english ? blocksEn[block.id] : block;
          return <article key={block.id} className="learn-block">
            <h2>{description.title}</h2>
            <ol>
              {description.levels.map((level, index) => <li key={index}>{level}</li>)}
            </ol>
          </article>;
        })}
      </section>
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
