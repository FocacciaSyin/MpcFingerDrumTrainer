import { getLanguage, initLanguage, onLanguageChange } from "./i18n.js";

const sources = {
  "zh-TW": new URL("../docs/media/videos/mpc-platform-tour-zh.mp4", import.meta.url).href,
  en: new URL("../docs/media/videos/mpc-platform-tour-en.mp4", import.meta.url).href,
};
const video = document.querySelector("video");
let previous;

video.addEventListener("loadedmetadata", () => {
  if (previous?.time) video.currentTime = Math.min(previous.time, video.duration);
  previous = undefined;
});

onLanguageChange(() => {
  const source = sources[getLanguage()];
  if (source === video.src) return;
  // 影片各自嵌有字幕，換檔時保留播放位置與原本的播放狀態。
  previous ??= { time: video.currentTime, playing: !video.paused && !video.ended };
  video.src = source;
  if (previous.playing) void video.play().catch(() => {});
});

initLanguage();
