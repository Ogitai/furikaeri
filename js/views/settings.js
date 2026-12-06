// 「設定」の画面：評価の項目の編集と、バックアップ
import { h } from "../dom.js";
import {
  addItem, renameItem, removeItem, moveItem,
  exportText, importText, markBackedUp,
} from "../store.js";
import { formatJa } from "../dates.js";

export function renderSettings(root, ctx) {
  renderItemEditor(root, ctx);
  renderBackup(root, ctx);
}

// ---- 評価の項目 ----
function renderItemEditor(root, ctx) {
  const list = h("ul", { class: "item-edit" });

  function draw() {
    const items = ctx.data.items;
    list.replaceChildren(
      ...items.map((item, i) => {
        // 長い名前も全部見えるように、折り返す入力欄にする（改行は入れさせない）
        const input = h("textarea", {
          class: "name-edit",
          rows: 1,
          value: item.name,
          "aria-label": `項目${i + 1}の名前`,
          oninput: () => {
            input.value = input.value.replace(/\n/g, "");
            grow(input);
          },
          onkeydown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              input.blur();
            }
          },
          onchange: () => {
            const name = input.value.trim();
            if (name === "") {
              input.value = item.name; // 空にはしない
              return;
            }
            renameItem(ctx.data, item.id, name);
            ctx.save();
          },
        });
        const move = (delta) => {
          moveItem(ctx.data, item.id, delta);
          ctx.save();
          draw();
        };
        return h("li", {},
          input,
          h("button", { type: "button", class: "icon", "aria-label": "上へ", disabled: i === 0, onclick: () => move(-1) }, "↑"),
          h("button", { type: "button", class: "icon", "aria-label": "下へ", disabled: i === items.length - 1, onclick: () => move(1) }, "↓"),
          h("button", {
            type: "button",
            class: "icon danger",
            onclick: () => {
              if (!confirm(`「${item.name}」を削除しますか？過去の記録には残ります`)) return;
              removeItem(ctx.data, item.id);
              ctx.save();
              draw();
            },
          }, "削除"),
        );
      }),
    );
    requestAnimationFrame(() => list.querySelectorAll(".name-edit").forEach(grow));
  }
  draw();

  const newName = h("input", { type: "text", placeholder: "新しい項目", "aria-label": "新しい項目の名前" });
  const form = h("form", {
    class: "item-add",
    onsubmit: (e) => {
      e.preventDefault();
      const name = newName.value.trim();
      if (name === "") return;
      addItem(ctx.data, name);
      ctx.save();
      newName.value = "";
      draw();
      newName.focus(); // 続けて入れやすいように
    },
  }, newName, h("button", { type: "submit", class: "primary" }, "追加"));

  root.append(h("h2", {}, "評価の項目"), list, form);
}

// 書いた量に合わせて欄の高さをのばす
function grow(ta) {
  ta.style.height = "auto";
  ta.style.height = ta.scrollHeight + (ta.offsetHeight - ta.clientHeight) + "px"; // 枠線の分も足す
}

// ---- バックアップ ----
function renderBackup(root, ctx) {
  const last = h("p", {});
  const showLast = () => {
    const at = ctx.data.lastBackupAt;
    last.textContent = `最後のバックアップ: ${at ? formatJa(at) : "まだしていません"}`;
  };
  showLast();

  const done = () => {
    markBackedUp(ctx.data, ctx.today);
    ctx.save();
    showLast();
  };

  // 書き出し
  const exportBox = h("div", { class: "backup-box", hidden: true });
  const exportButton = h("button", {
    type: "button",
    class: "primary",
    onclick: async () => {
      const text = exportText(ctx.data);
      const area = h("textarea", { readOnly: true, value: text, rows: 4, "aria-label": "書き出した文字" });
      try {
        await navigator.clipboard.writeText(text);
        done();
        exportBox.replaceChildren(area, h("p", { class: "status" }, "コピーしました。メモなどに貼って保存してください"));
      } catch {
        // コピーできないときは、自分で選んでコピーしてもらう
        exportBox.replaceChildren(
          area,
          h("p", { class: "status" }, "選択した文字をコピーしてください"),
          h("button", { type: "button", class: "link", onclick: (e) => { done(); e.target.remove(); } }, "コピーしたので完了"),
        );
        area.focus();
        area.select();
      }
      exportBox.hidden = false;
    },
  }, "書き出し");

  // 読み込み
  const importArea = h("textarea", { rows: 4, placeholder: "書き出した文字をここに貼ります", "aria-label": "読み込む文字" });
  const importStatus = h("p", { class: "status error", hidden: true });
  const importButton = h("button", {
    type: "button",
    class: "primary",
    onclick: () => {
      const text = importArea.value.trim();
      if (text === "") return;
      let data;
      try {
        data = importText(text);
      } catch {
        importStatus.textContent = "読み込めない形式です。書き出した文字をそのまま貼ってください";
        importStatus.hidden = false;
        return;
      }
      if (!confirm("今の記録をすべて置きかえます。よろしいですか？")) return;
      ctx.replaceData(data);
      alert("読み込みました");
    },
  }, "読み込む");

  root.append(
    h("h2", {}, "バックアップ"),
    h("p", { class: "sub" }, "記録はこの iPhone の中だけに保存されています。書き出した文字をメモなどに貼って保存しておくと、機種変更のときなどに元に戻せます。"),
    last,
    exportButton,
    exportBox,
    h("h2", {}, "バックアップから戻す"),
    importArea,
    importStatus,
    h("div", { class: "actions" }, importButton),
  );
}
