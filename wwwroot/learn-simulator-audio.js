import { loadSoundBank } from "./audio/sound-bank.js";
import { metronomeKit, tutorialFolders, tutorialPads } from "./audio/sound-library.js";
import { mainPattern, quantizedQuarterStep } from "./learn-sequences.js";

// shortcut: 教學開始時預載小型音色庫，音檔多到影響首次播放時再改成按需載入。
const sampleIds = [...tutorialPads, ...Object.values(tutorialFolders).flatMap((folders) =>
  folders.flatMap(({ samples }) => samples.map(({ id }) => id)))];

export function createSimulatorAudio(initialVolume, withClick) {
  const audio = new AudioContext();
  const output = audio.createGain();
  output.gain.value = initialVolume;
  output.connect(audio.destination);
  const bank = loadSoundBank(audio, withClick ? [...sampleIds, ...Object.values(metronomeKit)] : sampleIds);
  const lights = new Set();
  let sequence;
  let timer;
  let recordStep;

  async function hit({ id, level }) {
    const [, sounds] = await Promise.all([audio.resume(), bank]);
    if (audio.state === "running") sounds.play(id, audio.currentTime, output, level);
  }

  function stop() {
    sequence?.disconnect();
    sequence = undefined;
    recordStep = undefined;
    clearInterval(timer);
    for (const light of lights) clearTimeout(light);
    lights.clear();
  }

  async function play(getSample, onPad, { bpm = 120, bars = 1, getFrame = step => ({ pads: mainPattern[step % mainPattern.length] }), onFrame, click = false } = {}) {
    if (sequence) return;
    const track = audio.createGain();
    sequence = track;
    track.connect(output);
    try {
      const [, sounds] = await Promise.all([audio.resume(), bank]);
      if (sequence !== track) return;
      let index = 0;
      let next = audio.currentTime + 0.04;
      let start = next;
      const steps = bars * mainPattern.length;
      if (click) recordStep = () => quantizedQuarterStep(audio.currentTime - start, bpm, bars);
      function schedule() {
        if (next < audio.currentTime - 0.1) {
          start += audio.currentTime - next;
          next = audio.currentTime;
        }
        // 段首才讀排隊的 Pad，避免把下一段提早鎖定。
        while (next <= audio.currentTime + (onFrame && index === 0 ? 0 : 0.08)) {
          const frame = getFrame(index);
          const { pads } = frame;
          if (click && index % 2 === 0) {
            sounds.play(index === 0 ? metronomeKit.downbeat : metronomeKit.beat, next, track, 0.65);
          }
          for (const pad of pads) {
            const { id, level } = getSample(pad);
            sounds.play(id, next, track, level);
          }
          const light = setTimeout(() => {
            lights.delete(light);
            if (onFrame) onFrame(frame);
            else pads.forEach(onPad);
          }, (next - audio.currentTime) * 1000);
          lights.add(light);
          index = (index + 1) % steps;
          next += 30 / bpm;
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
