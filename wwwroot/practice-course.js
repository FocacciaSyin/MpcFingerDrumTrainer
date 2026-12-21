import { counts, lessons, sounds, weeks, lofiSounds, sixteenths } from "./lessons.js";
import { lofiLessons } from "./lessons/lofi.js";

const files = import.meta.glob("./lessons/lofi/*.js", { eager: true, import: "default" });
export const hasLofi = Object.keys(files).length > 0;
export const lofi = hasLofi && new URLSearchParams(location.search).get("course") === "lofi";
export const basicCourse = { lessons, weeks, sounds, counts, storageKey: "mpc-finger-drums-v1" };
export const lofiCourse = {
  lessons: lofiLessons(files), sounds: lofiSounds, counts: sixteenths, storageKey: "mpc-finger-drums-lofi-v1",
};
export const course = lofi ? lofiCourse : basicCourse;
