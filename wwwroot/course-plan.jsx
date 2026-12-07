import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { integrationLessons, practiceBlocks } from "./course-plan.js";
import { padNumbers } from "./lessons.js";
import "./style.css";

const storageKey = "mpc-learn-v1";
// 先只教已核對過按鍵的 01–03，其餘等實機確認再放進來。
const taught = integrationLessons.slice(0, 3);

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (stored && typeof stored === "object") return { lesson: stored.lesson, step: stored.step ?? 0, done: stored.done ?? [] };
  } catch {
    // 讀不到就從第一堂第一步開始。
  }
  return { step: 0, done: [] };
}

// 機身示意圖：紅色的鍵就是這一步要按的位置。
function Machine({ lesson, step }) {
  const current = lesson.steps[step];
  const lit = new Set(current.targets);
  const key = (id, label, className = "") =>
    <span key={id} className={`mp-key ${className} ${lit.has(id) ? "is-lit" : ""}`}>{label}</span>;

  return (
    <figure className="mp">
      <div className="mp-head">
        <span className="mp-brand">MPC <em>sample</em></span>
        <span className="mp-speaker" aria-hidden="true" />
      </div>
      <div className="mp-screen" aria-hidden="true">
        <span>{lesson.title}</span>
        <strong>{current.press}</strong>
      </div>
      <div className="mp-row">
        {["B1", "B2", "B3"].map((label) => key(label.toLowerCase(), label))}
      </div>
      <div className="mp-row">
        {["K1", "K2", "K3"].map((label) => key(label.toLowerCase(), label, "mp-knob"))}
      </div>
      <div className="mp-pads">
        {padNumbers.map((number) => (
          <span key={number}
            className={`mp-pad ${lit.has("pads") || lit.has(`pad-${number}`) ? "is-lit" : ""}`}>
            {number}
          </span>
        ))}
      </div>
      <div className="mp-row">
        {key("sample", "SAMPLE")}{key("seq", "SEQ")}{key("pad-bank", "BANK")}
      </div>
      <div className="mp-row">
        {key("seq-record", "REC")}{key("play", "PLAY", "mp-play")}{key("stop", "STOP")}
      </div>
      <div className="mp-foot">
        {key("shift", "SHIFT")}{key("erase", "ERASE")}{key("encoder", "ENCODER")}{key("power", "POWER")}
      </div>
      <figcaption>紅色的位置就是這一步要按的鍵。</figcaption>
    </figure>
  );
}

function Teaches() {
  const [state, setState] = useState(readProgress);
  const found = taught.findIndex(({ id }) => id === state.lesson);
  const lessonIndex = found < 0 ? 0 : found;
  const lesson = taught[lessonIndex];
  const step = Math.min(state.step, lesson.steps.length - 1);
  const current = lesson.steps[step];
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
        <p className="eyebrow">MPC SAMPLE / 教學模式</p>
        <h1>一次一步，跟著機器做</h1>
        <p>每步只做一個動作，看到預期的結果再按「我做好了」。進度存在這台裝置的瀏覽器。</p>
      </header>

      <nav className="learn-nav" aria-label="整合練習">
        {taught.map((item, index) => (
          <button key={item.id} type="button" aria-current={index === lessonIndex}
            onClick={() => selectLesson(index)}>
            {String(index + 1).padStart(2, "0")} {item.title}{done.has(item.id) ? " ✓" : ""}
          </button>
        ))}
      </nav>

      <section className="learn-stage">
        <Machine lesson={lesson} step={step} />
        <div className="learn-card" aria-live="polite" aria-label="目前步驟">
        <p className="eyebrow">
          整合練習 {String(lessonIndex + 1).padStart(2, "0")} ・ 第 {step + 1} / {lesson.steps.length} 步
        </p>
        <h2>{lesson.title}</h2>
        <p className="learn-goal">{lesson.goal}</p>
        <p className="learn-press">{current.press}</p>
        <p className="learn-expect">應該會看到：{current.expect}</p>
        {last && <p className="learn-check">這堂驗收：{lesson.check}</p>}

        <div className="learn-actions">
          <button type="button" onClick={() => move(-1)} disabled={step === 0}>上一步</button>
          {last
            ? <button type="button" className="primary" onClick={complete} disabled={finished}>
                {finished ? "這堂已完成 ✓" : "完成這堂"}
              </button>
            : <button type="button" className="primary" onClick={() => move(1)}>我做好了</button>}
          {!last && <button type="button" onClick={() => move(1)}>跳過這步</button>}
          {finished && lessonIndex < taught.length - 1 &&
            <button type="button" className="primary" onClick={() => selectLesson(lessonIndex + 1)}>下一堂</button>}
        </div>

        <p className="learn-progress">
          已完成 {taught.filter(({ id }) => done.has(id)).length} / {taught.length} 堂
          {"・"}<a href="./index.html">回手指鼓練習</a>
        </p>
        </div>
      </section>

      <section className="learn-blocks" aria-label="分塊練習">
        {practiceBlocks.map((block) => (
          <article key={block.id} className="learn-block">
            <h2>{block.title}</h2>
            <ol>
              {block.levels.map((level) => <li key={level}>{level}</li>)}
            </ol>
          </article>
        ))}
      </section>
    </main>
  );
}

flushSync(() => createRoot(document.getElementById("root")).render(<Teaches />));
