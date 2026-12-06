// データの形と、項目・評価の記録
//
// Data   = { version: 1, items: Item[], records: { [日付]: Rec }, lastBackupAt: 日付 | null }
// Item   = { id, name }                      … 今の項目（並び順どおり）
// Rec    = { entries: Entry[], good, bad }   … 1日分の記録
// Entry  = { id, name, rating }              … rating は 1〜5、"skip"（今日はなし）、null（未入力）
//
// 記録には、記録したときの項目名も一緒に残す。
// 項目を削除しても、過去の記録はその名前で残る。

import { daysBetween } from "./dates.js";

export function createEmptyData() {
  return { version: 1, items: [], records: {}, lastBackupAt: null };
}

// ---- 項目の編集 ----

export function addItem(data, name) {
  const id = crypto.randomUUID();
  data.items.push({ id, name });
  return id;
}

export function renameItem(data, id, name) {
  const item = data.items.find((i) => i.id === id);
  if (item) item.name = name;
}

// 今の項目からだけ消す（過去の記録は消さない）
export function removeItem(data, id) {
  data.items = data.items.filter((i) => i.id !== id);
}

// delta: -1 で上へ、1 で下へ。端では何もしない
export function moveItem(data, id, delta) {
  const from = data.items.findIndex((i) => i.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= data.items.length) return;
  const [item] = data.items.splice(from, 1);
  data.items.splice(to, 0, item);
}

// ---- 1日分の記録 ----

// その日に画面へ並べる項目と評価
export function itemsForDate(data, date) {
  const rec = data.records[date];
  if (!rec) return data.items.map((i) => ({ id: i.id, name: i.name, rating: null }));

  const current = new Map(data.items.map((i) => [i.id, i]));
  const result = [];
  for (const e of rec.entries) {
    const item = current.get(e.id);
    if (item) {
      result.push({ id: e.id, name: item.name, rating: e.rating });
    } else if (e.rating !== null) {
      // 削除した項目は、評価してあれば記録したときの名前で出す
      result.push({ id: e.id, name: e.name, rating: e.rating });
    }
  }
  const inRecord = new Set(rec.entries.map((e) => e.id));
  for (const i of data.items) {
    if (!inRecord.has(i.id)) result.push({ id: i.id, name: i.name, rating: null });
  }
  return result;
}

// その日の記録がなければ作る
function ensureRecord(data, date) {
  if (!data.records[date]) {
    data.records[date] = {
      entries: itemsForDate(data, date).map((e) => ({ ...e })),
      good: "",
      bad: "",
    };
  }
  return data.records[date];
}

export function setRating(data, date, itemId, rating) {
  const rec = ensureRecord(data, date);
  const item = data.items.find((i) => i.id === itemId);
  let entry = rec.entries.find((e) => e.id === itemId);
  if (!entry) {
    entry = { id: itemId, name: item ? item.name : "", rating: null };
    rec.entries.push(entry);
  }
  entry.rating = rating;
  if (item) entry.name = item.name;
}

// field は "good"（よかったところ）か "bad"（反省するところ）
export function setNote(data, date, field, text) {
  const rec = ensureRecord(data, date);
  rec[field] = text;
}

// ---- 保存と読み込み ----

export const STORAGE_KEY = "furikaeri-data-v1";

// storage は localStorage（テストでは同じ形の偽物）
export function loadData(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return createEmptyData();
  try {
    return importText(raw);
  } catch {
    // 読めない中身も消さずに別の名前で残しておく
    storage.setItem("furikaeri-broken-" + Date.now(), raw);
    return createEmptyData();
  }
}

export function saveData(storage, data) {
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ---- バックアップ ----

export function exportText(data) {
  return JSON.stringify(data);
}

// 形がおかしいものは読み込まずにエラーにする
export function importText(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    throw new Error("読み込めない形式です");
  }
  if (!isValidData(obj)) throw new Error("読み込めない形式です");
  return obj;
}

// 読み込んだデータの形を、項目・記録・評価の中身まで確かめる
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isString = (v) => typeof v === "string";
const isRating = (v) => v === null || v === "skip" || (Number.isInteger(v) && v >= 1 && v <= 5);

function isValidData(obj) {
  if (!isObject(obj) || obj.version !== 1) return false;
  if (!Array.isArray(obj.items) || !obj.items.every((i) => isObject(i) && isString(i.id) && i.id !== "" && isString(i.name))) return false;
  if (!(obj.lastBackupAt === null || obj.lastBackupAt === undefined || (isString(obj.lastBackupAt) && DATE_RE.test(obj.lastBackupAt)))) return false;
  if (!isObject(obj.records)) return false;
  return Object.entries(obj.records).every(([date, rec]) =>
    DATE_RE.test(date) &&
    isObject(rec) &&
    isString(rec.good) &&
    isString(rec.bad) &&
    Array.isArray(rec.entries) &&
    rec.entries.every((e) => isObject(e) && isString(e.id) && isString(e.name) && isRating(e.rating)),
  );
}

// 最後のバックアップ（なければ一番古い記録の日）から7日たったら true
export function needsBackup(data, today) {
  const from = data.lastBackupAt ?? Object.keys(data.records).sort()[0];
  if (!from) return false;
  return daysBetween(from, today) >= 7;
}

export function markBackedUp(data, today) {
  data.lastBackupAt = today;
}
