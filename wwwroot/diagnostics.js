const storageKey = "mpc-diagnostics-v1";
const limit = 1000;
const saveDelay = 200;

function describe(error) {
  return String(error?.message ?? error ?? "未知錯誤")
    .replace(/(?:https?:\/\/|file:\/\/|[a-z]:\\)\S+/gi, "[網址或路徑]")
    .slice(0, 200);
}

export function setupDiagnostics(pads, exportButton, storageNote) {
  const pageId = `${performance.timeOrigin}-${Math.random().toString(36).slice(2, 8)}`;
  let entries = [];
  let pending = [];
  let saveTimer;
  let sequence = 0;

  function recentEntries() {
    return [...entries, ...pending].slice(-limit);
  }

  function flush() {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    try {
      const raw = localStorage.getItem(storageKey);
      let stored;
      try {
        stored = JSON.parse(raw);
      } catch {
        // 舊紀錄若已損壞，仍要保留這次可讀的事件。
      }
      // 其他分頁可能剛補寫紀錄；只附加這次尚未儲存的批次。
      entries = Array.isArray(stored) ? stored.slice(-limit) : [];
      const updated = recentEntries();
      if (pending.length > 0) localStorage.setItem(storageKey, JSON.stringify(updated));
      entries = updated;
      pending = [];
      storageNote.hidden = true;
    } catch {
      storageNote.hidden = false;
    }
  }

  function record(event, details, immediate = false) {
    pending.push({
      time: new Date().toISOString(), elapsedMs: Math.round(performance.now()),
      pageId, sequence: ++sequence, event, ...details,
    });
    if (pending.length > limit) pending.shift();
    // 合併連打和播放事件，縮短當機可能漏記的時間，又避免每筆都同步寫入。
    if (immediate) flush();
    else saveTimer ??= setTimeout(flush, saveDelay);
  }

  function recordError(event, error, location) {
    record(event, { message: describe(error), ...location }, true);
  }

  const activeTouches = new Set();
  for (const type of ["pointerdown", "pointerup", "pointercancel", "lostpointercapture"]) {
    pads.addEventListener(type, (event) => {
      const pad = event.target.closest("button[data-pad]");
      if (!pad || event.pointerType !== "touch") return;
      if (type === "pointerdown") activeTouches.add(event.pointerId);
      else if (!activeTouches.delete(event.pointerId)) return;
      record(type, { pad: Number(pad.dataset.pad), touches: activeTouches.size });
    });
  }

  window.addEventListener("error", (event) => {
    recordError("script-error", event.message, { line: event.lineno, column: event.colno });
  });
  window.addEventListener("unhandledrejection", (event) => recordError("unhandled-rejection", event.reason));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) activeTouches.clear();
    record("visibility", { state: document.visibilityState }, true);
  });
  window.addEventListener("pagehide", (event) => record("page-hide", { cached: event.persisted }, true));

  exportButton.addEventListener("click", () => {
    flush();
    const file = new Blob([JSON.stringify(recentEntries(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mpc-diagnostics.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  record("page-open", {
    visibility: document.visibilityState,
    navigation: performance.getEntriesByType("navigation")[0]?.type,
  }, true);
  return { record, recordError };
}
