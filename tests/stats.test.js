// 履歴の集計（js/stats.js）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";
import { SKIP } from "../js/score.js";
import { createEmptyData, addItem, renameItem, removeItem, setRating, setNote } from "../js/store.js";
import { dailyScores, itemAverages, recordList } from "../js/stats.js";

test("記録のない日と全部今日はなしの日は null", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  setRating(d, "2026-12-05", a, 5);
  setRating(d, "2026-12-07", a, SKIP);
  assert.deepEqual(dailyScores(d, "2026-12-07", 3), [
    { date: "2026-12-05", score: 100 },
    { date: "2026-12-06", score: null },
    { date: "2026-12-07", score: null },
  ]);
});

test("項目ごとの平均は低い順、今日はなしは数えない", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  const b = addItem(d, "B");
  setRating(d, "2026-12-06", a, 5);
  setRating(d, "2026-12-07", a, 4);
  setRating(d, "2026-12-06", b, 2);
  setRating(d, "2026-12-07", b, SKIP);
  assert.deepEqual(itemAverages(d, "2026-12-07", 7), [
    { id: b, name: "B", avg: 2, count: 1 },
    { id: a, name: "A", avg: 4.5, count: 2 },
  ]);
});

test("名前を変えても平均はつながり、削除した項目は記録の名前で出る", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  const b = addItem(d, "B");
  setRating(d, "2026-12-06", a, 3);
  renameItem(d, a, "A2");
  setRating(d, "2026-12-07", a, 5);
  setRating(d, "2026-12-06", b, 1);
  removeItem(d, b);
  assert.deepEqual(itemAverages(d, "2026-12-07", 7).map((x) => [x.name, x.avg]), [["B", 1], ["A2", 4]]);
});

test("一覧は新しい日が先で、空の記録は出さない", () => {
  const d = createEmptyData();
  const a = addItem(d, "A");
  setRating(d, "2026-12-05", a, 3);
  setNote(d, "2026-12-06", "bad", "反省");
  setRating(d, "2026-12-07", a, 4);
  setRating(d, "2026-12-07", a, null);
  assert.deepEqual(recordList(d), [
    { date: "2026-12-06", score: null },
    { date: "2026-12-05", score: 60 },
  ]);
});
