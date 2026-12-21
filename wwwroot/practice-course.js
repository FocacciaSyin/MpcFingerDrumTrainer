import { counts, ghostJam, lessons, sounds, weeks } from "./lessons.js";

export const lofi = new URLSearchParams(location.search).get("course") === "lofi";
export const course = lofi
  ? { lessons: [ghostJam], weeks: [["Lofi 節奏", "Lofi grooves"]], sounds: ghostJam.sounds, counts: ghostJam.counts }
  : { lessons, weeks, sounds, counts };
