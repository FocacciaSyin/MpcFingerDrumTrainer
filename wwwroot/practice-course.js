import { counts, lessons, sounds, weeks, lofiSounds, sixteenths } from "./lessons.js";
import { lofiLessons } from "./lessons/lofi.js";

const files = import.meta.glob("./lessons/lofi/*.js", { eager: true, import: "default" });
export const hasLofi = Object.keys(files).length > 0;
export const lofi = hasLofi && new URLSearchParams(location.search).get("course") === "lofi";
export const course = lofi
  ? { lessons: lofiLessons(files), weeks: [["Lofi 節奏", "Lofi grooves"]], sounds: lofiSounds, counts: sixteenths }
  : { lessons, weeks, sounds, counts };
