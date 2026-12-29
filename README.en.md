# MPC Finger Drum Trainer

**[▶ Play now](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)**　·　[繁體中文](README.md)

Turn your phone into a drum machine. Press **PLAY**, count four beats, then tap the lit pads. Got an MPC Sample? Connect it via USB-C to play along, or learn to record and switch sequences on the 3D panel.

https://github.com/user-attachments/assets/1975dbdf-4a9a-4041-8b8a-090e73e55de3

<a href="https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/"><img src="docs/media/screenshots/boom-classic.png" width="32%" alt="Classic"> <img src="docs/media/screenshots/boom-blood.png" width="32%" alt="Blood"> <img src="docs/media/screenshots/boom-vintage.png" width="32%" alt="Vintage"></a>

**Classic · Blood · Vintage** — tap any screenshot to open the trainer.

For English, open **設定** and select **EN**.

**[28 rhythm lessons](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)** · Start with kick and snare, then try four-finger grooves and fills.

**[MPC Sample hands-on guide](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)** · Follow the red outlines from your first button press to arranging a song.

<details>
<summary>Slow down, loop bars and pass lessons</summary>

Stop playback to lower the BPM in **Settings**. Tap ⓘ for tips or use **Range** to loop tricky bars.

Earn a light by scoring at least 90% in every bar of a full round. Three lights pass the lesson, even across nonconsecutive rounds. Partial loops are unscored. Each course saves progress separately.

</details>

<details>
<summary>Connect an Akai MPC Sample over USB-C</summary>

Connect the MPC to your computer with a data cable. Open chapter 00 of the hands-on guide in Chrome or Edge and follow the MIDI setup steps. Back in the trainer, select **Not connected → Connect USB MIDI**, allow access and hit a pad to check that it lights up. In Blood and Vintage, harder hits produce stronger effects. Velocity does not affect scoring.

[USB MIDI troubleshooting (繁中)](docs/guides/mpc-sample-midi.md) · [MIDI Monitor](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/midi-debug) · [Manual index (繁中)](docs/guides/mpc-sample-guide.md)

</details>

<details>
<summary>AFTERTOUCH film and Blood effects</summary>

[36-second HD video](docs/media/videos/aftertouch-link.mp4) · [Making of & storyboard (繁中)](studio-3d/film/black/link/README.md) · [Style keywords](studio-3d/film/black/STYLE.md) · [Live Blood WASM effects](studio-3d/effects/render.blood) · [Vintage texture generator](studio-3d/film/wear/main.blood)

</details>

<details>
<summary>Run locally and develop</summary>

Use Node.js 22.12 or later. Run `npm ci` and `npm run dev`, then open the [local trainer](http://127.0.0.1:5278/).

Run `npx playwright install chromium` once. Run `npm run test:ui` for UI tests or `npm run test:ui -- --ui` to inspect steps. Screenshots and failure traces are in `test-results/`.

[Sound library (繁中)](wwwroot/audio/samples/README.md) · Built with OpenCode and GPT-6.2 Sol.

</details>
