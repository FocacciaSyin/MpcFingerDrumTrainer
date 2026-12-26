import { soundLibrary } from "./sound-library.js";

const soundSlot = 0.25;
const synthSounds = {
  kick: { duration: 0.19, volume: 0.54, frequency: 148, endFrequency: 46 },
  snare: { duration: 0.13, volume: 0.32, highpass: 950 },
  hat: { duration: 0.045, volume: 0.22, highpass: 6200 },
  openHat: { duration: 0.23, volume: 0.2, highpass: 5200 },
  perc: { duration: 0.09, volume: 0.24, frequency: 530, endFrequency: 320 },
  "low-perc": { duration: 0.045, volume: 0.09, frequency: 880 },
  "high-perc": { duration: 0.045, volume: 0.15, frequency: 1320 },
};

export async function loadSoundBank(audio, ids, library = soundLibrary) {
  let synthesized;
  const sounds = new Map(await Promise.all([...new Set(ids)].map(async (id) => {
    if (id === "slice-demo") {
      // 120 BPM、兩小節，四個等長片段共用同一份波形及播放緩衝區。
      const context = new OfflineAudioContext(1, audio.sampleRate * 4, audio.sampleRate);
      [330, 494, 392, 587, 440, 370, 554, 294].forEach((frequency, i) => {
        renderSound(context, null, { frequency, duration: .46, volume: .32 }, i / 2);
      });
      return [id, { buffer: await context.startRendering(), offset: 0, duration: 4, rate: 1 }];
    }
    const definition = library[id];
    if (!definition || !Object.hasOwn(synthSounds, definition.synth)) {
      throw new Error(`音色 ${id} 未定義有效的合成音。`);
    }
    const { url, synth, rate = 1 } = definition;
    if (!Number.isFinite(rate) || rate <= 0) throw new Error(`音色 ${id} 的播放速率必須大於零。`);
    if (url) {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const buffer = await audio.decodeAudioData(await response.arrayBuffer());
        return [id, { buffer, offset: 0, duration: buffer.duration, rate }];
      } catch {
        console.warn(`無法載入音色 ${id}，改用合成音。`);
      }
    }
    synthesized ??= renderSynthBank(audio.sampleRate);
    return [id, { ...(await synthesized).get(synth), rate }];
  })));

  return {
    play(id, time, output, level = 1, { start = 0, end = 1, loop = false, semitones = 0 } = {}) {
      const { buffer, offset, duration, rate } = sounds.get(id);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate * 2 ** (semitones / 12);
      const gain = level === 1 ? null : audio.createGain();
      if (gain) {
        gain.gain.value = level;
        gain.connect(output);
      }
      source.connect(gain ?? output);
      source.addEventListener("ended", () => {
        source.disconnect();
        gain?.disconnect();
      }, { once: true });
      if (loop) {
        source.loop = true;
        source.loopStart = offset + duration * start;
        source.loopEnd = offset + duration * end;
        source.start(time, source.loopStart);
        return () => source.stop();
      }
      source.start(time, offset + duration * start, duration * (end - start));
      if (id === "slice-demo") return () => source.stop();
    },
    waveforms() {
      const windowSeconds = Math.max(0.3, ...Array.from(sounds.values(), ({ duration, rate }) => duration / rate));
      return new Map(Array.from(sounds, ([id, { buffer, offset, duration, rate }]) => {
        const start = Math.round(offset * buffer.sampleRate);
        const frames = Math.round(duration * buffer.sampleRate);
        const left = waveformPath(buffer.getChannelData(0), start, frames);
        const right = buffer.numberOfChannels > 1 ? waveformPath(buffer.getChannelData(1), start, frames) : left;
        return [id, { left, right, width: duration / rate / windowSeconds }];
      }));
    },
  };
}

function waveformPath(samples, start, frames) {
  const columns = 160;
  const step = frames / columns;
  const peaks = Array.from({ length: columns }, (_, column) => {
    let low = 0;
    let high = 0;
    const end = Math.min(samples.length, start + Math.ceil((column + 1) * step));
    for (let frame = start + Math.floor(column * step); frame < end; frame++) {
      low = Math.min(low, samples[frame]);
      high = Math.max(high, samples[frame]);
    }
    return { low, high };
  });
  const max = Math.max(...peaks.map(({ low, high }) => Math.max(-low, high))) || 1;
  const point = (value, x) => `${x} ${(15 - value / max * 14).toFixed(2)}`;
  const upper = peaks.map(({ high }, x) => point(high, x));
  const lower = peaks.map(({ low }, x) => point(low, x)).reverse();
  return `M${upper.join("L")}L${lower.join("L")}Z`;
}

async function renderSynthBank(sampleRate) {
  // 播放與敲擊只讀取預先合成的音色，不反覆建立即時濾波器與音量包絡。
  const recipes = Object.entries(synthSounds);
  const context = new OfflineAudioContext(1, Math.ceil(sampleRate * soundSlot * recipes.length), sampleRate);
  const noise = context.createBuffer(1, Math.ceil(sampleRate * soundSlot), sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  recipes.forEach(([, recipe], index) => {
    renderSound(context, noise, recipe, index * soundSlot);
  });
  const buffer = await context.startRendering();
  return new Map(recipes.map(([id, { duration }], index) => [id, { buffer, offset: index * soundSlot, duration }]));
}

function renderSound(context, noise, { duration, volume, frequency, endFrequency, highpass }, time) {
  const gain = context.createGain();
  const source = highpass ? context.createBufferSource() : context.createOscillator();
  if (highpass) {
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = highpass;
    source.connect(filter).connect(gain);
  } else {
    source.frequency.setValueAtTime(frequency, time);
    if (endFrequency) source.frequency.exponentialRampToValueAtTime(endFrequency, time + 0.10);
    source.connect(gain);
  }
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
  gain.connect(context.destination);
  source.start(time);
  source.stop(time + duration);
}
