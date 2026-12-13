import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { getLanguage, onLanguageChange, t } from "./i18n.js";
import { loadSoundBank } from "./audio/sound-bank.js";
import { padNumbers } from "./lessons.js";
import { flashPad } from "./midi.js";
import { banks, maxHits, maxTime, notePad, padName, padNote, ppqn, recorder } from "./rhythm.js";
import { barsOf, errors, maxBytes, readPractice, writeJson, writeMidi } from "./practice-files.js";
import { loopJudge, patternFor, timeline } from "./pattern.js";
import { BeatScore } from "./beat-score.jsx";
import { patternTargets, projectScore, scoreWindow, tickAt, windowTargets } from "./beat-score.js";
import { RhythmLibrary } from "./rhythm-library.jsx";
import "./studio.css";
import { BarOverview, BarScore } from "./practice-timeline.jsx";

// 所有示意聲共用固定短音；不代表實機音色，回聽仍依原始力度。
const cueIds = ["kick", "click", "accent-click"];
const defaults = { name: "", first: 1, last: 1, grid: 0, speed: 100 };

function download(name, data, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export function mountStudio(stopRun, getAudio, midi) {
  const bridge = {};
  const root = createRoot(document.getElementById("studio"));
  function render() {
    root.render(<Studio {...{ bridge, stopRun, getAudio, midi }} english={getLanguage() === "en"} />);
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

function Studio({ bridge, stopRun, getAudio, midi, english }) {
  const text = (zh, en) => english ? en : zh;
  const audioFailed = text("音訊無法啟動。仍可錄製；需要聲音時再按一次。",
    "Audio failed. Recording still works; try sound again when needed.");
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
  const [settings, setSettings] = useState(defaults);
  const [sound, setSound] = useState({ click: false, monitor: false, demo: false });
  const [cue, setCue] = useState("");
  const [score, setScore] = useState("");
  const [sheet, setSheet] = useState(null);
  const [fullBar, setFullBar] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const roll = useRef();
  const [beat, setBeat] = useState("");
  const [copyId, setCopyId] = useState("");
  const [deletingCurrent, setDeletingCurrent] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [midiState, setMidiState] = useState(null);
  const file = useRef();
  const soundNow = useRef(sound);
  soundNow.current = sound;
  // 脈絡版本：非同步保存或載入回來時，只有目前內容仍相符才可標記或取代。
  const takeRef = useRef(take); takeRef.current = take;
  const settingsRef = useRef(settings); settingsRef.current = settings;
  const mappingRef = useRef(mapping); mappingRef.current = mapping;
  const modeRef = useRef(mode); modeRef.current = mode;
  const editRef = useRef(0);
  const pattern = useMemo(() => take && patternFor(take, settings), [take, settings]);
  const preview = useMemo(() => {
    if (!take) return null;
    // 預覽固定從所選範圍的第一格開始，保留第一擊之前的前置休止。
    const targets = pattern ? patternTargets(pattern) : [];
    return projectScore({ tick: 0, division: 4, targets: windowTargets(targets).get(0) ?? [] });
  }, [take, pattern]);
  const filename = settings.name.trim() || "MPC";
  const title = text("自由打擊", "Free play");
  const busy = Boolean(mode);
  const active = busy && mode !== "import";
  const view = mode === "record" ? null : sheet ?? preview;
  const wide = fullBar && view && (!mode || mode === "practice");
  const connected = midiState?.status === "midiConnected" || midiState?.status === "midiAutoConnected";

  useEffect(() => {
    if (!midi?.subscribe) return;
    return midi.subscribe(setMidiState);
  }, [midi]);

  // 新錄製、匯入或載入後回到頂端，預覽才不會藏在捲動位置下方。
  useEffect(() => {
    if (take) dialog.current?.scrollTo({ top: 0 });
  }, [take]);

  function updateSettings(patch) {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    if (take) {
      setDirty(true);
      editRef.current += 1;
    }
  }

  // 停止或載入後只回到預覽；不自動播放，也不改原始演奏。
  function replace(result, options, sounds = {}) {
    setFullBar(false);
    editRef.current += 1;
    session.loadToken = null;
    const nextSettings = options ?? { ...defaults, last: barsOf(result) };
    takeRef.current = result;
    settingsRef.current = nextSettings;
    mappingRef.current = sounds;
    setTake(result);
    setSettings(nextSettings);
    map(sounds);
    setCopyId("");
    setDirty(true);
    setScore("");
    setCue("");
    setBeat("");
    setSheet(null);
    notify("");
    const first = result.events[0].note;
    setBank(notePad(first).bank);
    select(first);
  }

  async function load(event) {
    const source = event.target.files[0];
    event.target.value = "";
    if (!source || modeRef.current || deletingCurrent) return;
    session.loadToken = null;
    const edit = editRef.current;
    const request = session.request = {};
    setMode("import");
    try {
      if (source.size > maxBytes) throw new Error("size");
      const bytes = new Uint8Array(await source.arrayBuffer());
      if (session.request !== request || edit !== editRef.current) return;
      const project = readPractice(bytes);
      // 讀檔成功才問是否取代，損壞或不支援的檔案不動目前演奏。
      if (!confirmReplace()) return;
      const { mapping: sounds, ...options } = project.settings ?? {};
      replace(project.take, project.settings ? options : null, sounds ?? {});
    } catch (error) {
      if (session.request === request) notify(text(...(errors[error.message] ?? errors.invalid)));
    } finally {
      if (session.request === request) {
        session.request = null;
        setMode("");
      }
    }
  }

  function open() {
    stopRun();
    dialog.current.showModal();
    setVisible(true);
    notify("");
  }

  async function ensureAudio() {
    session.loading ??= (async () => {
      if (!session.audio || session.audio.state !== "running") {
        const { audio, master } = await getAudio();
        session.audio = audio;
        session.master = master;
      }
      session.sounds ??= await loadSoundBank(session.audio, cueIds);
    })().finally(() => { session.loading = null; });
    return session.loading;
  }

  function light(note) {
    const button = dialog.current.querySelector(`[data-note="${note}"]`);
    if (button) flashPad(button);
  }

  function closeOutputs() {
    for (const kind of ["replay", "monitor", "click", "demo"]) {
      session.outputs?.[kind]?.disconnect();
      if (session.outputs) session.outputs[kind] = null;
    }
  }

  // 各聲音走獨立 gain；關閉或停止時直接斷開，已提前排程的聲音也立即靜音。
  function outputFor(kind) {
    if (!session.outputs) session.outputs = {};
    if (!session.outputs[kind]) {
      session.outputs[kind] = session.audio.createGain();
      session.outputs[kind].connect(session.master);
    }
    return session.outputs[kind];
  }

  function stop() {
    session.cancel?.();
    session.cancel = null;
    clearInterval(session.audioTimer);
    session.audioTimer = null;
    if (session.syncAudio) session.audio.removeEventListener("statechange", session.syncAudio);
    session.syncAudio = null;
    session.playId = (session.playId ?? 0) + 1;
    session.cue = (session.cue ?? 0) + 1;
    closeOutputs();
    session.practice = null;
    session.rounds = null;
    session.sequence = null;
    session.scoreKey = null;
    session.windows = null;
    session.beginAudio = null;
    modeRef.current = "";
    setCue("");
    setBeat("");
    setSheet(null);
    if (session.recording) {
      const result = session.recording.finish(performance.now());
      session.recording = null;
      if (result) replace(result);
      else notify(text("沒有敲擊，未取代原演奏。請再錄一次。", "No hits. Nothing replaced. Try recording again."));
    }
    setMode("");
  }

  // 錄製只取單調時鐘，不等待音訊或整套音色。
  function record() {
    if (mode || !confirmReplace()) return;
    dialog.current.scrollTop = 0;
    editRef.current += 1;
    const start = performance.now();
    session.recording = recorder(tempo, start);
    modeRef.current = "record";
    setMode("record");
    setScore("");
    setCount(0);
    setSheet(null);
    notify("");
    const timer = setTimeout(stop, maxTime);
    session.cancel = () => clearTimeout(timer);
    startSoundClock(start, tempo);
  }

  function cueSound(event, at) {
    const request = session.cue = (session.cue ?? 0) + 1;
    ensureAudio().then(() => {
      // 開關、工作區或版本已變、或延遲太久時，不再補發遲到的敲擊聲。
      if (request !== session.cue || !soundNow.current.monitor || !dialog.current?.open) return;
      if (performance.now() - at > 250) return;
      session.sounds.play("kick", session.audio.currentTime, outputFor("monitor"), event.velocity / 127);
    }).catch(() => notify(audioFailed));
  }

  function hit(event) {
    if (mode === "import" || mode === "loading") return;
    const now = performance.now();
    const at = Number.isFinite(event.inputMs) ? event.inputMs : now;
    if (session.recording) {
      const total = session.recording.hit(event, at);
      setCount(total);
      if (total === maxHits) stop();
    }
    if (session.practice) {
      session.practice(at - session.startPerf, event.note);
    }
    const actual = notePad(event.note).bank;
    select(event.note);
    light(event.note);
    // 非目前 Bank 不切頁，只閃對應 Bank 鍵，避免打斷觸控。
    if (actual !== bank) {
      const key = dialog.current.querySelector(`.studio-banks button[aria-label="Bank ${actual}"]`);
      if (key) flashPad(key);
    }
    if (soundNow.current.monitor) cueSound(event, at);
  }

  async function play(loop = false) {
    if (mode || !take || session.cancel || (loop && !pattern.events.length)) return;
    const request = session.playId = (session.playId ?? 0) + 1;
    session.loadToken = null;
    if (!loop) {
      modeRef.current = "loading";
      setMode("loading");
      try {
        await ensureAudio();
      } catch {
        if (request === session.playId) {
          setMode("");
          notify(audioFailed);
        }
        return;
      }
      if (request !== session.playId || !dialog.current?.open) return;
    }
    // 跟打以單調時鐘判定與換譜；聲音取得後才對齊同一條時間軸。
    const startPerf = performance.now() + (loop ? 300 : 80);
    const sequence = loop ? pattern : take;
    const schedule = timeline(sequence, loop);
    const display = timeline(sequence, loop);
    session.startPerf = startPerf;
    if (loop) {
      if (fullBar) dialog.current.scrollTop = 0;
      const judge = loopJudge(sequence, fullBar);
      if (fullBar) {
        // 保存完成會更新名稱並重建預覽，跟打期間譜面須沿用判定器的事件。
        session.sequence = sequence;
        session.rounds = new Map();
      }
      session.practice = (elapsed, note) => {
        const quarter = Math.floor((elapsed % sequence.duration) * sequence.bpm / 60000);
        setBeat(elapsed < 0 ? "…" : `${settings.first + Math.floor(quarter / 4)}:${quarter % 4 + 1}`);
        if (fullBar && note === undefined) {
          const position = Math.max(0, elapsed) % sequence.duration * sequence.bpm / 240000;
          const key = Math.floor(elapsed / 40);
          if (key !== session.scoreKey || Math.floor(position) !== session.bar || session.round !== Math.floor(elapsed / sequence.duration)) {
            session.scoreKey = key;
            session.bar = Math.floor(position);
            session.round = Math.floor(elapsed / sequence.duration);
            setPlayhead(elapsed);
          }
          roll.current?.style.setProperty("--cursor", `${(position % 1) * 100}%`);
        } else if (!fullBar && elapsed >= 0) {
          // 每個十六分格換一次譜，投影只讀既有事件，不改判定。
          const tick = tickAt(sequence, elapsed);
          const key = Math.floor(tick / (ppqn / 4));
          if (key !== session.scoreKey) {
            session.scoreKey = key;
            const windowStart = scoreWindow(tick, 4).start;
            setSheet(projectScore({ tick, division: 4, targets: session.windows.get(windowStart) ?? [] }));
          }
        }
        const { round, correct: matched, score, feedback } = judge(elapsed, note);
        if (matched !== undefined) notify(`${padName(note)} ${matched ? "✓" : "×"}`);
        let visibleRound = round;
        if (fullBar) {
          // 判定可能比譜面先進入下一輪；保留交界兩輪，避免提前命中被清掉。
          session.rounds.set(round, { score, feedback });
          visibleRound = Math.max(0, Math.floor(elapsed / sequence.duration));
          for (const key of session.rounds.keys()) if (key < visibleRound - 1) session.rounds.delete(key);
        }
        const visibleScore = fullBar ? session.rounds.get(visibleRound)?.score : score;
        const { correct = 0, wrong = 0, missed = 0 } = visibleScore ?? {};
        setScore(`#${visibleRound + 1}　✓ ${correct}　× ${wrong}　${text("漏", "Miss")} ${missed}`);
      };
      setCue("");
      setPlayhead(-300);
      if (!fullBar) {
        session.windows = windowTargets(patternTargets(sequence));
        session.scoreKey = null;
        setSheet(projectScore({ tick: 0, division: 4, targets: session.windows.get(0) ?? [] }));
      }
    } else {
      session.practice = null;
      setSheet(null);
    }
    setMode(loop ? "practice" : "play");
    setScore("");
    notify("");
    const frame = () => {
      if (request !== session.playId || !dialog.current?.open) return;
      session.frame = requestAnimationFrame(frame);
      const elapsed = performance.now() - startPerf;
      session.practice?.(elapsed);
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
    };
    session.frame = requestAnimationFrame(frame);
    session.cancel = () => {
      cancelAnimationFrame(session.frame);
      session.frame = null;
    };
    startSoundClock(startPerf, sequence.bpm, schedule, loop);
  }

  // 錄製只排節拍，跟打另排示範；回聽只播原始事件。
  function startSoundClock(startPerf, bpm, schedule, loop = false) {
    const request = session.playId;
    const recording = !schedule;
    let nextBeat = 0;
    const wantsSound = () => soundNow.current.click || (loop && soundNow.current.demo);
    // 同一次連續播放共用時間基準，避免排程批次間的時鐘抖動改變連打間隔。
    let audioOffset;
    const syncAudio = () => {
      if (session.audio.state !== "running") {
        closeOutputs();
        audioOffset = undefined;
      } else if (audioOffset === undefined) {
        audioOffset = session.audio.currentTime - performance.now() / 1000;
      }
    };
    const beginAudio = () => {
      if (session.audioTimer || request !== session.playId || !dialog.current?.open) return;
      session.syncAudio = syncAudio;
      session.audio.addEventListener("statechange", syncAudio);
      syncAudio();
      const tick = () => {
        if (request !== session.playId || session.audio.state !== "running" || audioOffset === undefined) return;
        const now = performance.now();
        const horizon = now + 90;
        const audioAt = at => Math.max(session.audio.currentTime, audioOffset + at / 1000);
        if (loop || recording) {
          // 節拍器跨輪續算，和判定、示範聲各自走獨立輸出。
          const beatMs = 60000 / bpm;
          const passed = Math.ceil((now - startPerf - 20) / beatMs);
          nextBeat = Math.max(nextBeat, passed);
          while (startPerf + nextBeat * beatMs <= horizon) {
            const index = nextBeat++;
            const at = startPerf + index * beatMs;
            if (at >= now - 20 && soundNow.current.click) {
              session.sounds.play(index % 4 === 0 ? "accent-click" : "click", audioAt(at), outputFor("click"));
            }
          }
        }
        // 異常密集的檔案不應一次建立數萬個音訊節點。
        let voices = 0;
        schedule?.(horizon - startPerf, (event, ms) => {
          if (loop && !soundNow.current.demo) return;
          const at = startPerf + ms;
          if (at < now - 20 || voices++ >= 256) return;
          session.sounds.play("kick", audioAt(at), outputFor(loop ? "demo" : "replay"), event.velocity / 127);
        });
      };
      session.audioTimer = setInterval(tick, 25);
      tick();
    };
    session.beginAudio = beginAudio;
    if (loop || recording) {
      if (!wantsSound()) return;
      ensureAudio().then(() => {
        if (request === session.playId && dialog.current?.open) beginAudio();
      }).catch(() => {
        if (request === session.playId && wantsSound()) {
          notify(recording ? audioFailed : text("音訊無法啟動；仍可靜音跟打。", "Audio failed; you can still practice silently."));
        }
      });
    } else beginAudio();
  }

  function confirmReplace() {
    if (deletingCurrent) return false;
    if (!take || !dirty) return true;
    return window.confirm(text(
      "目前演奏尚未保存。要放棄它並繼續嗎？可先取消，回來保存或下載。",
      "This take isn't saved. Continue and replace it? Cancel to save or download it first."));
  }

  function onSaved(id, name, saved) {
    const current = { ...settingsRef.current, mapping: mappingRef.current };
    const same = !saved || (saved.take === takeRef.current &&
      ["first", "last", "grid", "speed"].every(key => saved.settings?.[key] === current[key]) &&
      JSON.stringify(saved.settings?.mapping ?? {}) === JSON.stringify(current.mapping));
    // 保存途中開始的新錄製不得被當成已保存。
    if (!same || modeRef.current === "record" || session.recording) return false;
    setSettings(settings => ({ ...settings, name }));
    setCopyId(id);
    setDirty(false);
    return true;
  }

  function beginLoad() {
    if (!confirmReplace()) return null;
    session.loadToken = { edit: editRef.current };
    return session.loadToken;
  }

  function onLoad(id, project, token) {
    if (!project?.take?.events?.length) {
      notify(text(...errors.invalid));
      return false;
    }
    if (!dialog.current?.open || token !== session.loadToken || token.edit !== editRef.current || session.recording) {
      notify(text("載入已過期，保留目前演奏。", "This load is out of date. Your current take was kept."));
      return false;
    }
    session.loadToken = null;
    stop();
    const { mapping: sounds, ...options } = project.settings;
    replace(project.take, options, sounds);
    setDirty(false);
    setCopyId(id);
    return true;
  }

  function onDeleted(id) {
    if (id !== copyId) return;
    editRef.current += 1;
    setCopyId("");
    if (takeRef.current) setDirty(true);
  }

  function toggleSound(key, on) {
    soundNow.current = { ...soundNow.current, [key]: on };
    setSound(current => ({ ...current, [key]: on }));
    if (!on) {
      // 關閉時立即斷開該聲音的輸出，清掉已提前排程的內容。
      session.outputs?.[key]?.disconnect();
      if (session.outputs) session.outputs[key] = null;
      if (key === "monitor") session.cue = (session.cue ?? 0) + 1;
    }
    if (on && key !== "monitor") {
      // 錄製或跟打途中才開聲音時，從目前拍點接上。
      ensureAudio().then(() => {
        if (modeRef.current === "practice" || (session.recording && key === "click")) session.beginAudio?.();
      }).catch(() => notify(audioFailed));
    }
    if (key === "monitor" && on) ensureAudio().catch(() => notify(audioFailed));
  }

  Object.assign(bridge, { open: () => dialog.current?.open, hit, start: play,
    stop: () => { if (session.cancel || modeRef.current === "loading") stop(); } });
  return <>
    <button type="button" className="studio-open" onClick={open}>● {title}</button>
    <dialog className={`studio${wide ? " full-bar" : ""}`} ref={dialog} aria-label={title} onClose={() => {
      setVisible(false);
      session.request = null;
      session.loadToken = null;
      session.cue = (session.cue ?? 0) + 1;
      stop();
    }}>
      <header>
        <h2>{title}</h2>
        <label>BPM <input type="number" min="40" max="240" value={tempo} disabled={busy}
          onChange={e => setTempo(e.target.valueAsNumber || "")}
          onBlur={() => setTempo(Math.max(40, Math.min(240, Math.round(tempo || 80))))} /></label>
        <button onClick={() => dialog.current.close()}>{text("返回", "Back")}</button>
      </header>
      <div className="studio-midi">
        <span aria-live="polite" className={mode === "record" ? "recording" : ""}>
          {mode === "record" && midiState?.status === "midiNoInput"
            ? text("找不到 MIDI 輸入，請重新連接", "No MIDI input. Reconnect.")
            : midiState ? t(midiState.status, midiState.values) : text("尚未連線", "Not connected")}
        </span>
        <button type="button" onClick={() => midi?.connect()} disabled={!midi}>
          {connected ? text("重新連接", "Reconnect") : text("連接 USB MIDI", "Connect USB MIDI")}
        </button>
      </div>
      {mode !== "record" && <p className="studio-guide">{connected
        ? text("直接敲實機 Pad；螢幕切 Bank 只換檢視，不改輸入。", "Hit pads on the MPC. Switching banks on screen only changes the view.")
        : text("用 USB-C 資料線連接 MPC，按上方按鈕允許 MIDI。斷線時重新連接即可；未連接仍可用螢幕 Pad。",
          "Connect the MPC with a USB-C data cable and allow MIDI above. Reconnect after a drop; screen pads work without it.")}</p>}
      <div className="studio-sounds" role="group" aria-label={text("聲音", "Sounds")}>
        <label><input type="checkbox" checked={sound.click} onChange={e => toggleSound("click", e.target.checked)} />{text("節拍器", "Click")}</label>
        <label><input type="checkbox" checked={sound.monitor} onChange={e => toggleSound("monitor", e.target.checked)} />{text("敲擊聲", "Hit sound")}</label>
        <label><input type="checkbox" checked={sound.demo} onChange={e => toggleSound("demo", e.target.checked)} />{text("示範", "Demo")}</label>
      </div>
      <div className="studio-screen" role="status">
        <b>{mode === "record" ? "● REC" : mode === "play" ? "▶ PLAY" : mode === "practice" ? `↻ ${beat}` : busy ? "…" : padName(selected)}</b>
        <span>{mode === "record" ? count : take?.events.length ?? 0} Hits
          {take && mode !== "record" && ` · ${(take.duration / 1000).toFixed(2)} s · ${Math.round(take.bpm)} BPM`}</span>
        <div>{notice || (mode === "practice" && cue) ||
          `${padName(selected)} · Note ${selected} · ${notePad(selected).bank === bank
            ? `Bank ${bank}` : text(`實際 ${notePad(selected).bank}／檢視 ${bank}`, `Hit ${notePad(selected).bank} / viewing ${bank}`)}`}</div>
        {score && <div>{score}</div>}
      </div>
      {take && !busy && <div className="roll-tools">
        <button onClick={() => {
          setFullBar(!fullBar);
          dialog.current.scrollTop = 0;
        }}>{fullBar ? text("半小節譜", "Half bar") : text("動態譜", "Live score")}</button>
        <BarOverview take={take} settings={settings} choose={updateSettings} text={text} />
      </div>}
      {wide ? <BarScore pattern={session.sequence ?? pattern} first={settings.first} text={text} hit={hit}
        gridRef={roll} running={mode === "practice"} elapsed={mode === "practice" ? playhead : 0}
        rounds={session.rounds} /> : <>
      {view && <BeatScore key={editRef.current} score={view} />}
      <div className="studio-banks">{[...banks].map(id =>
        <button key={id} aria-label={`Bank ${id}`} aria-pressed={bank === id}
          onClick={() => setBank(id)}>{id}</button>)}</div>
      <div className="pads">{visible && padNumbers.map(number => {
        const note = padNote(bank, number);
        const press = e => hit({ note, channel: 1, velocity: 100, inputMs: e.timeStamp });
        return <button key={note} data-note={note} className="pad"
          disabled={mode === "import" || mode === "loading"} onPointerDown={e => e.button === 0 && press(e)}
          onClick={e => e.detail === 0 && press(e)}>
          {padName(note)}
        </button>;
      })}</div>
      </>}
      <div className="studio-actions">
        <button className="rec" disabled={busy || deletingCurrent || tempo < 40 || tempo > 240} onClick={record}>● {text("錄製", "Record")}</button>
        <button disabled={!active} onClick={stop}>■ {text("停止", "Stop")}</button>
        {mode !== "record" && <>
          <button disabled={busy || !take} onClick={() => play()}>▶ {text("回聽", "Replay")}</button>
          <button disabled={busy || !pattern?.events.length} onClick={() => play(true)}>↻ {text("跟打", "Practice")}</button>
        </>}
      </div>
      {mode !== "record" && <>
        <RhythmLibrary project={take ? { take, settings: { ...settings, mapping } } : null}
          english={english} busy={busy} currentId={copyId} onSaved={onSaved} onLoad={onLoad} onDeleted={onDeleted}
          beginLoad={beginLoad} dirty={dirty} onDeletingCurrent={setDeletingCurrent} />
        <div className="studio-actions">
          <input ref={file} type="file" accept=".mid,.midi,.json" hidden onChange={load} />
          <button disabled={busy || deletingCurrent} onClick={() => file.current.click()}>{text("匯入", "Import")}</button>
          <button disabled={busy || !take} onClick={() => download(`${filename}.mid`, writeMidi(take), "audio/midi")}>↓ MIDI</button>
          <button disabled={busy || !take} onClick={() => download(`${filename}.json`, writeJson({ take, settings: { ...settings, mapping } }), "application/json")}>↓ JSON</button>
        </div>
        <p className="studio-save">{text(
          "先保存或下載再重錄、匯入、載入或離頁。錄到敲擊或成功匯入、載入會取代目前演奏。MIDI 存原演奏，JSON 另存練習設定，兩者都不含音訊；教學進度不會寫入節奏庫。",
          "Save or download before recording again, importing, loading or leaving. A new take with hits or a successful import or load replaces this take. MIDI saves the performance; JSON also saves practice settings; neither includes audio. Lesson progress is not stored in the library.")}</p>
        {take && <details className="studio-options">
          <summary>{text("練習設定", "Practice settings")} · {settings.first}–{settings.last} · {settings.grid ? `1/${3840 / settings.grid}` : text("原拍", "Raw")} · {settings.speed}%</summary>
          <fieldset disabled={busy}>
            <label>{text("量化（只對齊跟打拍點）", "Quantize (practice only)")}<select value={settings.grid} onChange={e => updateSettings({ grid: +e.target.value })}>
              <option value={0}>{text("不量化", "Off")}</option>
              {[4, 8, 16].map(n => <option key={n} value={3840 / n}>1/{n}</option>)}
            </select></label>
            <label>{text("小節", "Bars")} / {barsOf(take)}
              {["first", "last"].map((key, i) => <input type="number" key={key} aria-label={i ? text("結束小節", "Last bar") : text("開始小節", "First bar")}
                min={i ? settings.first : 1} max={i ? barsOf(take) : settings.last} value={settings[key]}
                onChange={e => updateSettings({ [key]: Math.min(+e.target.max, Math.max(+e.target.min, Math.round(+e.target.value))) })} />)}
            </label>
            <label>{text("速度", "Speed")} {settings.speed}%<input type="range" min="25" max="200" value={settings.speed}
              onChange={e => updateSettings({ speed: +e.target.value })} /></label>
            <small>{text("量化只改跟打拍點；回聽仍用原始時間與力度。", "Quantize only shifts practice targets; replay keeps the original timing and velocity.")}</small>
          </fieldset>
        </details>}
        {pattern?.conflict && <p>{text("同一拍跨了不同 Bank，單台 MPC 可能無法同時敲到。", "This beat uses multiple banks. You may not be able to play all hits at once on one MPC.")}</p>}
        {pattern && !pattern.events.length && <p>{text("這段沒有敲擊。請改選其他小節。", "No hits here. Select different bars.")}</p>}
      </>}
    </dialog>
  </>;
}
