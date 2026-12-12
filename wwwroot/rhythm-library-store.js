import { maxBytes, readPractice, writeJson } from "./practice-files.js";
import { maxHits } from "./rhythm.js";

// 一筆副本拆成清單資訊與快照兩個 store，開列表時才不用讀取整份演奏。
const databaseName = "mpc-rhythm-library";
const version = 1;

let opening;

function openDatabase() {
  opening ??= new Promise((resolve, reject) => {
    let request;
    try {
      request = indexedDB.open(databaseName, version);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("entries")) db.createObjectStore("entries", { keyPath: "id" });
      if (!db.objectStoreNames.contains("takes")) db.createObjectStore("takes");
    };
    request.onsuccess = () => {
      const db = request.result;
      // 其他分頁升級版本時先釋放，下次操作重新開啟。
      db.onversionchange = () => { db.close(); opening = null; };
      resolve(db);
    };
    request.onerror = () => reject(request.error ?? new Error("storage"));
    request.onblocked = () => reject(new Error("blocked"));
  });
  opening.catch(() => { opening = null; });
  return opening;
}

function result(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// 以交易完成為寫入成功，失敗時新舊項目一起回滾。
function completed(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("storage"));
    transaction.onabort = () => reject(transaction.error ?? new Error("storage"));
  });
}

export async function saveEntry({ take, settings }) {
  const json = writeJson({ take, settings: { ...settings, mapping: settings.mapping ?? {} } });
  if (new TextEncoder().encode(json).length > maxBytes) throw new Error("size");
  const db = await openDatabase();
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const entry = { id, name: settings.name, savedAt: Date.now(), bpm: take.bpm, hits: take.events.length };
  const transaction = db.transaction(["entries", "takes"], "readwrite");
  try {
    transaction.objectStore("takes").put(json, id);
    transaction.objectStore("entries").put(entry);
  } catch (error) {
    // 第二筆寫入失敗時不能留下只有快照或只有列表的半筆資料。
    try { transaction.abort(); } catch { /* 已由瀏覽器回滾 */ }
    throw error;
  }
  await completed(transaction);
  return entry;
}

export async function listEntries() {
  const db = await openDatabase();
  const items = await result(db.transaction("entries", "readonly").objectStore("entries").getAll());
  const entries = items.filter(({ id, name, savedAt, bpm, hits }) =>
    typeof id === "string" && id.trim() && typeof name === "string" && name.trim() && name.length <= 80 &&
    Number.isInteger(savedAt) && savedAt > 0 && savedAt <= 8640000000000000 &&
    Number.isFinite(bpm) && bpm >= 60000000 / 0xffffff && bpm <= 1000 &&
    Number.isInteger(hits) && hits > 0 && hits <= maxHits);
  return { entries: entries.sort((a, b) => b.savedAt - a.savedAt), damaged: entries.length !== items.length };
}

export async function openEntry(id) {
  const db = await openDatabase();
  const json = await result(db.transaction("takes", "readonly").objectStore("takes").get(id));
  if (typeof json !== "string") throw new Error("missing");
  return readPractice(new TextEncoder().encode(json));
}

export async function deleteEntry(id) {
  const db = await openDatabase();
  const transaction = db.transaction(["entries", "takes"], "readwrite");
  try {
    transaction.objectStore("entries").delete(id);
    transaction.objectStore("takes").delete(id);
  } catch (error) {
    try { transaction.abort(); } catch { /* 已由瀏覽器回滾 */ }
    throw error;
  }
  await completed(transaction);
}
