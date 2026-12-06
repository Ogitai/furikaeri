// 画面の部品（HTML の要素）を短く作るための関数
// h("button", { class: "nav", onclick: fn }, "＜") → <button class="nav">＜</button>
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
    else if (key === "class") el.className = value;
    else if (key in el) el[key] = value; // value, disabled, id など
    else el.setAttribute(key, value === true ? "" : String(value)); // aria-* など
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
