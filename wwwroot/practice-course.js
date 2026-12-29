import { counts, lessons, sounds, weeks, lofiSounds, sixteenths } from "./lessons.js";
import { lofiLessons } from "./lessons/lofi.js";
import { boomBapLessons } from "./lessons/boom-bap.js";

const files = import.meta.glob("./lessons/lofi/*.js", { eager: true, import: "default" });
const basicCourse = { id: "basic", title: "fourWeeks", lessons, weeks, sounds, counts, storageKey: "mpc-finger-drums-v1" };
const lofiCourse = {
  id: "lofi", title: "lofiTitle",
  lessons: lofiLessons(files), sounds: lofiSounds, counts: sixteenths, storageKey: "mpc-finger-drums-lofi-v1",
};
const boomBapCourse = {
  id: "boom-bap", title: "boomBapTitle", lessons: boomBapLessons, sounds, counts: sixteenths,
  storageKey: "mpc-finger-drums-boom-bap-v1",
};
export const catalogs = [basicCourse, lofiCourse, boomBapCourse].filter(item => item.lessons.length);
const requested = new URLSearchParams(location.search).get("course");
export const course = catalogs.find(item => item.id === requested) ?? basicCourse;
export const multiBar = !course.weeks;
