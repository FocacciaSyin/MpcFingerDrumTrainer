import React, { useState } from "react";
import { getLanguage } from "./i18n.js";
import "./beat-score.css";

const copy = {
  score: ["鼓譜", "Beat score"],
  beat: ["拍點", "Beat"],
  right: ["右手", "Right"],
  left: ["左手", "Left"],
  any: ["位置", "Hit"],
  first: ["前半", "First half"],
  second: ["後半", "Second half"],
  rest: ["休止", "Rest"],
  together: ["同時", "together"],
  sequence: ["依序", "in order"],
  more: ["另有 {count} 個", "{count} more"],
  details: ["說明 · 全部目標", "Details · all targets"],
  frozen: ["開啟時的快照，不隨播放換格", "Snapshot when opened; does not follow playback"],
  hidden: ["另有 {count} 個未畫在鼓譜上", "{count} more not drawn on the score"],
  empty: ["這半小節沒有目標", "No targets in this half bar"],
};

function say(pair, values) {
  return pair[getLanguage() === "en" ? 1 : 0]
    .replace(/\{(\w+)\}/g, (_, name) => values?.[name] ?? "");
}

function note(item) {
  const prefix = item.change === "add" ? "+" : item.change === "remove" ? "−" : "";
  return `${prefix}${item.label}`;
}

const handLabel = (hand) => hand === "right" ? copy.right : hand === "left" ? copy.left : copy.any;

// 同一格內先以原始 tick 分組：同 tick 為同時敲擊，不同 tick 依序排列。
function groupItems(items) {
  const clusters = [];
  for (const item of items) {
    const key = `${item.tick}|${item.change}`;
    const last = clusters.at(-1);
    if (last?.key === key) last.items.push(item);
    else clusters.push({ key, items: [item] });
  }
  return clusters;
}

function describeCell(cell, sayCopy) {
  if (!cell.items.length) return sayCopy(copy.rest);
  const clusters = groupItems(cell.items);
  const parts = clusters.map((cluster, index) => {
    const names = cluster.items.map(note).join("＋");
    return clusters.length > 1 ? `${index + 1}:${names}` : names;
  });
  const chord = clusters.some((cluster) => cluster.items.length > 1);
  const suffix = chord ? `（${sayCopy(copy.together)}）`
    : clusters.length > 1 ? `（${sayCopy(copy.sequence)}）` : "";
  const more = cell.more ? ` ${sayCopy(copy.more, { count: cell.more })}` : "";
  return `${parts.join(" ")}${suffix}${more}`;
}

function Cell({ cell, label, now, sayCopy }) {
  const clusters = groupItems(cell.items);
  const ordered = clusters.length > 1;
  return (
    <span role="cell" aria-current={now ? "true" : undefined}
      aria-label={`${label} ${describeCell(cell, sayCopy)}`}
      className={`beat-score-cell${now ? " now" : ""}${cell.items.length > 1 ? " pair" : ""}`}>
      {clusters.length ? clusters.map((cluster, clusterIndex) => (
        <b key={clusterIndex}
          className={`beat-score-note${cluster.items.length > 1 ? " is-chord" : ""}${cluster.items[0].change ? ` is-${cluster.items[0].change}` : ""}`}>
          {ordered && <sup className="beat-score-order" aria-hidden="true">{clusterIndex + 1}</sup>}
          {cluster.items.length > 1
            ? cluster.items.map((item, itemIndex) => (
              <span key={itemIndex} className="beat-score-chord-note">{note(item)}</span>
            ))
            : note(cluster.items[0])}
        </b>
      )) : <span className="beat-score-rest" aria-hidden="true">·</span>}
      {cell.more > 0 && <i className="beat-score-more">+{cell.more}</i>}
    </span>
  );
}

function TargetList({ score }) {
  // 每組先建 tick 順序對照，列表逐項查表即可，避免重複 map／Set 造成 O(n²)。
  const groups = new Map();
  for (const item of score.list) {
    const key = `${item.hand ?? ""}|${item.index}`;
    let group = groups.get(key);
    if (!group) groups.set(key, group = { total: 0, ticks: new Map() });
    group.total++;
    if (!group.ticks.has(item.tick)) group.ticks.set(item.tick, group.ticks.size + 1);
  }
  const part = score.part ? say(score.part === "second" ? copy.second : copy.first) : "";
  return (
    <div className="beat-score-details-body">
      <p className="beat-score-details-note">
        {part && <strong>{part}</strong>}
        <span>{score.overflow ? say(copy.hidden, { count: score.overflow }) : say(copy.frozen)}</span>
      </p>
      <ul>
        {score.list.length ? score.list.map((item, index) => {
          const { total, ticks } = groups.get(`${item.hand ?? ""}|${item.index}`);
          const marker = ticks.size === 1 && total > 1 ? say(copy.together)
            : ticks.size > 1 ? `${ticks.get(item.tick)}/${ticks.size} ${say(copy.sequence)}` : "";
          return (
            <li key={index} className={item.change ? `is-${item.change}` : undefined}>
              <span className="beat-score-details-time">
                {score.labels[item.index]}{item.offsetMs ? ` +${item.offsetMs} ms` : ""}
              </span>
              <span className="beat-score-details-hand">{say(handLabel(item.hand))}</span>
              <span className="beat-score-details-target">{note(item)}</span>
              {marker && <span className="beat-score-details-when">{marker}</span>}
            </li>
          );
        }) : <li className="beat-score-details-empty">{say(copy.empty)}</li>}
      </ul>
    </div>
  );
}

// 單純呈現 projectScore 的結果；播放位置只影響 .now 高亮，說明內容固定在開啟當下。
export function BeatScore({ score, badge }) {
  const [frozen, setFrozen] = useState(null);
  if (!score) return null;
  const part = score.part ? say(score.part === "second" ? copy.second : copy.first) : "";
  // 自訂演奏沒有手別，才需要另外查看全部目標；內建課已有說明且不因多一列擠壓 D 版佈局。
  const custom = score.rows.length === 1 && score.rows[0].hand === null;
  const showDetails = custom || score.overflow > 0;
  return (
    <div className="beat-score">
      <div className="beat-score-table" role="table" aria-label={say(copy.score)}>
        <div className="beat-score-head" aria-hidden={!part && !badge}>
          <span className="beat-score-part">{part}</span>
          {badge && <span className="beat-score-badge">{badge}</span>}
        </div>
        <div className="beat-score-row is-beats" role="row">
          <span className="beat-score-hand" role="rowheader">{say(copy.beat)}</span>
          {score.labels.map((label, index) => (
            <span key={index} role="cell" aria-current={index === score.now ? "true" : undefined}
              className={`beat-score-cell${index === score.now ? " now" : ""}`}>{label}</span>
          ))}
        </div>
        {score.rows.map((row) => (
          <div key={row.hand ?? "any"} className="beat-score-row" role="row">
            <span className="beat-score-hand" role="rowheader">{say(handLabel(row.hand))}</span>
            {row.cells.map((cell, index) => (
              <Cell key={index} cell={cell} label={score.labels[index]}
                now={index === score.now} sayCopy={say} />
            ))}
          </div>
        ))}
      </div>
      {showDetails && (
        <details className="beat-score-details"
          onToggle={(event) => setFrozen(event.currentTarget.open ? score : null)}>
          <summary>{say(copy.details)}</summary>
          {frozen && <TargetList score={frozen} />}
        </details>
      )}
    </div>
  );
}
