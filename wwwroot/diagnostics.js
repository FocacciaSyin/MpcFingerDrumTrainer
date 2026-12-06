const storageKey = "mpc-diagnostics-v1";
const limit = 200;

function describe(error) {
  return String(error?.message ?? error ?? "未知錯誤")
    .replace(/(?:https?:\/\/|file:\/\/|[a-z]:\\)\S+/gi, "[網址或路徑]")
    .slice(0, 200);
}

export function setupDiagnostics(pads, exportButton, storageNote) {
  let entries = [];
  let saveTimer;
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored)) entries = stored.slice(-limit);
  } catch {
    storageNote.hidden = false;
  }

  function flush() {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
      storageNote.hidden = true;
    } catch {
      storageNote.hidden = false;
    }
  }

  function record(event, details, immediate = false) {
    entries.push({ time: new Date().toISOString(), event, ...details });
    if (entries.length > limit) entries.shift();
    // 合併連打期間的寫入，避免每次觸控都同步寫入儲存空間。
    if (immediate) flush();
    else saveTimer ??= setTimeout(flush, 750);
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
  window.addEventListener("pagehide", flush);

  exportButton.addEventListener("click", () => {
    flush();
    const file = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mpc-diagnostics.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  record("page-open", {}, true);
  return { record, recordError };
}
