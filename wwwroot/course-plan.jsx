import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { firstStepsLessons, integrationLessons, midiSetupLesson, practiceBlocks, seqBasicsLessons, songPracticeLessons, tutorialLessons, tutorialUrl } from "./course-plan.js";
import { rhythmLessons } from "./course-plan.js";
import { RhythmDemo } from "./rhythm-demo.jsx";
import { MpcScreen, FillScreen, StepEditScreen, SongScreen, MixdownScreen } from "./mpc-screen.jsx";
import { loadSoundBank } from "./audio/sound-bank.js";
import { TrimDisplay, useGuideScreen } from "./guide-screen.jsx";
import { blocksEn, lessonsEn } from "./course-en.js";
import { getLanguage, initLanguage, onLanguageChange, refreshCopy, t } from "./i18n.js";
import { playMeterDemo } from "./learn-meter.js";
import { createSimulatorAudio } from "./learn-simulator-audio.js";
import { beginSequenceCopy, createSequencePlayer, demoTake, mainPattern, recordHit, sequenceBpm, sequenceFrame, stepBars } from "./learn-sequences.js";
import { tutorialPads } from "./audio/sound-library.js";
import { TutorialMachine } from "./learn-simulator.jsx";
import { Studio, StudioPanel, StudioTools } from "./learn-studio.jsx";
import { controlsForLesson, lessonHasPanel } from "./lesson-controls.js";
import { deriveStepHints } from "./step-hints.js";
import topPanel from "../docs/media/diagrams/mpc-sample-top.svg?raw";
import rearPanel from "../docs/media/diagrams/mpc-sample-rear.svg?raw";
import "./style.css";

const storageKey = "mpc-learn-v1";
const recordingLessonId = "tutorial-04";
const sequenceLessonId = "tutorial-03";
// 舊版以位置儲存第 03 節的進度，原順序固定留作轉換。
const legacySequenceSteps = ["seq", "selectMain", "playMain", "switchFill", "switchMain", "playEdit"];
const sequenceStepKey = ({ id, sequenceCheck }) => id ?? sequenceCheck;
const banks = [..."ABCDEFGH"];
const meterChannels = ["left", "right"];
const lessonGroups = [
  { label: "firstSteps", hint: "firstStepsHint", lessons: firstStepsLessons },
  { label: "beforeFirstLesson", hint: "midiSetupHint", lessons: [midiSetupLesson] },
  { label: "officialBeginner", hint: "officialBeginnerHint", lessons: tutorialLessons },
  { label: "rhythmBasics", hint: "rhythmHint", lessons: rhythmLessons },
  { label: "seqBasics", hint: "seqBasicsHint", lessons: seqBasicsLessons },
  { label: "guidedPractice", hint: "guidedPracticeHint", lessons: integrationLessons.slice(0, 3) },
  { label: "songPractice", hint: "songPracticeHint", lessons: songPracticeLessons },
];
const beginnerChapters = [midiSetupLesson, ...tutorialLessons];
const chapterNumber = (lesson, index) => lesson === midiSetupLesson ? "00" : String(index + 1).padStart(2, "0");
const topMarkup = { __html: topPanel };
const rearMarkup = { __html: rearPanel };

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (stored && typeof stored === "object") {
      return {
        lesson: stored.lesson,
        step: stored.lesson === recordingLessonId ? 0 : stored.step,
        steps: stored.steps && typeof stored.steps === "object" ? stored.steps : {},
        done: Array.isArray(stored.done) ? stored.done : [],
        bank: banks.includes(stored.bank) ? stored.bank : "A",
      };
    }
  } catch {
    // 讀不到就從第一堂第一步開始。
  }
  return { step: 0, steps: {}, done: [], bank: "A" };
}

const sampleFolders = ["Melodic","Perc","Phrases","Snares","Toms","User"];
const phraseName = "Four Colors 120";

function SlicePractice({ targets, project }) {
  const studio = React.useContext(Studio);
  const { step } = studio;
  const audio = useRef(null);
  const [waves, setWaves] = useState(null);
  const [view, setView] = useState(step ? "loaded" : null);
  const [row, setRow] = useState(3);
  const [slice, setSlice] = useState(0);
  const [regions,setRegions]=useState(8);
  const [showRegions,setShowRegions]=useState(false);
  const [shifted,setShifted]=useState(false);
  const [extracted,setExtracted]=useState(0);
  const [notice,setNotice]=useState(null);
  const [transport,setTransport]=useState("");
  const [tick,setTick]=useState(0);
  const take=useRef([]);
  useEffect(()=>{
    if (!notice && !showRegions) return;
    const timer=setTimeout(()=>{setNotice(null);setShowRegions(false);},1100);
    return ()=>clearTimeout(timer);
  },[notice,showRegions,regions]);
  const order = useRef("");
  const stopPreview = useRef(null);
  const [error, setError] = useState(false);
  const travel = useRef(0);
  useEffect(() => () => {
    audio.current?.close();
    audio.current = null;
  }, []);
  useLayoutEffect(() => {
    order.current = "";
    stopPreview.current?.();
    audio.current?.stop();
    setSlice(step===2 ? 1 : 0);
    setRegions(step===1 ? 8 : 4);
    setExtracted(0);
    setNotice(null);
    setShowRegions(false);
    setShifted(false);
    setTransport("");
    setTick(0);
    travel.current=0;
    setView(step ? "loaded" : null);
  }, [step]);
  async function play(id, number) {
    try {
      const player = audio.current ??= createSimulatorAudio(.55, true, ["demo-kick","slice-demo"]);
      const paths = waves ?? await player.waveforms();
      if (audio.current !== player) return;
      setWaves(paths);
      if (id) {
        stopPreview.current?.();
        stopPreview.current = await player.hit({id, trim:number ? {start:(number-1)/regions,end:number/regions} : undefined});
      }
      if (audio.current !== player) return;
      setError(false);
      if (!step && view === "loaded" && id === "slice-demo") studio.verifyGuide(true);
      if (step===1 && number && regions===4) {
        const pattern = "12341324";
        const next = order.current + number;
        order.current = pattern.startsWith(next) ? next : number === 1 ? "1" : "";
        if (order.current === pattern) studio.verifyGuide(true);
      }
    } catch {
      if (audio.current) setError(true);
    }
  }
  function recordSlices(id,gesture) {
    const engine=audio.current ??= createSimulatorAudio(.55,true,["slice-demo"]);
    if (id==="seq" && !transport) setTransport("seq");
    if (id==="pad-1" && transport==="seq") setTransport("stop");
    if (id==="seq-record" && transport==="stop") {
      take.current=Array.from({length:16},()=>[]);
      studio.verifyGuide(false);
      setTransport("armed");
    }
    if (id==="stop" && transport) {
      engine.stop();
      setTransport("stop");
      setTick(0);
    }
    if (id==="play" && (transport==="armed" || transport==="stop" && take.current.length)) {
      const recording=transport==="armed";
      setTransport(recording?"record":"play");
      let started=false;
      engine.play(melodySample,null,{
        bpm:120,bars:2,click:recording,
        getFrame:index=>({index,pads:take.current[index]}),
        onFrame:({index})=>{
          setTick(index);
          if (!recording && index===0 && started && JSON.stringify(take.current)===JSON.stringify(melody)) {
            project.sliceTake=take.current;
            studio.verifyGuide(true);
          }
          started=true;
        }
      }).catch(()=>{setError(true);setTransport("stop");});
    }
    if (gesture==="down" && /^pad-[4-7]$/.test(id) && ["armed","record"].includes(transport)) {
      const pad=Number(id.slice(4));
      // 跟著 LCD 整拍練習，避免後半拍敲擊被四捨五入到下一拍。
      if (transport==="record" && engine.recordStep()!==null) recordHit(take.current,tick-tick%2,pad);
      engine.hit(melodySample(pad)).catch(()=>setError(true));
    }
  }
  function control({id,gesture,delta,shift}) {
    if (step===3) return !shift && recordSlices(id,gesture);
    if (step===2) {
      if (id==="shift") setShifted(old=>!old);
      else if (shift && id==="b1" && gesture==="down" && slice) {
        setShifted(false);
        if (slice===extracted+1) {
          setExtracted(slice);
          setNotice(slice+3);
        }
      } else if (!shift && slice && /^pad-[1-4]$/.test(id)) {
        setNotice(null);
        setSlice(Number(id.slice(4)));
        void play("slice-demo",Number(id.slice(4)));
      } else if (id==="chop" && extracted===4) {
        setNotice(null);
        setSlice(0);
        studio.verifyGuide(true);
      }
      return;
    }
    if (shift || gesture === "up") return;
    if (step === 1) {
      if (id === "chop") {
        order.current = "";
        studio.verifyGuide(false);
        stopPreview.current?.();
        setSlice(slice ? 0 : 1);
        void play();
      } else if (slice && id==="k3" && gesture==="turn") {
        if (delta*travel.current<0) travel.current=0;
        travel.current+=delta;
        const amount=Math.trunc(travel.current/6);
        travel.current-=amount*6;
        if (!amount) return;
        setRegions(old=>Math.min(16,Math.max(4,old*2**amount)));
        setShowRegions(true);
        setSlice(1);
        order.current="";
        studio.verifyGuide(false);
      } else if (slice && /^pad-\d+$/.test(id)) {
        const number = Number(id.slice(4));
        if (number>regions) return;
        setSlice(number);
        void play("slice-demo",number);
      } else if (!slice && id === "pad-10") void play("slice-demo");
      return;
    }
    if (id === "sample") {
      studio.verifyGuide(false);
      setView("sample");
      void play();
    } else if (id === "pad-10" && (view === "sample" || view === "pad")) {
      setView("pad");
      void play("demo-kick");
    } else if (id === "sample-select" && view === "pad") {
      travel.current = 0;
      setRow(3);
      setView("folders");
    } else if (id === "encoder" && view === "folders" && gesture === "turn") {
      if (delta * travel.current < 0) travel.current = 0;
      travel.current += delta / .15;
      const count = Math.trunc(travel.current + Math.sign(travel.current)*.00001);
      travel.current -= count;
      setRow(old => Math.max(0,Math.min(sampleFolders.length-1,old+count)));
    } else if (id === "encoder" && gesture === "press") {
      if (view === "folders" && sampleFolders[row] === "Phrases") {
        setView("files");
        void play("slice-demo");
      } else if (view === "files") setView("assigned");
    } else if (id === "sample-select" && view === "assigned") setView("loaded");
    else if (id === "pad-10" && view === "loaded") void play("slice-demo");
  }
  const folder = view === "folders";
  const loaded = view === "loaded";
  return <>{error && <span role="alert">{t("simulationAudioError")}</span>}
    <Machine referenceOnly lessonId="i05" targets={targets} bank="A" onControl={control}
      screen={step===3 && transport ? <FillScreen setup active={1} countIn={false} bars={2} tempo={120}
        quantization="1/4" armed={["armed","record"].includes(transport)} playing={["play","record"].includes(transport)} tick={tick}/> :
        notice ? <MpcScreen view="extract"><svg className="guide-display" viewBox="0 0 320 240" fill="white" fontFamily="monospace">
          <rect width="320" height="240" fill="black"/><rect x="10" y="48" width="300" height="140" fill="none" stroke="white"/>
          <text x="32" y="84" fontSize="18">Extracted to:</text><path d="M32 99H288" stroke="white"/>
          <text x="32" y="151" fontSize="42">Pad A0{notice}</text>
        </svg></MpcScreen> : folder || view === "files" || view === "assigned" ?
        <MpcScreen view="browser">
          <svg className="guide-display" viewBox="0 0 320 240" fontFamily="monospace" fill="white" fontSize="11">
            <rect width="320" height="240" fill="black"/>
            <path d="M0 2H320" stroke="#2e2e33" strokeWidth="4"/><path d="M0 2h4" stroke="#00ffa7" strokeWidth="4"/>
            <rect x="120" y="10" width="86" height="20" fill="white"/>
            <text x="134" y="24" fill="black">Internal</text>
            <path d="M156 34h14" stroke="white" strokeWidth="4"/>
            {!folder && <><text x="14" y="26">‹ Back</text><rect x="224" y="10" width="86" height="27" rx="2"/>
              <text x="240" y="27" fill="black">Preview</text></>}
            {(folder ? sampleFolders : [phraseName+".wav"]).map((name,i) =>
              <g key={name} transform={`translate(5 ${45+i*26})`} data-selected={!folder || row===i}>
                {(!folder || row===i) && <rect width="291" height="26" fill="#2e2e33"/>}
                <path d={folder?"M8 7h7l3 3h7v9H8zM8 10h10":"M8 7h17v12H8zM12 10v6m4-5v4m4-3v2"} stroke="white" fill="none"/>
                <text x="38" y="17" fill={view==="assigned"?"#36b2ff":"white"}>{name}</text>
              </g>)}
            <text x="12" y="227" fontSize="15">Samples{!folder && "/Phrases"}</text>
          </svg>
        </MpcScreen> : view && <TrimDisplay pad={view==="sample"?1:10} name={loaded?phraseName:"Demo Kick"}
          wave={waves?.get(loaded?"slice-demo":"demo-kick")} slice={slice}
          regions={regions} showRegions={showRegions} shifted={shifted}
          trim={slice ? {start:(slice-1)/regions,end:slice/regions,active:"k2"} : {start:0,end:1}} />} />
  </>;
}

function SequenceSetup({ targets, project }) {
  const studio = React.useContext(Studio);
  const { step } = studio;
  const [active, setActive] = useState(step ? 9 : null);
  const [bars, setBars] = useState(step >= 2 ? 4 : 2);
  const [tempo, setTempo] = useState(step >= 4 ? project.takeTempo : 90);
  const [countIn, setCountIn] = useState(step >= 3);
  const audio = useRef(null);
  const pattern = useRef(project.take ?? []);
  const keys = useRef(new Set());
  const copy = useRef(null);
  const [destination,setDestination] = useState(false);
  const [copied,setCopied] = useState(false);
  const [queued,setQueued] = useState(null);
  const [blink,setBlink] = useState(true);
  const [player] = useState(createSequencePlayer);
  const changed = useRef(false);
  const [tick,setTick] = useState(null);
  useEffect(()=>{
    if (step < 4 || tick !== null) return;
    const timer = setInterval(()=>setBlink(value=>!value),400);
    return ()=>clearInterval(timer);
  },[step,tick === null]);
  const [armed,setArmed] = useState(false);
  const [complete,setComplete] = useState(false);
  useLayoutEffect(() => {
    setArmed(false);
    setTick(null);
    setComplete(false);
    keys.current.clear();
    copy.current=null;
    setDestination(false);
    setCopied(false);
    setQueued(null);
    player.stop();
    player.select(9,false);
    if (step >= 3) setActive(9);
    changed.current=false;
    if (step === 5) changed.current=project.takeB.some((row,i)=>row.length!==pattern.current[i].length);
    return () => {
      audio.current?.close();
      audio.current = null;
    };
  }, [step]);
  function stop() {
    audio.current?.stop();
    player.stop();
    setQueued(null);
    setTick(null);
    setArmed(false);
  }
  function copyTake(id,gesture) {
    const held=keys.current;
    if (gesture==="cancel") {
      held.clear();
      copy.current=null;
      setDestination(false);
    } else if (id==="shift" || id==="erase") {
      if (gesture==="down") {
        held.add(id);
        if (held.size===2 && active===9) copy.current=beginSequenceCopy(9,pattern.current);
      } else if (gesture==="up" && held.delete(id) && copy.current) {
        const result=new Map();
        copy.current.release(id,result);
        if (!held.size) {
          if (result.has(10)) {
            project.takeB=result.get(10);
            setCopied(true);
          }
          copy.current=null;
          setDestination(false);
        }
      }
    } else if (gesture==="down" && id==="pad-10" && held.size===2 && copy.current) {
      setDestination(copy.current.toggle(10));
    }
  }
  const sample = pad => ({id:tutorialPads[(pad-1)%tutorialPads.length],level:1});
  function compare(id,gesture) {
    if (gesture==="down" && (id==="pad-9" || id==="pad-10")) {
      player.select(Number(id.slice(4)),tick!==null);
      setActive(player.active);
      setQueued(player.queued);
    }
    if (id!=="play" || tick!==null || !changed.current || active!==9) return;
    const engine=audio.current ??= createSimulatorAudio(.35,true,tutorialPads);
    let heardB=false;
    engine.play(sample,null,{
      bpm:tempo,bars,division:4,
      getFrame:index=>{
        const pad=player.frame(index);
        return {index,pad,pads:(pad===9 ? pattern.current : project.takeB)[index]};
      },
      onFrame:({index,pad})=>{
        setTick(index/2);
        if (index===0) {
          if (heardB) setComplete(true);
          heardB=pad===10;
          setActive(pad);
          setQueued(player.queued);
        }
      }
    }).catch(()=>{if (audio.current===engine) stop();});
  }
  function record(id,gesture) {
    if (id === "stop") return stop();
    if (step===5 && !armed && id!=="seq-record") return compare(id,gesture);
    if (id === "seq-record") {
      if (step===5 && (active!==10 || changed.current || (!armed && tick!==null))) return;
      if (armed) {
        if (tick === null || tick < 0) return stop();
        setArmed(false);
        return;
      }
      if (tick !== null) return setArmed(true);
      if (step===3) pattern.current = Array.from({length:bars*16},()=>[]);
      setComplete(false);
      setArmed(true);
      return;
    }
    if (!armed) return;
    const take=step===5 ? project.takeB : pattern.current;
    const engine = audio.current ??= createSimulatorAudio(.35,true,tutorialPads);
    const failed = () => {
      if (audio.current === engine) {
        stop();
        setComplete(false);
      }
    };
    if (id === "play" && tick === null) {
      let first = true;
      engine.play(sample,null,{
        bpm:tempo,bars,click:true,countIn:true,
        getFrame:index=>({index,pads:take[index] ?? []}),
        onFrame:({index})=>{
          setTick(index/2);
          if (index === 0) {
            if (step===3 && !first && take.some(row=>row.length)) {
              project.take=take;
              project.takeTempo=tempo;
              setComplete(true);
            }
            first = false;
          }
        }
      }).catch(failed);
    }
    if (gesture === "down" && /^pad-\d+$/.test(id)) {
      const pad = Number(id.slice(4));
      if (step===5 && changed.current) return;
      if (recordHit(take,engine.recordStep(),pad) && step===5) changed.current=true;
      engine.hit(sample(pad)).catch(failed);
    }
  }
  const [held, setHeld] = useState(false);
  const turns = useRef({ k1: 0, encoder: 0 });
  useLayoutEffect(() => {
    setHeld(false);
    turns.current = { k1: 0, encoder: 0 };
    if (step < 3) setCountIn(false);
    if (!step) {
      setActive(null);
      setBars(2);
      setTempo(90);
    }
  }, [step]);
  useLayoutEffect(() => {
    studio.verifyGuide([active === 9, bars === 4 && tempo !== 90 && !held, countIn, complete, copied, complete][step]);
  }, [step, active, bars, tempo, held, countIn, complete,copied]);
  function control({ id, gesture, delta, shift }) {
    if (step === 4) return copyTake(id,gesture);
    if (step === 3 || step === 5) return !shift && record(id,gesture);
    if (step === 2) {
      if (shift && id === "pad-4" && gesture === "down") setCountIn(on => !on);
      return;
    }
    if (step === 0) {
      if (!shift && id === "seq") setActive(1);
      if (!shift && active && /^pad-\d+$/.test(id)) setActive(Number(id.slice(4)));
      return;
    }
    if (id === "b1") {
      turns.current.encoder = 0;
      setHeld(gesture === "down");
      return;
    }
    if (shift || gesture !== "turn" || id !== (held ? "encoder" : "k1")) return;
    const pending = turns.current;
    if (pending[id] * delta < 0) pending[id] = 0;
    pending[id] += delta / (held ? .15 : 6);
    const amount = Math.trunc(pending[id] + Math.sign(pending[id]) * .00001);
    pending[id] -= amount;
    if (held) setTempo(old => Math.max(60, Math.min(120, old + amount)));
    else setBars(old => stepBars(old, amount));
  }
  const playing=tick!==null;
  const flash=playing ? queued && Math.floor(tick/2)%2 : blink;
  const lights=React.useMemo(()=>step>=4 && !armed ? Array.from({length:16},(_,i)=>{
    if (i===9 && destination) return 0xff0000;
    if (i+1===queued || (!playing && i+1===active)) return flash ? 0x00d642 : 0x003316;
    if (i+1===active) return 0x00d642;
    return i===8 || (i===9 && (copied || step===5)) ? 0x00591a : 0;
  }) : undefined,[step,armed,destination,queued,playing,active,flash,copied]);
  return <Machine referenceOnly lessonId="i03" targets={targets} bank="A" onControl={control} sequenceLights={lights}
    screen={active && <FillScreen setup countIn={countIn} active={active} tick={tick ?? 0} armed={armed} playing={tick !== null} bars={bars} tempo={tempo} editingTempo={held} />} />;
}

// 4–7 代表四片旋律，1–3 留給大鼓、小鼓及 Hi-hat。
const melody = Array.from({length:16}, (_, i) => i % 4 ? [] : [[4],[6],[5],[7]][i/4]);
function melodySample(pad) {
  return pad >= 4 ? {id:"slice-demo", level:1, trim:{start:(pad-4)/4,end:(pad-3)/4}}
    : {id:tutorialPads[pad-1],level:1};
}

function SongPractice({project,targets}) {
  const studio = React.useContext(Studio);
  const {step} = studio;
  const [b] = useState(() => project.drums ?? melody.map((hits,i) =>
    i % 2 ? hits : [...hits, i % 4 ? 2 : 1]));
  const [c,setC] = useState(project.variation ?? null);
  const [active,setActive] = useState(1);
  const [editing,setEditing] = useState(step>0);
  const [beat,setBeat] = useState(0);
  const [event,setEvent] = useState(0);
  const [song,setSong] = useState(false);
  const [list,setList] = useState([]);
  const [row,setRow] = useState(-1);
  const [destination,setDestination] = useState(false);
  const [error,setError] = useState(false);
  const keys = useRef(new Set());
  const copy = useRef(null);
  const travel = useRef(0);
  const audio = useRef(null);
  const lastDrum = b.findLastIndex(hits=>hits.some(pad=>pad<=3));
  const [page,setPage]=useState("");
  const [name,setName]=useState("Song");
  const [cursor,setCursor]=useState(-1);
  const [progress,setProgress]=useState(0);
  const mix=useRef(null);
  const render=useRef(null);
  const stopped=useRef(false);
  const patterns=[null,project.sliceTake ?? melody,b,c];
  useEffect(()=>{
    if (page!=="saved") return;
    const timer=setTimeout(()=>setPage(""),1200);
    return ()=>clearTimeout(timer);
  },[page]);
  async function exportSong() {
    setError(false);
    setPage("exporting");
    setProgress(0);
    const job=render.current={};
    try {
      const context=new OfflineAudioContext(1,44100*4*list.length,44100);
      const bank=await loadSoundBank(context,[...tutorialPads,"slice-demo"]);
      for (const [line,pad] of list.entries()) {
        patterns[pad].forEach((hits,index)=>hits.forEach(hit=>{
          const sample=melodySample(hit);
          bank.play(sample.id,line*4+index/4,context.destination,.35,sample.trim);
        }));
        await new Promise(resolve=>requestAnimationFrame(resolve));
        if (render.current!==job) return;
        setProgress((line+1)*100/list.length);
      }
      const buffer=await context.startRendering();
      if (render.current!==job) return;
      mix.current=buffer;
      setPage("saved");
    } catch {
      if (render.current===job) {setError(true);setPage("name");}
    }
  }
  async function listen() {
    const player=audio.current=new AudioContext();
    try {
      await player.resume();
      if (audio.current!==player) return;
      const source=player.createBufferSource();
      source.buffer=mix.current;
      source.connect(player.destination);
      source.addEventListener("ended",()=>{
        if (audio.current!==player) return;
        stop();
        studio.verifyGuide(true);
      });
      source.start();
    } catch {
      if (audio.current===player) {stop();setError(true);}
    }
  }
  function stop() {
    audio.current?.close();
    audio.current = null;
  }
  useLayoutEffect(() => {
    keys.current.clear();
    copy.current = null;
    travel.current = 0;
    setDestination(false);
    if (!step) {
      setC(null);
      setEditing(false);
      setActive(1);
      setBeat(0);
      setEvent(0);
    }
    setSong(step>=2);
    setPage("");
    stopped.current=false;
    mix.current=null;
    if (step!==3) {
      setList([]);
      setRow(-1);
    } else {
      setList(project.song);
      setRow(project.song.length-1);
    }
    return ()=>{render.current=null;stop();};
  },[step]);
  async function play() {
    if (audio.current || list.join("")!=="12231") return;
    setError(false);
    try {
      const engine = audio.current = createSimulatorAudio(.35,false,[...tutorialPads,"slice-demo"]);
      await engine.play(melodySample,null,{
        bpm:120,bars:list.length*2+1,
        getFrame:index=>{
          const line = Math.floor(index/16);
          if (line===list.length) return {step:index,pads:[]};
          return sequenceFrame(patterns[list[line]],line,index);
        },
        onFrame:frame=>{
          if (frame.step===list.length*16) {
            stop();
            project.song=list;
            studio.verifyGuide(true);
          } else setRow(frame.active);
        },
      });
    } catch {
      stop();
      setError(true);
    }
  }
  function control({id,gesture,delta,shift}) {
    const pad = id.startsWith("pad-") ? Number(id.slice(4)) : 0;
    if (gesture==="cancel") {
      keys.current.clear();
      copy.current = null;
      setDestination(false);
      return;
    }
    if (!step && !editing) {
      const held = keys.current;
      if (id==="shift" || id==="erase") {
        if (gesture==="down") {
          held.add(id);
          if (held.size===2 && active===2) copy.current=beginSequenceCopy(2,b);
        } else if (gesture==="up" && held.delete(id) && copy.current) {
          const result = new Map();
          copy.current.release(id,result);
          if (!held.size) {
            if (result.has(3)) setC(result.get(3));
            copy.current=null;
            setDestination(false);
          }
        }
      } else if (held.size===2 && pad===3 && copy.current) setDestination(copy.current.toggle(3));
      else if (!held.size && (pad===2 || (pad===3 && c))) setActive(pad);
      else if (id==="seq" && held.has("shift") && active===3) setEditing(true);
      return;
    }
    if (step===1) {
      if (shift && pad===12) {
        setSong(true);
        studio.verifyGuide(true);
      }
      return;
    }
    if (id==="stop") { stop(); stopped.current=true; return; }
    if (audio.current) return;
    let move = id==="plus" ? 1 : id==="minus" ? -1 : 0;
    if (id==="encoder" && gesture==="turn") {
      if (travel.current*delta<0) travel.current=0;
      travel.current+=delta/.15;
      move=Math.trunc(travel.current+Math.sign(travel.current)*.00001);
      travel.current-=move;
    }
    if (step===3) {
      if (gesture==="down" || gesture==="up" || shift) return;
      if (!page && stopped.current && id==="b1") setPage("export");
      else if (!page && mix.current && id==="play") void listen();
      else if (page==="export" && id==="b1") setPage("");
      else if (page==="export" && id==="b2") {
        setPage("name");setName("Song");setCursor(-1);travel.current=0;
      } else if (page==="name") {
        const i=Math.max(0,cursor);
        if (id==="b1") setPage("export");
        else if (id==="b2") {setName(name.slice(0,i)+name.slice(i+1));setCursor(i);}
        else if (id==="b3" && name && name!=="Song") {
          studio.verifyGuide(false);
          void exportSong();
        } else if (id==="encoder" && move) {
          const chars="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
          const index=(chars.indexOf(name[i]??"A")+move)%chars.length;
          setName(name.slice(0,i)+chars.at(index)+name.slice(i+1));
          setCursor(i);
        } else if (id==="plus" || id==="minus" || (id==="encoder" && gesture==="press")) {
          setCursor(Math.max(0,Math.min(9,name.length,i+(id==="minus"?-1:1))));
        }
      }
      return;
    }
    if (!step) {
      const hits=c[beat*2];
      if (id==="encoder" && move) {
        setBeat(old=>Math.max(0,Math.min(7,old+move)));
        setEvent(0);
      } else if (move && hits.length) setEvent(old=>Math.max(0,Math.min(hits.length-1,old+move)));
      else if (pad && hits.includes(pad)) setEvent(hits.indexOf(pad));
      else if (id==="b3" && beat*2===lastDrum && hits[event]<=3 && hits.length===b[lastDrum].length) {
        const edited=c.map((items,i)=>i===lastDrum?items.filter((_,j)=>j!==event):items);
        setC(edited);
        project.variation=edited;
        setEvent(0);
        studio.verifyGuide(true);
      }
      return;
    }
    if (pad>=1 && pad<=3) setActive(pad);
    else if (move && list.length) setRow(old=>Math.max(0,Math.min(list.length-1,old+move)));
    else if (id==="b3" && list.length<5) {
      setList([...list.slice(0,row+1),active,...list.slice(row+1)]);
      setRow(row+1);
      studio.verifyGuide(false);
    } else if (id==="b2" && row>=0) {
      setList(list.filter((_,i)=>i!==row));
      setRow(Math.min(row,list.length-2));
      studio.verifyGuide(false);
    } else if (id==="play") void play();
  }
  const lights=[1,2,3].map(n=>n===3&&destination?0xff0000:n===active?0x00d642:n===3&&!c?0:0x00591a);
  return <>{error && <span role="alert">{t("simulationAudioError")}</span>}
    <Machine referenceOnly lessonId="i06" bank="A" targets={targets} sequenceLights={lights} onControl={control}
      screen={page ? <MixdownScreen page={page} name={name} cursor={cursor} progress={progress}/> : song ? <SongScreen list={list} row={row}/> : editing ?
        <StepEditScreen pattern={c} beat={beat} event={event}/> :
        <FillScreen active={active} tick={0} bars={2} tempo={120}/>} /></>;
}

function SequencePreview({ project, english, step, targets }) {
  const studio = React.useContext(Studio);
  const overdub = studio?.lessonId === "overdub";
  const slot = overdub ? "drums" : "fill";
  const [replayed, setReplayed] = useState(false);
  const recording = useRef(false);
  const panelMode = Boolean(targets);
  const copyKeys = useRef(new Set());
  const copying = useRef(null);
  const [destination, setDestination] = useState(false);
  const [phase, setPhase] = useState("");
  const [tick, setTick] = useState(0);
  const [blink, setBlink] = useState(true);
  const audio = useRef(null);
  const [player] = useState(createSequencePlayer);
  const [active, setActive] = useState(1);
  const [queued, setQueued] = useState(null);
  const [fill, setFill] = useState(() => panelMode ? project[slot] ?? null : null);
  const [armed, setArmed] = useState(false);
  const [added, setAdded] = useState(false);
  const [beat, setBeat] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const pattern = project.recordings.get(project.lastPad);
  const source = pattern ? `PAD ${project.lastPad}` : english ? "Demo" : "示範";
  const main = overdub ? project.sliceTake ?? melody : pattern?.some(hits => hits.length) ? pattern : demoTake;
  const mainBars = overdub ? 2 : main === demoTake ? 1 : project.bars.get(project.lastPad) ?? main.length / mainPattern.length;
  const bpm = overdub ? 120 : sequenceBpm;
  useEffect(() => {
    if (!panelMode || (playing && !queued)) return;
    const timer = setInterval(() => setBlink(value => !value), 400);
    return () => clearInterval(timer);
  }, [panelMode, playing, queued]);
  useLayoutEffect(() => {
    if (!panelMode) return;
    copying.current = null;
    copyKeys.current.clear();
    setDestination(false);
    setPhase("");
    if (overdub) {
      if (step === 2 && playing) return;
      stop();
      selectStopped(step ? 2 : 1);
      return;
    }
    if (step < 4) {
      stop();
      player.select(1, false);
      setActive(1);
    }
  }, [step]);

  function selectStopped(number) {
    player.select(number,false);
    setActive(number);
  }

  useLayoutEffect(() => {
    if (!overdub || !playing || error) return;
    if (step === 1 && armed && replayed && added) studio.verifyGuide(true);
    if (step === 2 && phase === "listen" && active === 1 && !armed) studio.verifyGuide(true);
  }, [overdub, playing, error, step, armed, replayed, added, active, phase]);

  function layer(id,pad) {
    if (id === "stop") {
      stop();
      setPhase("");
      studio.verifyGuide(false);
      selectStopped(step ? 2 : 1);
    } else if (!step) {
      if (pad === 1) {
        selectStopped(1);
        setPhase("source");
        studio.verifyGuide(false);
      } else if (pad === 2 && phase === "copied") {
        selectStopped(2);
        studio.verifyGuide(true);
      }
    } else if (id === "seq-record" && !playing) {
      setArmed(true);
    } else if (id === "play" && armed && !playing) {
      void play();
    } else if (playing && armed && pad >= 1 && pad <= 3) {
      if (audio.current?.recordStep() == null || (step === 1 && pad !== 1)) return;
      // 與切片課相同，按 LCD 當前整拍疊鼓，避免末拍後半落到下一輪。
      recordHit(fill,tick-tick%2,pad);
      if (step === 1) setAdded(true);
      if (step === 2 && pad === 2) setPhase("snare");
      const engine = audio.current;
      engine.hit({id:tutorialPads[pad-1],level:1}).catch(() => {
        if (audio.current === engine) setError(true);
      });
    } else if (id === "seq-record" && playing && armed) {
      recording.current = false;
      setArmed(false);
      if (step === 2 && phase === "snare") setPhase("listen");
      else {
        stop();
        studio.verifyGuide(false);
      }
    } else if (playing && !armed && phase === "listen" && pad === 1) {
      select(1);
    }
  }

  function control({ id, gesture }) {
    const pad = /^pad-\d+$/.test(id) ? Number(id.slice(4)) : 0;
    if (step === (overdub ? 0 : 1) && (!overdub || phase === "source")) {
      const held = copyKeys.current;
      if (gesture === "cancel") {
        held.clear();
        copying.current = null;
        setDestination(false);
      } else if (id === "shift" || id === "erase") {
        if (gesture === "down") {
          held.add(id);
          if (held.size === 2) {
            copying.current = beginSequenceCopy(1, main);
            setDestination(false);
            studio.verifyGuide(false);
          }
        } else if (gesture === "up" && held.delete(id) && copying.current) {
          const segments = new Map();
          copying.current.release(id, segments);
          if (!held.size) {
            copying.current = null;
            setDestination(false);
            if (segments.has(2)) {
              project[slot] = segments.get(2);
              setFill(project[slot]);
              if (overdub) setPhase("copied");
              else studio.verifyGuide(true);
            }
          }
        }
      } else if (pad === 2 && held.size === 2 && copying.current) {
        setDestination(copying.current.toggle(2));
      }
      return;
    }
    if (gesture === "up" || gesture === "cancel") return;
    if (overdub) return layer(id,pad);
    if (id === "stop") {
      const recorded = step === 2 && armed && added;
      stop();
      setPhase("stop");
      if (step === 2) studio.verifyGuide(recorded);
      return;
    }
    if (step === 0) {
      if (id === "seq" && phase === "stop") setPhase("seq");
      if (pad === 1 && phase === "seq") {
        select(1);
        studio.verifyGuide(true);
      }
    } else if (step === 2 && fill) {
      if (pad === 2 && !playing) {
        select(2);
        setPhase("B");
      }
      if (id === "seq-record" && phase === "B" && !playing) setArmed(true);
      if (id === "play" && armed) void play();
      if (pad === 1 && armed && playing) kick();
    } else if (step >= 3 && fill) {
      if (id === "seq" && !playing) setPhase("seq");
      if (pad === 1 && phase === "seq" && !playing) {
        select(1);
        setPhase("A");
      }
      if (id === "play" && !playing && (phase === "A" || step === 4)) void play();
      if (playing && beat && pad === 2 && active === 1 && beat === 2) select(2);
      if (playing && step === 4 && pad === 1 && active === 2) select(1);
    }
  }
  useLayoutEffect(() => {
    if (!panelMode || !playing || beat === null) return;
    if (step === 3 && active === 2) studio.verifyGuide(true);
    if (step === 4 && active === 1 && phase === "return") studio.verifyGuide(true);
  }, [panelMode, playing, beat, step, active, phase]);

  function copy() {
    const segments = new Map();
    const gesture = beginSequenceCopy(1, main);
    gesture.toggle(2);
    gesture.release("erase", segments);
    gesture.release("shift", segments);
    setFill(segments.get(2));
  }

  function select(number) {
    if (!overdub && panelMode && playing && number === 1 && active === 2) setPhase("return");
    player.select(number, playing);
    setQueued(player.queued);
    setActive(player.active);
  }

  function kick() {
    const engine = audio.current;
    // 觸控練習依 LCD 顯示的整拍判定，避免第四拍後半被量化到下一小節。
    const index = panelMode ? tick - tick % 2 : engine?.recordStep();
    if (!armed || !Number.isInteger(index)) return;
    if (panelMode && index % 8 !== 6) return;
    if (recordHit(fill, index, 1) || panelMode) setAdded(true);
    engine.hit({ id: tutorialPads[0], level: 1 }).catch(() => {
      if (audio.current === engine) setError(true);
    });
  }

  function stop() {
    audio.current?.close();
    audio.current = null;
    player.stop();
    setBeat(null);
    setTick(0);
    setReplayed(false);
    setQueued(null);
    setArmed(false);
    setPlaying(false);
    setAdded(false);
    setError(false);
  }

  useEffect(() => {
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      audio.current?.close();
      audio.current = null;
    };
  }, []);

  async function play() {
    if (audio.current) return;
    recording.current = armed;
    setError(false);
    let engine;
    try {
      engine = createSimulatorAudio(0.35, armed, overdub ? [...tutorialPads,"slice-demo"] : undefined);
      audio.current = engine;
      setPlaying(true);
      await engine.play(overdub ? melodySample : pad => ({ id: tutorialPads[(pad - 1) % tutorialPads.length], level: 1 }), () => {}, {
        bpm, bars: mainBars, click: armed,
        getFrame: nextFrame,
        onFrame: frame => {
          if (panelMode) setTick(frame.step);
          if (overdub && frame.pads.includes(1)) setReplayed(true);
          if (frame.step % 2 === 0) setBeat((frame.step / 2) % 4 + 1);
          if (frame.step === 0) {
            setActive(frame.active);
            setQueued(player.queued);
          }
        },
      });
    } catch {
      if (engine && audio.current !== engine) return;
      stop();
      setError(true);
    }
  }

  function nextFrame(index) {
    const current = player.frame(index);
    const frame = sequenceFrame(current === 1 ? main : fill, current, index);
    if (overdub) frame.click = recording.current;
    return frame;
  }

  if (panelMode) {
    const lights = Array.from({length:16}, (_, i) => {
      if (armed) return (overdub ? i === step-1 : i === 0) ? 0xe3540c : 0;
      if (i === 1 && destination) return 0xff0000;
      if (i + 1 === queued || (!playing && i + 1 === active)) return blink ? 0x00d642 : 0x003316;
      if (i + 1 === active) return 0x00d642;
      return i === 0 || (i === 1 && fill) ? 0x00591a : 0;
    });
    return <>{error && <span role="alert">{t("simulationAudioError")}</span>}
    <Machine referenceOnly lessonId={studio.lessonId} targets={targets} bank="A"
      onControl={control} sequenceLights={lights}
      screen={<FillScreen active={active} tick={tick} playing={playing} armed={armed} bars={mainBars} tempo={bpm} />} /></>;
  }
  const label = active === 1 ? "A" : "B";
  return <div className="learn-fill" aria-label={english ? "Web practice" : "網頁練習"}>
    <button type="button" onClick={playing ? stop : play}>
      {english ? (playing ? "Stop" : "Play") : (playing ? "停止" : "試聽")} {label}{!english && " 段"}{active === 1 && ` · ${source}`}
    </button>
    {!fill && step > 0 && <button type="button" disabled={playing} onClick={copy}>{english ? "Copy A → B" : "複製 A → B"}</button>}
    {fill && <>
      {!armed && [1, 2].map(number => <button type="button" key={number} disabled={playing && beat === null} aria-pressed={active === number}
        onClick={() => select(number)}>{number === 1 ? "A" : "B"}{queued === number && (english ? " queued" : " 排隊")}</button>)}
      {active === 2 && !playing && <button type="button" aria-pressed={armed} onClick={() => setArmed(!armed)}>
        {armed ? (english ? "Cancel" : "取消待錄") : (english ? "Arm B" : "待錄 B")}</button>}
      {armed && playing && <button type="button" onClick={kick}>{english ? "Kick" : "大鼓"}{added && " ✓"}</button>}
      {armed && beat && <span className="fill-beat">{english ? `Beat ${beat}` : `第 ${beat} 拍`}</span>}
    </>}
    {error && <span role="status">{t("simulationAudioError")}</span>}
  </div>;
}

function Machine({ lessonId, project, targets, bank, onBankChange, referenceOnly, screen, rhythm, onControl, sequenceLights, hint = referenceOnly && !rhythm ? "songPracticePanelHint" : "highlightHint" }) {
  const studio = React.useContext(Studio);
  const panel = useRef(null);
  const meterSegments = useRef([]);
  const stopDemo = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const showRear = targets.includes("power");
  const hasPanel = lessonHasPanel(lessonId);
  const guide = useGuideScreen(lessonId, panel, studio);

  function updateMeters(levels) {
    meterSegments.current.forEach((segments, channel) => {
      segments.forEach((segment, index) => {
        const active = String(index < levels[channel]);
        if (segment.dataset.active !== active) segment.dataset.active = active;
      });
    });
  }

  useLayoutEffect(() => {
    meterSegments.current = meterChannels.map((channel) =>
      [...panel.current.querySelectorAll(`#meter-${channel} rect`)]);
    updateMeters([0, 0]);
  }, []);

  useLayoutEffect(() => {
    for (const light of panel.current.querySelectorAll("#bank-indicators tspan")) {
      light.dataset.active = String(light.textContent === bank);
    }
  }, [bank]);

  useLayoutEffect(() => {
    const highlighted = targets.map((id) => panel.current.querySelector(`#${id}`));
    for (const part of highlighted) part?.classList.add("is-lit");
    return () => {
      for (const part of highlighted) part?.classList.remove("is-lit");
    };
  }, [targets]);

  useEffect(() => () => stopDemo.current?.(), []);

  useLayoutEffect(() => refreshCopy(panel.current), [showRear]);

  function finishDemo(failed = false) {
    stopDemo.current = null;
    updateMeters([0, 0]);
    setPlaying(false);
    setError(failed);
  }

  function toggleDemo() {
    if (stopDemo.current) {
      stopDemo.current();
      finishDemo();
      return;
    }
    try {
      stopDemo.current = playMeterDemo(updateMeters, finishDemo);
      setError(false);
      setPlaying(true);
    } catch {
      finishDemo(true);
    }
  }

  return (
    <>
      {!referenceOnly && controlsForLesson(lessonId) && <div className="learn-actions learn-panel-actions">
        <label>
          {t("panelBank")}{" "}
          <select value={bank} onChange={(event) => onBankChange(event.target.value)}>
            {banks.map((unit) => <option key={unit}>{unit}</option>)}
          </select>
        </label>
        <button type="button" onClick={toggleDemo}>{t(playing ? "stopMeter" : "playMeter")}</button>
      </div>}
      {error && <p role="status">{t("meterError")}</p>}
      <figure ref={panel} className="mp">
        {hasPanel ? <TutorialMachine embedded lessonId={lessonId} targets={targets} project={project}
          topMarkup={topMarkup} rhythm={rhythm} startInSequence={["seq-fill","i06","rhythm-bpm","rhythm-bars"].includes(lessonId)} />
        : <div className="learn-reference-panel">
          <div dangerouslySetInnerHTML={topMarkup} {...guide.handlers} />
          <StudioPanel targets={guide.tunePad ? ["fader",guide.tunePad] : guide.recordingPad ? [guide.recordingPad] : targets} fader={guide.fader} bank={guide.bank ?? bank} sequenceLights={sequenceLights} onControl={onControl ?? (event => {
            if (!guide.bank && event.bank && event.bank !== bank) onBankChange?.(event.bank);
            return guide.control(event, midiSetupLesson.settings, studio?.step);
          })} />
          {guide.screen ?? screen}
        </div>}
        {showRear && !studio?.enabled && <div dangerouslySetInnerHTML={rearMarkup} />}
        <figcaption>{t(hint)}</figcaption>
      </figure>
    </>
  );
}

function Teaches({ language }) {
  const panel = useRef(null);
  const frameStore = useRef(null);
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem("mpc-learn-panel") === "3D"; } catch { return false; }
  });
  const [error, setError] = useState(false);
  const toggle = React.useCallback((next, failed = false) => {
    setEnabled(next);
    setError(failed);
    try { localStorage.setItem("mpc-learn-panel", next ? "3D" : "2D"); } catch { /* 僅在本頁生效 */ }
  }, []);
  const [feedback, setFeedback] = useState(null);
  const [project] = useState(() => ({ recordings: new Map(), lastPad: null, bars: new Map() }));
  const [state, setState] = useState(readProgress);
  const [verifiedStep, setVerifiedStep] = useState(null);
  const [practiceRun, setPracticeRun] = useState(0);
  const [realHardware, setRealHardware] = useState(false);
  const chapterDialog = useRef(null);
  const instruction = useRef(null);
  const ruler = useRef(null);
  const group = lessonGroups.find(({ lessons }) => lessons.some(({ id }) => id === state.lesson));
  const { lessons } = group ?? lessonGroups[0];
  const lessonIndex = Math.max(0, lessons.findIndex(({ id }) => id === state.lesson));
  const lesson = lessons[lessonIndex];
  const nextLesson = lessons[lessonIndex + 1] ?? (lessons === firstStepsLessons ? midiSetupLesson
    : lessons === tutorialLessons ? rhythmLessons[0] : lessons === rhythmLessons ? seqBasicsLessons[0]
    : lessons === seqBasicsLessons ? integrationLessons[0]
    : group?.label === "guidedPractice" ? songPracticeLessons[0] : null);
  const midiSetup = lesson === midiSetupLesson;
  const tutorial = Boolean(lesson.officialTitle);
  const simulatedTutorial = tutorial && lessonHasPanel(lesson.id);
  const rulerLessons = midiSetup || tutorial ? beginnerChapters : lessons;
  const rhythm = lessonHasPanel(lesson.id) && lessons === rhythmLessons;
  const basics = rhythm || lessons === firstStepsLessons || lessons === seqBasicsLessons;
  const songPractice = group?.label === "songPractice";
  const bankPractice = enabled && lesson.id === "i01";
  const selfPractice = songPractice || basics || (enabled && group?.label === "guidedPractice");
  const guided = group?.label === "guidedPractice";
  useLayoutEffect(() => {
    const cue = instruction.current;
    const stage = cue.closest(".learn-stage");
    const nav = stage.querySelector(".learn-step-nav");
    const machine = stage.querySelector(".mp");
    // 保留實際提示與換頁列高度，手機工具列伸縮時由 100dvh 調整剩餘空間。
    function fit() {
      if (!ruler.current.offsetWidth || getComputedStyle(cue.parentElement).display !== "contents") return;
      const reserve = nav.getBoundingClientRect().bottom + window.scrollY - machine.getBoundingClientRect().height;
      stage.style.setProperty("--lesson-reserve", `${Math.ceil(reserve + 8)}px`);
    }
    const observer = new ResizeObserver(fit);
    observer.observe(stage.closest("main").querySelector(".intro"));
    for (const item of stage.querySelectorAll(".learn-cue, .learn-step-nav, .rhythm-console, .learn-panel-actions, .sequence-practice")) observer.observe(item);
    window.addEventListener("resize", fit);
    fit();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
      stage.style.removeProperty("--lesson-reserve");
    };
  }, [lesson.id, practiceRun, lesson.id === sequenceLessonId && state.step === "playEdit", realHardware]);
  const sequenceLesson = lesson.id === sequenceLessonId;
  const savedStep = sequenceLesson && Number.isInteger(state.step)
    ? legacySequenceSteps[Math.max(0, Math.min(state.step, legacySequenceSteps.length - 1))]
    : state.step;
  const overdubPractice = enabled && lesson.id === "overdub";
  const step = enabled && lesson.id==="i03" && savedStep>=4 && !project.take ? 3 :
    enabled && lesson.id==="i03" && savedStep===5 && !project.takeB ? 4 :
    enabled && lesson.id==="i06" && !project.variation && savedStep>0 ? 0 :
    enabled && lesson.id==="i06" && savedStep===3 && !project.song ? 2 :
    overdubPractice && !project.drums && savedStep > 0 ? 0 : lesson.id === "seq-fill" && enabled && !project.fill && savedStep > 1 ? 1 : sequenceLesson
    ? Math.max(0, lesson.steps.findIndex((item) => sequenceStepKey(item) === savedStep))
    : group && Number.isInteger(savedStep) ? Math.max(0, Math.min(savedStep, lesson.steps.length - 1)) : 0;
  const current = lesson.steps[step];
  const projectPractice = enabled && lesson.id === "i02";
  const sequenceSetup = enabled && lesson.id === "i03";
  const slicePractice = enabled && lesson.id === "i05";
  const arrange = enabled && lesson.id === "i06";
  const editSequence = sequenceLesson && current.sequenceCheck === "playEdit";
  const recordingLesson = lesson.id === recordingLessonId;
  const interactiveSequence = sequenceLesson || recordingLesson;
  const introPractice = enabled && lesson.id === "tutorial-01" && step > 0;
  const studioPractice = enabled && (introPractice || (lessonHasPanel(lesson.id) && lesson.id !== "tutorial-01" && !interactiveSequence)
    || arrange || overdubPractice || bankPractice || projectPractice || sequenceSetup || slicePractice || lesson.id === "tutorial-05" || lesson.id === "tutorial-06" || lesson.id === "seq-fill"
    || lesson.id === "tutorial-07"
    || (lesson.id === "tutorial-08" && step !== 3));
  const needsAction = (midiSetup && enabled) || ((studioPractice || (interactiveSequence && current.sequenceCheck)) && !realHardware)
    ? verifiedStep !== step : false;
  const english = language === "en";
  const copy = english ? lessonsEn[lesson.id] : lesson;
  const stepCopy = (english && current.en) || copy.steps?.[step] || copy;
  const last = step === lesson.steps.length - 1;
  const done = new Set(state.done);
  const finished = done.has(lesson.id);
  const hints = deriveStepHints({ lessonId: lesson.id, step: current, hasPanel: lessonHasPanel(lesson.id) || studioPractice });
  const gestureKey = {
    tap: "hintGestureTap",
    turn: "hintGestureTurn",
    press: "hintGesturePress",
    combo: "hintGestureCombo",
    fader: "hintGestureFader",
    pads: "hintGesturePads",
  }[hints.gesture];
  const studio = {
    enabled, error, toggle, panel, frameStore, lessonId: lesson.id, step, sequenceCheck: current.sequenceCheck,
    watchScreen: hints.watchScreen,
    verifyGuide(passed) {
      setVerifiedStep(passed ? step : null);
      if (!passed && lesson.id === "tutorial-02") setFeedback(null);
    },
    outcome(key, quiet = false) {
      if (introPractice) return;
      const result = panel.current?.outcome(key);
      if (!result || (!result.matched && quiet)) return;
      if (result.passed) setVerifiedStep(step);
      const text = result.passed ? t("studioStepDone") : result.matched
        ? `${t("studioMatched")} ${result.count}/${result.total}` : t("studioRetry");
      setFeedback({ lesson, step, text });
    },
    report(result, event) {
      if (introPractice) return;
      if (!result || event.id === "shift") return;
      if (result.passed && !last) {
        move(1);
        return;
      }
      if (midiSetup && result.passed) setVerifiedStep(step);
      const text = result.passed ? t("studioPassed")
        : result.count ? `${result.count}/3` : t("studioRetry");
      setFeedback({ lesson, step, text });
    },
  };
  useEffect(() => setFeedback(null), [lesson, step, enabled]);

  function save(next) {
    setState(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // 無法寫入時仍可繼續上課，只是無法接續進度。
    }
  }

  function showMobileInstruction() {
    if (ruler.current.offsetWidth && instruction.current.getBoundingClientRect().top < 8) {
      instruction.current.scrollIntoView({ block: "start" });
    }
  }

  function stepForStorage(index) {
    return sequenceLesson ? sequenceStepKey(lesson.steps[index]) : index;
  }

  function selectLesson(id) {
    setVerifiedStep(null);
    setRealHardware(false);
    setPracticeRun((run) => run + 1);
    save({
      ...state,
      lesson: id,
      step: id === lesson.id || id === recordingLessonId ? 0 : state.steps[id],
      steps: { ...state.steps, [lesson.id]: stepForStorage(step) },
    });
    showMobileInstruction();
  }

  function move(delta) {
    setVerifiedStep(null);
    if (delta < 0 && !recordingLesson) setPracticeRun((run) => run + 1);
    save({ ...state, lesson: lesson.id, step: stepForStorage(step + delta) });
    showMobileInstruction();
  }

  function complete() {
    save({ ...state, lesson: lesson.id, step: tutorial || selfPractice ? stepForStorage(step) : 0, done: [...done, lesson.id] });
  }

  function jumpToLesson(id) {
    chapterDialog.current.close();
    selectLesson(id);
  }

  function renderLessonMenu(onSelect, showProgress = false) {
    return lessonGroups.map(({ label, hint, lessons: options }) => (
      <nav key={label} className="learn-nav" aria-label={t(label)}>
        <p>{t(label)}
          {showProgress && label !== "beforeFirstLesson" && <> · {t("chapterGroupProgress", { done: options.filter(({ id }) => done.has(id)).length, count: options.length })}</>}
          <br /><span className="learn-nav-hint">{t(hint)}</span>
        </p>
        {options.map((item, index) => (
          <button key={item.id} type="button" aria-current={item.id === lesson.id}
            onClick={() => onSelect(item.id)}>
            {chapterNumber(item, index)} {english ? lessonsEn[item.id].title : item.title}{done.has(item.id) ? " ✓" : ""}
          </button>
        ))}
      </nav>
    ));
  }

  const overview = <>
    {tutorial && <p className="learn-source-title" lang="en">{lesson.officialTitle}</p>}
    <p className="learn-goal">{copy.goal}</p>
  </>;
  const outcome = <p className="learn-expect">{projectPractice && !realHardware && step >= 3
    ? (step===3 ? (english ? "Change a letter, then cancel with B1. No files are saved." : "轉 ENCODER 改一個字，按 B1 取消。練習不存檔。")
      : (english ? "Highlight User. Restart and reload on hardware only." : "選到 User。重開機與載入請在實機操作。"))
    : arrange && !realHardware
    ? step===3 ? (english ? "Change the name. Press PLAY after export and listen to the end. Session only." : "改名匯出後，按 PLAY 聽完。混音只保留在本次練習。") : (english ? ["Hold SHIFT + SEQ. Turn ENCODER to the last drum, select with +/−, erase with B3.","Open Song Mode.","Tap a pad then B3 for each entry. Press PLAY and listen to the end."]
      : ["按住 SHIFT 按 SEQ，轉 ENCODER 找最後鼓點，± 選鼓，B3 刪除。","進入 Song Mode。","每選一段按 B3 插入，按 PLAY 聽完。"])[step]
    : overdubPractice && !realHardware
    ? (english ? ["Copy demo A to B. Release both keys, then select B.", "Wait for the kick to repeat.", "Add snare, stop recording, then queue A. STOP resets the step."]
      : ["複製示範旋律到 B，放開兩鍵再選 B。","敲大鼓，等下一輪聽到它重播。","加小鼓，停錄後排隊回 A。按 STOP 可重試。"])[step]
    : slicePractice && !realHardware
    ? step===3 ? (english ? "2 bars at 120 BPM. Tap on beats 1 and 3. STOP → PLAY to check." : "預設兩小節、120 BPM。每小節第 1、3 拍各敲一片，STOP → PLAY 回聽。")
      : step===2 ? (english ? "Extract each slice in order to pads 4–7." : "依序抽取四片，分別放到 PAD 4–7。")
      : step ? (english ? "Turn K3 down to Regions 4." : "K3 往下轉至 Regions 4，再依序敲 Pad。")
      : (english ? "Internal: turn ENCODER to Phrases. Press twice to open and load." : "在 Internal 轉 ENCODER 選 Phrases，按兩次開啟並載入。")
    : stepCopy.expect}</p>;
  const lessonCheck = last && <p className="learn-check">{t("lessonCheck", { check: copy.check })}</p>;

  return (
    <main className={enabled ? "learn with-studio" : "learn"}>
      <header className="intro">
        <div className="intro-top">
          <h1>{t("learnPageTitle")}</h1>
          <StudioTools studio={studio} />
          <div data-language-switch />
        </div>
      </header>

      <dialog ref={chapterDialog} className="learn-chapters" id="learn-chapters" aria-labelledby="learn-chapters-title">
        <header>
          <h2 id="learn-chapters-title">{t("chapterHistory")}</h2>
          <form method="dialog"><button type="submit">{t("closePracticeSettings")}</button></form>
        </header>
        <p className="learn-intro-wide">{t("learnIntro")}</p>
        {renderLessonMenu(jumpToLesson, true)}
      </dialog>

      <div className="learn-workspace">
        <nav ref={ruler} className="learn-ruler" aria-label={t("chapterRuler")}>
          <button type="button" className="learn-ruler-open" aria-haspopup="dialog" aria-controls="learn-chapters"
            aria-label={t("chapterHistory")} onClick={() => {
              chapterDialog.current.showModal();
              chapterDialog.current.querySelector('[aria-current="true"]').focus();
            }}>
            {t("chapters")}
          </button>
          <div className="learn-ruler-ticks" style={{ "--chapter": rulerLessons.indexOf(lesson) }}>
            {rulerLessons.map((item, index) => {
              const number = chapterNumber(item, rulerLessons === beginnerChapters ? index - 1 : index);
              const active = item.id === lesson.id;
              const completed = done.has(item.id);
              return (
                <button key={item.id} type="button" aria-current={active}
                  aria-label={`${number} ${english ? lessonsEn[item.id].title : item.title}${completed ? ` · ${t("lessonComplete")}` : ""}`}
                  onClick={() => jumpToLesson(item.id)}>
                  <span>{number}</span>
                  <small aria-hidden="true">{completed ? "✓" : active ? t("currentChapter") : ""}</small>
                </button>
              );
            })}
            <span className="learn-ruler-pointer" aria-hidden="true" />
          </div>
        </nav>

        <section className={simulatedTutorial ? "learn-stage learn-tutorial" : "learn-stage"}
          data-rhythm={rhythm ? "" : undefined}
          data-hardware-tutorial={tutorial && !simulatedTutorial ? "" : undefined}
          data-song-practice={songPractice ? "" : undefined}
          data-midi-setup={midiSetup ? "" : undefined}
          data-basics={basics ? "" : undefined}
          data-sample-lesson={lesson.id === "tutorial-02" ? "true" : undefined}>
          <Studio.Provider value={studio}>
          {enabled && <div hidden ref={frameStore} />}
          {simulatedTutorial
            ? <TutorialMachine key={`${lesson.id}-${practiceRun}`} lessonId={lesson.id}
                targets={current.targets} topMarkup={topMarkup} rearMarkup={rearMarkup}
                sequenceLesson={sequenceLesson} recordingLesson={recordingLesson}
                step={step} sequenceCheck={current.sequenceCheck}
                startInSequence={recordingLesson || Boolean(current.resumePad)}
                startPad={current.resumePad ?? 1} practice={editSequence && !realHardware}
                onSequenceAction={(action) => { if (!enabled && action === current.sequenceCheck) setVerifiedStep(step); }} />
            : arrange ? <SongPractice project={project} targets={current.targets}/>
            : slicePractice ? <SlicePractice project={project} targets={step ? current.targets : ["sample","pad-10","sample-select","encoder"]} />
            : sequenceSetup ? <SequenceSetup targets={current.targets} project={project} />
            : (lesson.id === "seq-fill" && enabled) || overdubPractice ? <SequencePreview key={lesson.id} project={project} english={english} step={step} targets={current.targets} />
            : rhythm ? <RhythmDemo key={lesson.id} lesson={lesson.id} step={step} english={english} onOutcome={studio.outcome}>
                {demo => <Machine referenceOnly lessonId={lesson.id} targets={current.targets} bank={state.bank} rhythm={demo} />}
              </RhythmDemo>
            : <Machine key={lesson.id} lessonId={lesson.id} project={lesson.id === "seq-loop" ? project : undefined} referenceOnly={selfPractice || midiSetup || tutorial}
                hint={midiSetup ? "highlightHint" : undefined}
                screen={midiSetup && <MpcScreen view="midi">
                  <b>MIDI CONFIG</b>
                  {lesson.settings.map(([label, value]) =>
                    <span key={label} className="learn-midi-row"><span>{label}</span><span>{value}</span></span>)}
                </MpcScreen>}
                targets={projectPractice && !realHardware
                  ? [current.targets,["encoder","b3"],["sample","pad-1","pad-2"],["shift","pad-16","encoder","b1"],["encoder"]][step]
                  : current.targets} bank={state.bank} onBankChange={(bank) => save({ ...state, bank })} />}
          </Studio.Provider>
          <div className="learn-card">
            <div ref={instruction} className="learn-cue" id="learn-instruction"
              tabIndex={tutorial || selfPractice ? -1 : undefined} aria-label={t("currentStep")} aria-live="polite">
              <p className="eyebrow">{midiSetup ? `00 · ${t("beforeFirstLesson")} · ${step + 1}/${lesson.steps.length}`
                : t(tutorial ? "tutorialStepProgress" : "stepProgress", { lesson: chapterNumber(lesson, lessonIndex), step: step + 1, count: lesson.steps.length })}</p>
              <h2>{copy.title}</h2>
              {midiSetup ? <p>{copy.goal}</p> : <div className="learn-overview">{overview}</div>}
              <div className="learn-hints" aria-label={t("doNow")}>
                <span className="learn-hint-pill" data-kind={hints.gesture}>{t(gestureKey)}</span>
                {hints.watchScreen && <span className="learn-hint-pill" data-kind="screen">{t("hintWatchScreen")}</span>}
                {hints.hardwareOnly && <span className="learn-hint-pill" data-kind="hardware">{t("hintHardwareOnly")}</span>}
              </div>
              <p className="learn-press" key={`${lesson.id}-${step}`}>
                {tutorial && <span className="learn-action-label">{t("doNow")}</span>}
                {enabled && !realHardware && lesson.id==="tutorial-08" && step===2
                  ? (english ? "KNOB FX → SEQ · Check the yellow strip. PLAY on hardware." : "KNOB FX → SEQ，看黃色參數列。PLAY 請用實機。")
                  : projectPractice && !realHardware && step > 0 ? ["","ENCODER → Kits → ENCODER → B3 Load Kit","SAMPLE → PAD 1 → PAD 2",
                  "SHIFT + PAD 16 → Save Project → ENCODER ↻ → B1 Cancel","Load Project → ENCODER → User"][step]
                  : arrange && !realHardware ? ["PAD 2 → SHIFT + ERASE + PAD 3 → PAD 3","SHIFT + PAD 12","PAD 1 → 2 → 2 → 3 → 1","STOP → B1 → B2 → ENCODER ↻ → B3 → PLAY"][step]
                  : overdubPractice && !realHardware ? ["PAD 1 → SHIFT + ERASE + PAD 2 → PAD 2","SEQ RECORD → PLAY → PAD 1","PAD 2 → SEQ RECORD → PAD 1"][step]
                  : slicePractice && !realHardware ? (step===3 ? "SEQ → PAD 1 → SEQ RECORD → PLAY → 4 6 5 7 → STOP → PLAY" :
                  step===2 ? "PAD 1–4 → SHIFT + B1 × 4 → CHOP" : step ? "CHOP → K3 ↓ Regions 4 → 1 2 3 4 → 1 3 2 4" :
                  "SAMPLE → PAD 10 → SAMPLE SELECT → Phrases → Four Colors → SAMPLE SELECT → PAD 10")
                  : (english && current.pressEn) || stepCopy.press || current.press}
                {enabled && feedback?.lesson === lesson && feedback.step === step && <small> · {feedback.text}</small>}
              </p>
              {midiSetup ? <>
                <div className="learn-midi-screen">
                  <p>MIDI CONFIG <small>{t("midiScreenPreview")}</small></p>
                  <div className="learn-midi-row"><span>{lesson.settings[0][0]}</span><strong>{lesson.settings[0][1]}</strong></div>
                  <ol>
                    {lesson.settings.slice(1).map(([label, value]) => <li key={label}><div className="learn-midi-row">
                      <span>{label}</span><strong>{value}</strong>
                    </div></li>)}
                  </ol>
                </div>
                <p className="learn-midi-hint">{t("midiEnableBoth")}</p>
              </> : <>
                <div className="learn-outcome">{outcome}</div>
                {lesson.id === "seq-fill" && !enabled && <SequencePreview project={project} english={english} step={step} />}
                <div className="learn-overview">{lessonCheck}</div>
                <div className="learn-step-lights" aria-hidden="true">
                  {lesson.steps.map((_, index) => <span key={index} data-state={index === step ? "current" : index < step ? "past" : undefined} />)}
                </div>
              </>}
            </div>

            <div className="learn-controls">
              {interactiveSequence && <div className="learn-sequence-progress">
                <label><input type="checkbox" checked={realHardware}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    if (recordingLesson && !checked) selectLesson(lesson.id);
                    setRealHardware(checked);
                  }} /> {t("sequenceHardware")}</label>
                {!realHardware && <p role="status">{t(needsAction
                  ? (recordingLesson ? "recordingTryFirst" : "sequenceTryFirst")
                  : "sequenceVerified")}</p>}
              </div>}

              {midiSetup ? <div className="learn-actions learn-step-nav">
                <button type="button" onClick={() => move(-1)} disabled={!step}>{t("previousStep")}</button>
                {last
                  ? <button type="button" className="primary" disabled={needsAction} onClick={() => selectLesson(tutorialLessons[0].id)}>{t("startOfficialTutorial")}</button>
                  : <button type="button" className="primary" disabled={needsAction} onClick={() => move(1)}>{t("sequenceNext")} · {step + 1}/{lesson.steps.length}</button>}
              </div> : <div className="learn-actions learn-step-nav">
                <button type="button" onClick={() => move(-1)} disabled={step === 0}>{t("previousStep")}</button>
                {last
                  ? <button type="button" className="primary" onClick={complete} disabled={finished || needsAction}>
                      {finished ? <><span className="learn-overview">{t("lessonComplete")}</span><span className="learn-mobile-only">{t("chapterDoneShort")}</span></> : t("finishLesson")}
                    </button>
                  : <button type="button" className="primary" onClick={() => move(1)} disabled={needsAction}>
                      {t("sequenceNext")}
                    </button>}
                {!last && !tutorial && !selfPractice && <button type="button" onClick={() => move(1)}>{t("skipStep")}</button>}
                {finished && (!selfPractice || last) && nextLesson &&
                  <button type="button" className="primary" onClick={() => selectLesson(nextLesson.id)}>{t("nextChapter")}</button>}
              </div>}

              <div className="learn-support">
                {recordingLesson && finished && <a className="learn-continue" href="#learn-instruction"
                  onClick={() => selectLesson(songPracticeLessons[0].id)}>{t("startSongPractice")}</a>}
                {(songPractice || guided) && <p className="learn-mobile-only">{t(songPractice ? "songPracticePanelHint" : "highlightHint")}</p>}
                {studioPractice && <label>
                  <input type="checkbox" checked={realHardware} onChange={event => setRealHardware(event.target.checked)} />
                  {t("sequenceHardware")}
                </label>}
                {simulatedTutorial && <div className="learn-step-links">
                  <a className="learn-jump" href="#learn-machine">{t("seeControl")}</a>
                  {editSequence && !realHardware &&
                    <a className="learn-jump" href="#sequence-practice">{t("sequencePractice")}</a>}
                </div>}

                {midiSetup && <p><a className="learn-continue" href="./midi-debug.html">{t("midiDebugTitle")}</a>{t("midiSetupVerify", { instruction: copy.expect })}</p>}
                <details className={`learn-details${tutorial || selfPractice || midiSetup ? "" : " learn-mobile-only"}`} key={`${lesson.id}-${step}`}>
                  <summary>{t("operationDetails")}</summary>
                  {midiSetup ? lessonCheck : <div className="learn-mobile-only">{overview}<div className="learn-outcome-details">{outcome}</div>{lessonCheck}</div>}
                  {(midiSetup ? copy.detail : stepCopy.detail) && <p>{midiSetup ? copy.detail : stepCopy.detail}</p>}
                  {simulatedTutorial && <><a href={tutorialUrl} target="_blank" rel="noreferrer">{t("officialTutorial")}</a>{" · "}</>}
                  <a href={current.guideUrl ?? lesson.guideUrl} target="_blank" rel="noreferrer">{t("officialOperation")}</a>
                  {editSequence && <>{" · "}
                    <a href="https://github.com/FocacciaSyin/MpcFingerDrumTrainer/blob/main/docs/guides/mpc-sample-tutorial.md#加練一小節做三種-sequence-變化"
                      target="_blank" rel="noreferrer">{t("sequenceHardwareGuide")}</a>
                  </>}
                </details>

                <p className="learn-progress">
                  {!midiSetup && <>{t(tutorial ? "tutorialProgress" : "learnProgress", { done: lessons.filter(({ id }) => done.has(id)).length, count: lessons.length })}{" · "}</>}
                  <a href="./index.html">{t("backToPractice")}</a>
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <details className="learn-extension">
        <summary><h2 id="learn-skills">{t("skillPractice")}</h2></summary>
        <div className="learn-blocks">
          {practiceBlocks.map((block) => {
            const description = english ? blocksEn[block.id] : block;
            return <article key={block.id} className="learn-block">
              <h3>{description.title}</h3>
              <ol>
                {description.levels.map((level, index) => <li key={index}>{level}</li>)}
              </ol>
              {block.lessonId && <a href="#learn-instruction" onClick={() => selectLesson(block.lessonId)}>
                {t("openPracticeLesson")}
              </a>}
            </article>;
          })}
        </div>
      </details>
    </main>
  );
}

const root = createRoot(document.getElementById("root"));
function render() {
  flushSync(() => root.render(<Teaches language={getLanguage()} />));
}
render();
onLanguageChange(render);
initLanguage();
