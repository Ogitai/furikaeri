// アプリ全体のまとめ役
// データを読み込み、どの画面を出すかを決めて、各画面に必要なもの（ctx）を渡す。
import { loadData, saveData } from "./store.js";
import { recordDateFor } from "./dates.js";
import { renderToday } from "./views/today.js";
import { renderHistory } from "./views/history.js";
import { renderSettings } from "./views/settings.js";

const main = document.getElementById("main");
const tabButtons = document.querySelectorAll(".tabs button");

function currentDay() {
  return recordDateFor(new Date());
}

const data = loadData(localStorage);
const state = {
  data,
  tab: data.items.length === 0 ? "settings" : "today", // 項目がまだなければ設定から始める
  date: currentDay(),
  lastToday: currentDay(),
};

const views = {
  today: renderToday,
  history: renderHistory,
  settings: renderSettings,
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

// 電波がなくても開けるようにする（sw.js）
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
