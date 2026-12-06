// 日付の扱い（js/dates.js）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";
import { recordDateFor, shiftDate, daysBetween, formatJa } from "../js/dates.js";

test("4時より前は前の日", () => {
  assert.equal(recordDateFor(new Date(2026, 11, 8, 3, 59)), "2026-12-07");
  assert.equal(recordDateFor(new Date(2026, 11, 8, 4, 0)), "2026-12-08");
  assert.equal(recordDateFor(new Date(2026, 11, 7, 23, 30)), "2026-12-07");
});

test("年をまたぐ", () => {
  assert.equal(recordDateFor(new Date(2027, 0, 1, 3, 0)), "2026-12-31");
});

test("日付を動かす", () => {
  assert.equal(shiftDate("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDate("2026-03-01", -1), "2026-02-28");
});

test("日数の差", () => {
  assert.equal(daysBetween("2026-12-01", "2026-12-08"), 7);
  assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
});

test("日本語の表示", () => {
  assert.equal(formatJa("2026-12-07"), "12月7日（月）");
});
