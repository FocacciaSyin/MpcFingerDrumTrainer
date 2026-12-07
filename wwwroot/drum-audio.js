const soundSlot = 0.25;
const soundDurations = [0.19, 0.13, 0.045, 0.045, 0.045];

export function playDrumSound(audio, soundBank, soundIndex, time, output) {
  const source = audio.createBufferSource();
  source.buffer = soundBank;
  source.connect(output);
  source.addEventListener("ended", () => source.disconnect(), { once: true });
  source.start(time, soundIndex * soundSlot, soundDurations[soundIndex]);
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
