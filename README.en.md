# MPC Finger Drum Trainer

[繁體中文](README.md) ｜ **English**

https://github.com/user-attachments/assets/1975dbdf-4a9a-4041-8b8a-090e73e55de3

**AFTERTOUCH · 36 seconds**　Unmute to hear the kick and snare alternate as you follow the laptop cues on the MPC.

[High-quality MP4](docs/media/videos/aftertouch-link.mp4) · [Making of & storyboard (繁中)](studio-3d/film/black/link/README.md) · [Style keywords](studio-3d/film/black/STYLE.md)

<img src="docs/media/screenshots/boom-classic.png" width="32%" alt="Classic: ivory housing with dark green pads"> <img src="docs/media/screenshots/boom-blood.png" width="32%" alt="Blood: a dark housing edged in flowing red"> <img src="docs/media/screenshots/boom-vintage.png" width="32%" alt="Vintage: aged housing and worn pads">

Tap the drop at the top right of [Boom Bap](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/?course=boom-bap) to switch themes. From left to right: **Classic, Blood, Vintage**.

Play the on-screen pads to practice a beat, or follow the panel diagram to learn the **Akai MPC Sample**. If you have an MPC, connect it over USB-C and play along.

**[Four-week course](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)** · **[Lofi grooves](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/?course=lofi)** · **[Boom Bap](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/?course=boom-bap)** · **[MPC hands-on guide](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)**

Open **設定** (Settings) and select **EN** to switch to English.

## Pick a lesson, press PLAY, and follow the lights

Open **Lessons** to browse all three courses. Your current lesson stays active until you pick another one. Press **PLAY**, wait for the four-beat count-in, then hit the lit pads. When two notes share a column, hit both pads together.

| Course | What to practice | One round |
| --- | --- | --- |
| Four weeks · 12 lessons | Start with kick and snare, then add hi-hat, move the kick and play fills. Count two steps per beat: `1 & 2 & 3 & 4 &`. | Two bars |
| Lofi grooves · 10 lessons | Play four or five tracks with four fingers, from Ghost Jam to Quarter Pocket. Count four steps per beat: `1 e & a 2 e & a …`. | The full two- or four-bar loop. Partial loops are unscored. |
| Boom Bap · 6 lessons | Follow the source link to Janaé E.’s demo. Turn off **Original groove** in Settings to practice with straight timing. | One full loop. Partial loops are unscored. |

<img src="docs/media/screenshots/course-picker.png" width="320" alt="Lesson tabs with week 3 expanded to show titles and tempos"> <img src="docs/media/screenshots/lofi-ghost-jam.png" width="320" alt="Ghost Jam with five tracks, 16 pads and playback controls on one screen">

- **ⓘ beside the title** shows lesson tips and default Lofi fingering. Use **Range** to repeat tricky bars.
- **! beside the lights** shows your progress and the rules. Score at least 90% in every bar of a round to earn a light. Three lights pass the lesson, even across nonconsecutive rounds. Each course saves progress separately.
- **Settings** lets you change BPM while stopped, toggle the click and demo drums, preview sounds and assign pads. Check the box to pass manually. Unchecking it clears the lesson’s lights.

## The drop button in Boom Bap

On the [Boom Bap practice page](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/?course=boom-bap), tap the drop beside the video link to cycle through **Classic → Blood → Vintage → Classic**. You can switch during playback. Reloading restores Classic.

Both themes borrow their lighting from *AFTERTOUCH*. Try a kick for a wave along the bottom, a snare for droplets at the sides, or a hi-hat for a silver glint. Harder hits on a connected MPC produce stronger effects. Screen taps use a fixed velocity. Velocity does not affect scoring.

[Live Blood WASM effects](studio-3d/effects/render.blood) · [Vintage texture generator](studio-3d/film/wear/main.blood)

## Follow the highlighted controls

Open the hands-on guide and start with **chapter 01** to play the demo and try the pads. Then learn to change sounds, switch sequences, and record a beat. In the chapter 04 screenshot, the panel shows two hits recorded after pressing **PLAY** and playing the web pads.

<img src="docs/media/screenshots/mpc-learn.png" width="360" alt="Chapter 04 on a phone: PLAY and Pads 1 and 2 are highlighted, and the display shows two recorded hits">

## Play along on your MPC

1. Connect your MPC to your computer with a USB-C data cable and open the trainer in Chrome or Edge.
2. In the guide, open **chapter 00**. Hold **SHIFT** and tap **PAD 8**, then follow the setup steps.
3. Back in the trainer, select **Not connected** at the top, choose **Connect USB MIDI**, and allow access. Hit a hardware pad and check that its matching web pad lights up. Select **Open MIDI Monitor** to see incoming messages.

<img src="docs/media/screenshots/mpc-midi-setup.png" width="360" alt="Chapter 00 highlights SHIFT and Pad 8 and shows the MIDI Port and two output settings">

[USB MIDI troubleshooting (Traditional Chinese)](docs/guides/mpc-sample-midi.md) · [MIDI Monitor](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/midi-debug) · [Manual index (Traditional Chinese)](docs/guides/mpc-sample-guide.md)

<details>
<summary>Run locally and develop</summary>

Use Node.js 22.12 or later. Run `npm ci` and `npm run dev`, then open the [local trainer](http://127.0.0.1:5278/).

**Repeat UI checks (Playwright):** After installing project dependencies, run `npx playwright install chromium` once. `npm run test:ui` starts and stops a local test site and checks pad feedback and sequence editing at 412 × 680. Use `npm run test:ui -- --ui` to inspect steps and rerun cases, or run just `npm run test:ui -- practice` or `npm run test:ui -- sequence`. Screenshots and failure traces are saved in `test-results/`.

[Sound library: add, replace or assign samples (Traditional Chinese)](wwwroot/audio/samples/README.md)

</details>

Built with OpenCode and GPT-6.2 Sol.
