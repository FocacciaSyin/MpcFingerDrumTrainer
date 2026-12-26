import React, { useLayoutEffect, useRef, useState } from "react";
import { loadSoundBank } from "./audio/sound-bank.js";
import { metronomeKit, tutorialPads } from "./audio/sound-library.js";
import { MpcScreen } from "./mpc-screen.jsx";

const drums = tutorialPads.slice(0, 2);

export function RhythmDemo({ lesson, step, english, children, onOutcome }) {
  const beat = lesson === "rhythm-beat";
  const speed = lesson === "rhythm-bpm";
  const [value, setValue] = useState(speed ? 80 : 1);
  const [playing, setPlaying] = useState(false);
  const [silent, setSilent] = useState(false);
  const [click, setClick] = useState(beat);
  const [bar, setBar] = useState(0);
  const [current, setCurrent] = useState(0);
  const [hits, setHits] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [holdingB1, setHoldingB1] = useState(false);
  const hitPad = useRef(null);
  const session = useRef(null);
  const grid = useRef(null);
  const progress = useRef(null);
  const ticks = useRef(null);
  const count = speed ? 1 : value;
  const bpm = speed ? value : 80;
  const text = (zh, en) => english ? en : zh;

  function stop() {
    const run = session.current;
    session.current = null;
    cancelAnimationFrame(run?.frame);
    run?.audio?.close();
    setPlaying(false);
  }

  function resetPosition() {
    setCurrent(0);
    setBar(0);
    grid.current?.style.setProperty("--position","0%");
    if (progress.current) progress.current.style.width = "0%";
    if (ticks.current) ticks.current.textContent = "000";
  }

  useLayoutEffect(() => {
    const hide = () => {
      setHoldingB1(false);
      stop();
    };
    const blur = () => setHoldingB1(false);
    window.addEventListener("pagehide", hide);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("blur", blur);
      setHoldingB1(false);
      stop();
    };
  }, [step]);

  async function start(choice) {
    stop();
    resetPosition();
    const run = { click };
    session.current = run;
    setPlaying(true);
    setSilent(false);
    const bars = speed ? 1 : choice;
    const interval = 60 / (speed ? choice : 80);
    try {
      const audio = run.audio = new AudioContext();
      const [,bank] = await Promise.all([audio.resume(),loadSoundBank(audio,[...drums,...Object.values(metronomeKit)])]);
      if (session.current !== run) return;
      run.bank = bank;
    } catch {
      if (session.current !== run) return;
      setSilent(true);
    }
    const now = () => run.bank ? run.audio.currentTime : performance.now()/1000;
    const origin = now() + 0.04;
    let next = 0;
    function draw() {
      if (session.current !== run) return;
      const time = now();
      const position = Math.max(0,(time-origin)/interval);
      const index = Math.floor(position);
      if (run.index !== index) {
        run.index = index;
        if (beat && index === 3) onOutcome?.("beatCycle", true);
        if (speed && index === 0) onOutcome?.(`tempo${choice}`, true);
        if (!speed && !beat && index === bars*4-1) onOutcome?.(bars === 4 ? "bars4End" : `bars${bars}`, true);
      }
      setCurrent(index%4);
      setBar(Math.floor(index/4)%bars);
      grid.current.style.setProperty("--position",`${position%4*25}%`);
      if (progress.current) {
        progress.current.style.width = `${position%(4*bars)/(4*bars)*100}%`;
        // MPC Sample 的每個四分音符有 960 個脈衝。
        ticks.current.textContent = String(Math.floor((position-index)*960)).padStart(3,"0");
      }
      // 畫面延遲時略過過期拍點，不補播一串鼓聲。
      next = Math.max(next,index);
      const due = origin + next*interval;
      if (due <= time + 0.06) {
        if (run.bank && due >= time-0.06) {
          const output = run.audio.destination;
          if (run.click) run.bank.play(next%4 ? metronomeKit.beat : metronomeKit.downbeat,due,output,0.6);
          if (!beat && !(bars === 4 && next%16 === 15)) run.bank.play(drums[next%2],due,output);
        }
        next++;
      }
      run.frame = requestAnimationFrame(draw);
    }
    draw();
  }

  function choose(n) {
    if (n === value) return;
    setValue(n);
    if (playing) start(n);
    else resetPosition();
  }

  return <div className="rhythm-demo">
    <div className="rhythm-console">
      <div className="rhythm-row">
        <button className="primary" onClick={() => playing ? stop() : start(value)}>
          {playing ? text("停止","Stop") : text("播放","Play")}
        </button>
        <button aria-pressed={click} onClick={() => {
          if (session.current) session.current.click = !click;
          setClick(!click);
        }}>{click ? "✓ " : ""}{text("節拍","Click")}</button>
        {beat ? <button onClick={() => hitPad.current?.()}>PAD 1 · {hits}</button> :
          (speed ? [60,80,120] : [1,2,4]).map(n =>
            <button key={n} aria-pressed={n===value} onClick={() => choose(n)}>{n}</button>)}
      </div>
      <div className="rhythm-info">{bpm} BPM · {text("小節","Bar")} {bar+1}/{count} · {count*4} {text("拍","beats")} · {Number((count*240/bpm).toFixed(2))}s</div>
      <div className="rhythm-grid" ref={grid}>
        {[0,1,2,3].map(i => <span key={i} aria-current={playing && current===i}>
          {i+1} {beat ? (i%2 ? "–" : "●") : count===4 && bar===3 && i===3 ? text("空","Rest") : i%2 ? text("啪","Snare") : text("咚","Kick")}
        </span>)}
      </div>
      {silent && <div role="status">{text("無聲示範，請看拍點","Audio unavailable · follow the lights")}</div>}
    </div>
    {children({playing, speed, holdingB1, setHoldingB1, bpm, hitPad:beat ? hitPad : null, count, choose,
      play:()=>start(value), stop, onHit:()=>setHits(n=>n+1), screen: !beat &&
      <MpcScreen view="rhythm" zoom={zoom} onZoom={() => setZoom(!zoom)}
        label={zoom ? text("縮小螢幕","Shrink screen") : text("放大螢幕","Enlarge screen")}
        popup={speed && holdingB1 && <div className="lcd-bpm">BPM<span>{bpm}<b>.00</b></span></div>}>
        <div className="lcd-progress" ref={progress} />
        <div><span>{bpm}<sup>00</sup></span><span>BPM: SEQ</span><span>Rec Quant</span></div>
        <strong>Seq A03</strong>
        <div><strong>4/4</strong><span>♩ Rec</span><span className="lcd-count">₁₂₃4</span></div>
        <div className="lcd-position"><span>{playing ? "▶" : "■"}</span>
          <span>{String(bar+1).padStart(3,"0")} . 0{current+1}</span><small ref={ticks}>000</small>
        </div>
        <div><span>{count} Bar{count===1?"":"s"}</span><span>Q 1/16</span><small>RT Swing</small></div>
      </MpcScreen>})}
  </div>;
}
