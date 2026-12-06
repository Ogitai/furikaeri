// ホーム画面のアイコン（PNG）を作るスクリプト
// 使い方: node tools/make-icons.mjs  →  icons/icon-180.png と icons/icon-512.png ができる
// 落ち着いた緑の背景に、白い輪を1つ描く。外部のパッケージは使わない。
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BG = [0x2f, 0x6b, 0x5b];
const FG = [0xff, 0xfd, 0xf9];

// PNG の各かたまりの最後につける CRC（壊れていないかの確認用の数）
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function makeIcon(size) {
  const cx = size / 2;
  const outer = size * 0.30; // 輪の外側の半径
  const inner = size * 0.20; // 輪の内側の半径
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 4); // 先頭の 0 は「フィルタなし」の印
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cx);
      // 輪の中にどれだけ入っているか（ふちを1ピクセルぶんなめらかにする）
      const t = Math.max(0, Math.min(1, outer - d + 0.5)) * Math.max(0, Math.min(1, d - inner + 0.5));
      for (let i = 0; i < 3; i++) row[1 + x * 4 + i] = Math.round(BG[i] + (FG[i] - BG[i]) * t);
      row[1 + x * 4 + 3] = 255;
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 1色あたり8ビット
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync(path.join(root, "icons"), { recursive: true });
for (const size of [180, 512]) {
  const file = path.join(root, "icons", `icon-${size}.png`);
  writeFileSync(file, makeIcon(size));
  console.log("wrote", path.relative(root, file));
}
