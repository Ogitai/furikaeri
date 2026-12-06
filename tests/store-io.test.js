// 保存・読み込み・バックアップ（js/store.js）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createEmptyData, addItem, setRating, setNote,
  STORAGE_KEY, loadData, saveData, exportText, importText, needsBackup, markBackedUp,
} from "../js/store.js";

// localStorage の代わりに Map を使う
function fake() {
  const m = new Map();
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
}

function sampleData() {
  const d = createEmptyData();
  const a = addItem(d, "A");
  setRating(d, "2026-12-07", a, 4);
  setNote(d, "2026-12-07", "good", "よかった");
  return d;
}

test("保存して読み直すと同じ", () => {
  const s = fake();
  const d = sampleData();
  saveData(s, d);
  assert.deepEqual(loadData(s), d);
});

test("何も保存されていなければ空", () => {
  assert.deepEqual(loadData(fake()), createEmptyData());
});

test("壊れた中身は消さずに別のキーに残す", () => {
  const s = fake();
  s.setItem(STORAGE_KEY, "{壊れ");
  assert.deepEqual(loadData(s), createEmptyData());
  assert.ok([...s.m.keys()].some((k) => k.startsWith("furikaeri-broken-") && s.m.get(k) === "{壊れ"));
  assert.equal(s.getItem(STORAGE_KEY), "{壊れ"); // 自分からは上書きしない
});

test("書き出したものは読み込める", () => {
  const d = sampleData();
  assert.deepEqual(importText(exportText(d)), d);
});

test("おかしな文字列は読み込まない", () => {
  const bad = [
    "",
    '{"version":1',
    "[]",
    '{"version":2,"items":[],"records":{}}',
    '{"version":1,"items":{},"records":{}}',
  ];
  for (const t of bad) assert.throws(() => importText(t), /読み込めない形式です/);
});

test("中身の形がおかしいものは読み込まない", () => {
  const wrap = (records, items = [{ id: "a", name: "A" }], lastBackupAt = null) =>
    JSON.stringify({ version: 1, items, records, lastBackupAt });
  const entry = (rating) => ({ entries: [{ id: "a", name: "A", rating }], good: "", bad: "" });
  const bad = [
    wrap({ "2026-12-07": { entries: "不正", good: "", bad: "" } }), // entries が配列でない
    wrap({ "2026-12-07": entry(99) }), // 評価が 1〜5 でない
    wrap({ "2026-12-07": entry(2.5) }),
    wrap({ "2026-12-07": entry("5") }),
    wrap({ "12月7日": entry(3) }), // 日付の形がちがう
    wrap({ "2026-12-07": { entries: [], good: 1, bad: "" } }), // 文章が文字でない
    wrap({}, [{ name: "id がない" }]), // 項目に id がない
    wrap({}, undefined, 123), // 最後のバックアップの日付がおかしい
  ];
  for (const t of bad) assert.throws(() => importText(t), /読み込めない形式です/, t);
  // 正しい形なら読み込める（今日はなし・未入力・日付ありのバックアップ）
  const ok = wrap({ "2026-12-07": { entries: [{ id: "a", name: "A", rating: "skip" }, { id: "b", name: "B", rating: null }], good: "", bad: "" } }, undefined, "2026-12-01");
  assert.equal(importText(ok).lastBackupAt, "2026-12-01");
});

test("バックアップの声かけ", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  assert.equal(needsBackup(d, "2026-12-10"), false); // 記録なし
  setRating(d, "2026-12-01", a, 3);
  assert.equal(needsBackup(d, "2026-12-07"), false); // 6日
  assert.equal(needsBackup(d, "2026-12-08"), true); // 7日
  markBackedUp(d, "2026-12-08");
  assert.equal(needsBackup(d, "2026-12-14"), false);
  assert.equal(needsBackup(d, "2026-12-15"), true);
});
