import { loadSoundBank } from "./audio/sound-bank.js";
import { metronomeKit, tutorialFolders, tutorialPads } from "./audio/sound-library.js";
import { mainPattern, quantizedQuarterStep } from "./learn-sequences.js";

// shortcut: 教學開始時預載小型音色庫，音檔多到影響首次播放時再改成按需載入。
const sampleIds = [...tutorialPads, ...Object.values(tutorialFolders).flatMap((folders) =>
  folders.flatMap(({ samples }) => samples.map(({ id }) => id)))];

export function createSimulatorAudio(initialVolume, withClick, samples = sampleIds) {
  const audio = new AudioContext();
  const output = audio.createGain();
  output.gain.value = initialVolume;
  output.connect(audio.destination);
  const bank = loadSoundBank(audio, withClick ? [...samples, ...Object.values(metronomeKit)] : samples);
  const lights = new Set();
  let sequence;
  let timer;
  let recordStep;
  let phaser;

  // 教學用相位效果，保留原音並混入掃頻後的訊號。
  function setPhaser(amount, [feedback, speed, range]) {
    if (!phaser) {
      const lfo = audio.createOscillator();
      const depth = audio.createGain();
      const wet = audio.createGain();
      const repeat = audio.createGain();
      const delay = audio.createDelay();
      delay.delayTime.value = .003;
      wet.gain.value = 0;
      lfo.connect(depth);
      let previous = sequence;
      for (let i = 0; i < 4; i++) {
        const filter = audio.createBiquadFilter();
        filter.type = "allpass";
        filter.frequency.value = 900;
        depth.connect(filter.frequency);
        previous.connect(filter);
        if (!i) repeat.connect(filter);
        previous = filter;
      }
      previous.connect(delay);
      delay.connect(repeat);
      previous.connect(wet);
      wet.connect(output);
      lfo.start();
      phaser = { lfo, depth, wet, repeat };
    }
    const cycles = [.5, 1, 2, 4, 6, 8, 12, 16, 24, 32, 64];
    phaser.lfo.frequency.value = cycles[Math.round(speed * 10)] / 2;
    phaser.depth.gain.value = range * 850;
    phaser.repeat.gain.value = feedback * .75;
    phaser.wet.gain.setTargetAtTime(amount * .6, audio.currentTime, .01);
  }

  async function hit({ id, level, trim }) {
    const [, sounds] = await Promise.all([audio.resume(), bank]);
    if (audio.state === "running") return sounds.play(id, audio.currentTime, output, level, trim);
    return false;
  }

  function stop() {
    if (phaser) {
      phaser.lfo.stop();
      phaser.repeat.disconnect();
      phaser.wet.disconnect();
      phaser = null;
    }
    sequence?.disconnect();
    sequence = undefined;
    recordStep = undefined;
    clearInterval(timer);
    for (const light of lights) clearTimeout(light);
    lights.clear();
  }

  async function play(getSample, onPad, { bpm = 120, bars = 1, countIn = false, division = countIn ? 4 : 2, getFrame = step => ({ pads: mainPattern[step % mainPattern.length] }), onFrame, click = false } = {}) {
    if (sequence) return;
    const track = audio.createGain();
    sequence = track;
    track.connect(output);
    try {
      const [, sounds] = await Promise.all([audio.resume(), bank]);
      if (sequence !== track) return;
      const interval = 60 / bpm / division;
      let index = countIn ? -4 * division : 0;
      let next = audio.currentTime + 0.04;
      let start = next - index * interval;
      const steps = bars * 4 * division;
      if (click) recordStep = () => countIn
        ? audio.currentTime < start ? null : Math.round((audio.currentTime - start) / interval) % steps
        : quantizedQuarterStep(audio.currentTime - start, bpm, bars);
      function schedule() {
        if (next < audio.currentTime - 0.1) {
          start += audio.currentTime - next;
          next = audio.currentTime;
        }
        // 段首才讀排隊的 Pad，避免把下一段提早鎖定。
        while (next <= audio.currentTime + (onFrame && index === 0 ? 0 : 0.08)) {
          const frame = getFrame(index);
          const { pads } = frame;
          if (click && frame.click !== false && index % division === 0) {
            sounds.play(index % (4 * division) === 0 && (countIn || index === 0) ? metronomeKit.downbeat : metronomeKit.beat, next, track, 0.65);
          }
          for (const pad of pads) {
            const { id, level, trim } = getSample(pad);
            sounds.play(id, next, track, level, trim);
          }
          const light = setTimeout(() => {
            lights.delete(light);
            if (onFrame) onFrame(frame);
            else pads.forEach(onPad);
          }, (next - audio.currentTime) * 1000);
          lights.add(light);
          index = (index + 1) % steps;
          next += interval;
        }
      }
      schedule();
      timer = setInterval(schedule, 25);
    } catch (error) {
      if (sequence !== track) return;
      stop();
      throw error;
    }
  }

  return {
    setPhaser,
    hit,
    play,
    stop,
    recordStep: () => recordStep?.() ?? null,
    waveforms: () => bank.then((sounds) => sounds.waveforms()),
    setVolume(value) {
      output.gain.setTargetAtTime(value, audio.currentTime, 0.015);
    },
    close() {
      stop();
      void audio.close();
    },
  };
}
