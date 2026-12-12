import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { soundAtlasArt } from "./sound-atlas-art.js";
import { createSoundAtlasSource } from "./sound-atlas-audio.js";
import { soundAtlasCatalog, soundAtlasCopy } from "./sound-atlas-copy.js";
import "./sound-atlas.css";

// 練習頁切換語系時會更新 html lang；圖鑑直接跟著這個既有狀態，不另存一份語言。
function subscribeLanguage(onChange) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  return () => observer.disconnect();
}

function readLanguage() {
  return document.documentElement.lang.toLowerCase().startsWith("en") ? "en" : "zh";
}

export function SoundAtlas({ onClose, withPreviewAudio }) {
  const language = useSyncExternalStore(subscribeLanguage, readLanguage);
  const copy = soundAtlasCopy[language];
  const [detailId, setDetailId] = useState(null);
  const [playing, setPlaying] = useState(null);
  const dialogRef = useRef(null);
  const detailDialogRef = useRef(null);
  const closeRef = useRef(null);
  const backRef = useRef(null);
  const zoomRefs = useRef(new Map());
  const playToken = useRef(0);
  const sourceRef = useRef(null);
  const pendingFocus = useRef(null);
  const onCloseRef = useRef(onClose);
  const openerRef = useRef(null);
  onCloseRef.current = onClose;

  const detail = detailId === null ? null : soundAtlasCatalog.find(({ id }) => id === detailId);

  function stopSource() {
    const source = sourceRef.current;
    sourceRef.current = null;
    if (!source) return;
    try {
      source.stop();
    } catch {
      // 已經播完的音源不必再停。
    }
  }

  function stopPreview() {
    playToken.current += 1;
    stopSource();
    setPlaying(null);
  }

  function toggleListen(id) {
    if (playing === id) {
      stopPreview();
      return;
    }
    stopPreview();
    if (!withPreviewAudio) return;
    const token = ++playToken.current;
    setPlaying(id);
    try {
      const pending = withPreviewAudio((audio, master) => {
        // 共用輸出可能延後回呼；切換、返回或關閉後就不再出聲。
        if (playToken.current !== token) return;
        try {
          const source = createSoundAtlasSource(audio, master, id);
          sourceRef.current = source;
          source.addEventListener("ended", () => {
            if (playToken.current !== token) return;
            sourceRef.current = null;
            setPlaying(null);
          }, { once: true });
        } catch {
          if (playToken.current === token) setPlaying(null);
        }
      });
      pending?.catch?.(() => {
        if (playToken.current === token) setPlaying(null);
      });
    } catch {
      if (playToken.current === token) setPlaying(null);
    }
  }

  function openDetail(entry) {
    stopPreview();
    setDetailId(entry.id);
  }

  function closeDetail() {
    detailDialogRef.current?.close();
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    openerRef.current = document.activeElement;
    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });
    const handleClose = () => {
      playToken.current += 1;
      stopSource();
      const opener = openerRef.current;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      onCloseRef.current?.();
    };
    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("close", handleClose);
      playToken.current += 1;
      stopSource();
      if (dialog.open) dialog.close();
    };
  }, []);

  // 切到背景或離開頁面時停止試聽；延遲回呼也會因 token 變更而不再發聲。
  useEffect(() => {
    function stopWhenHidden() {
      if (document.visibilityState === "hidden") stopPreview();
    }
    window.addEventListener("pagehide", stopPreview);
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => {
      window.removeEventListener("pagehide", stopPreview);
      document.removeEventListener("visibilitychange", stopWhenHidden);
    };
  }, []);

  // 放大層是獨立對話框：第一次 Escape 只關這一層，第二次才關閉圖鑑。
  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (detailId === null) return;
    if (!dialog.open) dialog.showModal();
    backRef.current?.focus({ preventScroll: true });
  }, [detailId]);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    function handleClose() {
      pendingFocus.current = detailId;
      playToken.current += 1;
      stopSource();
      setPlaying(null);
      setDetailId(null);
    }
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [detailId]);

  useEffect(() => {
    if (detailId !== null || pendingFocus.current === null) return;
    zoomRefs.current.get(pendingFocus.current)?.focus({ preventScroll: true });
    pendingFocus.current = null;
  }, [detailId]);

  function primary(entry) {
    return language === "en" ? entry.en : entry.zh;
  }

  function secondary(entry) {
    return language === "en" ? entry.zh : entry.en;
  }

  return (
    <dialog ref={dialogRef} className="sound-atlas" aria-labelledby="sound-atlas-title">
      <div className="sound-atlas-shell">
        <header className="sound-atlas-header">
          <h2 id="sound-atlas-title">{copy.title}</h2>
          <button ref={closeRef} type="button" onClick={() => dialogRef.current.close()}>{copy.close}</button>
        </header>
        <div className="sound-atlas-body">
          <div className="sound-atlas-list">
            <p className="sound-atlas-intro">{copy.intro}</p>
            <p className="sound-atlas-note">{copy.synthetic}</p>
            <details className="sound-atlas-guide">
              <summary>{copy.guideTitle}</summary>
              <ul>{copy.guide.map((line) => <li key={line}>{line}</li>)}</ul>
            </details>
            {soundAtlasCatalog.map((entry) => (
              <div className="sound-atlas-item" data-sound={entry.id} key={entry.id}>
                <button
                  ref={(node) => {
                    if (node) zoomRefs.current.set(entry.id, node);
                    else zoomRefs.current.delete(entry.id);
                  }}
                  className="sound-atlas-zoom"
                  type="button"
                  aria-label={`${copy.enlarge} ${entry.zh} ${entry.en}`}
                  onClick={() => openDetail(entry)}
                >
                  <span className="sound-atlas-art" dangerouslySetInnerHTML={{ __html: soundAtlasArt(entry.id) }} />
                </button>
                <button
                  className={`sound-atlas-listen${playing === entry.id ? " is-playing" : ""}`}
                  type="button"
                  aria-pressed={playing === entry.id}
                  onClick={() => toggleListen(entry.id)}
                >
                  <span className="sr-only">{copy.listen}</span>
                  <span className="sound-atlas-name">
                    <strong lang={language === "en" ? "en" : "zh-Hant"}>{primary(entry)}</strong>
                    <span lang={language === "en" ? "zh-Hant" : "en"}>{secondary(entry)}</span>
                  </span>
                  <small>{entry.use[language]}</small>
                  <span className="sound-atlas-icon" aria-hidden="true">{playing === entry.id ? "♫" : "▶"}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <dialog ref={detailDialogRef} className="sound-atlas sound-atlas-detail-dialog" aria-labelledby="sound-atlas-detail-title">
        {detail && (
          <>
            <header className="sound-atlas-header">
              <h2 id="sound-atlas-detail-title">{detail.zh} · {detail.en}</h2>
              <button ref={backRef} type="button" onClick={closeDetail}>‹ {copy.back}</button>
            </header>
            <div className="sound-atlas-detail">
              <div className="sound-atlas-art sound-atlas-art-large" dangerouslySetInnerHTML={{ __html: soundAtlasArt(detail.id, true) }} />
              <p>{detail.use[language]}</p>
              <p className="sound-atlas-look"><strong>{copy.lookHint}</strong> {detail.look[language]}</p>
              <p className="sound-atlas-note">{copy.synthetic}</p>
              <button
                className={`sound-atlas-play${playing === detail.id ? " is-playing" : ""}`}
                type="button"
                aria-pressed={playing === detail.id}
                onClick={() => toggleListen(detail.id)}
              >
                {playing === detail.id ? copy.stopListen : `${copy.listen} ${detail.zh} · ${detail.en}`}
              </button>
            </div>
          </>
        )}
      </dialog>
    </dialog>
  );
}
