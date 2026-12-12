# MPC Finger Drum Trainer

[繁體中文](README.md) ｜ **English**

Play the on-screen pads to practice a beat, or follow the panel diagram to learn the **Akai MPC Sample**. If you have an MPC, connect it over USB-C and play along.

**[Start practicing](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)** · **[Open the MPC hands-on guide](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)**

Select **EN** at the top of the site to switch the interface to English.

## Pick a lesson, press PLAY, and follow the lights

Pick one of 12 lessons across four weeks. Press **PLAY**, wait for the four-beat count-in, then hit the lit pads. Score at least 90% in both bars of a round to earn a light. Three lights pass the lesson, even in nonconsecutive rounds. Checking the box also passes the lesson. Unchecking it clears all its lights.

Count “1 & 2 & 3 & 4 &.” Each `&` falls halfway through the preceding beat. In lesson 5, play every count on the hi-hat with your right hand. Play kick on 1 and 3 and snare on 2 and 4 with your left. In lessons 11 and 12, play the fill only in bar 4: replace the last hi-hat with a snare.

![Practice page with a 4×4 pad grid, lesson selector, and hit feedback](docs/media/screenshots/mpc-trainer.png)

On your phone, open **Full-screen practice**. The score stays near the top and shows eight counts per bar: count, right hand, left hand. A **yellow outline** marks a note added in the fill bar, and a **strike-through** marks one dropped from it. The four-beat count-in uses bar 1. In lessons 11 and 12, bar 3 announces the fill and bar 4 marks its changes. The challenge lights and last-round summary sit just above the score.

The sound row toggles the click and demo drums and opens the **Sound atlas**. Opening the atlas stops practice first, and closing it returns to the same button. Previews share the same audio output and never count toward scoring.

The summary row reports whether the last round passed. **Guide** shows the lesson tip, how to read the score, and the complete two-bar feedback. **Settings** holds the volume, and tempo can change once playback stops.

<img src="docs/media/screenshots/mpc-two-measures.png" width="360" alt="Full-screen practice on a phone: the two-hand score above lit web pads">

## Follow the highlighted controls

Open the hands-on guide and start with **chapter 01** to play the demo and try the pads. Then learn to change sounds, switch sequences, and record a beat. In the chapter 04 screenshot, the panel shows two hits recorded after pressing **PLAY** and playing the web pads.

<img src="docs/media/screenshots/mpc-learn.png" width="360" alt="Chapter 04 on a phone: PLAY and Pads 1 and 2 are highlighted, and the display shows two recorded hits">

## Play along on your MPC

1. Connect your MPC to your computer with a USB-C data cable and open the trainer in Chrome or Edge.
2. In the guide, open **chapter 00**. Hold **SHIFT** and tap **PAD 8**, then follow the setup steps.
3. Back in the trainer, expand **Connect your MPC with MIDI**, select **Connect USB MIDI**, and allow access. Hit a hardware pad and check that its matching web pad lights up. Select **Open MIDI Monitor** to see incoming messages.

<img src="docs/media/screenshots/mpc-midi-setup.png" width="360" alt="Chapter 00 highlights SHIFT and Pad 8 and shows the MIDI Port and two output settings">

[34-second tour](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/video) · [USB MIDI troubleshooting (Traditional Chinese)](docs/guides/mpc-sample-midi.md) · [MIDI Monitor](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/midi-debug) · [Manual index (Traditional Chinese)](docs/guides/mpc-sample-guide.md)

<details>
<summary>Run locally and develop</summary>

Use Node.js 22.12 or later. Run `npm ci` and `npm run dev`, then open the [local trainer](http://127.0.0.1:5278/).

**Repeat UI checks (Playwright):** After installing project dependencies, run `npx playwright install chromium` once. `npm run test:ui` starts and stops a local test site and checks pad feedback and sequence editing at 412 × 680. Use `npm run test:ui -- --ui` to inspect steps and rerun cases, or run just `npm run test:ui -- practice` or `npm run test:ui -- sequence`. Screenshots and failure traces are saved in `test-results/`.

[Sound library: add, replace or assign samples (Traditional Chinese)](wwwroot/audio/samples/README.md)

</details>

Built with OpenCode and GPT-6.2 Sol.
