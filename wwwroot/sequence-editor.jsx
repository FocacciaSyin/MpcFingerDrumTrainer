import React, { useState } from "react";
import { t } from "./i18n.js";
import { sequenceNames } from "./learn-sequences.js";

export function SequenceEditor({ visible, patterns, playing, position, onChange }) {
  const [pad, setPad] = useState(2);
  if (!visible) return null;
  const pattern = patterns[pad - 1];

  function toggleHit(step, drum) {
    const hits = pattern[step];
    const nextHits = hits.includes(drum) ? hits.filter((hit) => hit !== drum) : [...hits, drum];
    onChange(pad, pattern.map((cell, index) => index === step ? nextHits : cell));
  }

  return (
    <section id="sequence-practice" className="sequence-practice" aria-label={t("sequencePractice")}>
      <h3>{t("sequencePractice")}</h3>
      <p>{t("sequencePracticeHint")}</p>
      <label>{t("sequenceEditPad")}{" "}
        <select value={pad} onChange={(event) => setPad(Number(event.target.value))}>
          {sequenceNames.slice(1).map((name, index) => <option key={name} value={index + 2}>PAD {index + 2} · {t(name)}</option>)}
        </select>
      </label>
      <table>
        <thead><tr><th scope="col">{t("sequenceDrum")}</th>
          {["1", "1&", "2", "2&", "3", "3&", "4", "4&"].map((beat, index) => (
            <th key={beat} scope="col" data-beat-current={playing && position.active === pad && position.step === index}>{beat}</th>
          ))}
        </tr></thead>
        <tbody>{["sequenceKick", "sequenceSnare", "sequenceHat"].map((drum, index) => (
          <tr key={drum}><th scope="row">{t(drum)}</th>
            {pattern.map((hits, step) => <td key={step}>
              <button type="button" aria-label={`${t(drum)} ${Math.floor(step / 2) + 1}${step % 2 ? "&" : ""}`}
                aria-pressed={hits.includes(index + 1)} onClick={() => toggleHit(step, index + 1)}>
                {hits.includes(index + 1) ? "●" : "·"}
              </button>
            </td>)}
          </tr>
        ))}</tbody>
      </table>
    </section>
  );
}
