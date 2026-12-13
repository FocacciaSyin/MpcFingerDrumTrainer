import React, { useEffect, useMemo, useState } from "react";
import { originalBars } from "./practice-files.js";
import { padName } from "./rhythm.js";

const symbols = { correct: "✓", missed: "–", wrong: "×", now: "◆", pending: "●" };

function HitList({ hits, status }) {
  const [page, setPage] = useState(0);
  const start = Math.min(page, Math.max(0, Math.ceil(hits.length / 50) - 1)) * 50;
  return <>
    <ol className="roll-list" start={start+1}>{hits.slice(start,start+50).map((event,i) =>
      <li key={i}>{status && symbols[status(event)]} {padName(event.note)} · {+event.timeMs.toFixed(2)} ms</li>)}</ol>
    {hits.length > 50 && <div className="studio-actions">
      <button disabled={!start} onClick={() => setPage(start/50-1)}>←</button>
      {start+1}–{Math.min(start+50,hits.length)} / {hits.length}
      <button disabled={start+50 >= hits.length} onClick={() => setPage(start/50+1)}>→</button>
    </div>}
  </>;
}

export function BarScore({ pattern, first, elapsed, text, hit, gridRef, running, rounds }) {
  const [expanded, expand] = useState(false);
  const length = 240000 / pattern.bpm;
  const time = elapsed % pattern.duration;
  const bar = Math.max(0, Math.floor(time / length));
  const round = Math.max(0, Math.floor(elapsed / pattern.duration));
  const feedback = rounds?.get(round)?.feedback;
  const previous = rounds?.get(round - 1);
  const bars = useMemo(() => {
    const groups = new Map();
    for (const event of pattern.events) {
      const number = Math.floor(event.timeMs / length);
      if (!groups.has(number)) groups.set(number, []);
      groups.get(number).push(event);
    }
    return groups;
  }, [pattern, length]);
  const hits = bars.get(bar) ?? [];
  const last = Math.round(pattern.duration / length) - 1;
  const wrong = feedback?.wrong.filter(event => Math.max(0, Math.min(last, Math.floor(event.timeMs / length))) === bar) ?? [];
  const lanes = useMemo(() => {
    const grouped = new Map();
    for (const event of hits) {
      if (!grouped.has(event.note)) grouped.set(event.note, []);
      grouped.get(event.note).push(event);
    }
    // 極密集的連打每列只畫可辨識的落點；逐擊資料仍由明細完整列出。
    for (const [note, lane] of grouped) {
      if (lane.length <= 64) continue;
      const slots = new Map();
      for (const event of lane) slots.set(Math.floor(event.timeMs / length * 64), event);
      grouped.set(note, [...slots.values()]);
    }
    return grouped;
  }, [hits, length]);
  const notes = [...lanes.keys()].sort((a,b) => a-b);
  const rows = [...notes, ...new Set(wrong.map(event => event.note).filter(note => !notes.includes(note)))];
  const status = event => feedback?.marks.get(event) ??
    (running && elapsed >= -200 && feedback?.canHit(event, time) ? "now" : "pending");
  function mark(event, state, key) {
    const x = Math.max(0, Math.min(1, event.timeMs / length - bar));
    return <i key={key} className={state} style={{left:`${100*x}%`}}>{symbols[state]}</i>;
  }
  return <section className="roll">
    <header><b>{text(`第 ${first+bar} 小節`, `Bar ${first+bar}`)} · {+pattern.bpm.toFixed(2)} BPM</b>
      <span>{hits.length} {text("個目標", "targets")}</span></header>
    <div ref={gridRef} className={`roll-grid${running ? " running" : ""}`}>
      <div className="roll-line"><b>BEAT</b><div className="roll-measure">
        {[1,2,3,4].map(n => <strong key={n}>{n}</strong>)}
      </div></div>
      {rows.map(note => <div className="roll-line" key={note}>
        <b>{padName(note)}</b>
        <div className="roll-measure">
          {lanes.get(note)?.map((event,i) => mark(event,status(event),i))}
          {wrong.map((event,i) => event.note === note && mark(event,"wrong",i))}
        </div>
      </div>)}
      {!hits.length && <div>{text("休止", "Rest")}</div>}
    </div>
    <div className="roll-pads">{notes.map(note => {
      const press = e => hit({ note, channel:1, velocity:100, inputMs:e.timeStamp });
      return <button key={note} data-note={note} onPointerDown={e => e.button === 0 && press(e)}
        onClick={e => !e.detail && press(e)}>{padName(note)}</button>;
    })}</div>
    <details onToggle={e => expand(e.currentTarget.open)}>
      <summary>{text("練習明細", "Target details")} · {running ? `#${round+1}` : hits.length}</summary>
      {expanded && <>
        <HitList hits={running ? pattern.events : hits} status={status} />
        {!!feedback?.wrong.length && <HitList hits={feedback.wrong} status={() => "wrong"} />}
        {previous && <div className="roll-previous">
          <b>{text("上一輪", "Previous")} #{round} · ✓ {previous.score.correct} · × {previous.score.wrong} · {text("漏", "Miss")} {previous.score.missed}</b>
          <HitList hits={pattern.events} status={event => previous.feedback.marks.get(event) ?? "pending"} />
          {!!previous.feedback.wrong.length && <HitList hits={previous.feedback.wrong} status={() => "wrong"} />}
        </div>}
      </>}
    </details>
  </section>;
}

export function BarOverview({ take, settings, choose, text }) {
  const bars = useMemo(() => originalBars(take), [take]);
  const [number, browse] = useState(settings.first);
  const [expanded, expand] = useState(false);
  useEffect(() => { browse(settings.first); }, [take, settings.first]);
  const bar = Math.min(number, bars.length);
  const start = Math.max(0, Math.min(bar - 3, bars.length - 5));
  const hits = bars[bar - 1];
  return <details className="roll-overview" onToggle={e => expand(e.currentTarget.open)}>
    <summary>{text("原始演奏", "Original")} · {bars.length} {text("小節", bars.length === 1 ? "bar" : "bars")} · {take.events.length} Hits</summary>
    {expanded && <>
      <div className="roll-bars">{bars.slice(start, start + 5).map((list, i) =>
        <button key={i} aria-pressed={start+i+1 === bar} onClick={() => browse(start+i+1)}>
          {start+i+1}<small>{list.length} Hits</small>
        </button>)}</div>
      <label>{text("瀏覽小節", "Browse bar")}
        <input type="number" min="1" max={bars.length} value={bar}
          onChange={e => browse(Math.max(1, Math.min(bars.length, Math.floor(+e.target.value))))} />
      </label>
      <b>{[...new Set(hits.map(hit => padName(hit.note)))].join(" · ") || text("休止", "Rest")}</b>
      <HitList key={bar} hits={hits} />
      <div className="studio-actions">
        <button onClick={() => choose({ first: bar, last: bar })}>{text("只練此節", "This bar")}</button>
        <button onClick={() => choose({ first: bar, last: Math.max(bar, settings.last) })}>{text("設為起點", "Set start")}</button>
        <button onClick={() => choose({ first: Math.min(bar, settings.first), last: bar })}>{text("設為終點", "Set end")}</button>
      </div>
      {text("練習範圍", "Practice range")} · {settings.first}–{settings.last}
    </>}
  </details>;
}
