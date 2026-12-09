const soundSlot = 0.25;
const soundDurations = [0.19, 0.13, 0.045, 0.045, 0.045];

export function playDrumSound(audio, soundBank, soundIndex, time, output, rate = 1, level = 1) {
  const source = audio.createBufferSource();
  source.buffer = soundBank;
  source.playbackRate.value = rate;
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
  source.start(time, soundIndex * soundSlot, soundDurations[soundIndex]);
}

export function getDrumWaveforms(soundBank) {
  const samples = soundBank.getChannelData(0);
  const columns = 160;
  return soundDurations.map((duration, sound) => {
    const start = Math.round(sound * soundSlot * soundBank.sampleRate);
    const step = duration * soundBank.sampleRate / columns;
    const peaks = Array.from({ length: columns }, (_, column) => {
      let low = 0;
      let high = 0;
      for (let frame = start + Math.floor(column * step); frame < start + Math.floor((column + 1) * step); frame++) {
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
  });
}

export async function renderSoundBank(sampleRate) {
  // 播放與敲擊只讀取預先合成的音色，不反覆建立即時濾波器與音量包絡。
  const context = new OfflineAudioContext(1, Math.ceil(sampleRate * soundSlot * soundDurations.length), sampleRate);
  const noise = context.createBuffer(1, Math.ceil(sampleRate * soundSlot), sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  soundDurations.forEach((duration, soundIndex) => {
    renderSound(context, noise, soundIndex, soundIndex * soundSlot, duration);
  });
  return context.startRendering();
}

function renderSound(context, noise, soundIndex, time, duration) {
  const gain = context.createGain();
  const useNoise = soundIndex === 1 || soundIndex === 2;
  const source = useNoise ? context.createBufferSource() : context.createOscillator();
  const volume = [0.54, 0.32, 0.22, 0.09, 0.15][soundIndex];
  if (useNoise) {
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = soundIndex === 1 ? 950 : 6200;
    source.connect(filter).connect(gain);
  } else {
    source.frequency.setValueAtTime(soundIndex === 0 ? 148 : soundIndex === 3 ? 880 : 1320, time);
    if (soundIndex === 0) source.frequency.exponentialRampToValueAtTime(46, time + 0.10);
    source.connect(gain);
  }
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
  gain.connect(context.destination);
  source.start(time);
  source.stop(time + duration);
}
