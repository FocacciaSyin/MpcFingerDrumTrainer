import React, { useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { getLanguage, onLanguageChange } from "./i18n.js";
import { loadSoundBank } from "./audio/sound-bank.js";
import { soundLibrary } from "./audio/sound-library.js";
import { padNumbers } from "./lessons.js";
import { flashPad } from "./midi.js";
import { banks, maxHits, maxTime, notePad, padName, padNote, ppqn, recorder, scheduleAudio } from "./rhythm.js";
import { barsOf, errors, maxBytes, readPractice, writeJson, writeMidi } from "./practice-files.js";
import { loopJudge, patternFor, timeline } from "./pattern.js";
import { BeatScore } from "./beat-score.jsx";
import { patternTargets, projectScore, scoreWindow, tickAt, windowTargets } from "./beat-score.js";
import "./studio.css";

const tones = Object.keys(soundLibrary);
const defaultTone = note => ["kick", "snare", "hat", "low-perc"][(note + 92) % 4];
const defaults = { name: "", first: 1, last: 1, grid: 0, speed: 100 };

function download(name, data, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export function mountStudio(stopRun, getAudio) {
  const bridge = {};
  const root = createRoot(document.getElementById("studio"));
  function render() {
    root.render(<Studio {...{ bridge, stopRun, getAudio }} english={getLanguage() === "en"} />);
  }
  render();
  onLanguageChange(render);
  return {
    input(action, event) {
      if (!bridge.open?.()) return false;
      bridge[action](event);
      return true;
    },
  };
}

function Studio({ bridge, stopRun, getAudio, english }) {
  const text = (zh, en) => english ? en : zh;
  const dialog = useRef();
  const [visible, setVisible] = useState(false);
  const engine = useRef({});
  const session = engine.current;
  const [bank, setBank] = useState("A");
  const [selected, select] = useState(36);
  const [mapping, map] = useState({});
  const [take, setTake] = useState(null);
  const [tempo, setTempo] = useState(80);
  const [mode, setMode] = useState("");
  const [count, setCount] = useState(0);
  const [notice, notify] = useState("");
  const [settings, configure] = useState(defaults);
  const [demo, setDemo] = useState(true);
  const [cue, setCue] = useState("");
  const [score, setScore] = useState("");
  const [sheet, setSheet] = useState(null);
  const [beat, setBeat] = useState("");
  const file = useRef();
  const pattern = useMemo(() => take && patternFor(take, settings), [take, settings]);
  const filename = settings.name.trim() || "MPC";
  const tone = note => mapping[note] ?? defaultTone(note);
  const title = text("自由打擊", "Free play");

  function replace(result, options) {
    setTake(result);
    configure(options ?? { ...defaults, last: barsOf(result) });
    setScore("");
    setCue("");
    setBeat("");
    notify("");
  }

  async function load(event) {
    const source = event.target.files[0];
    event.target.value = "";
    if (!source) return;
    const request = session.request = {};
    setMode("loading");
    try {
      if (source.size > maxBytes) throw new Error("size");
      const bytes = new Uint8Array(await source.arrayBuffer());
      if (session.request !== request) return;
      const project = readPractice(bytes);
      const { mapping: sounds, ...options } = project.settings ?? {};
      replace(project.take, project.settings ? options : null);
      map(sounds ?? {});
      const note = project.take.events[0].note;
      setBank(notePad(note).bank);
      select(note);
    } catch (error) {
      if (session.request === request) notify(text(...(errors[error.message] ?? errors.invalid)));
    } finally {
      if (session.request === request) setMode("");
    }
  }

  async function open() {
    stopRun();
    dialog.current.showModal();
    setVisible(true);
    setMode("loading");
    const request = session.request = {};
    try {
      const { audio, master } = await getAudio();
      if (audio?.state !== "running") throw new Error();
      session.sounds ??= await loadSoundBank(audio, tones);
      if (session.request !== request) return;
      session.audio = audio;
      session.master = master;
      setMode("");
    } catch {
      if (session.request === request) setMode("error");
    }
  }

  function sound(event, time, output) {
    session.sounds.play(tone(event.note), time, output, event.velocity / 127);
  }

  function light(note) {
    const button = dialog.current.querySelector(`[data-note="${note}"]`);
    if (button) flashPad(button);
  }

  function stop() {
    session.cancel?.();
    session.cancel = null;
    session.output?.disconnect();
    session.output = null;
    session.practice = null;
    session.scoreKey = null;
    session.windows = null;
    setCue("");
    setBeat("");
    setSheet(null);
    if (session.recording) {
      const result = session.recording.finish(session.audio.currentTime * 1000);
      session.recording = null;
      if (result) replace(result);
      else notify(text("沒有敲擊，未取代原演奏。請再錄一次。", "No hits. Nothing replaced. Try recording again."));
    }
    setMode("");
  }

  function record() {
    const start = session.audio.currentTime * 1000;
    session.recording = recorder(tempo, start);
    setMode("record");
    setScore("");
    setCount(0);
    setSheet(null);
    notify("");
    const timer = setTimeout(stop, maxTime);
    session.cancel = () => clearTimeout(timer);
  }

  function hit(event) {
    if (mode === "loading" || mode === "error") return;
    const now = session.audio.currentTime;
    const ms = now * 1000 - (performance.now() - event.inputMs);
    session.practice?.(ms, event.note);
    if (session.recording) {
      const total = session.recording.hit(event, ms);
      setCount(total);
      if (total === maxHits) stop();
    }
    select(event.note);
    light(event.note);
    sound(event, now, session.master);
  }

  function play(loop = false) {
    if (mode || !take || session.cancel || (loop && !pattern.events.length)) return;
    const { audio, master } = session;
    const output = session.output = audio.createGain();
    output.connect(master);
    const start = audio.currentTime + (loop ? 1 : 0.08);
    const sequence = loop ? pattern : take;
    const schedule = timeline(sequence, loop);
    const display = timeline(sequence, loop);
    if (loop) {
      const judge = loopJudge(sequence);
      session.practice = (ms, note) => {
        const elapsed = ms - start * 1000;
        const quarter = Math.floor((elapsed % sequence.duration) * sequence.bpm / 60000);
        setBeat(elapsed < 0 ? "…" : `${settings.first + Math.floor(quarter / 4)}:${quarter % 4 + 1}`);
        if (elapsed >= 0) {
          // 每個十六分格換一次譜，投影只讀既有事件，不改判定。
          const tick = tickAt(sequence, elapsed);
          const key = Math.floor(tick / (ppqn / 4));
          if (key !== session.scoreKey) {
            session.scoreKey = key;
            const start = scoreWindow(tick, 4).start;
            setSheet(projectScore({ tick, division: 4, targets: session.windows.get(start) ?? [] }));
          }
        }
        const { round, correct: matched, score } = judge(elapsed, note);
        if (matched !== undefined) notify(`${padName(note)} ${matched ? "✓" : "×"}`);
        const { correct, wrong, missed } = score;
        setScore(`#${round + 1}　✓ ${correct}　× ${wrong}　${text("漏", "Miss")} ${missed}`);
      };
      const initial = sequence.events.slice(0, 16).filter(e => e.timeMs === sequence.events[0].timeMs);
      setCue(initial.map(e => padName(e.note)).join("+"));
      session.windows = windowTargets(patternTargets(sequence));
      session.scoreKey = null;
      setSheet(projectScore({ tick: 0, division: 4, targets: session.windows.get(0) ?? [] }));
    } else setSheet(null);
    setMode(loop ? "practice" : "play");
    setScore("");
    notify("");
    session.cancel = scheduleAudio(audio, (now, horizon) => {
      if (loop && !demo) return;
      // 異常密集的檔案不應一次建立數萬個音訊節點。
      let voices = 0;
      schedule((horizon - start) * 1000, (event, ms) => {
        const time = start + ms / 1000;
        if (time >= now - 0.02 && voices++ < 256) sound(event, Math.max(now, time), output);
      });
    }, () => {
      const elapsed = (audio.currentTime - start) * 1000;
      session.practice?.(audio.currentTime * 1000);
      const illuminated = new Set();
      let current;
      display(elapsed, (event, ms, index) => {
        if (ms < elapsed - 200) return;
        illuminated.add(event.note);
        current = event.note;
        if (loop) {
          const next = sequence.events[(index + 1) % sequence.events.length];
          if (next.timeMs !== event.timeMs || index === sequence.events.length - 1) {
            const group = [];
            let i = index;
            while (group.length < 16 && sequence.events[i]?.timeMs === event.timeMs) group.unshift(padName(sequence.events[i--].note));
            setCue(`${group.join("+")} → ${padName(next.note)}`);
          }
        }
      });
      illuminated.forEach(light);
      if (current !== undefined) select(current);
      if (!loop && elapsed >= take.duration + 250) stop();
    });
  }

  Object.assign(bridge, { open: () => dialog.current?.open, hit, start: play, stop: () => session.cancel && stop() });
  const busy = Boolean(mode);
  const active = mode === "record" || mode === "play" || mode === "practice";
  return <>
    <button type="button" className="studio-open" onClick={open}>● {title}</button>
    <dialog className="studio" ref={dialog} aria-label={title} onClose={() => {
      setVisible(false);
      session.request = null;
      stop();
    }}>
      <header><h2>{title}</h2>
        <label>BPM <input type="number" min="40" max="240" value={tempo} disabled={busy}
          onChange={e => setTempo(e.target.valueAsNumber || "")}
          onBlur={() => setTempo(Math.max(40, Math.min(240, Math.round(tempo || 80))))} /></label>
        <button onClick={() => dialog.current.close()}>{text("返回", "Back")}</button>
      </header>
      <div className="studio-screen" role="status">
        <b>{mode === "record" ? "● REC" : mode === "play" ? "▶ PLAY" : mode === "practice" ? `↻ ${beat}` : padName(selected)}</b>
        <span>{mode === "record" ? count : take?.events.length ?? 0} Hits
          {take && mode !== "record" && ` · ${(take.duration / 1000).toFixed(2)} s · ${Math.round(take.bpm)} BPM`}</span>
        <div>{mode === "error" ? text("音訊無法啟動，請返回重試", "Audio failed. Go back and retry.") :
          cue || notice || `${padName(selected)} · Note ${selected} · ${soundLibrary[tone(selected)].name}`}</div>
        {score && <div>{score}　{cue && notice}</div>}
      </div>
      {sheet && <BeatScore score={sheet} />}
      <div className="studio-banks">{[...banks].map(id =>
        <button key={id} aria-label={`Bank ${id}`} aria-pressed={bank === id}
          onClick={() => { setBank(id); select(padNote(id, 1)); }}>{id}</button>)}</div>
      <div className="pads">{visible && padNumbers.map(number => {
        const note = padNote(bank, number);
        const press = e => hit({ note, channel: 1, velocity: 100, inputMs: e.timeStamp });
        return <button key={note} data-note={note} className={`pad ${soundLibrary[tone(note)].synth}`}
          disabled={busy && !active} onPointerDown={e => e.button === 0 && press(e)}
          onClick={e => e.detail === 0 && press(e)}>
          {padName(note)}<strong>{soundLibrary[tone(note)].name}</strong>
        </button>;
      })}</div>
      <p className="studio-save">{text("重錄、匯入或離頁前先下載。錄到敲擊或匯入成功就會取代目前演奏。MIDI 存原演奏，JSON 另存練習設定。兩者都不含音訊。", "Download before recording again, importing or leaving. A new take with hits or a successful import replaces this take. MIDI saves the original performance. JSON also saves practice settings. Neither includes audio.")}</p>
      <div className="studio-actions">
        <button className="rec" disabled={busy || tempo < 40 || tempo > 240} onClick={record}>● {text("錄製", "Record")}</button>
        <button disabled={!active} onClick={stop}>■ {text("停止", "Stop")}</button>
        <button disabled={busy || !take} onClick={() => play()}>▶ {text("回聽", "Replay")}</button>
        <button disabled={busy || !pattern?.events.length} onClick={() => play(true)}>↻ {text("跟打", "Practice")}</button>
      </div>
      <div className="studio-actions">
        <input ref={file} type="file" accept=".mid,.midi,.json" hidden onChange={load} />
        <button disabled={busy} onClick={() => file.current.click()}>{text("匯入", "Import")}</button>
        <button disabled={busy || !take} onClick={() => download(`${filename}.mid`, writeMidi(take), "audio/midi")}>↓ MIDI</button>
        <button disabled={busy || !take} onClick={() => download(`${filename}.json`, writeJson({take, settings: {...settings, mapping}}), "application/json")}>↓ JSON</button>
      </div>
      {take && <details className="studio-options">
        <summary>{text("練習設定", "Practice settings")} · {settings.first}–{settings.last} · {settings.grid ? `1/${3840 / settings.grid}` : text("原拍", "Raw")} · {settings.speed}%</summary>
        <fieldset disabled={busy}>
          <label>{text("名稱", "Name")}<input maxLength="80" value={settings.name}
            onChange={e => configure({ ...settings, name: e.target.value })} /></label>
          <label>{text("量化（只對齊跟打拍點）", "Quantize (practice only)")}<select value={settings.grid} onChange={e => configure({ ...settings, grid: +e.target.value })}>
            <option value={0}>{text("不量化", "Off")}</option>
            {[4,8,16].map(n => <option key={n} value={3840 / n}>1/{n}</option>)}
          </select></label>
          <label>{text("小節", "Bars")} / {barsOf(take)}
            {["first","last"].map((key, i) => <input type="number" key={key} aria-label={i ? text("結束小節", "Last bar") : text("開始小節", "First bar")}
              min={i ? settings.first : 1} max={i ? barsOf(take) : settings.last} value={settings[key]}
              onChange={e => configure({ ...settings, [key]: Math.min(+e.target.max, Math.max(+e.target.min, Math.round(+e.target.value))) })} />)}
          </label>
          <label>{text("速度", "Speed")} {settings.speed}%<input type="range" min="25" max="200" value={settings.speed}
            onChange={e => configure({ ...settings, speed: +e.target.value })} /></label>
          <label>{text("示範鼓聲", "Demo drums")}<input type="checkbox" checked={demo} onChange={e => setDemo(e.target.checked)} /></label>
        </fieldset>
      </details>}
      {pattern?.conflict && <p>{text("同一拍跨了不同 Bank，單台 MPC 可能無法同時敲到。", "This beat uses multiple banks. You may not be able to play all hits at once on one MPC.")}</p>}
      {pattern && !pattern.events.length && <p>{text("這段沒有敲擊。請改選其他小節。", "No hits here. Select different bars.")}</p>}
      <label>{padName(selected)} · {text("音色", "Sound")}
        <select value={tone(selected)} disabled={busy} onChange={e => map({ ...mapping, [selected]: e.target.value })}>
          {tones.map(id => <option key={id} value={id}>{soundLibrary[id].name}</option>)}
        </select>
      </label>
      <p>{text("實機請先在練習頁連接 USB MIDI。", "Connect USB MIDI on the practice page first.")}</p>
    </dialog>
  </>;
}
