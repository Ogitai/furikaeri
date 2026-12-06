// 項目と評価の記録（js/store.js）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createEmptyData, addItem, renameItem, removeItem, moveItem,
  itemsForDate, setRating, setNote,
} from "../js/store.js";

test("記録のない日は今の項目が未入力で並ぶ", () => {
  const d = createEmptyData();
  addItem(d, "A");
  addItem(d, "B");
  assert.deepEqual(itemsForDate(d, "2026-12-07").map((e) => [e.name, e.rating]), [["A", null], ["B", null]]);
});

test("評価を記録すると、その日の記録ができる", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  setRating(d, "2026-12-07", a, 4);
  assert.equal(itemsForDate(d, "2026-12-07")[0].rating, 4);
  assert.equal(itemsForDate(d, "2026-12-08")[0].rating, null);
});

test("名前を変えると過去の記録も新しい名前で出る", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  setRating(d, "2026-12-01", a, 3);
  renameItem(d, a, "A2");
  assert.equal(itemsForDate(d, "2026-12-01")[0].name, "A2");
});

test("削除した項目は、評価した日には記録したときの名前で残る", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  addItem(d, "B");
  setRating(d, "2026-12-01", a, 2);
  removeItem(d, a);
  assert.deepEqual(itemsForDate(d, "2026-12-01").map((e) => [e.name, e.rating]), [["A", 2], ["B", null]]);
  assert.deepEqual(itemsForDate(d, "2026-12-02").map((e) => e.name), ["B"]);
});

test("あとで足した項目は過去の記録の後ろに未入力で出る", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  setRating(d, "2026-12-01", a, 5);
  addItem(d, "C");
  assert.deepEqual(itemsForDate(d, "2026-12-01").map((e) => [e.name, e.rating]), [["A", 5], ["C", null]]);
});

test("並べ替え", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  addItem(d, "B");
  moveItem(d, a, 1);
  assert.deepEqual(d.items.map((i) => i.name), ["B", "A"]);
  moveItem(d, a, 1);
  assert.deepEqual(d.items.map((i) => i.name), ["B", "A"]);
});

test("よかったところ・反省するところ", () => {
  const d = createEmptyData();
  setNote(d, "2026-12-07", "good", "話を聞けた");
  assert.equal(d.records["2026-12-07"].good, "話を聞けた");
  assert.equal(d.records["2026-12-07"].bad, "");
});
