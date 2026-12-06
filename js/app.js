// アプリ全体のまとめ役
// データを読み込み、どの画面を出すかを決めて、各画面に必要なもの（ctx）を渡す。
import { loadData, saveData } from "./store.js";
import { recordDateFor } from "./dates.js";
import { h } from "./dom.js";
import { renderToday } from "./views/today.js";
import { renderHistory } from "./views/history.js";

const main = document.getElementById("main");
const tabButtons = document.querySelectorAll(".tabs button");

function currentDay() {
  return recordDateFor(new Date());
}

const state = {
  data: loadData(localStorage),
  tab: "today",
  date: currentDay(),
  lastToday: currentDay(),
};

function placeholder(root) {
  root.append(h("p", { class: "empty" }, "準備中"));
}

const views = {
  today: renderToday,
  history: renderHistory,
  settings: placeholder,
};

const ctx = {
  get data() { return state.data; },
  get date() { return state.date; },
  get today() { return currentDay(); },
  save() {
    try {
      saveData(localStorage, state.data);
    } catch {
      alert("保存できませんでした");
    }
  },
  setDate(date) {
    state.date = date;
    render();
  },
  go(tab, date) {
    state.tab = tab;
    if (date) state.date = date;
    render();
    window.scrollTo(0, 0);
  },
  replaceData(data) {
    state.data = data;
    ctx.save();
    render();
  },
};

function render() {
  main.replaceChildren();
  for (const b of tabButtons) {
    b.setAttribute("aria-current", b.dataset.tab === state.tab ? "page" : "false");
  }
  views[state.tab](main, ctx);
}

for (const b of tabButtons) {
  b.addEventListener("click", () => {
    const tab = b.dataset.tab;
    ctx.go(tab, tab === "today" ? currentDay() : undefined);
  });
}

// 開いたまま日付が変わったら（朝4時をこえたら）、今日の画面を新しい日にする
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  const now = currentDay();
  if (now === state.lastToday) return;
  if (state.date === state.lastToday) state.date = now;
  state.lastToday = now;
  render();
});

render();
