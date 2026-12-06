// 「履歴」の画面：点数のグラフ、低い項目、日ごとの一覧
import { h } from "../dom.js";
import { dailyScores, itemAverages, recordList } from "../stats.js";
import { formatJa } from "../dates.js";
import { renderScoreChart } from "../chart.js";

export function renderHistory(root, ctx) {
  const data = ctx.data;
  const today = ctx.today;
  const list = recordList(data);

  if (list.length === 0) {
    root.append(h("p", { class: "empty" }, "まだ記録がありません"));
    return;
  }

  // 点数の動き
  root.append(
    h("h2", {}, "点数の動き（直近30日）"),
    h("div", { class: "chart-box" }, renderScoreChart(dailyScores(data, today, 30))),
  );

  // 直近7日で低い項目
  const averages = itemAverages(data, today, 7);
  root.append(h("h2", {}, "直近7日で低い項目"));
  if (averages.length === 0) {
    root.append(h("p", { class: "sub" }, "この7日間はまだ評価がありません"));
  } else {
    root.append(
      h("ul", { class: "avg-list" },
        averages.map((a) =>
          h("li", {},
            h("span", { class: "avg-name" }, a.name),
            h("span", { class: "avg-value" }, `平均 ${a.avg.toFixed(1)}`),
          ),
        ),
      ),
    );
  }

  // 日ごとの一覧（押すとその日を開く）
  root.append(
    h("h2", {}, "日ごとの記録"),
    h("ul", { class: "day-list" },
      list.map((r) =>
        h("li", {},
          h("button", { type: "button", onclick: () => ctx.go("today", r.date) },
            h("span", {}, formatJa(r.date)),
            h("span", { class: "day-score" }, r.score === null ? "—" : `${r.score}点`),
          ),
        ),
      ),
    ),
  );
}
