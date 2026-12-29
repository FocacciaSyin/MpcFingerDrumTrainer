import React, { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { challengeTarget, padNumbers } from "./lessons.js";
import { catalogs, course, multiBar } from "./practice-course.js";
import { initLanguage, refreshCopy, setCopy, t } from "./i18n.js";
import { SoundAtlas } from "./sound-atlas.jsx";
import "./style.css";
import "./practice-single.css";
import "./practice-blood.css";
import { attachEffects } from "./practice-effects.js";

const { counts, sounds } = course;

// trainer.js 負責跟打判定與音訊排程，這裡只提供畫面與控制項掛載點。
let stopPlayback = () => {};
let previewAudio = () => {};
function runPreviewAudio(action) {
  return previewAudio(action);
}

function Sheet({ id, className = "", titleId, titleKey, children }) {
  return (
    <dialog id={id} className={`practice-sheet ${className}`.trim()} aria-labelledby={titleId}>
      <header className="practice-sheet-header">
        <h2 id={titleId} data-copy={titleKey} />
        <form method="dialog"><button type="submit" data-copy="closePracticeSettings" /></form>
      </header>
      <div className="practice-sheet-body">{children}</div>
    </dialog>
  );
}

function CourseList({ catalog, active, done, choose }) {
  const { lessons, weeks } = catalog;
  function row(lesson, index) {
    return (
      <button key={lesson.id ?? index} type="button" aria-current={index === active} onClick={() => choose(index)}>
        <span className="lesson-index">{String(index + 1).padStart(2, "0")}</span>
        <span>{t(lesson.title)}</span>
        {done.has(index) ? <span className="lesson-done" aria-label={t("complete")}>✓</span>
          : <small>{lesson.chapter && `${lesson.bpm} BPM · `}{weeks ? `${lesson.bpm} BPM` : t("barCount", { bars: lesson.bars.length })}</small>}
      </button>
    );
  }
  return <>
    <div className="course-heading">
      <span id="progress-label">{t("lessonTally", { total: done.size, count: lessons.length })}</span>
      <progress id="progress" aria-label={t("courseProgress")} max={lessons.length} value={done.size} />
    </div>
    <nav id="weeks" aria-label={t(catalog.title)}>
      {weeks ? weeks.map((title, index) => {
        const start = index * 3;
        const group = lessons.slice(start, start + 3);
        return <details key={index} className="week" open={Math.floor(active / 3) === index}>
          <summary>{t("week", { number: index + 1, title: t(title) })}
            <small>{group.filter((_, i) => done.has(start + i)).length}/{group.length}</small>
          </summary>
          {group.map((lesson, i) => row(lesson, start + i))}
        </details>;
      }) : <div className="week flat">{lessons.map(row)}</div>}
    </nav>
  </>;
}

function Machine() {
  const [atlas, setAtlas] = useState(false);
  function openAtlas() {
    stopPlayback();
    setAtlas(true);
  }

  return (
    <section className={`machine practice-machine${multiBar ? " lofi" : ""}`} data-copy-label="machine">
      <header className="practice-header" id="lesson-display">
        {course.id === "boom-bap" && <div className="practice-source">
          <a id="chapter-link" target="_blank" rel="noopener noreferrer">
            <span data-copy="boomBapSource" />
            <span>Janaé E. · 6 Easy Boom Bap Drum Patterns ↗</span>
          </a>
          <BloodToggle />
        </div>}
        <div className="practice-title">
          <p className="eyebrow"><span id="lesson-number" /> <span>· 4/4</span></p>
          <h1 aria-live="polite"><button id="lesson-info" type="button" aria-haspopup="dialog" aria-controls="lesson-info-dialog" data-copy-title="lessonInfo">
            <span id="lesson-title" /><span aria-hidden="true">ⓘ</span><span className="sr-only" data-copy="lessonInfo" />
          </button></h1>
          <p id="playhead" className="sr-only" />
        </div>
        <div className="practice-top-actions">
          <button id="practice-midi-chip" type="button" aria-haspopup="dialog" aria-controls="practice-connection-dialog">
            <span className="status-dot" aria-hidden="true" />
            <span id="practice-midi-chip-text" data-copy="midiDisconnected" />
          </button>
          <button id="practice-course" type="button" aria-haspopup="dialog" aria-controls="practice-course-dialog" data-copy="chooseLesson" />
          <button id="practice-settings" type="button" aria-haspopup="dialog" aria-controls="practice-settings-dialog" data-copy="practiceSettings" />
          {!multiBar && <a className="repo-link" href="https://github.com/FocacciaSyin/MpcFingerDrumTrainer" target="_blank" rel="noopener noreferrer"
            data-copy-label="repository" data-copy-title="repository">
            <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
            </svg>
          </a>}
        </div>
      </header>

      <div className="practice-bar-row">
        <nav id="practice-bar-tabs" className="practice-bar-tabs" role="tablist" aria-label="小節" />
        <button id="practice-range-open" type="button" aria-haspopup="dialog" aria-controls="practice-range-dialog" data-copy="practiceRange" />
      </div>
      <div className="practice-barhint-row">
        <p id="practice-barhint" className="practice-barhint" />
        <a className="practice-learn-link" href="./learn.html" data-copy-label="openLearn" data-copy-title="openLearn">
          <span data-copy="learnShort" />
        </a>
        <div id="practice-challenge-mini" className="practice-challenge-mini">
          <div id="practice-challenge-lights" className="lights" role="img">
            {Array.from({ length: challengeTarget }, (_, index) => <span key={index} className="light" />)}
          </div>
          <button id="practice-challenge-help" type="button" aria-haspopup="dialog" aria-controls="practice-challenge-dialog"
            data-copy-label="challengeRules" data-copy-title="challengeRules">!</button>
        </div>
      </div>

      <div id="practice-grid" className="practice-grid" role="group" aria-label="本小節鼓譜" />

      <div id="practice-pad-area" className="practice-pad-area">
        <div id="pads" className="pads practice-pads" data-copy-label="padGrid" />
      </div>

      <p id="audio-error" className="notice" role="alert" />

      <div className="transport practice-transport">
        <button id="stop" type="button" disabled>■ STOP</button>
        <button id="play" type="button">▶ PLAY <span className="play-caption" data-copy="playCaption" /></button>
      </div>
      <aside id="practice-now-card" className="practice-now-card" aria-hidden="true">
        <span className="kicker" data-copy="practiceNow" />
        <strong id="practice-now-target" />
        <span className="beat" id="practice-now-beat" />
      </aside>
      <aside id="practice-info-card" className="practice-info-card" aria-hidden="true">
        <h3 data-copy="practiceBarPads" />
        <div className="pad-summary" id="practice-pad-summary" />
        <p className="tip"><b data-copy="practiceHint" /><span id="practice-tip-summary" /></p>
      </aside>

      {/* 舊鼓譜與拍點列保留給判定與相容讀取，不佔主畫面高度。 */}
      <div id="steps" className="sr-only" aria-hidden="true">
        {counts.map((count, index) => <span key={index}>{count}</span>)}
      </div>
      <div id="beat-score" className="sr-only" aria-hidden="true" />
      <p id="instruction" className="sr-only" />
      <span id="practice-guide-fill" hidden />
      <div id="hit-feedback" className="sr-only" role="group" data-copy-label="hitFeedback" />

      <Sheet id="practice-course-dialog" className="practice-course" titleId="practice-course-title" titleKey="coursePicker">
        <div className="course-tabs" role="tablist" aria-labelledby="practice-course-title">
          {catalogs.map(({ id, title }) => <button key={id} id={`tab-${id}`} type="button" role="tab" aria-controls="course-list" data-copy={title} />)}
        </div>
        <div id="course-list" role="tabpanel" />
        <p id="storage-error" className="notice" role="status" />
      </Sheet>
      <Sheet id="lesson-info-dialog" className="lesson-info" titleId="lesson-info-title" titleKey="lessonInfo">
        <strong id="info-name" />
        <p id="info-meta" />
        <section className="practice-current">
          <p className="practice-section-label" data-copy="howToPractice" />
          <p id="practice-guide-tip" className="practice-tip" />
        </section>
        {multiBar && <><strong data-copy={course.id === "boom-bap" ? "suggestedFingers" : "lofiFingers"} /><div id="lofi-fingers" /></>}
      </Sheet>
      <div id="notation" hidden />

      <Sheet id="practice-challenge-dialog" className="practice-challenge-note" titleId="practice-challenge-title" titleKey="challengeRules">
        <p id="practice-challenge-summary" className="challenge-count" role="status" />
        <p id="challenge-result" role="status" />
        <p className="challenge-rule" />
      </Sheet>

      <Sheet id="practice-settings-dialog" className="practice-settings" titleId="practice-settings-title" titleKey="practiceSettingsTitle">
        <div className="practice-settings-controls">
          <div className="practice-settings-row">
            <button id="open-studio" className="practice-preset" type="button" data-copy="freePlay" />
            <div data-language-switch />
          </div>
          <div className="tempo">
            <label htmlFor="tempo"><span className="tempo-label" data-copy="tempo" /> <span>BPM</span></label>
            <div className="tempo-controls">
              <button id="slower" type="button" data-copy-label="slower">−</button>
              <input id="tempo" type="number" min="40" max="140" defaultValue="60" inputMode="numeric" />
              <button id="faster" type="button" data-copy-label="faster">+</button>
            </div>
          </div>
          <div className="modes">
            <label><input id="click" type="checkbox" defaultChecked /> <span data-copy="metronome" /></label>
            <label><input id="demo" type="checkbox" /> <span data-copy="demoDrums" /></label>
            {course.id === "boom-bap" && <label><input id="groove" type="checkbox" defaultChecked /> <span data-copy="boomBapTiming" /></label>}
            <button id="practice-atlas" type="button" data-copy="soundAtlas" onClick={openAtlas} />
          </div>
          <label className="volume" htmlFor="volume"><span data-copy="volume" />
            <input id="volume" type="range" min="0" max="100" defaultValue="70" />
          </label>
          <p className="practice-tempo-locked" data-copy="stopToChangeTempo" />
          <details className="mapping">
            <summary data-copy="padMapping" />
            <p data-copy={multiBar ? "lofiMapping" : "padMappingHelp"} />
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
            <button id="apply-mobile-pads" className="practice-preset" type="button" />
          </details>
          <label className="complete"><input id="complete" type="checkbox" /> <span data-copy="markComplete" /></label>
          <details className="mapping">
            <summary data-copy="diagnostics" />
            <p data-copy="diagnosticsHelp" />
            <p id="diagnostics-storage-note" role="status" data-copy="diagnosticsStorage" hidden />
            <div className="midi-actions"><button id="export-diagnostics" type="button" data-copy="diagnosticsExport" /></div>
          </details>
        </div>
      </Sheet>

      <Sheet id="practice-connection-dialog" className="practice-connection" titleId="practice-connection-title" titleKey="midiHardware">
        <div id="midi-controls" className="mapping practice-midi">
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
        </div>
      </Sheet>

      <Sheet id="practice-range-dialog" className="practice-range" titleId="practice-range-title" titleKey="practiceRangeTitle">
        <p className="practice-tip" data-copy={multiBar ? "lofiRangeTip" : "practiceRangeTip"} />
        <div className="practice-range-list" id="practice-range-list" />
        <div className="practice-range-custom">
          <h3 data-copy={multiBar ? "practiceRange" : "practiceRangeCustomTitle"} />
          <div className="practice-range-row">
            <strong data-copy="practiceRangeStart" />
            <span className="tempo-controls">
              <button id="range-start-minus" type="button" aria-label="start minus">−</button>
              <output id="range-start-value">1</output>
              <button id="range-start-plus" type="button" aria-label="start plus">+</button>
            </span>
          </div>
          <div className="practice-range-row">
            <strong data-copy="practiceRangeEnd" />
            <span className="tempo-controls">
              <button id="range-end-minus" type="button" aria-label="end minus">−</button>
              <output id="range-end-value">4</output>
              <button id="range-end-plus" type="button" aria-label="end plus">+</button>
            </span>
          </div>
          <p id="range-summary" className="practice-range-summary" />
          <button id="range-apply" className="practice-preset" type="button" data-copy="practiceRangeApply" />
        </div>
      </Sheet>

      {atlas && <SoundAtlas withPreviewAudio={runPreviewAudio} onClose={() => setAtlas(false)} />}
    </section>
  );
}

function BloodToggle() {
  const themes = ["classic", "blood", "vintage"];
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (index) return attachEffects(themes[index]);
  }, [index]);
  return <button id="blood-theme" type="button" data-theme={themes[index]} onClick={() => setIndex((index + 1) % themes.length)}
    data-copy-label="bloodTheme" data-copy-title="bloodTheme">
    <svg aria-hidden="true" width="44" height="44" viewBox="0 0 1024 1024">
      <rect width="1024" height="1024" rx="224" fill="#0e0e0e" />
      <path transform="translate(512 488) scale(1.5) translate(-512 -513)" fill="#dc1f3a"
        d="M494.75 307.37A20 20 0 0 1 529.25 307.37L648.24 509.99A158 158 0 1 1 375.76 509.99Z" />
    </svg>
  </button>;
}

function PracticePage() {
  return (
    <main className="practice-page">
      <Machine />
      <div id="studio" />
      <div id="compact-wordmark" className="sr-only" aria-hidden="true" hidden>MPC <span>sample</span></div>
      <p id="midi-bank" className="sr-only" />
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
        {sounds.slice(0, bar.length).map(({ id, label }, index) => (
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
  const listRoot = createRoot(document.getElementById("course-list"));

  const pads = document.getElementById("pads");
  const settings = document.getElementById("practice-settings-dialog");
  const connectionDialog = document.getElementById("practice-connection-dialog");
  const rangeDialog = document.getElementById("practice-range-dialog");
  const padsRoot = createRoot(pads);
  const notation = document.getElementById("notation");
  const notationRoot = createRoot(notation);
  const scoreRoot = createRoot(document.getElementById("beat-score"));

  document.getElementById("practice-settings").addEventListener("click", () => settings.showModal());
  settings.addEventListener("click", (event) => {
    if (event.target.closest(".studio-open")) settings.close();
  });
  document.getElementById("lesson-info").addEventListener("click", () => document.getElementById("lesson-info-dialog").showModal());
  document.getElementById("practice-midi-chip").addEventListener("click", () => connectionDialog.showModal());
  document.getElementById("practice-range-open").addEventListener("click", () => rangeDialog.showModal());
  const challengeDialog = document.getElementById("practice-challenge-dialog");
  document.getElementById("practice-challenge-help").addEventListener("click", () => challengeDialog.showModal());

  return {
    renderCourse(props) {
      flushSync(() => listRoot.render(<CourseList {...props} />));
    },
    renderPads(padMap, onPreview) {
      flushSync(() => padsRoot.render(<Pads padMap={padMap} onPreview={onPreview} />));
      for (const [index, number] of padMap.entries()) {
        setCopy(pads.querySelector(`[data-pad="${number}"]`), "padSound",
          () => ({ number, sound: t(sounds[index].id) }), "copyLabel");
      }
    },
    renderScore(score, badge) {
      flushSync(() => scoreRoot.render(null));
      document.getElementById("beat-score").dataset.badge = badge ?? "";
      document.getElementById("beat-score").dataset.score = JSON.stringify(score);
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
          {lesson.bars ? lesson.bars.map((bar, i) => <Notation key={i} bar={bar} title={course.title} />)
            : <Notation bar={lesson.beat} title={lesson.fill ? "barsOneToThree" : "loopBar"} />}
          {lesson.fill && <Notation bar={lesson.fill} title="barFourFill" />}
        </>,
      ));
      refreshCopy(notation);
    },
  };
}
