// 履歴の集計（グラフ・低い項目・日ごとの一覧の元データ）
import { calcScore, SKIP } from "./score.js";
import { itemsForDate } from "./store.js";
import { shiftDate } from "./dates.js";

// その日の点数（記録がなければ null）
export function scoreOf(data, date) {
  if (!data.records[date]) return null;
  return calcScore(itemsForDate(data, date).map((e) => e.rating)).score;
}

// endDate までの days 日分の点数（古い日 → 新しい日）
export function dailyScores(data, endDate, days) {
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = shiftDate(endDate, -i);
    result.push({ date, score: scoreOf(data, date) });
  }
  return result;
}

// endDate までの days 日間の、項目ごとの平均（低い順）
export function itemAverages(data, endDate, days) {
  const byId = new Map(); // id → { id, name, sum, count }
  for (let i = days - 1; i >= 0; i--) {
    const date = shiftDate(endDate, -i);
    if (!data.records[date]) continue;
    for (const e of itemsForDate(data, date)) {
      if (e.rating === null || e.rating === SKIP) continue;
      const s = byId.get(e.id) ?? { id: e.id, name: e.name, sum: 0, count: 0 };
      s.name = e.name; // 新しい日の名前で上書きしていく
      s.sum += e.rating;
      s.count++;
      byId.set(e.id, s);
    }
  }
  return [...byId.values()]
    .map((s) => ({ id: s.id, name: s.name, avg: Math.round((s.sum / s.count) * 10) / 10, count: s.count }))
    .sort((x, y) => x.avg - y.avg);
}

// 日ごとの一覧（新しい日が先）。評価も文章もない記録は出さない
export function recordList(data) {
  return Object.keys(data.records)
    .filter((date) => {
      const rec = data.records[date];
      return rec.entries.some((e) => e.rating !== null) || rec.good !== "" || rec.bad !== "";
    })
    .sort()
    .reverse()
    .map((date) => ({ date, score: scoreOf(data, date) }));
}
