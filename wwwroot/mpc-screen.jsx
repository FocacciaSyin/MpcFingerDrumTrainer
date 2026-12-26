import React from "react";

// 外框固定在面板上；各模式只接收顯示資料，操作與課程進度留在主機。
export function MpcScreen({ view, children, popup, zoom, onZoom, label }) {
  if (onZoom) {
    return <button type="button" className="rhythm-lcd" data-view={view} lang="en"
      aria-pressed={zoom} aria-label={label} onClick={onZoom}>{children}{popup}</button>;
  }
  return <div className={view === "midi" ? "learn-reference-screen" : "learn-sim-screen"}
    data-view={view} lang="en" aria-hidden="true">{children}{popup}</div>;
}

// 依 Akai Sequence Mode 與 Tutorial 的停止、播放及錄製圖例。
export function VinylStrip() {
  return <g data-fx="vinyl" fill="#342300" fontSize="12">
    <rect y="202" width="320" height="38" fill="#ffb900"/>
    {["Tone","Crackle","Pitch"].map((label,i)=><g key={label} transform={`translate(${15+i*106} 0)`}>
      <text y="222">{label}</text>
      <path d="M0 231h74" stroke="#70510c" strokeWidth="4"/>
      <path d={`M0 231h${[40,25,4][i]}`} stroke="#241900" strokeWidth="4"/>
    </g>)}
  </g>;
}

export function FillScreen({ active, tick, playing, armed, bars, tempo, setup = false, countIn = true, editingTempo = false, quantization = setup ? "1/16" : "1/4", vinylStopped = false }) {
  const recording = armed && playing;
  if (tick < 0) return <MpcScreen view="count-in">
    <svg className="guide-display" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="black"/>
      <path d="M0 2H320 M0 238H320" stroke="#2e2e33" strokeWidth="4"/>
      <circle cx="292" cy="30" r="12" fill="#dc2554"/>
      <text x="160" y="154" textAnchor="middle" fill="white" fontSize="100">{5+Math.floor(tick/2)}</text>
    </svg>
  </MpcScreen>;
  const beat = Math.floor(tick / 2) % 4 + 1;
  return <MpcScreen view="sequence">
    <svg className="guide-display" viewBox="0 0 320 240" fontFamily="monospace" fill="white" fontSize="13">
      <rect width="320" height="240" fill="black"/>
      <g style={editingTempo ? {filter:"blur(2px)", opacity:.25} : undefined}>
      <path d="M0 2H320" stroke="#2e2e33" strokeWidth="4"/>
      <path d={`M0 2H${vinylStopped ? 77 : 4 + 316 * tick / (bars * 8)}`} stroke={recording ? "#da164d" : "#00ffa7"} strokeWidth="4"/>
      <text x="32" y="32" fontSize="20">{tempo}<tspan dy="-6" fontSize="14">00</tspan></text>
      <rect x="114" y="10" width="88" height="26" stroke="white" fill="none" rx="2"/>
      <text x="130" y="28">BPM: SEQ</text>
      <rect x="221" y="10" width="88" height="26" fill="white" rx="2"/>
      <text x="232" y="28" fill="#ff174d">Rec <tspan fill="black">Quant</tspan></text>
      <text x="16" y="72" fill="#ffbb00" fontSize="24">Seq A{String(active).padStart(2,"0")}</text>
      <text x="16" y="112" fill="#ffbb00" fontSize="24">4/4</text>
      <path d="M130 110l6-15 6 15zm6-4 9-12" stroke="white" strokeWidth="2" fill="none"/>
      <text x="154" y="112" fontSize="19">{playing && !setup ? "On" : "Rec"}</text>
      {setup ? <g data-count-in={countIn} fill={countIn ? "#da164d" : "#808080"}>{[1,2,3,4].map(n =>
        <text key={n} x={229+n*15} y="112" fontSize={8+n*5}>{n}</text>)}</g> :
        <text x="282" y="112" fill="#da164d" fontSize="24">{beat}</text>}
      <g data-transport={recording ? "record" : playing ? "play" : armed ? "armed" : "stop"}>
        <rect x="16" y="132" width="288" height="53" fill={recording ? "#380514" : "#2e2e33"}/>
        {recording ? <circle cx="46" cy="158" r="12" fill="#dc2554"/> : playing
          ? <path d="M33 148v20l14-10Z"/> : <rect x="33" y="149" width="19" height="19"/>}
        <text x="119" y="168" fontSize="24">{String(1+Math.floor(tick/8)).padStart(3,"0")} . <tspan data-beat={beat}>0{beat}</tspan></text>
        <text x="265" y="168">{vinylStopped ? "845" : String(tick % 2 * 480).padStart(3,"0")}</text>
      </g>
      {vinylStopped ? <VinylStrip/> : <>
      <text x="19" y="227" fontSize="18">{bars} {bars === 1 ? "Bar" : "Bars"}</text>
      <text x="124" y="227" fontSize="18">Q {quantization}</text>
      <text x="228" y="221">RT Swing</text>
      <path d="M228 231h74" stroke="#44444c" strokeWidth="4"/>
      <path d="M228 231h4" stroke="white" strokeWidth="4"/>
      </>}
      </g>
      {editingTempo && <g data-popup="bpm">
        <rect x="6" y="50" width="308" height="141" fill="black" stroke="white"/>
        <text x="30" y="83" fontSize="16">BPM</text>
        <path d="M30 103h260" stroke="white"/>
        <text x="286" y="162" textAnchor="end" fontSize="40"><tspan fill="#28bfff">{tempo}</tspan>.00</text>
      </g>}
    </svg>
  </MpcScreen>;
}

export function StepEditScreen({pattern,beat,event}) {
  const entries=pattern.flatMap((hits,i)=>hits.map((pad,j)=>({pad,time:i/2,index:j})));
  const selected=entries.findIndex(item=>item.time===beat && item.index===event);
  const start=Math.max(0,Math.min(entries.length-4,entries.filter(item=>item.time<beat).length-1));
  const position=n=>`00${1+Math.floor(n/4)}:0${1+n%4}:000`;
  return <MpcScreen view="step-edit">
    <svg className="guide-display" viewBox="0 0 320 240" fontFamily="monospace" fill="white" fontSize="11">
      <rect width="320" height="240" fill="black"/>
      <path d="M0 2H320" stroke="#2e2e33" strokeWidth="4"/>
      <path d={`M0 2H${4+beat*39.5}`} stroke="#00ffa7" strokeWidth="4"/>
      <text x="25" y="31" fontSize="20">120<tspan dy="-6" fontSize="14">00</tspan></text>
      <text x="246" y="28" fill="#ff174d">Erase</text>
      <text x="12" y="72" fill="#777780" fontSize="28">Seq A03</text>
      <text x="156" y="72" fontSize="21">{position(beat).slice(0,6).replace(":"," . ")} <tspan fontSize="14">000</tspan></text>
      {entries.slice(start,start+4).map(({pad,time},i)=>
        <g key={`${time}-${pad}`} data-selected={i+start===selected} transform={`translate(3 ${89+28*i})`}>
          {i+start===selected && <rect width="311" height="28" fill="#2e2e33"/>}
          <text x="20" y="18" fill="#ffbb00">Pad A0{pad}</text>
          <text x="132" y="18">{position(time)}</text>
          <text x="255" y="18" fill="#ff174d">100</text>
        </g>)}
      <text x="19" y="227" fontSize="18">2 Bars</text>
      <text x="124" y="227" fontSize="18">Q 1/4</text>
      <text x="228" y="221" fill="#ff174d">Velocity</text>
      <path d="M228 231h74" stroke="#44444c" strokeWidth="4"/>
      {selected>=0 && <path d="M228 231h58" stroke="#da164d" strokeWidth="4"/>}
    </svg>
  </MpcScreen>;
}

export function MixdownScreen({page,name,cursor,progress}) {
  return <MpcScreen view={page}>
    <svg className="guide-display" viewBox="0 0 320 240" fontFamily="monospace" fill="white" fontSize="13">
      <rect width="320" height="240" fill="black"/>
      <path d="M0 2H320" stroke="#2e2e33" strokeWidth="4"/>
      <path d={`M0 2H${page==="exporting"?progress*3.2:4}`} stroke="#00ffa7" strokeWidth="4"/>
      {page==="export" && <>
        <text x="30" y="28" fill="#da164d">Cancel</text><text x="131" y="28">Mixdown</text><text x="239" y="28">Sequence</text>
        <rect x="10" y="47" width="300" height="135" stroke="white" fill="none"/>
        <text x="32" y="79" fontSize="17">Export to...</text><path d="M32 94H288" stroke="white"/>
        <text x="32" y="119" fontSize="16">Export Song to audio</text>
        <text x="32" y="139" fontSize="16">mixdown or new</text><text x="32" y="159" fontSize="16">sequence?</text>
      </>}
      {page==="name" && <>
        <text x="30" y="28">Cancel</text><text x="137" y="28" fill="#da164d">Erase</text><text x="246" y="28" fill="#36b2ff">Do It!</text>
        <path d="M18 88l3-7 9-9 4 4-10 10z" fill="white"/><text x="38" y="87">Create name</text>
        <rect x="16" y="95" width="288" height="63" fill="#101525" stroke="white"/>
        {cursor>=0 && <rect x={21+cursor*25} y="100" width="25" height="53" fill="white"/>}
        <text x="21" y="141" fontSize="41">{[...name].map((ch,i)=><tspan key={i} fill={cursor===i?"black":"white"}>{ch}</tspan>)}</text>
        <path d="M134 211v12m-5-5 5 5 5-5m-13 4v4h16v-4" stroke="white" fill="none" strokeWidth="2"/>
        <text x="156" y="226">Save to Internal</text>
      </>}
      {page==="exporting" && <>
        <rect x="33" y="109" width="254" height="22" stroke="white" fill="none"/>
        <rect x="36" y="112" width={progress*2.48} height="16"/>
        <text x="34" y="163">Exporting song</text><text x="287" y="163" textAnchor="end">{progress.toFixed(1)}%</text>
      </>}
      {page==="saved" && <>
        <rect x="10" y="48" width="300" height="139" stroke="white" fill="none"/>
        <text x="32" y="81" fontSize="17">Song Exported</text><path d="M32 99H288" stroke="white"/>
        <text x="32" y="141" fontSize="22">Saved as {name}</text>
      </>}
    </svg>
  </MpcScreen>;
}

export function SongScreen({list,row}) {
  return <MpcScreen view="song">
    <svg className="guide-display" viewBox="0 0 320 240" fontFamily="monospace" fill="white" fontSize="12">
      <rect width="320" height="240" fill="black"/>
      <path d="M0 2H320" stroke="#2e2e33" strokeWidth="4"/>
      <path d="M0 2H4" stroke="#00ffa7" strokeWidth="4"/>
      <text x="31" y="28">Export</text><text x="137" y="28">Remove</text><text x="244" y="28">Insert</text>
      {list.map((pad,i)=><g key={i} data-selected={row===i} transform={`translate(5 ${42+i*33})`}
        fill={row===i?"#36b2ff":"white"} fontSize="11">
        {row===i && <rect width="310" height="33" fill="#2e2e33"/>}
        <text x="20" y="21" fill={row===i?"#36b2ff":"#ffbb00"}>Seq A0{pad}</text>
        <text x="131" y="21">120.00 BPM</text><text x="244" y="21">2 bars</text>
      </g>)}
    </svg>
  </MpcScreen>;
}

export function SequenceScreen({ position, playing, tempo, name, recording }) {
  const number = String(position.active).padStart(2, "0");
  const beat = Math.floor(position.step / 2) + 1;
  return <MpcScreen view="sequence">
    <strong>{recording?.section ? `Seq ${recording.section}` : `SEQ ${number}`}</strong>
    {recording ? <>
      <span>{recording.armed ? (playing ? "REC" : "REC READY") : (playing ? "PLAY" : "STOP")}</span>
      <small>{tempo} · Q 1/4</small>
      <small>{playing ? `1:${beat} · ` : ""}{recording.hits} Hits</small>
    </> : <>
      <span lang={document.documentElement.lang}>{name}</span>
      <small>{tempo}</small>
      <small>{playing ? `1:${beat}${position.step % 2 ? "&" : ""}` : "STOP"}</small>
    </>}
  </MpcScreen>;
}

export function BrowserScreen({ inFolder, external, preview, items, selection, loaded }) {
  return <MpcScreen view="browser">
    <small className="learn-soft-keys">
      <span>{inFolder && "‹ Back"}</span>
      <span data-active="true">{external ? "External" : "Internal"}</span>
      <span data-active={inFolder && preview}>{inFolder && "Preview"}</span>
    </small>
    {items.map(({ id, name }, index) => <span key={id ?? name} data-selected={index === selection}
      data-loaded={inFolder && id === loaded}>{name}</span>)}
  </MpcScreen>;
}

// Akai Tutorial 圖 30、31：Mic / Free 待錄與錄音中。只演示狀態，不讀取麥克風。
export function SampleRecordScreen({ pad, source }) {
  return <MpcScreen view="sample-record">
    <svg viewBox="0 0 320 240" preserveAspectRatio="none" fill="white" fontFamily="monospace" fontSize="13">
      <rect width="320" height="240" fill="black" />
      <rect width="320" height="4" fill="#2e2e33" />
      <rect width={pad ? 4 : 45} height="4" fill="#00ffa7" />
      {pad ? <g fill="#ff0048" textAnchor="middle">
        <circle cx="160" cy="110" r="47" fill="none" stroke="#62001e" strokeDasharray="5 5" strokeWidth="10" />
        <text x="160" y="116" fontSize="16">A{String(pad).padStart(2,"0")}</text>
        <text x="160" y="194" fontSize="25">Recording</text>
      </g> : <>
        <path d="M20 20h3l5-4v14l-5-4h-3z" fill="none" stroke="white" />
        {source === "Mic" && <path d="M32 19l8 8m0-8-8 8" stroke="red" />}
        <text x="49" y="28">Auto</text>
        <path d="M284 25h22m-21 0 4-6 5 6m3 0 4 8 4-8" stroke="#797983" fill="none" />
        <g stroke="white" strokeWidth="3" fill="none">
          <path d="M150 118h-14V69h49v49h-6 M151 102a12 12 0 0 1 14-17 M163 114l-6-9q-3-7 4-7l10 10 9-4 22 14q9 7-3 15l-16 8-18-11-8-10q-3-6 6-6Z" />
          {source === "Mic" && <path d="M81 207v8m-6-4q0 13 12 5m-6 3v4" strokeWidth="2" />}
        </g>
        <text x="160" y="171" textAnchor="middle" fontSize="24">Tap pad to record</text>
        <text x="16" y="222">{source}</text><text x="121" y="222">Free</text><text x="228" y="222">Thresh</text>
        <path d="M16 232h74m31 0h74m33 0h74" stroke="#44444c" strokeWidth="4" />
        <path d="M16 232h6m99 0h35m72 0h45" stroke="white" strokeWidth="4" />
      </>}
    </svg>
  </MpcScreen>;
}

export function SampleScreen({ pad, name, waveform, level }) {
  return <MpcScreen view="trim">
    <small className="learn-soft-keys"><span data-active="true">Trim</span><span>Tune</span><span>Filter</span></small>
    <strong>A{String(pad).padStart(2,"0")} {name}</strong>
    <svg className="learn-waveform" viewBox="-10 0 170 62" preserveAspectRatio="none">
      <path d="M-5 1v60" stroke="#545454" strokeWidth="4" />
      <path d={`M-5 61v${-60 * level}`} stroke="#fff" strokeWidth="4" />
      <path d="M0 15h160M0 47h160" stroke="#665313" vectorEffect="non-scaling-stroke" />
      {waveform && <g fill="#ffc400">
        <path d={waveform.left} transform={`scale(${waveform.width} 1)`} />
        <path d={waveform.right} transform={`translate(0 32) scale(${waveform.width} 1)`} />
      </g>}
      <path d="M0 31h160" stroke="#665313" vectorEffect="non-scaling-stroke" />
    </svg>
    <small className="learn-trim-labels"><span>Start</span><span>End</span><span>Loop</span></small>
  </MpcScreen>;
}
