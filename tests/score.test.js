// 点数の計算（js/score.js）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcScore, SKIP } from "../js/score.js";

test("7項目すべて5なら100点", () => {
  assert.equal(calcScore([5, 5, 5, 5, 5, 5, 5]).score, 100);
});

test("7項目すべて1なら20点", () => {
  assert.equal(calcScore([1, 1, 1, 1, 1, 1, 1]).score, 20);
});

test("仕様の例 5,4,4,3,5,4,5 は86点", () => {
  assert.equal(calcScore([5, 4, 4, 3, 5, 4, 5]).score, 86);
});

test("今日はなしは外して割り直す", () => {
  const r = calcScore([5, 4, 4, SKIP, 5, 4, 4]); // 26 / 30
  assert.deepEqual(r, { score: 87, rated: 6, unrated: 0 });
});

test("未入力は外して数える", () => {
  assert.deepEqual(calcScore([5, null, null]), { score: 100, rated: 1, unrated: 2 });
});

test("全部今日はなし・未入力なら点数なし", () => {
  assert.equal(calcScore([SKIP, SKIP]).score, null);
  assert.equal(calcScore([null]).score, null);
  assert.equal(calcScore([]).score, null);
});
