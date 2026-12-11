// 以課程 ID 對照繁中課綱；steps 依照原課綱順序，未指定 press 應保留原廠印字。
export const lessonsEn = {
  "midi-setup": {
    title: "USB MIDI setup",
    goal: "Connect with a USB-C data cable.",
    steps: [{
      press: "Hold SHIFT + press PAD 8. ENCODER: turn to find → press → turn to change → press to save.",
      expect: "Select “Connect USB MIDI,” then hit a pad. A Note On entry confirms it works.",
      detail: "Can't connect? Check that the USB-C cable carries data, open the page on the device connected to the MPC, and allow MIDI access.",
    }],
    check: "Hit a pad, then press PLAY and STOP. Check the monitor for the pad hit, Start, and Stop messages.",
  },
  "tutorial-01": {
    title: "Play the demo and try individual pads",
    goal: "Start and stop the demo, then trigger a sound and view its waveform.",
    steps: [
      {
        press: "On your MPC, press POWER on the rear panel",
        expect: "The display lights up. With the factory settings, the demo loads automatically. If you're using the on-screen panel, just select Next step.",
        detail: "If your own project opens, keep it with Save Project first. Then hold SHIFT and press PAD 16, and choose Load Project → Demos.",
      },
      {
        press: "Slowly turn up MAIN VOLUME",
        expect: "When you play the demo, you can hear it through the built-in speaker, connected headphones or external speakers.",
        detail: "Start with the volume low. This knob controls the overall output level.",
      },
      { press: "Press PLAY once", expect: "You hear the demo beat. Each pad lights as its sound is triggered." },
      { press: "Press STOP once", expect: "The sequence stops playing.", detail: "If any sound continues, quickly press STOP twice to silence all sounds at once." },
      { press: "Press SAMPLE once", expect: "Sample Mode opens. The pads now trigger individual sounds." },
      { press: "Strike a few different pads", expect: "Each hit triggers that pad's sound, and the screen shows its waveform." },
    ],
    check: "Start and stop the demo. With playback stopped, strike two different pads and notice how the sound and waveform change.",
  },
  "tutorial-02": {
    title: "Change the sound on one pad",
    goal: "Use the demo from section 01. Stop playback and stay in Sample Mode.",
    steps: [
      { press: "Strike PAD 2 once", expect: "Hear the original sound on PAD 2. Remember it so you can compare it later." },
      { press: "Press SAMPLE SELECT once", expect: "The Sample Browser opens. Internal at the top means you're browsing internal storage. It matches the middle button, B2.", detail: "Inside a folder, B1 shows Back and B3 shows Preview. On your MPC, B2 switches to External when a microSD card is inserted. The web panel has a demo card you can try." },
      { press: "Turn the ENCODER or press − / + to find Snares", expect: "Highlighting Snares only moves the selection. In the next step, press the ENCODER to open the folder.", detail: "If you're on the demo microSD card, press B2 to switch back to internal storage." },
      { press: "Press the ENCODER to open Snares", expect: "Push the knob down like a button. On the web panel, click it once to see the list of snare sounds." },
      {
        press: "Turn the ENCODER or press − / + to preview sounds",
        expect: "The highlight moves between sounds. With Preview on, the highlighted sound plays.",
        detail: "Don't hear anything? Press B3 to turn Preview on, then highlight another sound. Press B1 to go back to the folder list.",
      },
      { press: "Press the ENCODER to load the sound", expect: "The highlighted sound loads onto PAD 2. Turning browses; pressing loads." },
      { press: "Press SAMPLE SELECT again", expect: "The browser closes and you return to Sample Mode." },
      { press: "Strike PAD 2 again", expect: "You hear the new snare, and the screen shows its waveform." },
      { press: "Press PLAY to hear the original beat", expect: "The rhythm stays the same, but the PAD 2 hits use the new sound. Press STOP when you're done listening." },
    ],
    check: "Strike PAD 2 to hear the new sound. Play the sequence again and confirm that the sound changed while the rhythm stayed the same.",
  },
  "tutorial-03": {
    title: "Play, switch and vary sequences",
    goal: "In SAMPLE, a pad is a sound; in SEQ, it is a whole pattern. Queue the next sequence, then change a hit and listen.",
    steps: [
      { press: "Press SEQ", expect: "The screen shows the current sequence. Pads now select sequences." },
      { press: "Strike PAD 1 to select the main beat", expect: "With playback stopped, PAD 1 blinks to show it is ready to play." },
      { press: "Press PLAY and listen to the loop", expect: "PAD 1 stays lit and the beat position moves on the screen." },
      { press: "While playing, strike PAD 2 and wait for the fill", expect: "PAD 2 blinks while queued. It stays lit and the screen switches only at the end of the sequence. Listen for the double snare at the end.", detail: "If you just reopened the page, press PLAY before queuing PAD 2. The web uses demo sounds; on hardware, try two sequences in the factory demo." },
      { press: "While the fill plays, strike PAD 1 to queue the main beat", expect: "The fill finishes before the main beat returns on beat 1. You don't need to press STOP.", detail: "If you just reopened the page, play the fill on PAD 2 before queuing PAD 1." },
      { press: "Change one grid cell and play the variation", expect: "Compare the fill, push and break. Choose a variation, toggle a hit and play the corresponding pad.", detail: "On hardware, follow the guide to record one bar, copy it, edit one beat and queue it from the main beat." },
    ],
    check: "Point out the beat you changed and identify which pad is queued and which is playing.",
  },
  "tutorial-04": {
    title: "Record a beat of your own",
    goal: "Record one bar of pad hits, then take your hands off and listen. This records when you hit each pad; SAMPLE RECORD captures audio instead.",
    steps: [
      { press: "In SEQ mode, strike PAD 9", expect: "The display switches to SEQ 09. The sequence is empty.", detail: "On hardware, the factory demo also uses dimly lit PAD 9 as an empty slot. The web is set to 80 BPM, one bar and quarter-note quantization. On hardware, set one bar with K1, hold B1 and turn the ENCODER to set tempo, select Q 1/4 with K2, then turn quantization on with B3." },
      { press: "Press SEQ RECORD, but wait before pressing PLAY", expect: "The display shows that recording is armed. You can audition pads without recording any hits yet." },
      { press: "Press PLAY and hit PAD 1 and PAD 2 with the click", expect: "Try PAD 1 on beat 1 and PAD 2 on beat 3. Each hit snaps to the nearest beat. When the bar loops, you can overdub more hits.", detail: "Wait for the first click, then try a hit. Check the recorded hit count and listen for it on the next pass." },
      { press: "Press STOP", expect: "Recording and playback stop. The display still shows how many hits you recorded." },
      { press: "Press PLAY and take your hands off for one loop", expect: "The hits you recorded play back without you touching the pads.", detail: "Try this on hardware: stop, select the recorded sequence, hold SHIFT + ERASE (COPY), hit an empty destination pad, then release both buttons. Remove or fix one hit in Step Edit and compare the two sequences." },
    ],
    check: "Replay your beat without touching the pads, and identify at least one pad and the beat it plays on.",
  },
  i01: {
    title: "Try new sounds on the same pads",
    goal: "Warm up with the demo beat, then use PAD BANK to try another set of sounds.",
    steps: [
      { expect: "The built-in demo project starts playing." },
      { expect: "Playback stops and the display returns to beat 1." },
      { expect: "Sample Mode opens. Strike a pad to hear its sound." },
      { expect: "The bank advances from A through H. The same pad plays a different set of sounds." },
    ],
    check: "Hit a pad, press PAD BANK, then hit the same pad again. Listen for what changed.",
  },
  i02: {
    title: "Change kits and save",
    goal: "Change the kit, save a copy of the project and find it again after restarting.",
    steps: [
      { expect: "The Project menu opens with Load Project, Save Project and New Project." },
      { expect: "Choose a kit. B3 Load Kit changes only the kit; pressing the ENCODER also loads the four preset sequences." },
      { press: "Strike a few pads", expect: "The pads now play sounds from the new kit." },
      { expect: "Turn the ENCODER to enter a name, then press B3 Do It! to save the copy." },
      { press: "Power off, then on again", expect: "The project resumes where you left it. You can also find the saved copy by name in Project → User." },
    ],
    check: "After restarting, find and load the project you saved.",
  },
  i03: {
    title: "Record and make a variation",
    goal: "Record a four-bar pattern and make A and B versions.",
    steps: [
      { expect: "Sequence Mode opens. The screen shows the sequence name, tempo and bar count." },
      { press: "Turn K1 to 4 Bars and set BPM with B1", expect: "The screen shows 4 Bars and your chosen tempo." },
      { expect: "The 1234 icon turns red, indicating a one-bar count-in before recording." },
      { expect: "Recording starts after four counts. The MPC records your pad hits and switches to overdub at the end." },
      { press: "Select A → SHIFT + ERASE (COPY) → press the destination pad", expect: "B now contains the same pattern as A." },
      { press: "Change one hit in B, such as adding a snare on the “and” of 4", expect: "Switch between A and B to hear the difference." },
    ],
    check: "Play A and B back to back and identify the hit you changed.",
  },
  i04: {
    title: "Sample and trim",
    goal: "Record a clap, trim the silence at the start and assign it to a pad.",
    steps: [
      { press: "SAMPLE RECORD → select Mic with K1", expect: "Speak into the built-in microphone and watch the input level move." },
      { press: "Clap once → STOP", expect: "The recording has some silence at each end and is assigned to a pad." },
      { expect: "The silence before the start and after the end is removed." },
      { press: "Strike that pad", expect: "The sound starts immediately and ends without extra silence." },
    ],
    check: "The clap plays as soon as you hit the pad, with no extra silence at the end.",
  },
  i05: {
    title: "Chop and rearrange a melody",
    goal: "Use the same two-bar melody throughout this project. First, chop it into four slices and record the melody-only sequence A.",
    steps: [
      { press: "In SAMPLE, select an empty pad → SAMPLE SELECT → B2 for External", expect: "Find a melody already trimmed to two bars on microSD. Highlight it and press the ENCODER to load it. Close the browser and hit the pad to hear the original melody.", detail: "Use a clear 4/4 phrase with a known tempo. Leave five empty sample pads for the original and the slices, and keep your drum pads. If the file is already on internal storage, stay on Internal." },
      { press: "Select the melody pad → CHOP → set K3 to Regions 4", expect: "Audition the four slices on PAD 1–4. Try 1–2–3–4 and then 1–3–2–4. Listen for the two slices that swapped places.", detail: "The sample is divided evenly between Start and End. If an edge cuts through a note, adjust it with K1 or K2. Editing switches Chop Type to Manual; audition the slices before extracting." },
      { press: "Select a slice, hold SHIFT and press B1 (Extract)", expect: "Extract each slice once and note its new pad. Press CHOP again to exit, then play the slices on their new pads." },
      { press: "Select an empty two-bar sequence in SEQ, then press SEQ RECORD → PLAY", expect: "Record the new pads in order 1–3–2–4, one on beats 1 and 3 of each bar. Press STOP, then PLAY to hear sequence A.", detail: "Use K1 for 2 Bars. Hold B1 and turn the ENCODER to match the source BPM. To snap hits to beats, choose Q 1/4 with K2 and check that B3 record quantization is on." },
    ],
    check: "Replay A without touching the pads. You should hear slices 2 and 3 swap positions, with no drums yet.",
  },
  overdub: {
    title: "Layer drums over the melody",
    goal: "Keep the melody-only A sequence, copy it to B, and add drums one pass at a time.",
    steps: [
      { press: "Stop and select A. Hold SHIFT + ERASE (COPY), hit an empty sequence pad, then release both buttons", expect: "Releasing both buttons completes the copy. Play A and B to confirm they have the same melody, then stop and select B." },
      { press: "Press SEQ RECORD → PLAY and add kick on the first pass", expect: "The melody continues and the kick hits are recorded. When the loop starts again, listen for your kick from the previous pass." },
      { press: "Add snare on the next pass, then hi-hat on another pass if you like", expect: "The melody and earlier drums stay in the loop. When you are done, press SEQ RECORD again to stop recording while playback continues." },
    ],
    check: "A plays only the melody. B plays the same melody with drums. Keep both for the arrangement.",
  },
  i06: {
    title: "Arrange your sequences into a song",
    goal: "Use A for the intro and ending, B for the main section, and a short break in C to lead back into A.",
    steps: [
      { press: "Copy B to C, select C, then press SHIFT + SEQ to open Step Edit", expect: "Remove only the drums on the last beat. Keep the melody. If the last beat already has no drums, remove the last drum hit instead.", detail: "Turn the ENCODER to find the beat, use −/+ to select the drum hit, then press B3 to erase just that hit." },
      { expect: "Song Mode opens with a list of sequences you can arrange." },
      { press: "Select each sequence by pad and press B3 to insert: A → B → B → C → A", expect: "Press PLAY to hear the sections play in list order from the beginning.", detail: "If an entry is in the wrong place, select it with the ENCODER and remove it with B2. Highlight the preceding entry at the correct location, select the sequence by pad, and insert it with B3." },
      { press: "Stop, press B1 → B2 (Audio Mixdown), name the file, then press B3 Do It!", expect: "Listen to the exported audio. Hear where the drums enter, where they drop out, and how the melody returns on its own.", detail: "Turn the ENCODER to choose a character and press it to confirm and move forward. You can also move with −/+. Press B3 to start the export." },
    ],
    check: "Listen from start to finish and point out the melody intro, drum entrance, break in C, and return to A.",
  },
};

export const blocksEn = {
  device: {
    title: "Hardware basics",
    levels: [
      "Start and stop playback, then strike pads to hear each sound.",
      "Explain what SAMPLE and SEQ modes do.",
      "Change banks and kits, save a project copy and find it after restarting.",
    ],
  },
  fingers: {
    title: "Finger drumming",
    levels: [
      "Play one hit per beat with one hand, staying with the metronome.",
      "Combine both hands: hi-hat in one, kick and snare in the other.",
      "Practice offbeats, accents and beat 1 after a fill.",
    ],
  },
  record: {
    title: "Record and edit",
    levels: [
      "Record four bars, stop and play them back.",
      "Overdub, undo and compare the timing before and after quantization.",
      "Make A and B versions by copying the pattern and changing just one hit.",
    ],
  },
  sample: {
    title: "Sample and trim",
    levels: [
      "Record a clap and trigger it from a pad.",
      "Trim the start and end to remove extra silence.",
      "Trim a sample into a seamless loop.",
    ],
  },
  chop: {
    title: "Chop and rearrange",
    levels: [
      "Chop a melody into four slices and audition each one.",
      "Adjust the cut points so each slice ends cleanly.",
      "Reorder the slices into a new melody and record it as a sequence.",
    ],
  },
  arrange: {
    title: "Arrange and export",
    levels: [
      "Switch playback between sequences A and B.",
      "Set repeat counts and arrange an intro, main section and ending.",
      "Export the track and listen back to check the order and length.",
    ],
  },
};
