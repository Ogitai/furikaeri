// 日付の扱い
// 日付は "YYYY-MM-DD" の文字列で持つ。
// new Date("2026-12-07") は世界標準時（UTC）として読まれてずれるので使わず、
// new Date(年, 月 - 1, 日) で端末の現地時刻の日付を作る。

const DAY_START_HOUR = 4; // 午前4時より前は前の日の記録にする
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function pad(n) {
  return String(n).padStart(2, "0");
}

function toStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parse(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// 今の時刻から、どの日の記録にするかを決める
export function recordDateFor(now) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() < DAY_START_HOUR) d.setDate(d.getDate() - 1);
  return toStr(d);
}

// 日付を days 日だけ動かす（マイナスなら前の日へ）
export function shiftDate(dateStr, days) {
  const d = parse(dateStr);
  d.setDate(d.getDate() + days);
  return toStr(d);
}

// from から to まで何日あるか
export function daysBetween(from, to) {
  return Math.round((parse(to) - parse(from)) / 86400000);
}

// "2026-12-07" → "12月7日（月）"
export function formatJa(dateStr) {
  const d = parse(dateStr);
  return `${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS[d.getDay()]}）`;
}
