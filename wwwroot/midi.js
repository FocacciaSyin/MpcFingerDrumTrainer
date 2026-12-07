const channelStatuses = {
  0x80: "Note Off", 0x90: "Note On", 0xa0: "Poly Pressure", 0xb0: "Control Change",
  0xc0: "Program Change", 0xd0: "Channel Pressure", 0xe0: "Pitch Bend",
};
const systemStatuses = {
  0xf0: "SysEx", 0xf1: "MTC Quarter Frame", 0xf2: "Song Position", 0xf3: "Song Select",
  0xf6: "Tune Request", 0xf7: "End of SysEx", 0xf8: "Timing Clock",
  0xfa: "Start", 0xfb: "Continue", 0xfc: "Stop", 0xfe: "Active Sensing", 0xff: "Reset",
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
  const name = channelStatuses[type] ?? systemStatuses[status] ?? "未知訊息";
  const noteOrCc = type === 0xb0 ? `CC ${first}` : [0x80, 0x90, 0xa0].includes(type) ? `Note ${first}` : "—";
  let value = first ?? "—";
  if ([0x80, 0x90, 0xa0, 0xb0].includes(type)) value = second ?? "—";
  if (type === 0xe0 || status === 0xf2) value = first + second * 128;
  if (status === 0xf0) value = `${data.length} bytes`;

  const row = log.insertRow(0);
  const fields = [timeStamp.toFixed(2), channel, `${name} (0x${hex(status)})`, noteOrCc, value, Array.from(data, hex).join(" ")];
  for (const field of fields) row.insertCell().textContent = field;
  if (log.rows.length > 200) log.deleteRow(-1);
}

export function setupMidiMonitor() {
  const log = document.getElementById("midi-log");
  document.getElementById("midi-clear").addEventListener("click", () => log.replaceChildren());
  connectMidi((message) => logMessage(log, message), () => log.replaceChildren());
}

function connectMidi(receive, onPortChange, connectedSuffix = () => "", diagnostics) {
  const connect = document.getElementById("midi-usb");
  const input = document.getElementById("midi-input");
  const status = document.getElementById("midi-status");
  let access;
  let port;

  async function selectPort() {
    if (port) port.onmidimessage = null;
    const selected = port = access.inputs.get(input.value);
    onPortChange();
    if (!selected) {
      diagnostics?.record("midi-connection", { state: "no-input" }, true);
      status.textContent = "找不到 MIDI 輸入。請確認 USB-C 線可傳資料，以及 MPC 的 MIDI Port 是 USB。";
      return;
    }
    const name = selected.name || "MIDI 裝置";
    status.textContent = `正在開啟 ${name}…`;
    try {
      await selected.open();
      if (selected !== port) return;
      selected.onmidimessage = receive;
      status.textContent = `已連接：${name}${connectedSuffix(selected)}`;
      diagnostics?.record("midi-connection", { state: "connected" }, true);
    } catch {
      if (selected === port) {
        diagnostics?.record("midi-connection", { state: "open-failed" }, true);
        status.textContent = "無法開啟 MIDI 輸入，請關閉其他使用 MIDI 的程式後重試。";
      }
    }
  }

  function refreshInputs() {
    const previous = input.value;
    const devices = [...access.inputs.values()].filter((device) => device.state === "connected");
    input.replaceChildren(...devices.map((device) => new Option(device.name || "MIDI 裝置", device.id)));
    input.disabled = devices.length === 0;
    input.value = devices.find((device) => device.id === previous)?.id
      ?? devices.find((device) => /MPC Sample/i.test(device.name))?.id
      ?? devices[0]?.id ?? "";
    selectPort();
  }

  async function connectInput() {
    if (connect.disabled) return;
    if (!window.isSecureContext || !navigator.requestMIDIAccess) {
      diagnostics?.record("midi-connection", { state: "unavailable" }, true);
      status.textContent = "無法使用 Web MIDI。請在接著 MPC 的電腦用 Chrome 或 Edge 開啟本機版。";
      return;
    }
    connect.disabled = true;
    diagnostics?.record("midi-connection", { state: "requesting" }, true);
    try {
      access ??= await navigator.requestMIDIAccess();
      access.onstatechange = (event) => {
        if (event.port.type === "input" && (event.port.state === "disconnected" || ![...input.options].some((option) => option.value === event.port.id))) {
          refreshInputs();
        }
      };
      refreshInputs();
    } catch {
      diagnostics?.record("midi-connection", { state: "access-failed" }, true);
      status.textContent = "沒有取得 MIDI 權限。請在瀏覽器網站設定允許 MIDI，再重試。";
    } finally {
      connect.disabled = false;
    }
  }
  connect.addEventListener("click", connectInput);
  input.addEventListener("change", selectPort);
  if (window.isSecureContext && navigator.requestMIDIAccess && navigator.permissions) {
    navigator.permissions.query({ name: "midi", sysex: false }).then(({ state }) => {
      if (state === "granted" && !access) connectInput();
    }).catch(() => {
      // 瀏覽器不支援查詢 MIDI 權限時，仍可用連接按鈕。
    });
  }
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
    binding.textContent = "讀不到上次的配對。";
  }

  function renderBinding() {
    const mapped = profiles[port?.id]?.[soundSelect.value];
    binding.textContent = mapped ? `已配對：通道 ${mapped.channel} · Note ${mapped.note}` : "這個鼓聲尚未配對。";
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
    if (learning) {
      for (const { id } of sounds) {
        if (mappings[id]?.channel === channel && mappings[id]?.note === note) delete mappings[id];
      }
      mappings[learning] = { channel, note };
      learning = undefined;
      learn.textContent = "配對下一次敲擊";
      renderBinding();
      try {
        localStorage.setItem(storageKey, JSON.stringify(profiles));
      } catch {
        binding.textContent += "（瀏覽器無法保存，這次仍可使用。）";
      }
    }

    const sound = !autoMap && sounds.find(({ id }) => mappings[id]?.channel === channel && mappings[id]?.note === note);
    // shortcut: 各 Bank 以 Pad 01 為起點推算連號，Note 127 後回到 0；若實測有跳號，改用逐顆對照。
    const offset = (note - 36 + 128) % 128;
    const bank = autoMap && note <= 127
      ? "ABCDEFGH"[Math.floor(offset / 16)]
      : null;
    const number = bank ? offset % 16 + 1 : null;
    bankLabel.textContent = bank ? `BANK ${bank}` : "16 PADS";
    const pad = bank
      ? document.querySelector(`.pad[data-pad="${number}"]`)
      : sound && document.querySelector(`.pad.${sound.id}`);
    const padNumber = pad ? Number(pad.dataset.pad) : null;
    diagnostics.record("midi-hit", {
      channel, note, velocity, bank, pad: padNumber, inputMs,
      delayMs: Math.round(performance.now() - inputMs),
    });
    const location = bank ? ` · Bank ${bank} / Pad ${String(number).padStart(2, "0")}` : "";
    lastHit.textContent = `收到：通道 ${channel} · Note ${note} · 力度 ${velocity}${location}${sound ? ` · ${sound.name}` : ""}`;
    if (pad) {
      onPadHit(padNumber, inputMs, "midi");
      flashPad(pad);
      diagnostics.record("pad-flash", { source: "midi", pad: padNumber, inputMs });
    }
  }

  connectMidi(receive, () => {
    port = undefined;
    manual.hidden = true;
    learning = undefined;
    learn.textContent = "配對下一次敲擊";
    lastHit.textContent = "";
    bankLabel.textContent = "16 PADS";
    learn.disabled = true;
    renderBinding();
  }, (selected) => {
    port = selected;
    autoMap = /MPC Sample/i.test(port.name ?? "");
    manual.hidden = autoMap;
    learn.disabled = autoMap;
    renderBinding();
    return autoMap ? " · 直接敲 Pad，免配對" : "";
  }, diagnostics);
  soundSelect.addEventListener("change", () => {
    learning = undefined;
    learn.textContent = "配對下一次敲擊";
    renderBinding();
  });
  learn.addEventListener("click", () => {
    learning = learning ? undefined : soundSelect.value;
    learn.textContent = learning ? "取消配對" : "配對下一次敲擊";
    if (learning) binding.textContent = "現在敲一下實機上的對應 Pad。";
    else renderBinding();
  });
}
