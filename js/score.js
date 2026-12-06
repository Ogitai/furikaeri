// 点数の計算
// 100点を「評価した項目の数」で割り、その中を5段階に分ける。
//   今日の点数 = 評価の合計 × 100 ÷ (評価した項目の数 × 5)
// 「今日はなし」(SKIP) と未入力 (null) は計算に入れない。

export const SKIP = "skip";

export function calcScore(ratings) {
  let sum = 0;
  let rated = 0;
  let unrated = 0;
  for (const r of ratings) {
    if (r === null || r === undefined) {
      unrated++;
    } else if (r !== SKIP) {
      sum += r;
      rated++;
    }
  }
  const score = rated === 0 ? null : Math.round((sum * 100) / (rated * 5));
  return { score, rated, unrated };
}
