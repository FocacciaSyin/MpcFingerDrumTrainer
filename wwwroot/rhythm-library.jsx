import React, { useEffect, useRef, useState } from "react";
import { deleteEntry, listEntries, openEntry, saveEntry } from "./rhythm-library-store.js";
import "./rhythm-library.css";

const pad = n => String(n).padStart(2, "0");
const stamp = ms => {
  const date = new Date(ms);
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// 本機節奏庫：每次保存建立新副本，載入前由外部確認是否取代目前演奏。
export function RhythmLibrary({ project, english, busy, currentId, onSaved, onLoad, onDeleted, beginLoad, dirty, onDeletingCurrent }) {
  const text = (zh, en) => english ? en : zh;
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [entries, setEntries] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState("");
  const [removing, setRemoving] = useState("");
  const listButton = useRef();
  const nameInput = useRef();
  const request = useRef(0);
  const appliedTake = useRef(project?.take ?? null);
  const hidden = busy || Boolean(working);

  useEffect(() => {
    if (saving) nameInput.current?.focus();
  }, [saving]);

  useEffect(() => {
    if (dirty && currentId) setStatus("");
  }, [dirty, currentId]);

  // 換了演奏就清掉上一段的「已保存／已載入」訊息，避免誤認目前內容。
  useEffect(() => {
    if (project?.take === appliedTake.current) return;
    appliedTake.current = project?.take ?? null;
    setStatus("");
    setError("");
    setRemoving("");
  }, [project?.take]);

  function trouble(cause, loading) {
    if (loading) return text(
      "這筆副本無法載入（可能已損壞或不存在）。目前演奏未改變。",
      "This copy could not be loaded (missing or corrupt). Your take is unchanged.");
    if (cause?.name === "QuotaExceededError") return text(
      "瀏覽器儲存空間不足，未保存。可先刪除舊副本或下載 JSON。",
      "Not enough browser storage. Nothing was saved. Delete an old copy or download JSON.");
    if (cause?.message === "size") return text(
      "演奏超過本機保存上限（5 MiB、10 萬擊、60 分鐘），未保存。可改以下載備份。",
      "This take is over the local limit (5 MiB, 100,000 hits, 60 minutes) and was not saved. Download a backup instead.");
    return text(
      "無法存取這個瀏覽器的本機儲存。仍可繼續練習並下載備份。",
      "This browser blocked local storage. You can still practice and download a backup.");
  }

  async function refresh() {
    const token = ++request.current;
    setEntries(null);
    setError("");
    try {
      const { entries, damaged } = await listEntries();
      if (token !== request.current) return;
      setEntries(entries);
      if (damaged) setError(text("已略過損壞的清單項目。其餘副本仍可載入。", "Damaged entries were skipped. Other copies are still available."));
    } catch (cause) {
      if (token === request.current) setError(trouble(cause));
    }
  }

  function toggle() {
    if (!open) {
      setOpen(true);
      setRemoving("");
      refresh();
      return;
    }
    setOpen(false);
    setRemoving("");
    listButton.current?.focus();
  }

  function startSave() {
    setName(project?.settings?.name ?? "");
    setStatus("");
    setError("");
    setSaving(true);
  }

  async function save(event) {
    event.preventDefault();
    if (hidden) return;
    const trimmed = name.trim();
    if (!project?.take?.events?.length) {
      setError(text("尚無敲擊。先錄製或匯入演奏。", "No take yet. Record or import first."));
      return;
    }
    if (!trimmed) {
      setError(text("請輸入名稱。", "Enter a name."));
      nameInput.current?.focus();
      return;
    }
    if (trimmed.length > 80) {
      setError(text("名稱最多 80 字元。", "Names are limited to 80 characters."));
      return;
    }
    setWorking("save");
    setError("");
    try {
      const saved = { take: project.take, settings: { ...project.settings, name: trimmed } };
      const entry = await saveEntry(saved);
      setName(trimmed);
      setSaving(false);
      const current = onSaved(entry.id, entry.name, saved);
      setStatus(current ? text(`已保存「${entry.name}」。`, `Saved “${entry.name}”.`)
        : text(`「${entry.name}」保存的是先前版本。`, `“${entry.name}” saved the earlier version.`));
      if (open) refresh();
    } catch (cause) {
      setError(trouble(cause));
    } finally {
      setWorking("");
    }
  }

  async function load(id) {
    // 每次載入各自取得版本；之後其他操作取消不會替這次載入授權。
    const token = beginLoad();
    if (!token) return;
    setWorking("load");
    setError("");
    setStatus("");
    try {
      const saved = await openEntry(id);
      // 載入途中已開始新錄製或改設定時，保留目前內容，不宣稱已載入。
      if (onLoad(id, saved, token) === false) {
        setOpen(false);
        setRemoving("");
        listButton.current?.focus();
        return;
      }
      appliedTake.current = saved.take;
      setName(saved.settings.name);
      setStatus(text(`已載入「${saved.settings.name}」。`, `Loaded “${saved.settings.name}”.`));
      setOpen(false);
      setRemoving("");
      listButton.current?.focus();
    } catch (cause) {
      setError(trouble(cause, true));
    } finally {
      setWorking("");
    }
  }

  async function remove() {
    const id = removing;
    const entry = (entries ?? []).find(item => item.id === id);
    setWorking("delete");
    if (id === currentId) onDeletingCurrent(true);
    setError("");
    try {
      await deleteEntry(id);
      setEntries(items => (items ?? []).filter(item => item.id !== id));
      setRemoving("");
      setStatus(text(`已刪除「${entry?.name ?? ""}」。`, `Deleted “${entry?.name ?? ""}”.`));
      onDeleted(id);
    } catch (cause) {
      setError(trouble(cause));
    } finally {
      if (id === currentId) onDeletingCurrent(false);
      setWorking("");
    }
  }

  return <div className="rhythm-library">
    <div className="rhythm-library-actions">
      <button type="button" className="rhythm-save" disabled={hidden} onClick={startSave}>
        {text("保存", "Save")}
      </button>
      <button type="button" ref={listButton} aria-expanded={open} disabled={hidden} onClick={toggle}>
        {text("我的節奏庫", "My rhythm library")}
      </button>
    </div>

    {saving && <form className="rhythm-save-form" aria-label={text("保存到我的節奏庫", "Save to my rhythm library")} onSubmit={save}>
      <label>{text("名稱", "Name")}
        <input ref={nameInput} value={name} enterKeyHint="done"
          onChange={event => setName(event.target.value)} />
      </label>
      <small>{text("每次保存都建立新副本，同名不會覆蓋。", "Every save creates a new copy; the same name does not overwrite.")}</small>
      <div>
        <button type="submit" disabled={hidden}>{working === "save" ? text("保存中…", "Saving…") : text("保存副本", "Save copy")}</button>
        <button type="button" disabled={Boolean(working)} onClick={() => setSaving(false)}>{text("取消", "Cancel")}</button>
      </div>
    </form>}

    {open && <section className="rhythm-list" aria-label={text("我的節奏庫", "My rhythm library")}>
      <h3>{text("我的節奏庫", "My rhythm library")}</h3>
      <div className="rhythm-list-body">
        {entries === null
          ? error ? null : <p className="rhythm-note">{text("讀取中…", "Loading…")}</p>
          : entries.length
            ? <ol>{entries.map(entry => <li key={entry.id} className="rhythm-item">
              <div className="rhythm-item-main">
                <b>{entry.name}</b>
                {!dirty && entry.id === currentId && <span className="rhythm-current">{text("目前", "Current")}</span>}
                <small>{stamp(entry.savedAt)} · {Math.round(entry.bpm)} BPM · {
                  text(`${entry.hits} 擊`, `${entry.hits} hits`)}</small>
              </div>
              <div className="rhythm-item-actions">
                {removing === entry.id ? <>
                  <span>{text("刪除這筆？", "Delete this copy?")}</span>
                  <button type="button" className="rhythm-delete" disabled={hidden} onClick={remove}>
                    {working === "delete" ? text("刪除中…", "Deleting…") : text("確認刪除", "Delete copy")}
                  </button>
                  <button type="button" disabled={Boolean(working)} onClick={() => setRemoving("")}>{text("取消", "Cancel")}</button>
                </> : <>
                  <button type="button" disabled={hidden} onClick={() => load(entry.id)}>
                    {working === "load" ? text("載入中…", "Loading…") : text("載入", "Load")}
                  </button>
                  <button type="button" disabled={hidden} onClick={() => setRemoving(entry.id)}>{text("刪除", "Delete")}</button>
                </>}
              </div>
            </li>)}</ol>
            : <p className="rhythm-note">{text("這個瀏覽器還沒有保存的節奏。", "Nothing saved in this browser yet.")}</p>}
      </div>
      <p className="rhythm-note">{text(
        "副本只存在這個瀏覽器。清除網站資料可能遺失；換裝置前先下載 JSON 再匯入。教學進度與內建課不會存進這裡；實機音色請在 MPC 上自行保存。",
        "Copies live only in this browser. Clearing site data can remove them. Before switching devices, download JSON and import it there. Lesson progress is not stored here; save MPC sounds on the device.")}</p>
    </section>}

    {error && <p className="rhythm-error" role="alert">{error}</p>}
    {(status || dirty) && !error && <p className="rhythm-status" aria-live="polite">
      {status}{dirty && text("目前變更尚未保存。", "Current changes are unsaved.")}
    </p>}
  </div>;
}
