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

export function StudioPanel({ targets, volume, fader, bank, onControl, sequenceLights }) {
  const studio = useContext(Studio);
  const actions = useRef(null);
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
      // Blood 會鎖定已通過的步驟，先確認旋鈕操作後的選項。
      const accepted = onControl?.(detail);
      const result = accepted === false ? { passed: false } : api?.check(detail);
      studio.report(result, detail);
    };
  });
  useLayoutEffect(() => {
    if (!studio?.enabled) return;
    const store = studio.frameStore.current;
    const surface = actions.current.parentElement;
    // 切課會卸載原面板。保留 iframe 的文件與 WebGL，舊瀏覽器沿用首次載入流程。
    const element = store.firstElementChild ?? document.createElement("iframe");
    if (element.isConnected) {
      surface.moveBefore(element, actions.current);
    } else {
      element.className = "studio-frame";
      element.src = "./mpc-studio.html#panel";
      surface.insertBefore(element, actions.current);
    }
    const win = element.contentWindow;
    const control = event => handler.current?.(event.detail);
    const view = event => setFront(event.detail);
    const project = event => surface.style.setProperty("--studio-screen", event.detail);
    function ready() {
      if (!win.mpcPanel) return;
      clearTimeout(timeout);
      studio.panel.current = win.mpcPanel;
      setApi(win.mpcPanel);
      if (element.getAttribute("aria-busy") === "false") setShown(win.mpcPanel);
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
      setShown(null);
      setFront(false);
      surface.style.removeProperty("--studio-screen");
      if (store.isConnected && store.moveBefore) store.moveBefore(element, null);
      else element.remove();
      if (!element.contentDocument) return;
      win.removeEventListener("mpc-screen", project);
      win.removeEventListener("mpc-ready", ready);
      win.removeEventListener("mpc-error", fallback);
      win.removeEventListener("mpc-front", view);
      win.removeEventListener("mpc-control", control);
    };
  }, [studio?.enabled, studio?.panel, studio?.toggle, studio?.frameStore]);
  useLayoutEffect(() => {
    api?.select(studio?.lessonId, studio?.step, studio?.sequenceCheck);
  }, [api, studio?.lessonId, studio?.step, studio?.sequenceCheck]);
  useLayoutEffect(() => {
    api?.update({ targets, volume, fader, bank, follow, watchScreen: studio?.watchScreen, sequenceLights });
  }, [api, targets, volume, fader, bank, follow, studio?.watchScreen, sequenceLights]);
  useLayoutEffect(() => {
    if (!api || !studio?.enabled || shown === api) return;
    // 等初始視角穩定並完成一幀繪製，避免先露出空畫布或正面。
    const timeout = setTimeout(() => studio.toggle(false, true), 12000);
    let frameId = requestAnimationFrame(function reveal() {
      frameId = requestAnimationFrame(api.moving ? reveal : () => setShown(api));
    });
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(frameId);
    };
  }, [api, studio?.enabled, studio?.toggle, shown]);
  const loading = !api || shown !== api;
  const title = t("studioMode");
  useLayoutEffect(() => {
    if (!studio?.enabled) return;
    const frame = actions.current.previousElementSibling;
    frame.title = title;
    frame.dataset.front = String(!loading && front);
    frame.setAttribute("aria-busy", String(loading));
  }, [studio?.enabled, loading, front, title]);
  if (!studio?.enabled) return null;
  return <>
    {loading && <div className="studio-loading" role="status">{t("studioLoading")}</div>}
    <div className="studio-actions" ref={actions}>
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
