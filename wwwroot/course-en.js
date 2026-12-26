// 以課程 ID 對照繁中課綱；steps 依照原課綱順序，未指定 press 應保留原廠印字。
import { openProjectMenu, copySequence } from "./panel-steps.js";

export const lessonsEn = {
  "midi-setup": {
    title: "USB MIDI setup",
    goal: "Connect to your computer with a USB-C data cable. Follow the diagram on your MPC.",
    expect: "Select “Connect USB MIDI,” then hit a pad. A Note On entry confirms it works.",
    detail: "Can't connect? Check that the USB-C cable carries data, open the page on the device connected to the MPC, and allow MIDI access.",
    check: "Hit a pad, then press PLAY and STOP. Check MIDI Monitor for the pad hit, Start, and Stop messages.",
  },
  "tutorial-01": {
    title: "Play the demo and try individual pads",
    goal: "Start and stop the demo, then trigger a sound and view its waveform.",
    steps: [
      {
        press: "On your MPC, press POWER on the rear panel",
        expect: "The display lights up. With the factory settings, the demo loads automatically. If you're using the on-screen panel, just select Next step.",
        detail: `If your own project opens, keep it with Save Project first. ${openProjectMenu.pressEn}, then choose Load Project → Demos.`,
      },
      {
        press: "Slowly turn up MAIN VOLUME",
        expect: "When you play the demo, you can hear it through the built-in speaker, connected headphones or external speakers.",
        detail: "Start with the volume low. This knob controls the overall output level.",
      },
      { press: "Press PLAY and listen for one loop", expect: "You hear the demo beat. Each pad lights as its sound is triggered." },
      { press: "Press STOP once", expect: "The sequence stops playing.", detail: "If any sound continues, quickly press STOP twice to silence all sounds at once." },
      { press: "Press SAMPLE once", expect: "Sample Mode opens. The pads now trigger individual sounds." },
      { press: "Strike a few different pads", expect: "Each hit triggers that pad's sound, and the screen shows its waveform." },
    ],
    check: "Start and stop the demo. With playback stopped, strike two different pads and notice how the sound and waveform change.",
  },
  "tutorial-02": {
    title: "Change the sound on one pad",
    goal: "Use the chapter 01 demo. Press STOP and stay in SAMPLE mode to replace the snare on PAD 2.",
    steps: [
      { press: "Strike PAD 2 once", expect: "Hear the original sound on PAD 2. Remember it so you can compare it later." },
      { press: "Press SAMPLE SELECT once", expect: "The Sample Browser opens. Internal at the top means you're browsing internal storage. It matches the middle button, B2.", detail: "Inside a folder, B1 shows Back and B3 shows Preview. On your MPC, B2 switches to External when a microSD card is inserted. The web panel has a demo card you can try." },
      { press: "Turn the ENCODER or press − / + to find Snares", expect: "Highlighting Snares only moves the selection. In the next step, press the ENCODER to open the folder.", detail: "If you're on the demo microSD card, press B2 to switch back to internal storage." },
      { press: "Press the ENCODER to open Snares", expect: "Push the knob down on your MPC or tap it on the web panel. The snare list opens." },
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
    goal: "Press SEQ to select sequences instead of individual sounds. Queue the next sequence, then change a hit and listen.",
    check: "Point out the beat you changed and identify which pad is queued and which is playing.",
  },
  "tutorial-04": {
    title: "Record a beat of your own",
    goal: "Record one bar and listen back. SEQ RECORD captures which pads you hit and when. SAMPLE RECORD captures audio.",
    steps: [
      { press: "In SEQ mode, strike PAD 9", expect: "The display switches to sequence 9. The sequence is empty.", detail: "On hardware, the factory demo also uses dimly lit PAD 9 as an empty slot. The web is set to 80 BPM, one bar and quarter-note quantization. On hardware, set one bar with K1, hold B1 and turn the ENCODER to set tempo, select Q 1/4 with K2, then turn quantization on with B3." },
      { press: "Press SEQ RECORD to arm", expect: "You can try the pads now. Recording starts only when you press PLAY." },
      { press: "Press PLAY. Tap PAD 1 & 2.", expect: "Try PAD 1 on beat 1 and PAD 2 on beat 3. Each hit snaps to the nearest beat. When the bar loops, you can overdub more hits.", detail: "Wait for the first click, then try a hit. Check the recorded hit count and listen for it on the next pass." },
      { press: "Press STOP", expect: "Recording and playback stop. The web status line keeps the recorded hit count." },
      { press: "Press only PLAY to replay", expect: "Leave SEQ RECORD off. Listen for the beats where your hits land.", detail: `Try this on hardware: stop and select the recorded sequence. ${copySequence.pressEn}. Remove or fix one hit in Step Edit and compare the two sequences.` },
    ],
    check: "Replay your beat without touching the pads, and identify at least one pad and the beat it plays on.",
  },
  "tutorial-05": {
    title: "Save your work and start a new project",
    goal: "Keep your beat before starting a blank project for sampling.",
    steps: [
      { expect: "Open the Project menu and find the save option." },
      { press: "Turn the ENCODER to Save Project", expect: "The web demo only highlights the option. Save your work on your MPC.", detail: "Press the ENCODER. Name the project with the ENCODER and −/+. Press B3 (Do It!) to save, then SHIFT + PAD 16 again." },
      { press: "Turn to New Project and press the ENCODER", expect: "Stop at Clear everything? Keep your work for now." },
      { press: "Press B1 (No) to cancel", expect: "Return to the Project menu. On your MPC, B3 discards changes." },
    ],
    check: "Start a blank project while keeping your original beat.",
  },
  "tutorial-06": {
    title: "Record a sound with the built-in mic",
    goal: "Record a clap onto an empty pad for the next chapter.",
    steps: [
      { press: "Press SAMPLE RECORD", expect: "The web demo shows the recording screen only. Use your MPC to capture audio." },
      { press: "Turn K1 to set Source to Mic", expect: "If Mic is already selected, drag K1 down to confirm." },
      { press: "Tap an empty pad, then clap once", expect: "The pad starts recording. Leave a little silence around the clap." },
      { press: "Tap the same pad again to stop", expect: "You return to the Sample Record page. Remember which pad you used." },
    ],
    check: "Start and stop recording with the same pad.",
  },
  "tutorial-07": {
    title: "Edit and pitch your clap",
    goal: "Keep the attack and tail of the clap, then change its pitch.",
    steps: [
      { press: "Press SAMPLE, then tap a pad", expect: "The web panel uses demo sounds. On your MPC, tap the pad you recorded." },
      { press: "Turn K1 for Start and K2 for End", expect: "Drag K1 up and K2 down to move the white lines inward.", detail: "On your MPC, follow the arrow until the knob takes control." },
      { press: "Tap the pad to check the entire clap", expect: "Playback stays between Start and End. Keep the original audio for now.", detail: "SHIFT + PAD 13 (TRIM SAMPLE) permanently discards audio outside the range. Back up the original first." },
      { press: "Press LOOP and tap the pad", expect: "Tap the same pad to stop, then press LOOP to turn it off.", detail: "Explore parameter pages with B1, B2 and B3 and adjust K1–K3." },
      { press: "SHIFT + PAD 9 → turn ENCODER to Pad Tune, then press it", expect: "Pad Tune turns blue. Stay in the FADER menu." },
      { press: "Tap the same pad, move the fader, then tap it again", expect: "Push up to raise the pitch or down to lower it." },
    ],
    check: "Remove the initial silence from playback and change the pitch with the fader.",
  },
  "tutorial-08": {
    title: "Add effects to a beat",
    goal: "Record a beat as in chapter 04 before comparing three effects modes.",
    steps: [
      { press: "Choose a recorded sequence and press PAD FX", expect: "If your project is empty, record a beat as in chapter 04. Each pad triggers a different effect." },
      { press: "Press PLAY, then drag up and down on PAD 4", expect: "Listen to Phaser, release the pad and turn K1, K2 and K3.", detail: "The web panel plays a demo beat. On the MPC, vary finger pressure to control the effect." },
      { press: "Press KNOB FX, then SEQ and PLAY", expect: "The knobs control one effect while the pads switch sequences." },
      { press: "Turn K1–K3 as you switch sequences", expect: "Try one knob at a time to hear what changes." },
      { press: "Hold SHIFT and press KNOB FX", expect: "Turn the ENCODER to highlight BP Filter without pressing it.", detail: "On the MPC, press the ENCODER to load the effect. Lit pads are affected. B2 applies it to all pads." },
      { press: "SHIFT + PAD FX, then PLAY", expect: "Turn K1 up to Loop, tap PAD 2 and turn K3 to adjust Mix." },
      { press: "Tap PAD 1 to return to Empty", expect: "Listen to the clean beat. If stopped, reopen Flex Beat, press PLAY and tap PAD 2." },
    ],
    check: "Compare Pad FX, Knob FX and Flex Beat and clear the Flex Beat effect.",
  },
  i01: {
    title: "Try new sounds on the same pads",
    goal: "Play the demo on your MPC. Stop, switch banks with PAD BANK and compare the same pad.",
    steps: [
      { expect: "The built-in demo project starts playing." },
      { expect: "Stop playback. If already stopped, press PLAY first." },
      { expect: "Sample Mode opens. Strike a pad to hear its sound." },
      { press: "PAD 1 → PAD BANK → PAD 1", expect: "Watch the bank light by MAIN VOLUME. Compare the sounds and waveforms." },
    ],
    check: "Hit a pad, press PAD BANK, then hit the same pad again. Listen for what changed.",
  },
  i02: {
    title: "Change kits and save",
    goal: "Change kits on your MPC and save a project copy. Restart and find it under User.",
    steps: [
      { expect: "Open Project and leave Load Project highlighted. Turn the ENCODER to return to it if needed." },
      { expect: "Choose a kit. B3 Load Kit changes only the kit; pressing the ENCODER also loads the four preset sequences." },
      { press: "Strike a few pads", expect: "The pads now play sounds from the new kit." },
      { expect: "Choose Save Project, turn the ENCODER to enter a name, then press B3 Do It! to save the copy." },
      { press: "Power off, then on again", expect: "The project resumes where you left it. Find the saved copy under Project → Load Project → User." },
    ],
    check: "After restarting, find and load the project you saved.",
  },
  i03: {
    title: "Record and make a variation",
    goal: "Record four bars on your MPC. Copy A to B, change one hit in B and compare the two.",
    steps: [
      { press: "Press SEQ, then tap empty PAD 9", expect: "The demo uses Seq A09. On your MPC, choose an unused pad." },
      { press: "K1 → 4 Bars. Hold B1 and turn ENCODER", expect: "Release B1 and check the new BPM and bar count." },
      { expect: "The 1234 icon turns red, indicating a one-bar count-in before recording." },
      { expect: "SEQ RECORD arms recording. Press PLAY, count four beats, then play. Overdubbing starts after four bars." },
      { expect: "Copy A09 to A10." },
      { press: "PAD 10 → SEQ RECORD → PLAY. Count 4, add one hit → STOP. PAD 9 → PLAY → PAD 10", expect: "Listen to both. Only A10 has the extra hit." },
    ],
    check: "Play A and B back to back and identify the hit you changed.",
  },
  i04: {
    title: "Sample and trim",
    goal: "Record a clap on your MPC. Trim both ends, then hit the pad to check that the clap starts immediately.",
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
    goal: "Chop a two-bar melody into four slices on your MPC. Reorder them and record sequence A. Keep it for the next two chapters.",
    steps: [
      { press: "In SAMPLE, select an empty pad → SAMPLE SELECT → B2 for External", expect: "Find a melody already trimmed to two bars on microSD. Highlight it and press the ENCODER to load it. Close the browser and hit the pad to hear the original melody.", detail: "Use a clear 4/4 phrase with a known tempo. Leave five empty sample pads for the original and the slices, and keep your drum pads. If the file is already on internal storage, stay on Internal." },
      { press: "Select the melody pad → CHOP → set K3 to Regions 4", expect: "Audition the four slices on PAD 1–4. Try 1–2–3–4 and then 1–3–2–4. Listen for the two slices that swapped places.", detail: "The sample is divided evenly between Start and End. If an edge cuts through a note, adjust it with K1 or K2. Editing switches Chop Type to Manual; audition the slices before extracting." },
      { press: "Select a slice, hold SHIFT and press B1 (Extract)", expect: "Extract each slice once and note its new pad. Press CHOP again to exit, then play the slices on their new pads." },
      { press: "Select an empty two-bar sequence in SEQ, then press SEQ RECORD → PLAY", expect: "Record the new pads in order 1–3–2–4, one on beats 1 and 3 of each bar. Press STOP, then PLAY to hear sequence A.", detail: "Use K1 for 2 Bars. Hold B1 and turn the ENCODER to match the source BPM. To snap hits to beats, choose Q 1/4 with K2 and check that B3 record quantization is on." },
    ],
    check: "Replay A without touching the pads. You should hear slices 2 and 3 swap positions, with no drums yet.",
  },
  "mpc-controls": {
    title: "Basics: Find your way around",
    goal: "Follow the outlines on your MPC. No computer or recording needed.",
    steps: [
      { press: "Turn MAIN VOLUME down first", expect: "This sets the overall volume. Press POWER on the back and wait for the screen. Already on? Continue." },
      { press: "Find PLAY and STOP. Press STOP", expect: "PLAY starts playback. STOP ends it. Keep things quiet until the sound lesson." },
      { press: "Find the ENCODER near the screen", expect: "In a menu, turn this large knob to move and press it to confirm. Just locate it for now." },
      { press: "Find the 16 square buttons", expect: "Each is a pad. Pad 1 is at the bottom left, with 2 to its right. Next we'll try their sounds." },
    ],
    check: "Point to the volume knob, STOP and Pad 1.",
  },
  "mpc-sound": {
    title: "Sound: Set a listening level",
    goal: "Set the volume and pick two different sounds from the current kit.",
    steps: [
      { press: "Press SAMPLE", expect: "Each pad triggers its assigned sound. Use the sounds already loaded." },
      { press: "Tap PAD 1 and raise MAIN VOLUME slowly", expect: "Listen after each small turn. Stop at a comfortable level. You aren't recording.", detail: "No sound? Try another pad. If the project is empty, save your work first, then see official lesson 01 for how to load a demo." },
      { press: "Find a low boom and a sharp snap", expect: "Remember both pads. They vary by kit. To replace a sound, try official lesson 02." },
    ],
    check: "Tell the pads apart by ear.",
  },
  "mpc-beat": {
    title: "Play: Count four slow beats",
    goal: "Stay in SAMPLE. Focus on steady timing without recording.",
    steps: [
      { press: "Press SAMPLE. Play one boom", expect: "Count 1, 2, 3, 4 slowly. Tap only on 1. Relax for three beats and repeat." },
      { press: "Add beat 3 on the same pad", expect: "1 boom, 2 rest, 3 boom, 4 rest. Count the rests to keep the gaps even." },
      { press: "Fill the rests with the snap", expect: "1 boom, 2 snap, 3 boom, 4 snap. Repeat twice slowly. Lost track? Return to 1 and 3." },
    ],
    check: "Play twice without speeding up. Try SEQ basics to capture your beat.",
  },
  "rhythm-beat": {
    title: "Beat | What is a beat?", goal: "Like footsteps, beats keep going through rests.",
    steps: [
      { press: "Press Play and count 1, 2, 3, 4", expect: "Each click is a beat. Start at 1 again on the accent." },
      { press: "Play and tap PAD 1 on screen", expect: "Tap on 1 and 3. Keep counting on 2 and 4. Repeat twice." },
      { press: "MPC: Press SAMPLE and pick a pad", expect: "Follow the web clicks twice. Find 1 by ear without watching the pointer." },
    ], check: "Keep counting through rests and land on 1.",
  },
  "rhythm-bpm": {
    title: "BPM | Too fast?", goal: "More beats per minute means less time between beats.",
    steps: [
      { press: "Press Play at 80 BPM", expect: "BPM means beats per minute. Count four beats until 1 returns." },
      { press: "Try 60, then 120 while playing", expect: "Same kick and snare. Clap along. Slow down if needed or keep the original speed." },
      { press: "MPC: In SEQ, hold B1 and turn ENCODER", expect: "80 is just a starting point. Pick a comfortable speed. Web playback won't change the MPC." },
    ], check: "Choose a speed you can follow twice.",
  },
  "rhythm-bars": {
    title: "Bars | Loop too short?", goal: "Bars set loop length. Here each bar has four beats.",
    steps: [
      { press: "Press Play. Compare 1 and 2 bars", expect: "In 4/4, four beats make a bar. Two bars mean counting to four twice at the same speed." },
      { press: "Choose 4 bars. Listen to beat 16", expect: "Turn off the click. The last snare is missing. Count the rest before the loop repeats.", detail: "To add a variation only in bar 4, choose 4 Bars: keep bars 1–3 steady and play it when 1 returns the fourth time." },
      { press: "MPC: In SEQ, pick an empty slot and turn K1", expect: "Use 1 bar for four beats or 4 for a different ending in bar four. Web settings stay here." },
    ], check: "Decide whether to slow down or add bars.",
  },
  "seq-events": {
    title: "Listen: One sound or a section?",
    goal: "A sequence is a drum chart that plays itself. Try the MPC demo to compare a sound with a section.",
    steps: [
      { press: "In the MPC demo, press SAMPLE and tap PAD 1", expect: "No recording yet. With playback stopped, listen to the sound assigned to this square button, or pad." },
      { press: "Press SEQ and tap PAD 1 again", expect: "SEQ means sequence. Now you select section 1. It can contain hits from many pads." },
      { press: "Press PLAY and listen twice", expect: "Each hit tells the MPC when, which pad and how hard. At the end it plays those instructions again.", detail: "Imagine A01 on beats 1 and 3. Replace the kick on A01 with a clap. Both hits become claps, still on 1 and 3. Other sequences using A01 change sound too." },
      { press: "Stop and compare the RECORD buttons", expect: "SEQ RECORD captures how you play. SAMPLE RECORD captures audio, like the sound of your own clap.", detail: "CHOP assigns slices to pads. SEQ tells the MPC when to trigger each slice." },
    ],
    check: "Show how one pad plays a sound in SAMPLE and selects a section in SEQ.",
  },
  "seq-loop": {
    title: "Two kicks, then a snare",
    goal: "Record a kick to practise over, then add a snare. Let the MPC play both parts.",
    steps: [
      { press: "Find a boom and snap in SAMPLE", expect: "Use the boom for kick and the snap for snare. Count four and tap the table on 1 and 3." },
      { press: "In SEQ, pick an empty slot. Set K1 to 1 Bar", expect: "Call this A. One bar here means counting 1, 2, 3, 4 before returning to 1. Keep the current speed.", detail: "Too fast? Hold B1 and turn ENCODER to 80 BPM (beats per minute). For whole beats, choose Q 1/4 with K2 and enable recording quantize with B3." },
      { press: "Press SEQ RECORD, then PLAY", expect: "Wait out any count-in. Play once: 1 kick, 2 rest, 3 kick, 4 rest. Lift your hands and hear both kicks repeat." },
      { press: "Hear the kicks? Add two snares", expect: "Wait for 1. Let the MPC play the kick. Play snare only on 2 and 4. Adding hits to existing ones is overdubbing.", detail: "No kicks? Press STOP and then PLAY to check. If silent, repeat the previous step. If the kicks are there, stop, then use SEQ RECORD and PLAY to resume recording." },
      { press: "Press STOP, then just PLAY", expect: "Hear kick, snare, kick, snare. Clap along for four loops. The claps won't be recorded.", detail: "If the kick gets thicker, you may be adding one each pass. Lift your hands after two hits and listen before adding snare." },
    ],
    check: "Play along for four loops. Lift your hands and hear only kick and snare.",
  },
  "seq-fill": {
    title: "Change the ending for a fill",
    goal: "Copy the previous lesson’s main beat A to make a fill B. Change one beat to signal a transition.",
    steps: [
      { press: "STOP → SEQ → PAD 1 (A)", expect: "A uses your recording or the demo. Leave PAD 2 for B." },
      { expect: "Tap PAD 2 (B). When it turns red, release both buttons." },
      { press: "PAD 2 → SEQ RECORD → PLAY", expect: "Tap PAD 1 on beat 4 to add a kick, then press STOP." },
      { press: "SEQ → PAD 1 → PLAY", expect: "Tap PAD 2 on beat 2. It flashes green until A ends and B starts.", detail: "For a four-bar A, even if you queue B in bar one, it waits until the end of bar four." },
      { press: "Tap PAD 1 while B plays", expect: "Listen for the extra kick on beat 4, then wait for A to return.", detail: "Missed it? Wait for B to repeat. Try three loops of A and one of B. Use Song Mode for a fixed order. Save your project on the MPC." },
    ],
    check: "Identify B by the extra kick on beat 4 without watching the screen.",
  },
  overdub: {
    title: "Layer drums over the melody",
    goal: "Copy A to B. Layer drums on B one pass at a time. Check that A still plays just the melody.",
    steps: [
      { expect: "Stop and select A. Use the combination on an empty sequence pad, then release both buttons. Play A and B to confirm they have the same melody, then stop and select B." },
      { press: "Press SEQ RECORD → PLAY and add kick on the first pass", expect: "The melody continues and the kick hits are recorded. When the loop starts again, listen for your kick from the previous pass." },
      { press: "Add snare on the next pass, then hi-hat on another pass if you like", expect: "The melody and earlier drums stay in the loop. When you are done, press SEQ RECORD again to stop recording while playback continues." },
    ],
    check: "A plays only the melody. B plays the same melody with drums. Keep both for the arrangement.",
  },
  i06: {
    title: "Arrange your sequences into a song",
    goal: "Start with A and use B as the main section. Leave a gap in the drums at the end of C before returning to A.",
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
      "Hit the same pad in SAMPLE and SEQ. Compare a single sound with a sequence.",
      "Change banks and kits, save a project copy and find it after restarting.",
    ],
  },
  fingers: {
    title: "Finger drumming",
    levels: [
      "Play one hit per beat with one hand, staying with the metronome.",
      "Play hi-hat with your right hand and alternate kick and snare with your left.",
      "Practice offbeats and accents. Land on beat 1 after a fill.",
    ],
  },
  record: {
    title: "Record and edit",
    levels: [
      "Record four bars, stop and play them back.",
      "Overdub, undo and compare the timing before and after quantization.",
      "Copy A to B, change one hit and compare the two.",
    ],
  },
  sample: {
    title: "Sample and trim",
    levels: [
      "Record a clap and trigger it from a pad.",
      "Trim the start and end to remove extra silence.",
      "Loop the sample and trim both ends until you hear no gap.",
    ],
  },
  chop: {
    title: "Chop and rearrange",
    levels: [
      "Chop a melody into four slices and audition each one.",
      "Adjust the cut points so each slice ends cleanly.",
      "Swap two slices and record the new melody as a sequence.",
    ],
  },
  arrange: {
    title: "Arrange and export",
    levels: [
      "Switch playback between sequences A and B.",
      "Set repeat counts and arrange an intro, main section and ending.",
      "Play the exported file and check the order and length of each section.",
    ],
  },
};
