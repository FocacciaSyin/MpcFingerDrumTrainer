import React, { useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { challengeAccuracy, challengeBars, challengeTarget, counts, lessons, padNumbers, sounds, weeks } from "./lessons.js";
import { initLanguage, refreshCopy, setCopy, t } from "./i18n.js";
import { BeatScore } from "./beat-score.jsx";
import { SoundAtlas } from "./sound-atlas.jsx";
import "./style.css";
import "./practice-focus.css";

// trainer.js 提供播放停止與既有音訊輸出，畫面只負責呼叫，不另開播放器。
let stopPlayback = () => {};
let previewAudio = () => {};
function runPreviewAudio(action) {
  return previewAudio(action);
}

function LessonDisplay() {
  return (
    <div className="lcd">
      <div id="lesson-display" tabIndex={-1}>
        <div className="lcd-lesson">
          <div>
            <div className="lcd-top"><span id="lesson-number" /><span>4/4</span></div>
            <h2 id="lesson-title" aria-live="polite" />
          </div>
          <button id="practice-course" type="button" aria-haspopup="dialog" aria-controls="practice-course-dialog"
            data-copy="chooseLesson" />
          <button id="practice-guide" type="button" aria-haspopup="dialog" aria-controls="practice-guide-dialog"
            data-copy="practiceGuide" />
        </div>
        <p id="playhead" data-copy="ready" />
        <div id="steps" className="steps" data-copy-label="beatCounts">
          {counts.map((count, index) => <span key={index}>{count}</span>)}
        </div>
        <div id="beat-score" className="lcd-score" />
      </div>
      <div className="lesson-controls" role="group" data-copy-label="lessonNavigation">
        <button id="previous-lesson" type="button" data-copy-label="previousLesson">‹</button>
        <span data-copy="swipeLessons" />
        <button id="next-lesson" type="button" data-copy-label="nextLesson">›</button>
      </div>
    </div>
  );
}

function MidiControls() {
  return (
    <details className="mapping" id="midi-controls">
      <summary data-copy="midiHardware" />
      <p data-copy="midiHardwareHelp" />
      <p data-copy="midiSyncHelp" />
      <div className="midi-actions">
        <button id="midi-usb" type="button" data-copy="midiConnect" />
        <label><span data-copy="midiInput" /> <select id="midi-input" disabled /></label>
      </div>
      <p id="midi-status" role="status" data-copy="midiDisconnected" />
      <div id="midi-manual" hidden>
        <div className="midi-actions">
          <label><span data-copy="midiSound" />
            <select id="midi-sound">
              {sounds.map(({ id }) => <option key={id} value={id} data-copy={id} />)}
            </select>
          </label>
          <button id="midi-learn" type="button" data-copy="midiPair" disabled />
        </div>
        <p id="midi-binding" />
      </div>
      <p id="midi-hit" aria-live="off" />
      <p><a href="./midi-debug.html" data-copy="midiDebugLink" /></p>
    </details>
  );
}

function Machine() {
  const [atlas, setAtlas] = useState(false);
  // 圖鑑與說明沿用停止流程；關閉後焦點由圖鑑還給開啟按鈕。
  function openAtlas() {
    stopPlayback();
    setAtlas(true);
  }

  return (
    <section className="machine" data-copy-label="machine">
      <div className="practice-toolbar">
        <span className="wordmark" aria-hidden="true">MPC <span>sample</span></span>
        <button id="practice-fullscreen" type="button" data-copy="practiceFullscreen" />
      </div>
      <dialog id="practice-settings-dialog" className="practice-settings" aria-labelledby="practice-settings-title">
        <div className="practice-settings-header">
          <h2 id="practice-settings-title" data-copy="practiceSettingsTitle" />
          <form method="dialog"><button type="submit" data-copy="closePracticeSettings" /></form>
        </div>
        <div className="practice-settings-controls" />
        <p className="practice-tempo-locked" data-copy="stopToChangeTempo" />
      </dialog>
      <dialog id="practice-course-dialog" className="practice-settings practice-course" aria-labelledby="practice-course-title">
        <div className="practice-settings-header">
          <h2 id="practice-course-title" data-copy="fourWeeks" />
          <form method="dialog"><button type="submit" data-copy="closePracticeSettings" /></form>
        </div>
      </dialog>
      <dialog id="practice-guide-dialog" className="practice-settings practice-guide" aria-labelledby="practice-guide-title">
        <div className="practice-settings-header">
          <h2 id="practice-guide-title" data-copy="practiceGuideTitle" />
          <form method="dialog"><button type="submit" data-copy="closePracticeSettings" /></form>
        </div>
        <p id="practice-guide-tip" />
        <p data-copy="practiceGuideScore" />
        <p id="practice-guide-fill" data-copy="practiceGuideFill" />
        <p data-copy="practiceGuideSounds" />
        <button id="practice-guide-atlas" type="button" data-copy="soundAtlas" onClick={openAtlas} />
      </dialog>
      <div className="faceplate">
        <div className="wordmark">MPC <span>sample</span><small data-copy="trainerMark" /></div>
        <LessonDisplay />
        <span className="speaker" aria-hidden="true" />
      </div>
      <div className="panel">
        <div className="left">
          <div className="modes">
            <label><input id="click" type="checkbox" defaultChecked /> <span data-copy="metronome" /></label>
            <label><input id="demo" type="checkbox" /> <span data-copy="demoDrums" /></label>
            <button id="practice-atlas" type="button" data-copy="soundAtlas" onClick={openAtlas} />
          </div>
          <label className="volume" htmlFor="volume"><span data-copy="volume" />
            <input id="volume" type="range" min="0" max="100" defaultValue="70" />
          </label>
        </div>
        <div className="pad-bank">
          <div className="pad-heading"><span data-copy="padLayout" /><span id="midi-bank" data-copy="padCount" /></div>
          <div id="pads" className="pads" data-copy-label="padGrid" />
        </div>
        <div className="right">
          <div className="tempo">
            <label htmlFor="tempo"><span className="tempo-label" data-copy="tempo" /> <span>BPM</span></label>
            <div className="tempo-controls">
              <button id="slower" type="button" data-copy-label="slower">−</button>
              <input id="tempo" type="number" min="40" max="140" defaultValue="60" inputMode="numeric" />
              <button id="faster" type="button" data-copy-label="faster">+</button>
            </div>
          </div>
          <div className="transport">
            <button id="stop" type="button" disabled>■ <span>STOP</span></button>
            <button id="play" type="button">▶ <span>PLAY</span> <span className="play-caption" data-copy="playCaption" /></button>
            <button id="practice-settings" type="button" aria-haspopup="dialog" aria-controls="practice-settings-dialog"
              data-copy="practiceSettings" />
          </div>
        </div>
      </div>
      <p id="audio-error" className="notice" role="alert" />
      <div className="challenge">
        <h2 data-copy="challenge" />
        <div id="challenge-progress" className="lights" role="img">
          {Array.from({ length: challengeTarget }, (_, index) => <span key={index} className="light" />)}
        </div>
        <p id="challenge-count" className="sr-only" />
        <details className="challenge-help">
          <summary data-copy="challengeRules" />
          <p className="challenge-rule" />
        </details>
        <p id="challenge-result" role="status" />
        <button id="challenge-next" type="button" hidden>
          <span className="next-full" />
          <span className="next-short" />
        </button>
      </div>
      <div id="hit-feedback" role="group" data-copy-label="hitFeedback" />
      <details className="mapping">
        <summary data-copy="padMapping" />
        <p data-copy="padMappingHelp" />
        <div id="mapping-fields">
          {sounds.map(({ id }) => (
            <label key={id}><span data-copy={id} />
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
        <summary data-copy="diagnostics" />
        <p data-copy="diagnosticsHelp" />
        <p id="diagnostics-storage-note" role="status" data-copy="diagnosticsStorage" hidden />
        <div className="midi-actions"><button id="export-diagnostics" type="button" data-copy="diagnosticsExport" /></div>
      </details>
      {atlas && <SoundAtlas withPreviewAudio={runPreviewAudio} onClose={() => setAtlas(false)} />}
    </section>
  );
}

function Course() {
  return (
    <aside className="course" aria-labelledby="course-title">
      <div className="course-heading">
        <div><p className="eyebrow" data-copy="fourWeeks" /><h2 id="course-title" data-copy="courseTitle" /></div>
        <span id="progress-label" />
      </div>
      <progress id="progress" data-copy-label="courseProgress" max={lessons.length} value={0} />
      <nav id="weeks" data-copy-label="fourWeeks">
        {weeks.map((_, index) => (
          <details key={index} className="week">
            <summary />
            {lessons.slice(index * 3, index * 3 + 3).map(({ title }) => (
              <button key={title[0]} type="button"><span /><span className="lesson-done" /></button>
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
        <div className="intro-top practice-top">
          <p className="eyebrow" data-copy="workstation" />
          <div className="intro-actions">
          <a className="changelog-link" href="./changelog.html" data-copy="changelog" />
          <div data-language-switch />
          <a className="repo-link" href="https://github.com/FocacciaSyin/MpcFingerDrumTrainer"
            data-copy-label="repository" data-copy-title="repository">
            <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
            </svg>
          </a>
          </div>
        </div>
        <h1 data-copy="practiceTitle" />
        <p data-copy="practiceIntro" />
        <p><a className="learn-link" href="./learn.html"><span className="learn-question" data-copy="newToMpc" /> <span data-copy="tryLearn" /></a></p>
        <div id="studio" />
      </header>
      <div className="workspace">
        <Machine />
        <div id="compact-wordmark" className="wordmark" aria-hidden="true" hidden>MPC <span>sample</span></div>
        <details className="exercise" open>
          <summary>
            <h2 id="exercise-title" tabIndex={-1} data-copy="howToPractice" />
          </summary>
          <div className="exercise-content">
            <div>
              <p id="instruction" />
              <label className="complete"><input id="complete" type="checkbox" /> <span data-copy="markComplete" /></label>
              <p id="storage-error" className="notice" role="status" />
              <div className="focus-rules">
                <button id="apply-mobile-pads" className="practice-preset" type="button" />
                <h3 data-copy="challengeRules" />
                <p className="challenge-rule" />
              </div>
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
      <caption data-copy={title} />
      <thead><tr><th scope="col" data-copy="beat" />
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
  initLanguage();
  for (const rule of document.querySelectorAll(".challenge-rule")) {
    setCopy(rule, "challengeRule", { bars: challengeBars, target: challengeTarget, accuracy: challengeAccuracy });
  }
  const courseWeeks = document.querySelectorAll("#weeks .week");
  courseWeeks.forEach((week, index) => {
    setCopy(week.querySelector("summary"), "week", () => ({ number: index + 1, title: t(weeks[index]) }));
    week.querySelectorAll("button > span:first-child").forEach((title, lessonIndex) => {
      setCopy(title, lessons[index * 3 + lessonIndex].title);
    });
  });

  const pads = document.getElementById("pads");
  const faceplate = document.querySelector(".faceplate");
  const compactWordmark = document.getElementById("compact-wordmark");
  const machine = pads.closest(".machine");
  const workspace = machine.closest(".workspace");
  const exercise = workspace.querySelector(".exercise");
  const fullscreenButton = document.getElementById("practice-fullscreen");
  const settings = document.getElementById("practice-settings-dialog");
  const courseDialog = document.getElementById("practice-course-dialog");
  const guide = document.getElementById("practice-guide-dialog");
  const courseNav = document.getElementById("weeks");
  const coursePanel = courseNav.parentElement;
  const settingsControls = settings.querySelector(".practice-settings-controls");
  const modes = machine.querySelector(".modes");
  const soundPanel = modes.parentElement;
  const toolbar = machine.querySelector(".practice-toolbar");
  const courseButton = document.getElementById("practice-course");
  const settingsButton = document.getElementById("practice-settings");
  const transport = settingsButton.parentElement;
  const lcdLesson = courseButton.parentElement;
  const volumeControl = machine.querySelector(".volume");
  const challenge = machine.querySelector(".challenge");
  const challengeHelp = machine.querySelector(".challenge-help");
  const challengeResult = document.getElementById("challenge-result");
  const hitFeedbackPanel = document.getElementById("hit-feedback");
  const guideAtlas = document.getElementById("practice-guide-atlas");
  const outsidePractice = document.querySelectorAll(".intro, .course");
  let nativeFullscreen = false;
  let changingFullscreen = false;
  let exerciseWasOpen;

  function setPracticeFocus(focused) {
    if (focused === machine.classList.contains("practice-focus")) return;
    if (focused) exerciseWasOpen = exercise.open;
    if (focused) {
      // 專注模式只把音量收進設定；節拍、示範與速度留在畫面上。
      settingsControls.append(volumeControl);
      toolbar.insertBefore(courseButton, fullscreenButton);
      toolbar.insertBefore(settingsButton, fullscreenButton);
      courseDialog.append(courseNav);
      guide.insertBefore(challengeHelp, guideAtlas);
      guide.insertBefore(hitFeedbackPanel, guideAtlas);
    } else {
      settings.close();
      courseDialog.close();
      if (guide.open) guide.close();
      coursePanel.append(courseNav);
      lcdLesson.append(courseButton);
      transport.append(settingsButton);
      soundPanel.append(volumeControl);
      challengeResult.before(challengeHelp);
      challenge.after(hitFeedbackPanel);
    }
    machine.classList.toggle("practice-focus", focused);
    exercise.open = focused ? false : exerciseWasOpen;
    if (focused) workspace.scrollTop = 0;
    setCopy(fullscreenButton, focused ? "exitFullscreen" : "practiceFullscreen");
    for (const section of outsidePractice) section.inert = focused;
    fullscreenButton.focus({ preventScroll: true });
  }

  document.getElementById("practice-settings").addEventListener("click", () => settings.showModal());  document.getElementById("practice-guide").addEventListener("click", () => {
    stopPlayback();
    guide.showModal();
  });
  document.getElementById("practice-course").addEventListener("click", () => {
    courseNav.querySelector('[aria-current="true"]').closest(".week").open = true;
    courseDialog.showModal();
  });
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
    // 任何開啟中的對話框（設定、選課、說明、圖鑑、放大層）都先吃掉 Escape。
    if (event.key === "Escape" && !machine.querySelector("dialog[open]") && !nativeFullscreen &&
        machine.classList.contains("practice-focus")) {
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
  const notation = document.getElementById("notation");
  const notationRoot = createRoot(notation);
  const scoreRoot = createRoot(document.getElementById("beat-score"));
  return {
    renderPads(padMap, onPreview) {
      flushSync(() => padsRoot.render(<Pads padMap={padMap} onPreview={onPreview} />));
      for (const [index, number] of padMap.entries()) {
        setCopy(pads.querySelector(`[data-pad="${number}"]`), "padSound",
          () => ({ number, sound: t(sounds[index].id) }), "copyLabel");
      }
    },
    renderScore(score, badge) {
      flushSync(() => scoreRoot.render(<BeatScore score={score} badge={badge} />));
    },
    setStopHandler(handler) {
      stopPlayback = handler;
    },
    setPreviewAudio(provider) {
      previewAudio = provider;
    },
    renderNotation(lesson) {
      flushSync(() => notationRoot.render(
        <>
          <Notation bar={lesson.beat} title={lesson.fill ? "barsOneToThree" : "loopBar"} />
          {lesson.fill && <Notation bar={lesson.fill} title="barFourFill" />}
        </>,
      ));
      refreshCopy(notation);
    },
  };
}
