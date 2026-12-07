import React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { challengeTarget, counts, lessons, padNumbers, sounds, weeks } from "./lessons.js";
import "./style.css";

function LessonDisplay() {
  return (
    <div className="lcd">
      <div id="lesson-display">
        <div className="lcd-top"><span id="lesson-number" /><span>4/4</span></div>
        <h2 id="lesson-title" aria-live="polite" />
        <p id="playhead">準備跟打</p>
        <div id="steps" className="steps" aria-label="拍點：1 &amp; 2 &amp; 3 &amp; 4 &amp;">
          {counts.map((count, index) => <span key={index}>{count}</span>)}
        </div>
      </div>
      <div className="lesson-controls" role="group" aria-label="切換課程">
        <button id="previous-lesson" type="button" aria-label="上一課">‹</button>
        <span>左右滑動換課</span>
        <button id="next-lesson" type="button" aria-label="下一課">›</button>
      </div>
    </div>
  );
}

function MidiControls() {
  return (
    <details className="mapping" id="midi-controls">
      <summary>MIDI 實機連動</summary>
      <p>用 USB-C 把 MPC 接到電腦，在同一台電腦用 Chrome 或 Edge 開啟本頁，再連接 MIDI。</p>
      <p>在 MPC 開啟 MIDI Sync Out（Midi Clock），就能用實機 PLAY／STOP 開始或停止練習。</p>
      <div className="midi-actions">
        <button id="midi-usb" type="button">連接 USB MIDI</button>
        <label>輸入裝置 <select id="midi-input" disabled /></label>
      </div>
      <p id="midi-status" role="status">尚未連線</p>
      <div id="midi-manual" hidden>
        <div className="midi-actions">
          <label>配對鼓聲
            <select id="midi-sound">
              {sounds.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <button id="midi-learn" type="button" disabled>配對下一次敲擊</button>
        </div>
        <p id="midi-binding" />
      </div>
      <p id="midi-hit" aria-live="off" />
      <p><a href="./midi-debug.html">開啟 MIDI Debug Mode</a></p>
    </details>
  );
}

function Machine() {
  return (
    <section className="machine" aria-label="MPC 練習面板">
      <div className="practice-toolbar">
        <span className="wordmark" aria-hidden="true">MPC <span>sample</span></span>
        <span className="speaker" aria-hidden="true" />
        <button id="practice-fullscreen" type="button">全螢幕練習</button>
      </div>
      <div className="faceplate">
        <div className="wordmark">MPC <span>sample</span><small>FINGER DRUM TRAINER</small></div>
        <LessonDisplay />
        <span className="speaker" aria-hidden="true" />
      </div>
      <div className="panel">
        <div className="left">
          <div className="modes">
            <label><input id="click" type="checkbox" defaultChecked /> 節拍聲</label>
            <label><input id="demo" type="checkbox" /> 示範鼓聲</label>
          </div>
          <label className="volume" htmlFor="volume">音量
            <input id="volume" type="range" min="0" max="100" defaultValue="70" />
          </label>
        </div>
        <div>
          <div className="pad-heading"><span>PAD LAYOUT</span><span id="midi-bank">16 PADS</span></div>
          <div id="pads" className="pads" aria-label="4×4 打擊墊" />
        </div>
        <div className="right">
          <div className="tempo">
            <label htmlFor="tempo">速度 <span>BPM</span></label>
            <div className="tempo-controls">
              <button id="slower" type="button" aria-label="降低速度">−</button>
              <input id="tempo" type="number" min="40" max="140" defaultValue="60" inputMode="numeric" />
              <button id="faster" type="button" aria-label="提高速度">+</button>
            </div>
          </div>
          <div className="transport">
            <button id="stop" type="button" disabled>■ <span>STOP</span></button>
            <button id="play" type="button">▶ <span>PLAY</span> <span className="play-caption">開始跟打</span></button>
          </div>
        </div>
      </div>
      <p id="audio-error" className="notice" role="alert" />
      <div className="challenge">
        <h2>過關挑戰</h2>
        <div id="challenge-progress" className="lights" role="img" aria-label={`連續達標：0 / ${challengeTarget} 輪`}>
          {Array.from({ length: challengeTarget }, (_, index) => <span key={index} className="light" />)}
        </div>
        <p id="challenge-count" className="sr-only">連續達標：0 / {challengeTarget} 輪</p>
        <details className="challenge-help">
          <summary>過關條件</summary>
          <p>每 4 小節算一輪，連續 {challengeTarget} 輪準確率達 90% 即過關。</p>
        </details>
        <p id="challenge-result" role="status" />
        <button id="challenge-next" type="button" hidden>挑戰下一關 ›</button>
      </div>
      <div id="hit-feedback" role="group" aria-label="跟打判定">開始後會顯示敲擊結果。</div>
      <details className="mapping">
        <summary>對照實機 Pad 編號</summary>
        <p>在 MPC 上找出三種鼓聲，選擇對應編號。畫面的亮燈會跟著換位置。</p>
        <div id="mapping-fields">
          {sounds.map(({ id, name }) => (
            <label key={id}>{name}
              <select>
                {Array.from({ length: 16 }, (_, index) => index + 1).map((number) => (
                  <option key={number} value={number}>Pad {number}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </details>
      <MidiControls />
      <details className="mapping">
        <summary>診斷紀錄</summary>
        <p>最近 1,000 筆 MIDI、Pad 敲擊、判定、亮燈和音訊事件只存在這個瀏覽器，不會上傳。若跟打時頁面關閉，重開後可匯出。</p>
        <p id="diagnostics-storage-note" role="status" hidden>無法保存到本機，重新開頁前請先匯出。</p>
        <div className="midi-actions"><button id="export-diagnostics" type="button">匯出診斷紀錄</button></div>
      </details>
    </section>
  );
}

function Course() {
  return (
    <aside className="course" aria-labelledby="course-title">
      <div className="course-heading">
        <div><p className="eyebrow">4-WEEK PRACTICE</p><h2 id="course-title">學習路徑</h2></div>
        <span id="progress-label" />
      </div>
      <progress id="progress" aria-label="課程完成進度" max={lessons.length} value={0} />
      <nav id="weeks" aria-label="四週課程">
        {weeks.map((week, index) => (
          <details key={week} className="week">
            <summary>第 {index + 1} 週｜{week}</summary>
            {lessons.slice(index * 3, index * 3 + 3).map(({ title }) => (
              <button key={title} type="button">{title}<span className="lesson-done" /></button>
            ))}
          </details>
        ))}
      </nav>
    </aside>
  );
}

function PracticePage() {
  return (
    <main>
      <header className="intro">
        <div className="intro-top">
          <p className="eyebrow">MUSIC WORKSTATION / 02</p>
          <a className="repo-link" href="https://github.com/FocacciaSyin/MpcFingerDrumTrainer"
            aria-label="GitHub 專案原始碼" title="GitHub 專案原始碼">
            <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
            </svg>
          </a>
        </div>
        <h1>MPC 手指鼓練習站</h1>
        <p>聽節拍、看亮燈，在你的 MPC Sample 上跟著打。</p>
        <p><a className="learn-link" href="./learn.html">第一次操作機器？<span>走「教學模式」→</span></a></p>
      </header>
      <div className="workspace">
        <Machine />
        <div id="compact-wordmark" className="wordmark" aria-hidden="true" hidden>MPC <span>sample</span></div>
        <details className="exercise" open>
          <summary>
            <h2 id="exercise-title" tabIndex={-1}>這堂怎麼練</h2>
          </summary>
          <div className="exercise-content">
            <div>
              <p id="instruction" />
              <label className="complete"><input id="complete" type="checkbox" /> 手動標記這堂已完成</label>
              <p id="storage-error" className="notice" role="status" />
            </div>
            <div id="notation" />
          </div>
        </details>
        <Course />
      </div>
    </main>
  );
}

function Pads({ padMap, onPreview }) {
  return padNumbers.map((number) => {
    const soundIndex = padMap.indexOf(number);
    const sound = sounds[soundIndex];
    const label = <span>{String(number).padStart(2, "0")}</span>;
    return sound ? (
      <button key={number} className={`pad ${sound.id}`} data-pad={number} type="button"
        aria-label={`Pad ${number} ${sound.name}`}
        onPointerDown={(event) => {
          if (event.button === 0) onPreview(soundIndex, event.currentTarget, event.timeStamp);
        }}
        onClick={(event) => {
          if (event.detail === 0) onPreview(soundIndex, event.currentTarget, event.timeStamp);
        }}>
        {label}<strong>{sound.label}</strong>
      </button>
    ) : <div key={number} className="pad" data-pad={number}>{label}</div>;
  });
}

function Notation({ bar, title }) {
  return (
    <table>
      <caption>{title}</caption>
      <thead><tr><th scope="col">拍子</th>
        {counts.map((count, index) => <th key={index} scope="col">{count}</th>)}
      </tr></thead>
      <tbody>
        {sounds.map(({ id, label }, index) => (
          <tr key={id}>
            <th scope="row">{label}</th>
            {counts.map((_, step) => {
              const hit = bar[index].includes(step);
              return <td key={step} className={hit ? "note" : undefined}>{hit ? "●" : "·"}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function mountPractice() {
  const root = createRoot(document.getElementById("root"));
  flushSync(() => root.render(<PracticePage />));

  const pads = document.getElementById("pads");
  const faceplate = document.querySelector(".faceplate");
  const compactWordmark = document.getElementById("compact-wordmark");
  const machine = pads.closest(".machine");
  const workspace = machine.closest(".workspace");
  const exercise = workspace.querySelector(".exercise");
  const fullscreenButton = document.getElementById("practice-fullscreen");
  const outsidePractice = document.querySelectorAll(".intro, .course");
  let nativeFullscreen = false;
  let changingFullscreen = false;
  let exerciseWasOpen;

  function setPracticeFocus(focused) {
    if (focused === machine.classList.contains("practice-focus")) return;
    if (focused) exerciseWasOpen = exercise.open;
    machine.classList.toggle("practice-focus", focused);
    exercise.open = focused ? false : exerciseWasOpen;
    fullscreenButton.textContent = focused ? "退出全螢幕" : "全螢幕練習";
    for (const section of outsidePractice) section.inert = focused;
    fullscreenButton.focus({ preventScroll: true });
  }

  fullscreenButton.addEventListener("click", async () => {
    if (changingFullscreen) return;
    changingFullscreen = true;
    try {
      if (machine.classList.contains("practice-focus")) {
        if (document.fullscreenElement === workspace) {
          await document.exitFullscreen().catch(() => {});
          if (document.fullscreenElement === workspace) return;
        }
        nativeFullscreen = false;
        setPracticeFocus(false);
      } else {
        if (document.fullscreenEnabled) {
          try {
            await workspace.requestFullscreen();
            nativeFullscreen = document.fullscreenElement === workspace;
          } catch {
            // 瀏覽器拒絕原生全螢幕時，仍可使用填滿視窗的練習版面。
          }
        }
        setPracticeFocus(true);
      }
    } finally {
      changingFullscreen = false;
    }
  });

  document.addEventListener("fullscreenchange", () => {
    if (nativeFullscreen && document.fullscreenElement !== workspace) {
      nativeFullscreen = false;
      setPracticeFocus(false);
    }
  });
  workspace.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !nativeFullscreen && machine.classList.contains("practice-focus")) {
      setPracticeFocus(false);
    }
  });

  const visible = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
    }
    compactWordmark.hidden = !visible.has(pads) || visible.has(faceplate);
  }, { rootMargin: "-48px 0px 0px" });
  observer.observe(pads);
  observer.observe(faceplate);

  // 節拍控制器會在渲染後立即刷新亮燈，因此同步更新這兩塊畫面。
  const padsRoot = createRoot(pads);
  const notationRoot = createRoot(document.getElementById("notation"));
  return {
    renderPads(padMap, onPreview) {
      flushSync(() => padsRoot.render(<Pads padMap={padMap} onPreview={onPreview} />));
    },
    renderNotation(lesson) {
      flushSync(() => notationRoot.render(
        <>
          <Notation bar={lesson.beat} title={lesson.fill ? "第 1～3 小節" : "單小節循環"} />
          {lesson.fill && <Notation bar={lesson.fill} title="第 4 小節 · 過門" />}
        </>,
      ));
    },
  };
}
