let activeRelease;
let frame;
let scrolled = false;

function updateActiveRelease() {
  frame = undefined;
  const expandOnScroll = scrolled;
  scrolled = false;
  const releases = [...document.querySelectorAll(".changelog-series[open] .changelog-entry")];
  const { scrollHeight } = document.documentElement;
  const atEnd = scrollY > 0 && scrollY + innerHeight >= scrollHeight - 2;
  const next = atEnd ? releases.at(-1)
    : releases.findLast((release) => release.getBoundingClientRect().top <= innerHeight / 3) ?? releases[0];

  if (next === activeRelease) return;
  activeRelease?.classList.remove("is-reading");
  next?.classList.add("is-reading");
  activeRelease = next;

  // 快速捲過的版本維持收合，避免在視窗上方插入內容。
  if (expandOnScroll && next && !next.open) {
    const { top } = next.getBoundingClientRect();
    if (top >= 0 && top < innerHeight) next.open = true;
  }
}

function queueUpdate() {
  frame ??= requestAnimationFrame(updateActiveRelease);
}

function revealLinkedRelease() {
  const release = document.getElementById(location.hash.slice(1))?.closest(".changelog-entry");
  const series = release?.closest(".changelog-series");
  if (series && (!series.open || !release.open)) {
    series.open = true;
    release.open = true;
    release.scrollIntoView();
  }
  queueUpdate();
}

window.addEventListener("scroll", () => {
  scrolled = true;
  queueUpdate();
}, { passive: true });
window.addEventListener("resize", queueUpdate);
window.addEventListener("hashchange", revealLinkedRelease);
document.addEventListener("toggle", queueUpdate, true);
revealLinkedRelease();
