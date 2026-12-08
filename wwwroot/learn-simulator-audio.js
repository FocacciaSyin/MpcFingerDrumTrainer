import { getDrumWaveforms, playDrumSound, renderSoundBank } from "./drum-audio.js";

// 每一格是八分音符；PAD 2 換音色後仍播放在原來的拍點。
const beat = [[1, 3], [3], [2, 3], [3], [1, 3], [3], [2, 3], [3]];

export function createSimulatorAudio(initialVolume) {
  const audio = new AudioContext();
  const output = audio.createGain();
  output.gain.value = initialVolume;
  output.connect(audio.destination);
  const bank = renderSoundBank(audio.sampleRate);
  const lights = new Set();
  let sequence;
  let timer;

  async function hit({ sound, rate }) {
    const [, sounds] = await Promise.all([audio.resume(), bank]);
    if (audio.state === "running") playDrumSound(audio, sounds, sound, audio.currentTime, output, rate);
  }

  function stop() {
    sequence?.disconnect();
    sequence = undefined;
    clearInterval(timer);
    for (const light of lights) clearTimeout(light);
    lights.clear();
  }

  async function play(getSample, onPad) {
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
        if (next < audio.currentTime) next = audio.currentTime + 0.04;
        while (next < audio.currentTime + 0.1) {
          const pads = beat[index];
          for (const pad of pads) {
            const { sound, rate } = getSample(pad);
            playDrumSound(audio, sounds, sound, next, track, rate);
          }
          const light = setTimeout(() => {
            lights.delete(light);
            pads.forEach(onPad);
          }, (next - audio.currentTime) * 1000);
          lights.add(light);
          index = (index + 1) % beat.length;
          next += 0.25;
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
