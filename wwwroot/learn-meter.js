import { loadSoundBank } from "./audio/sound-bank.js";
import { tutorialPads } from "./audio/sound-library.js";

const thresholds = [0.01, 0.03, 0.075, 0.17, 0.32];

export function playMeterDemo(onLevels, onEnd) {
  const audio = new AudioContext();
  let stopped = false;
  let frame;

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    void audio.close();
  }

  async function start() {
    await audio.resume();
    if (stopped) return;
    const [kick, snare, hat] = tutorialPads;
    const soundBank = await loadSoundBank(audio, [kick, snare, hat]);
    if (stopped) return;

    const mix = audio.createGain();
    mix.gain.value = 0.7;
    mix.connect(audio.destination);
    const splitter = audio.createChannelSplitter(2);
    mix.connect(splitter);
    const meters = [0, 1].map((channel) => {
      const analyser = audio.createAnalyser();
      analyser.fftSize = 2048;
      splitter.connect(analyser, channel);
      return { analyser, samples: new Float32Array(analyser.fftSize) };
    });

    const startTime = audio.currentTime + 0.08;
    const demo = [
      { sound: kick, pan: -0.8, beats: [0, 2] },
      { sound: snare, pan: 0.8, beats: [1, 3] },
      { sound: hat, pan: 0.5, beats: [0.5, 1.5, 2.5, 3.5] },
    ];
    for (const { sound, pan, beats } of demo) {
      const panner = audio.createStereoPanner();
      panner.pan.value = pan;
      panner.connect(mix);
      for (const beat of beats) soundBank.play(sound, startTime + beat, panner);
    }

    function draw() {
      if (audio.currentTime >= startTime + 4) {
        stop();
        onEnd();
        return;
      }
      onLevels(meters.map(({ analyser, samples }) => {
        analyser.getFloatTimeDomainData(samples);
        let peak = 0;
        for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
        return thresholds.filter((threshold) => peak >= threshold).length;
      }));
      frame = requestAnimationFrame(draw);
    }
    draw();
  }

  start().catch(() => {
    if (stopped) return;
    stop();
    onEnd(true);
  });
  return stop;
}
