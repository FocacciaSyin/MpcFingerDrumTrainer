import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { t } from "./i18n.js";
import { connectMidi } from "./midi.js";

export const Studio = createContext(null);

export function StudioTools({ studio }) {
  useEffect(() => {
    if (!studio.enabled) return;
    const midi = connectMidi(({ data }) => studio.panel.current?.midi(data), () => {});
    function key(event) {
      if (event.key === "Shift" && !event.repeat) studio.panel.current?.shift(event.shiftKey);
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      midi.dispose();
    };
  }, [studio.enabled, studio.panel]);
  return <>
    <button className="studio-mode" type="button" aria-pressed={studio.enabled}
      aria-label={t("studioMode")} onClick={() => studio.toggle(!studio.enabled)}>
      {studio.enabled ? "2D" : "3D"}
    </button>
    {studio.error && <span role="status">{t("studioUnavailable")}</span>}
    <details className="studio-midi" hidden={!studio.enabled}>
      <summary>MIDI</summary>
      <div>
        <button type="button" id="midi-usb">{t("midiConnect")}</button>
        <select id="midi-input" aria-label={t("midiInput")} />
        <span role="status" id="midi-status" data-copy="midiDisconnected" />
      </div>
    </details>
  </>;
}

function readFollow() {
  try { return localStorage.getItem("mpc-learn-follow") === "1"; } catch { return false; }
}

export function StudioPanel({ targets, volume, fader, bank, onControl }) {
  const studio = useContext(Studio);
  const frame = useRef(null);
  const handler = useRef(null);
  const [api, setApi] = useState(null);
  const [front, setFront] = useState(false);
  const [shown, setShown] = useState(null);
  const [follow, setFollow] = useState(readFollow);
  function toggleFollow() {
    setFollow(current => {
      const next = !current;
      try { localStorage.setItem("mpc-learn-follow", next ? "1" : "0"); } catch { /* 僅在本頁生效 */ }
      return next;
    });
  }
  useLayoutEffect(() => {
    handler.current = detail => {
      const result = api?.check(detail);
      onControl?.(detail);
      studio.report(result, detail);
    };
  });
  useEffect(() => {
    if (!studio?.enabled) return;
    const element = frame.current;
    const win = element.contentWindow;
    const control = event => handler.current?.(event.detail);
    const view = event => setFront(event.detail);
    const surface = element.parentElement;
    const project = event => surface.style.setProperty("--studio-screen", event.detail);
    function ready() {
      if (!win.mpcPanel) return;
      clearTimeout(timeout);
      studio.panel.current = win.mpcPanel;
      setApi(win.mpcPanel);
      setFront(win.mpcPanel.front);
      surface.style.setProperty("--studio-screen", win.mpcPanel.screenTransform);
      win.addEventListener("mpc-screen", project);
      win.addEventListener("mpc-front", view);
      win.addEventListener("mpc-control", control);
    }
    const fallback = () => studio.toggle(false, true);
    const timeout = setTimeout(fallback, 12000);
    // iframe 載入時會換掉初始文件，需在 load 後綁定新視窗。
    function loaded() {
      if (!element.contentDocument) return fallback();
      win.addEventListener("mpc-ready", ready);
      win.addEventListener("mpc-error", fallback);
      ready();
    }
    element.addEventListener("load", loaded);
    loaded();
    return () => {
      clearTimeout(timeout);
      element.removeEventListener("load", loaded);
      studio.panel.current = null;
      setApi(null);
      setFront(false);
      surface.style.removeProperty("--studio-screen");
      if (!element.contentDocument) return;
      win.removeEventListener("mpc-screen", project);
      win.removeEventListener("mpc-ready", ready);
      win.removeEventListener("mpc-error", fallback);
      win.removeEventListener("mpc-front", view);
      win.removeEventListener("mpc-control", control);
    };
  }, [studio?.enabled, studio?.panel, studio?.toggle]);
  useLayoutEffect(() => {
    api?.select(studio?.lessonId, studio?.step, studio?.sequenceCheck);
  }, [api, studio?.lessonId, studio?.step, studio?.sequenceCheck]);
  useLayoutEffect(() => {
    api?.update({ targets, volume, fader, bank, follow, watchScreen: studio?.watchScreen });
  }, [api, targets, volume, fader, bank, follow, studio?.watchScreen]);
  useLayoutEffect(() => {
    if (!api || !studio?.enabled) return;
    // 等初始視角穩定並完成一幀繪製，避免先露出空畫布或正面。
    let frameId = requestAnimationFrame(function reveal() {
      frameId = requestAnimationFrame(api.moving ? reveal : () => setShown(api));
    });
    return () => {
      cancelAnimationFrame(frameId);
      setShown(null);
    };
  }, [api, studio?.enabled, studio?.lessonId]);
  if (!studio?.enabled) return null;
  const loading = !api || shown !== api;
  return <>
    {loading && <div className="studio-loading" role="status">{t("studioLoading")}</div>}
    <iframe ref={frame} src="./mpc-studio.html#panel" className="studio-frame"
      data-front={!loading && front} aria-busy={loading} title={t("studioMode")} />
    <div className="studio-actions">
      <button className="studio-follow" type="button" aria-pressed={follow}
        onClick={toggleFollow} disabled={!api}>
        {t("studioFollow")}
      </button>
      <button className="studio-home" type="button" onClick={() => api?.home()} disabled={!api}>
        {api ? t("studioHome") : "…"}
      </button>
    </div>
  </>;
}
