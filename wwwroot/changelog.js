let activeRelease;
let frame;

function updateActiveRelease() {
  frame = undefined;
  const releases = [...document.querySelectorAll(".changelog-month[open] .changelog-entry")];
  const { scrollHeight } = document.documentElement;
  const atEnd = scrollY > 0 && scrollY + innerHeight >= scrollHeight - 2;
  const next = atEnd ? releases.at(-1)
    : releases.findLast((release) => release.getBoundingClientRect().top <= innerHeight / 3) ?? releases[0];

  if (next === activeRelease) return;
  activeRelease?.classList.remove("is-reading");
  next?.classList.add("is-reading");
  activeRelease = next;
}

function queueUpdate() {
  frame ??= requestAnimationFrame(updateActiveRelease);
}

function revealLinkedRelease() {
  const release = document.getElementById(location.hash.slice(1))?.closest(".changelog-entry");
  const month = release?.closest(".changelog-month");
  if (month && (!month.open || !release.open)) {
    month.open = true;
    release.open = true;
    release.scrollIntoView();
  }
  queueUpdate();
}

window.addEventListener("scroll", queueUpdate, { passive: true });
window.addEventListener("resize", queueUpdate);
window.addEventListener("hashchange", revealLinkedRelease);
document.addEventListener("toggle", queueUpdate, true);
revealLinkedRelease();
