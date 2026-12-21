export const soundLibrary = {
  kick: { name: "Kick", synth: "kick" },
  snare: { name: "Snare", synth: "snare" },
  hat: { name: "Hi-hat", synth: "hat" },
  openHat: { name: "Open Hi-hat", synth: "openHat" },
  perc: { name: "Percussion", synth: "perc" },
  click: { name: "Metronome", synth: "low-perc" },
  "accent-click": { name: "Metronome accent", synth: "high-perc" },

  "demo-kick": { name: "Demo Kick", synth: "kick" },
  "demo-snare": { name: "Demo Snare", synth: "snare" },
  "demo-hat": { name: "Demo Hat", synth: "hat" },
  "low-perc": { name: "Low Perc", synth: "low-perc" },
  "high-perc": { name: "High Perc", synth: "high-perc" },

  "deep-kick": { name: "Deep Kick", synth: "kick", rate: 0.7, folder: "Kicks" },
  "punch-kick": { name: "Punch Kick", synth: "kick", rate: 1.3, folder: "Kicks" },
  "low-snare": { name: "Low Snare", synth: "snare", rate: 0.65, folder: "Snares" },
  "bright-snare": { name: "Bright Snare", synth: "snare", rate: 1.5, folder: "Snares" },
  "short-snare": { name: "Short Snare", synth: "snare", rate: 2, folder: "Snares" },
  "loose-hat": { name: "Loose Hat", synth: "hat", rate: 0.75, folder: "Hi-hats" },
  "tight-hat": { name: "Tight Hat", synth: "hat", rate: 1.4, folder: "Hi-hats" },
  "card-snare": { name: "Card Snare", synth: "snare", rate: 0.85, folder: "MPC-Sample/Samples", external: true },
};

const defaultPracticeKit = { kick: "kick", snare: "snare", hat: "hat" };
export const practiceKits = {
  default: defaultPracticeKit,
  lofi: { ...defaultPracticeKit, openHat: "openHat", perc: "perc" },
  bright: { ...defaultPracticeKit, snare: "bright-snare" },
};
export const metronomeKit = { beat: "click", downbeat: "accent-click" };
export const tutorialPads = ["demo-kick", "demo-snare", "demo-hat", "low-perc", "high-perc"];

const drives = { internal: new Map(), external: new Map() };
for (const [id, { name, folder, external }] of Object.entries(soundLibrary)) {
  if (!folder) continue;
  const folders = external ? drives.external : drives.internal;
  if (!folders.has(folder)) folders.set(folder, { name: folder, samples: [] });
  folders.get(folder).samples.push({ id, name });
}

export const tutorialFolders = {
  internal: [...drives.internal.values()],
  external: [...drives.external.values()],
};
