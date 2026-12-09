import { getDrumWaveforms, playDrumSound, renderSoundBank } from "./drum-audio.js";
import { mainPattern } from "./learn-sequences.js";

export function createSimulatorAudio(initialVolume) {
  const audio = new AudioContext();
  const output = audio.createGain();
  output.gain.value = initialVolume;
  output.connect(audio.destination);
  const bank = renderSoundBank(audio.sampleRate);
  const lights = new Set();
  let sequence;
  let timer;

  async function hit({ sound, rate, level }) {
    const [, sounds] = await Promise.all([audio.resume(), bank]);
    if (audio.state === "running") playDrumSound(audio, sounds, sound, audio.currentTime, output, rate, level);
  }

  function stop() {
    sequence?.disconnect();
    sequence = undefined;
    clearInterval(timer);
    for (const light of lights) clearTimeout(light);
    lights.clear();
  }

  async function play(getSample, onPad, { bpm = 120, getFrame = (step) => ({ pads: mainPattern[step] }), onFrame } = {}) {
    if (sequence) return;
    const track = audio.createGain();
    sequence = track;
    track.connect(output);
    try {
      const [, sounds] = await Promise.all([audio.resume(), bank]);
      if (sequence !== track) return;
      let index = 0;
      let next = audio.currentTime + 0.04;
      function schedule() {
        if (next < audio.currentTime - 0.1) next = audio.currentTime;
        // 段首才讀排隊的 Pad，避免把下一段提早鎖定。
        while (next <= audio.currentTime + (onFrame && index === 0 ? 0 : 0.08)) {
          const frame = getFrame(index);
          const { pads } = frame;
          for (const pad of pads) {
            const { sound, rate, level } = getSample(pad);
            playDrumSound(audio, sounds, sound, next, track, rate, level);
          }
          const light = setTimeout(() => {
            lights.delete(light);
            if (onFrame) onFrame(frame);
            else pads.forEach(onPad);
          }, (next - audio.currentTime) * 1000);
          lights.add(light);
          index = (index + 1) % 8;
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
    waveforms: () => bank.then(getDrumWaveforms),
    setVolume(value) {
      output.gain.setTargetAtTime(value, audio.currentTime, 0.015);
    },
    close() {
      stop();
      void audio.close();
    },
  };
}
