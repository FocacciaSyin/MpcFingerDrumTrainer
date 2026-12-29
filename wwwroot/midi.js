import { setCopy, t } from "./i18n.js";
import { notePad } from "./rhythm.js";

const channelStatuses = {
  0x80: ["音符關閉", "Note Off"], 0x90: ["音符開啟", "Note On"],
  0xa0: ["複音壓力", "Poly Pressure"], 0xb0: ["控制變更", "Control Change"],
  0xc0: ["音色變更", "Program Change"], 0xd0: ["通道壓力", "Channel Pressure"], 0xe0: ["滑音", "Pitch Bend"],
};
const systemStatuses = {
  0xf0: ["系統專屬訊息", "SysEx"], 0xf1: ["MTC 四分之一訊框", "MTC Quarter Frame"],
  0xf2: ["歌曲位置", "Song Position"], 0xf3: ["歌曲選擇", "Song Select"],
  0xf6: ["調音請求", "Tune Request"], 0xf7: ["系統專屬訊息結束", "End of SysEx"], 0xf8: ["同步時鐘", "Timing Clock"],
  0xfa: ["開始", "Start"], 0xfb: ["繼續", "Continue"], 0xfc: ["停止", "Stop"],
  0xfe: ["連線感測", "Active Sensing"], 0xff: ["重置", "Reset"],
};

// 只在開發伺服器生效的診斷開關，正式建置會被移除。
const debugFlags = import.meta.env.DEV
  ? (new URLSearchParams(location.search).get("debug") ?? "").split(",")
  : [];

const flashTimers = new WeakMap();

export function flashPad(pad) {
  if (debugFlags.includes("no-anim")) return;
  // 用固定樣式維持 440ms，和原本等值的 Web Animation 外觀相同，避開動畫 API。
  clearTimeout(flashTimers.get(pad));
  pad.classList.add("flash");
  flashTimers.set(pad, setTimeout(() => pad.classList.remove("flash"), 440));
}

function hex(byte) {
  return byte.toString(16).padStart(2, "0").toUpperCase();
}

function logMessage(log, { data, timeStamp }) {
  const [status, first, second] = data;
  if (status === undefined) return;

  const type = status & 0xf0;
  const channel = status < 0xf0 ? (status & 0x0f) + 1 : "—";
  const name = channelStatuses[type] ?? systemStatuses[status] ?? "midiUnknown";
  let value = first ?? "—";
  if ([0x80, 0x90, 0xa0, 0xb0].includes(type)) value = second ?? "—";
  if (type === 0xe0 || status === 0xf2) value = first + second * 128;

  const row = log.insertRow(0);
  row.insertCell().textContent = timeStamp.toFixed(2);
  row.insertCell().textContent = channel;
  setCopy(row.insertCell(), "midiType", () => ({ name: t(name), hex: hex(status) }));
  const noteOrCc = row.insertCell();
  if ([0x80, 0x90, 0xa0].includes(type)) setCopy(noteOrCc, "midiNote", { number: first });
  else noteOrCc.textContent = type === 0xb0 ? `CC ${first}` : "—";
  const valueCell = row.insertCell();
  if (status === 0xf0) setCopy(valueCell, "midiBytes", { length: data.length });
  else valueCell.textContent = value;
  row.insertCell().textContent = Array.from(data, hex).join(" ");
  if (log.rows.length > 200) log.deleteRow(-1);
}

export function setupMidiMonitor() {
  const log = document.getElementById("midi-log");
  document.getElementById("midi-clear").addEventListener("click", () => log.replaceChildren());
  connectMidi((message) => logMessage(log, message), () => log.replaceChildren());
}

export function connectMidi(receive, onPortChange, onConnected = () => false, diagnostics) {
  const connect = document.getElementById("midi-usb");
  const input = document.getElementById("midi-input");
  const status = document.getElementById("midi-status");
  const listeners = new Set();
  let access;
  let port;
  let preferred = "";
  let disposed = false;
  let state = { status: "midiDisconnected" };

  // 自由打擊沿用同一個接收器，只讀這裡的狀態，不另開連線。
  function report(message, values) {
    setCopy(status, message, values);
    state = { status: message, values: typeof values === "function" ? values() : values };
    listeners.forEach((listener) => listener(state));
  }

  function subscribe(listener) {
    listeners.add(listener);
    listener(state);
    return () => listeners.delete(listener);
  }

  async function selectPort() {
    if (port) port.onmidimessage = null;
    const selected = port = access.inputs.get(input.value);
    onPortChange();
    if (!selected) {
      diagnostics?.record("midi-connection", { state: "no-input" }, true);
      report("midiNoInput");
      return;
    }
    const values = () => ({ name: selected.name || t("midiDevice") });
    report("midiOpening", values);
    try {
      await selected.open();
      if (selected !== port) return;
      selected.onmidimessage = receive;
      report(onConnected(selected) ? "midiAutoConnected" : "midiConnected", values);
      diagnostics?.record("midi-connection", { state: "connected" }, true);
    } catch {
      if (selected === port) {
        diagnostics?.record("midi-connection", { state: "open-failed" }, true);
        report("midiOpenFailed");
      }
    }
  }

  function refreshInputs() {
    const previous = preferred || input.value;
    const devices = [...access.inputs.values()].filter((device) => device.state === "connected");
    const matched = devices.find((device) => device.id === previous);
    const options = devices.map((device) => {
      const option = new Option(device.name, device.id);
      if (!device.name) setCopy(option, "midiDevice");
      return option;
    });
    // 原輸入拔掉時保留原選擇並顯示斷線，不自動改錄其他裝置。
    if (previous && !matched && devices.length) {
      const option = new Option("", "");
      setCopy(option, "midiDisconnected");
      options.unshift(option);
    }
    input.replaceChildren(...options);
    input.disabled = devices.length === 0;
    input.value = matched ? previous
      : previous ? "" : (devices.find((device) => /MPC Sample/i.test(device.name))?.id ?? devices[0]?.id ?? "");
    if (!preferred && input.value) preferred = input.value;
    selectPort();
  }

  async function connectInput() {
    if (connect.disabled) return;
    if (!window.isSecureContext || !navigator.requestMIDIAccess) {
      diagnostics?.record("midi-connection", { state: "unavailable" }, true);
      report("midiUnavailable");
      return;
    }
    connect.disabled = true;
    diagnostics?.record("midi-connection", { state: "requesting" }, true);
    try {
      access ??= await navigator.requestMIDIAccess();
      if (disposed) return;
      access.onstatechange = (event) => {
        if (event.port.type === "input" && (event.port.state === "disconnected" || ![...input.options].some((option) => option.value === event.port.id))) {
          refreshInputs();
        }
      };
      refreshInputs();
    } catch {
      diagnostics?.record("midi-connection", { state: "access-failed" }, true);
      if (!disposed) report("midiPermission");
    } finally {
      connect.disabled = false;
    }
  }
  connect.addEventListener("click", connectInput);
  function changeInput() {
    if (input.value) preferred = input.value;
    selectPort();
  }
  input.addEventListener("change", changeInput);
  if (window.isSecureContext && navigator.requestMIDIAccess && navigator.permissions) {
    navigator.permissions.query({ name: "midi", sysex: false }).then(({ state }) => {
      if (!disposed && state === "granted" && !access) connectInput();
    }).catch(() => {
      // 瀏覽器不支援查詢 MIDI 權限時，仍可用連接按鈕。
    });
  }
  function dispose() {
    disposed = true;
    if (access) access.onstatechange = null;
    if (port) {
      port.onmidimessage = null;
      port.close?.().catch(() => {});
      port = null;
    }
    connect.removeEventListener("click", connectInput);
    input.removeEventListener("change", changeInput);
    input.replaceChildren();
    connect.disabled = false;
    report("midiDisconnected");
  }
  return { connect: connectInput, subscribe, dispose };
}

export function setupMidi(sounds, transport, onPadHit, diagnostics) {
  const soundSelect = document.getElementById("midi-sound");
  const learn = document.getElementById("midi-learn");
  const manual = document.getElementById("midi-manual");
  const binding = document.getElementById("midi-binding");
  const lastHit = document.getElementById("midi-hit");
  const bankLabel = document.getElementById("midi-bank");
  const storageKey = "mpc-midi-bindings-v1";
  let port;
  let autoMap = false;
  let learning;
  let profiles = {};
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && typeof saved === "object" && !Array.isArray(saved)) profiles = saved;
  } catch {
    setCopy(binding, "midiMappingRead");
  }

  function renderBinding() {
    const mapped = profiles[port?.id]?.[soundSelect.value];
    setCopy(binding, mapped ? "midiMapped" : "midiUnmapped", mapped);
  }

  // 實機可能持續送時鐘或 Active Sensing；這些訊息目前不進判定，只用每秒彙總確認流量。
  const rawCounts = { total: 0, clock: 0, other: 0 };
  setInterval(() => {
    if (!diagnostics || rawCounts.total === 0) return;
    diagnostics.record("midi-raw", { ...rawCounts });
    rawCounts.total = 0;
    rawCounts.clock = 0;
    rawCounts.other = 0;
  }, 1000);

  function receive(message) {
    const { data } = message;
    if (debugFlags.includes("no-midi")) return;
    const inputMs = message.timeStamp;
    const [command, note, velocity] = data;
    rawCounts.total += 1;
    if (command === 0xf8) rawCounts.clock += 1;
    else rawCounts.other += 1;
    if (autoMap && data.length === 1) {
      if (command === 0xfa) {
        diagnostics.record("midi-transport", { command: "start", inputMs }, true);
        transport.start();
      }
      if (command === 0xfc) {
        diagnostics.record("midi-transport", { command: "stop", inputMs }, true);
        transport.stop();
      }
      return;
    }
    if (data.length !== 3 || (command & 0xf0) !== 0x90 || velocity === 0) return;
    const channel = (command & 0x0f) + 1;
    const mappings = profiles[port.id] ??= {};
    if (transport.hit?.({ channel, note, velocity, inputMs })) return;
    if (learning) {
      for (const { id } of sounds) {
        if (mappings[id]?.channel === channel && mappings[id]?.note === note) delete mappings[id];
      }
      mappings[learning] = { channel, note };
      learning = undefined;
      setCopy(learn, "midiPair");
      renderBinding();
      try {
        localStorage.setItem(storageKey, JSON.stringify(profiles));
      } catch {
        setCopy(binding, "midiMappedUnsaved", { channel, note });
      }
    }

    const sound = !autoMap && sounds.find(({ id }) => mappings[id]?.channel === channel && mappings[id]?.note === note);
    const { bank, pad: number } = autoMap ? notePad(note) : { bank: null };
    setCopy(bankLabel, bank ? "midiBank" : "padCount", { bank });
    const pad = bank
      ? document.querySelector(`#pads .pad[data-pad="${number}"]`)
      : sound && document.querySelector(`#pads .pad.${sound.id}`);
    const padNumber = pad ? Number(pad.dataset.pad) : null;
    diagnostics.record("midi-hit", {
      channel, note, velocity, bank, pad: padNumber, inputMs,
      delayMs: Math.round(performance.now() - inputMs),
    });
    const location = bank ? ` · Bank ${bank} / Pad ${String(number).padStart(2, "0")}` : "";
    setCopy(lastHit, "midiHit", () => ({
      channel, note, velocity, detail: `${location}${sound ? ` · ${t(sound.id)}` : ""}`,
    }));
    if (pad) {
      onPadHit(padNumber, inputMs, "midi", velocity);
      flashPad(pad);
      diagnostics.record("pad-flash", { source: "midi", pad: padNumber, inputMs });
    }
  }

  const midi = connectMidi(receive, () => {
    port = undefined;
    manual.hidden = true;
    learning = undefined;
    setCopy(learn, "midiPair");
    setCopy(lastHit, "empty");
    setCopy(bankLabel, "padCount");
    learn.disabled = true;
    renderBinding();
  }, (selected) => {
    port = selected;
    autoMap = /MPC Sample/i.test(port.name ?? "");
    manual.hidden = autoMap;
    learn.disabled = autoMap;
    renderBinding();
    return autoMap;
  }, diagnostics);
  soundSelect.addEventListener("change", () => {
    learning = undefined;
    setCopy(learn, "midiPair");
    renderBinding();
  });
  learn.addEventListener("click", () => {
    learning = learning ? undefined : soundSelect.value;
    setCopy(learn, learning ? "midiCancelMap" : "midiPair");
    if (learning) setCopy(binding, "midiPressPad");
    else renderBinding();
  });
  return midi;
}
