// 音色圖鑑的試聽音源：只使用練習頁既有的 AudioContext 與 master 輸出，合成示意音。
// 音色配方取自 obj/layout-prototype/index.html 的試聽原型。
const secondsById = new Map([[808, 1.6], [23, 1.6], [6, 1], [22, 1], [24, 1]]);
const defaultSeconds = 0.28;

export function createSoundAtlasSource(audio, master, id) {
  const rate = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.round(rate * (secondsById.get(id) ?? defaultSeconds)), rate);
  render(buffer.getChannelData(0), rate, id);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(master);
  source.start();
  return source;
}

function render(samples, rate, id) {
  let previous = 0;
  for (let index = 0; index < samples.length; index++) {
    const t = index / rate;
    const noise = Math.random() * 2 - 1;
    const hiss = (noise - previous) * 0.5;
    previous = noise;
    if (id === 21) {
      samples[index] = 0.32 * noise * Math.exp(-95 * (t < 0.036 ? t % 0.012 : t - 0.036)) + 0.15 * noise * Math.exp(-20 * t);
    } else if (id === 22) {
      samples[index] = 0.34 * hiss * Math.exp(-7 * t);
    } else if (id === 23) {
      samples[index] = (0.36 * hiss + 0.06 * Math.sin(t * 13201) + 0.05 * Math.sin(t * 8671)) * Math.exp(-3.4 * t);
    } else if (id === 24) {
      samples[index] = (0.47 * Math.sin(780 * t + 9 * (1 - Math.exp(-40 * t))) + 0.14 * Math.sin(1230 * t)) * Math.exp(-9 * t);
    } else if (id === 25) {
      samples[index] = (0.3 * Math.sin(2980 * t) + 0.27 * Math.sin(4780 * t) + 0.22 * noise) * Math.exp(-36 * t);
    } else if (id === 26) {
      samples[index] = 0.32 * hiss * Math.sin(Math.PI * t / 0.14) ** 4;
    } else if (id === 808) {
      const phase = 345.58 * t + 7 * (1 - Math.exp(-60 * t));
      samples[index] = (0.52 * Math.sin(phase) + 0.13 * Math.sin(phase * 2) + 0.06 * Math.sin(phase * 3)) * Math.exp(-2.8 * t);
    } else if (id === 6) {
      samples[index] = (0.09 * Math.sin(5000 * t) + 0.06 * Math.sin(7930 * t) + 0.05 * Math.sin(12130 * t) + 0.1 * noise) * Math.exp(-5 * t);
    } else {
      samples[index] = id === 1
        ? 0.65 * Math.sin(330 * t + 10 * (1 - Math.exp(-45 * t))) * Math.exp(-15 * t)
        : id === 2
          ? (0.4 * noise + 0.2 * Math.sin(1150 * t)) * Math.exp(-23 * t)
          : id === 5 ? 0.24 * noise * Math.exp(-61 * t) : 0.2 * Math.sin((id + 2) * 1200 * t) * Math.exp(-80 * t);
    }
  }
}
