// 点数の動きを折れ線グラフ（SVG）で描く
// points: [{ date: "YYYY-MM-DD", score: 0〜100 または null }]（古い日 → 新しい日）
// 記録のない日（null）は線を切る。

const NS = "http://www.w3.org/2000/svg";
const W = 320;
const H = 170;
const PAD = { left: 30, right: 10, top: 12, bottom: 24 };

function el(tag, attrs = {}, text) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text !== undefined) node.textContent = text;
  return node;
}

function shortDate(date) {
  const [, m, d] = date.split("-").map(Number);
  return `${m}/${d}`;
}

export function renderScoreChart(points) {
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + (points.length === 1 ? plotW / 2 : (i * plotW) / (points.length - 1));
  const y = (score) => PAD.top + plotH - (score / 100) * plotH;

  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart", role: "img", "aria-label": "点数の動きのグラフ" });

  // 横線と目もり（0・50・100）
  for (const v of [0, 50, 100]) {
    svg.append(
      el("line", { x1: PAD.left, x2: W - PAD.right, y1: y(v), y2: y(v), class: "chart-grid" }),
      el("text", { x: PAD.left - 6, y: y(v) + 4, "text-anchor": "end", class: "chart-label" }, String(v)),
    );
  }

  // 日付（最初・まん中・最後）
  if (points.length > 0) {
    const marks = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];
    for (const i of marks) {
      svg.append(el("text", { x: x(i), y: H - 6, "text-anchor": "middle", class: "chart-label" }, shortDate(points[i].date)));
    }
  }

  // 折れ線（null の日で切る）
  let d = "";
  let drawing = false;
  points.forEach((p, i) => {
    if (p.score === null) {
      drawing = false;
      return;
    }
    d += `${drawing ? "L" : "M"}${x(i).toFixed(1)},${y(p.score).toFixed(1)} `;
    drawing = true;
  });
  if (d) svg.append(el("path", { d: d.trim(), class: "chart-line" }));

  // 点
  points.forEach((p, i) => {
    if (p.score !== null) svg.append(el("circle", { cx: x(i), cy: y(p.score), r: 3.5, class: "chart-dot" }));
  });

  return svg;
}
