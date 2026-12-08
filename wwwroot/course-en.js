// 以課程 ID 對照繁中課綱；steps 依照原課綱順序，未指定 press 應保留原廠印字。
export const lessonsEn = {
  i01: {
    title: "First steps",
    goal: "Start and stop playback, then strike pads to hear their sounds.",
    steps: [
      { expect: "The built-in demo project starts playing." },
      { expect: "Playback stops and the display returns to beat 1." },
      { expect: "Sample Mode opens. Strike a pad to hear its sound." },
      { expect: "The bank advances from A through H. The same pad plays a different set of sounds." },
    ],
    check: "Without looking at the guide, play and stop the demo, then trigger four different sounds.",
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
    title: "Chop and rearrange",
    goal: "Chop a short melody into four slices and play them in a new order.",
    steps: [
      { press: "Load a sample with a melody", expect: "One pad plays the entire sample." },
      { press: "Select that pad → CHOP", expect: "The selected chop mode splits the sample. Each pad plays a slice." },
      { press: "Audition each slice → adjust its cut points", expect: "Each slice ends before the next note." },
      { press: "Play 1–3–2–4, then record it as a Sequence", expect: "Playback uses the new note order." },
    ],
    check: "Identify which slices moved and name the new order.",
  },
  i06: {
    title: "Arrange and export",
    goal: "Arrange A and B into a track of about 30 seconds in Song Mode and export it.",
    steps: [
      { expect: "Song Mode opens with a list of sequences you can arrange." },
      { press: "Insert A, A, B, A in order", expect: "The sections play in order without breaks." },
      { press: "Set the repeat counts to reach about 30 seconds", expect: "The arrangement reaches the target length without cutting off suddenly." },
      { press: "Export to a new audio file", expect: "The exported file plays on a computer or phone." },
    ],
    check: "Listen to the exported file and check that the sections play in the order you arranged.",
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
