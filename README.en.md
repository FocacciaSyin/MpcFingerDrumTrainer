# MPC Finger Drum Trainer

[繁體中文](README.md) ｜ **English**

Follow the cues on the practice page and learn your way around the **Akai MPC Sample**. Connect your MPC to your computer over USB-C, or play directly on the web pads.

**[Start practicing](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/)** · **[Open the MPC hands-on guide](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn)**

Select **EN** at the top of the site to switch the interface to English.

**[Watch the 34-second tour](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/video)**: open the trainer, connect your MPC over USB-C for your first beat, then see recording and how slices become a song. The video page has Traditional Chinese and English versions; it defaults to Traditional Chinese.

## Play along

Work through 12 lessons over four weeks. Choose a lesson, press **PLAY**, and wait for the four-beat count-in. The page shows two bars at a time and scores each pad separately, even when two pads land on the same beat. Earn five lights to pass a lesson.

On a phone, use full-screen practice. Open **Settings** next to **PLAY / STOP** to toggle the metronome and demo drums, or adjust the tempo with playback stopped.

![Practice page with a 4×4 pad grid, lesson selector, and hit feedback](docs/media/screenshots/mpc-trainer.png)

![Two-bar feedback in full-screen practice, with eight subdivisions per bar and the fill marked in the second bar](docs/media/screenshots/mpc-two-measures.png)

## New to the MPC Sample?

Start with section 01 of the [hands-on guide](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/learn). Use the panel diagram to play the demo, preview and replace a pad sound, queue a sequence, and record one bar to play back. The self-practice lessons take you from chopping a melody into four slices to layering drums and arranging a song on the MPC. The site remembers your progress.

![MPC hands-on guide showing SHIFT and PAD 16 with instructions for opening the Project menu](docs/media/screenshots/mpc-learn.png)

## Connect your MPC

1. Connect the MPC Sample to your computer with a USB-C data cable. Open the trainer in Chrome or Edge on that computer.
2. Expand **Connect your MPC with MIDI**, select **Connect USB MIDI**, and allow access. Strike a physical pad to check that its matching pad lights up **on the web page**. Follow the cues on that page as you play.
3. If your kit uses a different layout, open **Match your hardware pads** to adjust the mapping. To control practice with the MPC's `PLAY` and `STOP` buttons, see [USB MIDI setup (Traditional Chinese)](docs/guides/mpc-sample-midi.md).

[Akai manual index and lesson references (Traditional Chinese)](docs/guides/mpc-sample-guide.md) · [MIDI Monitor](https://mpc-finger-drum-trainer.bonjour-playground.workers.dev/midi-debug)

<details>
<summary>Run locally and develop</summary>

Use Node.js 22.12 or later. Run `npm ci` and `npm run dev`, then open the [local trainer](http://127.0.0.1:5278/).

[Sound library: add, replace or assign samples (Traditional Chinese)](wwwroot/audio/samples/README.md)

</details>

Built with OpenCode and GPT-6.2 Sol.
