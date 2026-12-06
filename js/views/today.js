// 「今日」の画面：項目ごとの 1〜5 と、よかったところ・反省するところ
import { h } from "../dom.js";
import { calcScore, SKIP } from "../score.js";
import { itemsForDate, setRating, setNote, needsBackup } from "../store.js";
import { formatJa, shiftDate } from "../dates.js";

const CHOICES = [1, 2, 3, 4, 5, SKIP];

export function renderToday(root, ctx) {
  const date = ctx.date;
  const today = ctx.today;
  const isToday = date === today;

  // ホーム画面のアイコンから開いていないとき（Safari で開いたとき）は一言出す
  const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  if (!standalone) {
    root.append(h("p", { class: "banner" }, "記録は、ホーム画面に追加したアイコンから開いてください（Safari で開いたときとは保存場所が別です）"));
  }

  // ---- 日付の切りかえ ----
  root.append(
    h("header", { class: "day-head" },
      h("button", { type: "button", class: "nav", "aria-label": "前の日", onclick: () => ctx.setDate(shiftDate(date, -1)) }, "＜"),
      h("div", { class: "day" },
        h("div", { class: "date" }, formatJa(date)),
        isToday
          ? h("div", { class: "sub" }, "今日")
          : h("button", { type: "button", class: "link sub", onclick: () => ctx.setDate(today) }, "今日にもどる"),
      ),
      h("button", { type: "button", class: "nav", "aria-label": "次の日", disabled: date >= today, onclick: () => ctx.setDate(shiftDate(date, 1)) }, "＞"),
    ),
  );

  // ---- 点数 ----
  const scoreNum = h("div", { class: "score", "aria-live": "polite" });
  root.append(
    h("section", { class: "score-card" },
      scoreNum,
      h("p", { class: "hint" }, "どの項目も 5 がいい状態です"),
    ),
  );

  if (needsBackup(ctx.data, today)) {
    root.append(h("button", { type: "button", class: "notice", onclick: () => ctx.go("settings") }, "バックアップしましょう（設定からできます）"));
  }

  // ---- 項目 ----
  const itemsBox = h("div");
  const pending = h("p", { class: "pending" }, "まだつけていない項目があります");
  root.append(itemsBox, pending);

  function itemRow(entry) {
    return h("div", { class: "item" },
      h("p", { class: "item-name" }, entry.name),
      h("div", { class: "rates", role: "group", "aria-label": entry.name },
        CHOICES.map((value) =>
          h("button", {
            type: "button",
            class: value === SKIP ? "rate skip" : "rate",
            "aria-pressed": String(entry.rating === value),
            onclick: () => {
              // 選んでいるボタンをもう一度押すと未入力に戻す
              setRating(ctx.data, date, entry.id, entry.rating === value ? null : value);
              ctx.save();
              refresh();
            },
          }, value === SKIP ? "今日はなし" : String(value)),
        ),
      ),
    );
  }

  // 点数と項目だけを描き直す（文章の欄は入力中なので描き直さない）
  function refresh() {
    const entries = itemsForDate(ctx.data, date);
    const { score, unrated } = calcScore(entries.map((e) => e.rating));
    scoreNum.replaceChildren(score === null ? "—" : String(score), score === null ? "" : h("small", {}, "点"));

    if (entries.length === 0) {
      itemsBox.replaceChildren(
        h("div", { class: "empty" },
          h("p", {}, "まず設定で項目を入れてください"),
          h("button", { type: "button", class: "primary", onclick: () => ctx.go("settings") }, "設定をひらく"),
        ),
      );
    } else {
      itemsBox.replaceChildren(...entries.map(itemRow));
    }
    pending.hidden = !(entries.length > 0 && unrated > 0);
  }
  refresh();

  // ---- よかったところ・反省するところ ----
  const rec = ctx.data.records[date];
  for (const [field, label] of [["good", "よかったところ"], ["bad", "反省するところ"]]) {
    const ta = h("textarea", {
      id: `note-${field}`,
      rows: 4,
      value: rec ? rec[field] : "",
      oninput: () => {
        setNote(ctx.data, date, field, ta.value);
        ctx.save();
        grow(ta);
      },
    });
    root.append(h("div", { class: "field" }, h("label", { htmlFor: ta.id }, label), ta));
    requestAnimationFrame(() => grow(ta));
  }
}

// 書いた量に合わせて欄の高さをのばす
function grow(ta) {
  ta.style.height = "auto";
  ta.style.height = ta.scrollHeight + (ta.offsetHeight - ta.clientHeight) + "px"; // 枠線の分も足す
}
