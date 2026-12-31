// Draws the app icons (the dino at night, to tell it apart from the original DinoPixel): node scripts/make-icons.mjs
// Browsers keep /icons/* for a year: when the drawing changes, the files need new names (here, index.html, manifest.json and sw.js).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../icons');
const DINO = ['........aaaaaa..', '.......aaaaaaaa.', '.......aakaaaaa.', '.......aaaaaaaa.', '.......aaaaa....', '.......aaaaaaa..', 'a.....aaaaa.....', 'aa...aaaaaaa.a..',
  'aaa.aaaaaaaaaa..', '.aaaaabbbbbbaa..', '..aaabbbbbbaa...', '...aaaaaaaa.....', '....aaaaaa......', '....aa..aa......', '....aa..aa......', '....aaa.aaa.....'];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const C = { a: hex('#4caf50'), b: hex('#b6e388'), k: hex('#1a1a1a'), top: hex('#1b1040'), low: hex('#6a3fb5'), soil: hex('#3b2a5e'), lip: hex('#1c1236'), moon: hex('#ffe9a8'), star: hex('#e9dcff') };
const STARS = new Set(['3,4', '19,3', '4,18', '44,5', '42,20', '39,30', '3,30', '44,33']);

function png(n, color) {
  const raw = Buffer.alloc(n * (n * 3 + 1));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) raw.set(color((x + 0.5) * 48 / n, (y + 0.5) * 48 / n), y * (n * 3 + 1) + 1 + x * 3);
  const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4); data.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(n, 0); head.writeUInt32BE(n, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// the drawing is 48x48 cells; `mask`: smaller, so that it survives being cut to a circle
const night = (mask) => (x, y) => {
  const cell = mask ? 1.5 : 2, foot = 36, ch = DINO[Math.floor((y - foot + 16 * cell) / cell)]?.[Math.floor((x - (mask ? 12 : 8)) / cell)];
  if (ch && ch !== '.') return C[ch];
  if (y >= foot) return C.soil;
  if (y >= foot - 1) return C.lip;
  const X = Math.floor(x) + 0.5, Y = Math.floor(y) + 0.5, mx = mask ? 14.5 : 11.5, my = mask ? 13 : 9.5;
  if (Math.hypot(X - mx, Y - my) < 5.2 && Math.hypot(X - mx + 3, Y - my + 1.6) > 4.4) return C.moon;
  if (STARS.has(Math.floor(x) + ',' + Math.floor(y))) return C.star;
  const t = Math.floor(y / foot * 18) / 18;
  return C.top.map((v, i) => Math.round(v + (C.low[i] - v) * t));
};
for (const [name, n, mask] of [['night-192', 192], ['night-512', 512], ['night-maskable-512', 512, true], ['night-touch-180', 180]]) fs.writeFileSync(path.join(DIR, name + '.png'), png(n, night(mask)));
