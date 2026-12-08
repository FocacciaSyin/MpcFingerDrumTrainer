import React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { setupMidiMonitor } from "./midi.js";
import { initLanguage } from "./i18n.js";
import "./style.css";

const headers = ["timestamp", "channel", "status", "noteOrCc", "value", "rawBytes"];

function MidiDebugPage() {
  return (
    <main>
      <header className="intro">
        <div className="intro-top">
          <p className="eyebrow" data-copy="midiDebugEyebrow" />
          <div data-language-switch />
        </div>
        <h1 data-copy="midiDebugTitle" />
        <p data-copy="midiDebugIntro" />
        <p><a href="./" data-copy="backToPractice" /></p>
      </header>
      <section className="course" data-copy-label="midiDebugSection">
        <div className="midi-actions">
          <button id="midi-usb" type="button" data-copy="midiConnect" />
          <label><span data-copy="midiInput" /> <select id="midi-input" disabled /></label>
          <button id="midi-clear" type="button" data-copy="midiClear" />
        </div>
        <p id="midi-status" role="status" data-copy="midiDisconnected" />
        <p data-copy="midiLogHelp" />
        <div className="midi-log" role="region" data-copy-label="midiLog" tabIndex={0}>
          <table data-copy-label="midiLogTable">
            <thead><tr>{headers.map((header) => <th key={header} scope="col" data-copy={header} />)}</tr></thead>
            <tbody id="midi-log" />
          </table>
        </div>
      </section>
    </main>
  );
}

const root = createRoot(document.getElementById("root"));
flushSync(() => root.render(<MidiDebugPage />));
initLanguage();
setupMidiMonitor();
