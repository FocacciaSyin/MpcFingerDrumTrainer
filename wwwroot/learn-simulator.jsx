import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { refreshCopy, t } from "./i18n.js";
import { createSimulatorAudio } from "./learn-simulator-audio.js";

const folders = [
  { name: "Kicks", samples: [{ name: "Deep Kick", sound: 0, rate: 0.7 }, { name: "Punch Kick", sound: 0, rate: 1.3 }] },
  { name: "Snares", samples: [{ name: "Low Snare", sound: 1, rate: 0.65 }, { name: "Bright Snare", sound: 1, rate: 1.5 }, { name: "Short Snare", sound: 1, rate: 2 }] },
  { name: "Hi-hats", samples: [{ name: "Loose Hat", sound: 2, rate: 0.75 }, { name: "Tight Hat", sound: 2, rate: 1.4 }] },
];
const defaultSamples = [
  { name: "Demo Kick", sound: 0, rate: 1 },
  { name: "Demo Snare", sound: 1, rate: 1 },
  { name: "Demo Hat", sound: 2, rate: 1 },
  { name: "Low Perc", sound: 3, rate: 1 },
  { name: "High Perc", sound: 4, rate: 1 },
];
const padIds = Array.from({ length: 16 }, (_, index) => `pad-${index + 1}`);
const controls = {
  "main-volume": "MAIN VOLUME", play: "PLAY", stop: "STOP", sample: "SAMPLE",
  "sample-select": "SAMPLE SELECT", encoder: "ENCODER", b1: "B1 Back", b3: "B3 Preview",
  ...Object.fromEntries(padIds.map((id, index) => [id, `PAD ${index + 1}`])),
};
const knobs = ["main-volume", "encoder"];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function TutorialMachine({ targets, topMarkup, rearMarkup }) {
  const panel = useRef(null);
  const sound = useRef(null);
  const gesture = useRef(null);
  const flashes = useRef(new Map());
  const assignments = useRef({});
  const [volume, setVolume] = useState(35);
  const [turn, setTurn] = useState(0);
  const [pad, setPad] = useState(1);
  const [browser, setBrowser] = useState(false);
  const [folder, setFolder] = useState(null);
  const [selection, setSelection] = useState(0);
  const [preview, setPreview] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState(null);
  const [waveforms, setWaveforms] = useState([]);
  const rear = targets.includes("power");
  const items = folder === null ? folders : folders[folder].samples;
  const getSample = (number) => assignments.current[number] ?? defaultSamples[(number - 1) % defaultSamples.length];
  const sample = getSample(pad);

  useLayoutEffect(() => {
    for (const [id, name] of Object.entries(controls)) {
      const control = panel.current.querySelector(`#${id}`);
      control.dataset.simControl = id;
      control.setAttribute("role", id === "main-volume" ? "slider" : "button");
      control.setAttribute("tabindex", "0");
      control.setAttribute("aria-label", name);
    }
    panel.current.querySelector("svg").setAttribute("role", "group");
  }, []);

  useLayoutEffect(() => {
    refreshCopy(panel.current);
    const highlighted = targets.map((id) => panel.current.querySelector(`#${id}`));
    highlighted.forEach((control) => control.classList.add("is-lit"));
    return () => highlighted.forEach((control) => control.classList.remove("is-lit"));
  }, [targets]);

  useLayoutEffect(() => {
    const figure = panel.current;
    const knob = figure.querySelector("#main-volume");
    knob.setAttribute("aria-valuemin", "0");
    knob.setAttribute("aria-valuemax", "100");
    knob.setAttribute("aria-valuenow", volume);
    figure.querySelector("#main-volume-cap").setAttribute("transform", `rotate(${volume * 2.7 - 135})`);
    figure.querySelector("#encoder-cap").setAttribute("transform", `rotate(${turn})`);
    figure.querySelector("#play").setAttribute("aria-pressed", playing);
    figure.querySelector("#sample-select").setAttribute("aria-pressed", browser);
    figure.querySelector("#b3").setAttribute("aria-pressed", browser && preview);
  }, [volume, turn, playing, browser, preview]);

  useEffect(() => {
    const activeFlashes = flashes.current;
    return () => {
      sound.current?.close();
      sound.current = null;
      for (const timer of activeFlashes.values()) clearTimeout(timer);
    };
  }, []);

  function flashPad(number) {
    const control = panel.current.querySelector(`#pad-${number}`);
    clearTimeout(flashes.current.get(control));
    control.dataset.simFlash = "";
    flashes.current.set(control, setTimeout(() => {
      delete control.dataset.simFlash;
      flashes.current.delete(control);
    }, 95));
  }

  function withSound(action) {
    try {
      if (!sound.current) {
        const audio = sound.current = createSimulatorAudio(volume / 100);
        audio.waveforms().then((paths) => {
          if (sound.current === audio) setWaveforms(paths);
        }).catch(() => {
          // 音訊載入錯誤由下方的播放操作呈現。
        });
      }
      const audio = sound.current;
      action(audio).catch(() => {
        if (sound.current === audio) setNotice("simulationAudioError");
      });
    } catch {
      setNotice("simulationAudioError");
    }
  }

  function changeVolume(value) {
    const next = clamp(value, 0, 100);
    setVolume(next);
    sound.current?.setVolume(next / 100);
  }

  function turnEncoder(direction) {
    setTurn((angle) => angle + direction * 18);
    if (!browser) return;
    const next = clamp(selection + direction, 0, items.length - 1);
    if (next === selection) return;
    setSelection(next);
    if (folder !== null && preview) withSound((audio) => audio.hit(items[next]));
  }

  function toggleBrowser(open) {
    setBrowser(open);
    setFolder(null);
    setSelection(0);
  }

  function activate(id) {
    if (id.startsWith("pad-")) {
      const number = Number(id.slice(4));
      if (browser) return;
      setPad(number);
      setNotice(null);
      flashPad(number);
      withSound((audio) => audio.hit(getSample(number)));
      return;
    }
    switch (id) {
      case "play":
        withSound(async (audio) => {
          setPlaying(true);
          try {
            await audio.play(getSample, flashPad);
          } catch (error) {
            setPlaying(false);
            throw error;
          }
        });
        break;
      case "stop":
        sound.current?.stop();
        setPlaying(false);
        for (const [control, timer] of flashes.current) {
          clearTimeout(timer);
          delete control.dataset.simFlash;
        }
        flashes.current.clear();
        break;
      case "sample":
        toggleBrowser(false);
        setNotice(null);
        break;
      case "sample-select":
        toggleBrowser(!browser);
        setNotice(null);
        break;
      case "b1":
        if (folder !== null) {
          setSelection(folder);
          setFolder(null);
        }
        break;
      case "b3":
        if (browser) setPreview(!preview);
        break;
      case "encoder":
        if (!browser) break;
        if (folder === null) {
          setFolder(selection);
          setSelection(0);
          if (preview) withSound((audio) => audio.hit(folders[selection].samples[0]));
        } else {
          assignments.current[pad] = items[selection];
          setNotice("simulationLoaded");
        }
        break;
    }
  }

  function startGesture(event) {
    if (!event.isPrimary || event.button !== 0) return;
    gesture.current = null;
    const control = event.target.closest("[data-sim-control]");
    if (!knobs.includes(control?.id)) return;
    gesture.current = { id: event.pointerId, control: control.id, y: event.clientY, volume, steps: 0, moved: false };
    control.setPointerCapture(event.pointerId);
  }

  function dragGesture(event) {
    const drag = gesture.current;
    if (!drag || drag.released || event.pointerId !== drag.id) return;
    const distance = drag.y - event.clientY;
    if (!drag.moved && Math.abs(distance) < 6) return;
    drag.moved = true;
    if (drag.control === "main-volume") {
      changeVolume(drag.volume + Math.round(distance));
      return;
    }
    const steps = Math.trunc(distance / 18);
    if (steps === drag.steps) return;
    turnEncoder(steps - drag.steps);
    drag.steps = steps;
  }

  function click(event) {
    const id = event.target.closest("[data-sim-control]")?.id;
    if (id && !(gesture.current?.moved && event.detail > 0)) activate(id);
    gesture.current = null;
  }

  function keydown(event) {
    const id = event.target.dataset.simControl;
    if (!id) return;
    const directions = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 };
    const direction = directions[event.key];
    if (id === "main-volume" && (direction || event.key === "Home" || event.key === "End")) {
      event.preventDefault();
      changeVolume(direction ? volume + direction * 5 : event.key === "Home" ? 0 : 100);
    } else if (id === "encoder" && direction) {
      event.preventDefault();
      turnEncoder(direction);
    } else if (id !== "main-volume" && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (!event.repeat) activate(id);
    }
  }

  return (
    <figure ref={panel} className="mp" id="learn-machine" tabIndex={-1}>
      <div className="learn-sim-panel" hidden={rear}>
        <div dangerouslySetInnerHTML={topMarkup} onClick={click} onKeyDown={keydown}
          onPointerDown={startGesture} onPointerMove={dragGesture}
          onPointerUp={() => { if (gesture.current) gesture.current.released = true; }}
          onPointerCancel={() => { gesture.current = null; }} />
        <div className="learn-sim-screen" aria-hidden="true" lang="en">
          <strong>{browser ? folder === null ? "Sample Browser" : folders[folder].name : `PAD ${pad}`}</strong>
          {browser
            ? items.map(({ name }, index) => <span key={name} data-selected={index === selection}>{name}</span>)
            : <span>{sample.name}</span>}
          {browser && <small>B3 Preview {preview ? "On" : "Off"}</small>}
          {!browser && waveforms[sample.sound] && <svg viewBox="0 0 80 30" preserveAspectRatio="none">
            <path d="M0 15h80" stroke="#46575d" />
            <path d={waveforms[sample.sound]} transform={`scale(${2 / sample.rate} 1)`} stroke="#f3cf62" />
          </svg>}
        </div>
      </div>
      {rear && <div dangerouslySetInnerHTML={rearMarkup} />}
      <figcaption>
        {t(rear ? "highlightHint" : "simulationHint")}
        {!rear && <p role="status" className="learn-sim-status">
          {t(playing ? "simulationPlaying" : "simulationStopped", { volume })}
          {" · "}{t(browser ? "simulationSelected" : "simulationPad", { pad, sample: browser ? items[selection].name : sample.name })}
          {notice && ` · ${t(notice, { pad, sample: sample.name })}`}
        </p>}
        <a className="learn-jump" href="#learn-instruction">{t("seeInstruction")}</a>
      </figcaption>
    </figure>
  );
}
