import { challengeBars, counts, getBar, padNumbers } from "./lessons.js";
import { setCopy, t } from "./i18n.js";

export const barsPerPage = challengeBars;
const statusSymbols = { correct: "✓", pending: "–", wrong: "×" };
// 晶片上下順序照打擊墊配置，讓同一拍的 Pad 位置和上方面板一致。
const layoutRank = (number) => padNumbers.indexOf(number);

function statusChip(number, state) {
  const chip = document.createElement("span");
  chip.className = `chip ${state}`;
  chip.textContent = `${String(number).padStart(2, "0")} ${statusSymbols[state]}`;
  return chip;
}

export class BarFeedback {
  constructor(element, lesson, start = 0, end = 3) {
    this.counts = lesson.counts ?? counts;
    this.start = start;
    this.length = end - start + 1;
    this.element = element;
    this.lesson = lesson;
    this.bars = new Map();
  }

  recordHit(position, pad, hit) {
    const barIndex = Math.floor(position / this.counts.length);
    if (!this.bars.has(barIndex)) {
      this.bars.set(barIndex, this.counts.map(() => ({ correct: new Set(), wrong: new Set(), note: null })));
    }
    const entry = this.bars.get(barIndex)[position % this.counts.length];
    if (hit.result === "correct") entry.correct.add(pad);
    if (hit.result === "wrong-pad") entry.wrong.add(pad);
    entry.note = hit.result === "early" || hit.result === "late" ? hit : null;
  }

  render(visibleStep, padMap) {
    const steps = this.counts.length;
    const position = visibleStep - steps;
    const activeBar = Math.floor(position / steps);
    const activeStep = position % steps;
    const firstBar = Math.floor(Math.max(0, activeBar) / barsPerPage) * barsPerPage;
    // 依播放位置換兩小節；提早打到下一組的結果先保留，等換頁再顯示。
    for (const barIndex of this.bars.keys()) {
      if (barIndex < firstBar) this.bars.delete(barIndex);
    }
    const grid = document.createElement("div");
    grid.className = "bars";
    let activeFeedback;
    for (let barIndex = firstBar; barIndex < firstBar + barsPerPage; barIndex++) {
      const actual = this.start + barIndex % this.length;
      const rowNumber = this.lesson.bars ? actual + 1 : barIndex - firstBar + 1;
      const pattern = getBar(this.lesson, actual);
      const bar = this.bars.get(barIndex);
      const row = document.createElement("div");
      row.className = "bar";
      const label = document.createElement("span");
      label.className = "bar-label";
      setCopy(label, pattern === this.lesson.fill ? "fillBar" : "bar", { number: rowNumber });
      row.append(label);
      for (let step = 0; step < steps; step++) {
        const cell = document.createElement("div");
        cell.className = "step";
        const head = document.createElement("span");
        head.className = "step-head";
        head.textContent = this.counts[step];
        cell.append(head);
        const expected = padMap.filter((_, index) => pattern[index].includes(step))
          .sort((a, b) => layoutRank(a) - layoutRank(b));
        const entry = bar?.[step];
        if (barIndex === activeBar && step === activeStep) {
          cell.classList.add("current");
          activeFeedback = () => ({
            bar: rowNumber, step: step + 1,
            status: expected.map((number) => {
              const status = entry?.correct.has(number) ? "correct" : "pending";
              return `Pad ${String(number).padStart(2, "0")} ${t(status)}`;
            }).join(t("listSeparator")) || t("rest"),
          });
        }
        if (!expected.length) {
          const rest = document.createElement("span");
          rest.className = "step-rest";
          rest.textContent = "·";
          cell.append(rest);
        }
        for (const number of expected) {
          cell.append(statusChip(number, entry?.correct.has(number) ? "correct" : "pending"));
        }
        for (const number of [...(entry?.wrong ?? [])].sort((a, b) => layoutRank(a) - layoutRank(b))) cell.append(statusChip(number, "wrong"));
        if (entry?.note) {
          const note = document.createElement("span");
          note.className = "chip-note";
          setCopy(note, entry.note.result, { ms: Math.abs(entry.note.offsetMs) });
          cell.append(note);
        }
        row.append(cell);
      }
      grid.append(row);
    }
    delete this.element.dataset.copy;
    this.element.replaceChildren(grid);
    setCopy(this.element, activeFeedback ? "activeStep" : "hitFeedback", activeFeedback, "copyLabel");
  }

  stop() {
    this.element.querySelector(".current")?.classList.remove("current");
    setCopy(this.element, "hitFeedback", undefined, "copyLabel");
  }
}
