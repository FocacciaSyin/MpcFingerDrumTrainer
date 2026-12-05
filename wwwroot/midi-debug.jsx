import React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { setupMidiMonitor } from "./midi.js";
import "./style.css";

const headers = ["Timestamp (ms)", "Channel", "Status", "Note / CC", "Value", "原始位元組"];

function MidiDebugPage() {
  return (
    <main>
      <header className="intro">
        <p className="eyebrow">MPC SAMPLE / DEBUG MODE</p>
        <h1>MIDI 監看</h1>
        <p>連接 MPC 後，敲 Pad、按按鈕或轉旋鈕，查看瀏覽器收到的訊息。</p>
        <p><a href="./">返回練習站</a></p>
      </header>
      <section className="course" aria-label="MIDI 訊息監看">
        <div className="midi-actions">
          <button id="midi-usb" type="button">連接 USB MIDI</button>
          <label>輸入裝置 <select id="midi-input" disabled /></label>
          <button id="midi-clear" type="button">清除紀錄</button>
        </div>
        <p id="midi-status" role="status">尚未連線</p>
        <p>顯示最近 200 筆，新訊息在上方。Timestamp 為頁面時間基準下的毫秒數。</p>
        <div className="midi-log" role="region" aria-label="MIDI 監看紀錄" tabIndex={0}>
          <table aria-label="收到的 MIDI 訊息">
            <thead><tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
            <tbody id="midi-log" />
          </table>
        </div>
      </section>
    </main>
  );
}

const root = createRoot(document.getElementById("root"));
flushSync(() => root.render(<MidiDebugPage />));
setupMidiMonitor();
