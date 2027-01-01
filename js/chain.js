// DinoPixel - bloques: las monedas recogidas se cierran en bloques enlazados, como en una cadena de bloques.
// Classic script: shares the page's global scope with the other js/ files, loaded in order by index.html.
'use strict';

/* ---------- SHA-256 (synchronous: crypto.subtle only has an async one) ---------- */
const SHA_K = new Int32Array(64), SHA_0 = new Int32Array(8), shaW = new Int32Array(64);
{
  const primes = [];
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
  const frac = (x) => (x - Math.floor(x)) * 2 ** 32 | 0;
  primes.forEach((p, i) => { SHA_K[i] = frac(Math.cbrt(p)); if (i < 8) SHA_0[i] = frac(Math.sqrt(p)); });
}
function shaBlock(h, m) {                                // one 64-byte block (ASCII codes) on top of the state h
  const w = shaW;
  for (let i = 0; i < 16; i++) w[i] = m[i * 4] << 24 | m[i * 4 + 1] << 16 | m[i * 4 + 2] << 8 | m[i * 4 + 3];
  for (let i = 16; i < 64; i++) {
    const x = w[i - 15], y = w[i - 2];
    w[i] = w[i - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + w[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0;
  }
  let [a, b, c, d, e, f, g, k] = h;
  for (let i = 0; i < 64; i++) {
    const t = k + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + SHA_K[i] + w[i] | 0;
    const u = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0;
    k = g; g = f; f = e; e = d + t | 0; d = c; c = b; b = a; a = t + u | 0;
  }
  return [h[0] + a | 0, h[1] + b | 0, h[2] + c | 0, h[3] + d | 0, h[4] + e | 0, h[5] + f | 0, h[6] + g | 0, h[7] + k | 0];
}
const shaHex = (h) => h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');

/* ---------- the chain ---------- */
// Decoration: the coins count when you pick them up, as always; blocks give nothing. Every BLOCK_COINS coins collected (stats.coins) make a block,
// so the height comes from the coins: whoever had some before this existed starts with those blocks already counted (base), without details.
// What is hashed: previous hash (64 characters: exactly one SHA-256 block, worked out once) + '|height|animal|score|seconds|nonce'.
// The hash has to start with BLOCK_ZEROS: ~4096 tries, a few ms, in small bites so that no frame is late.
const BLOCK_COINS = 21, BLOCK_ZEROS = '000', CHAIN_KEEP = 40, CHAIN_BITE = 300;   // CHAIN_KEEP: blocks kept with their details
const ZERO_HASH = '0'.repeat(64);
const blocksOf = (coins) => Math.max(0, Math.floor(coins / BLOCK_COINS)) || 0;
const newChain = () => ({ base: blocksOf(stats.coins), prev: ZERO_HASH, blocks: [] });   // prev: hash before the first one kept; blocks: [height, animal, score, seconds, nonce, hash]
function loadChain() {
  try {
    const c = JSON.parse(store.get('dp-chain', 'null')), hash = (x) => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
    if (c && Number.isInteger(c.base) && c.base >= 0 && hash(c.prev) && Array.isArray(c.blocks) && c.blocks.every((b, i) => Array.isArray(b) && b[0] === c.base + i + 1 && ANIMALS.some((a) => a.id === b[1]) && [b[2], b[3], b[4]].every(Number.isFinite) && hash(b[5]))) return c;
  } catch { /* damaged: a new one */ }
  return newChain();
}
let chain = loadChain(), chainQ = [], chainTimer = null, chainRun = 0, chainFlash = 0;   // chainQ: blocks full but not sealed yet; chainRun: sealed in this run
const chainTip = () => chain.base + chain.blocks.length;
const chainLast = () => (chain.blocks.length ? chain.blocks[chain.blocks.length - 1][5] : chain.prev);
const codes = (s) => Array.from(s, (c) => c.charCodeAt(0));
const blockText = ([h, a, s, t]) => '|' + h + '|' + a + '|' + s + '|' + t + '|';
function blockHash(mid, text, nonce) {                   // mid: the state after the previous hash
  const m = codes(text + nonce), bits = (64 + m.length) * 8;
  m.push(0x80); while (m.length < 60) m.push(0);
  m.push(bits >> 24 & 255, bits >> 16 & 255, bits >> 8 & 255, bits & 255);
  return shaBlock(mid, m);
}
function chainSeal(tries) {                              // works on the first one waiting; true: sealed
  const j = chainQ[0];
  j.mid = j.mid || shaBlock(SHA_0, codes(chainLast())); j.nonce = j.nonce || 0;
  const text = blockText(j.data);
  for (; tries > 0; tries--) {
    const h = blockHash(j.mid, text, j.nonce);
    if (h[0] >>> 20 === 0) {                             // BLOCK_ZEROS
      chain.blocks.push([...j.data, j.nonce, shaHex(h)]);
      while (chain.blocks.length > CHAIN_KEEP) { chain.prev = chain.blocks.shift()[5]; chain.base++; }
      chainQ.shift(); if (j.run) chainRun++;
      if (persist.on) store.set('dp-chain', JSON.stringify(chain));
      return true;
    }
    j.nonce++;
  }
  return false;
}
function chainPump() {
  if (chainTimer || !chainQ.length) return;
  chainTimer = setTimeout(() => {
    chainTimer = null;
    if (!chainQ.length) return;
    const run = chainQ[0].run;
    if (chainSeal(CHAIN_BITE) && !chainQ.length && run && state === 'running') blockMined();
    chainPump();
  }, 16);
}
const chainFlush = () => { while (chainQ.length) chainSeal(1e6); };   // before saving, or before something that must not find it half done
function blockMined() {
  chainFlash = 40;
  sfx.block();
  if (!maze) popup(L('Bloque #', 'Block #') + chainTip() + L(' minado!', ' mined!'), '#ff9f43');
  tip('block');
}
function chainCoins(run) {                               // the coins changed: queue the blocks they fill
  if (zenStats) return;
  const want = blocksOf(stats.coins), have = chainTip() + chainQ.length;
  if (want < have || want - have > CHAIN_KEEP) { chain = newChain(); chainQ = []; return; }   // another save, or too many coins from elsewhere: count them without details
  for (let h = have + 1; h <= want; h++) chainQ.push({ data: [h, animal.id, run ? Math.floor(score) : 0, Math.floor(Date.now() / 1000)], run });
  chainPump();
}
function chainCheck() {                                  // height of the first kept block that does not match, or 0
  let prev = chain.prev;
  for (const b of chain.blocks) {
    const x = shaHex(blockHash(shaBlock(SHA_0, codes(prev)), blockText(b), b[4]));
    if (x !== b[5] || !x.startsWith(BLOCK_ZEROS)) return b[0];
    prev = x;
  }
  return 0;
}
function drawBlock(x, y, s) {                            // the block being filled, next to the coins of the run
  const k = chainFlash > 0 ? 1 : (stats.coins % BLOCK_COINS) / BLOCK_COINS, f = Math.round((s - 4) * k);
  ctx.fillStyle = '#3a2410'; ctx.fillRect(x, y, s, s);
  ctx.fillStyle = '#ffd9a8'; ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
  ctx.fillStyle = chainFlash > 0 && Math.floor(chainFlash / 6) % 2 ? '#ffffff' : '#ff9f43'; ctx.fillRect(x + 2, y + s - 2 - f, s - 4, f);
  if (chainFlash > 0 && !paused) chainFlash--;
}

/* ---------- its screen: a tab inside Logros ---------- */
function renderChain(body) {
  chainFlush();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const tip = chainTip(), full = (zenStats ? JSON.parse(zenStats).coins : stats.coins) % BLOCK_COINS, bad = chainCheck();
  const box = el('div', 'blocks'), next = el('div', 'block next'), np = el('p');
  const bar = el('div', 'bar'), fill = el('div'); fill.style.width = Math.floor(100 * full / BLOCK_COINS) + '%'; bar.appendChild(fill);
  np.append(el('em', '', L('Bloque #', 'Block #') + num(tip + 1)), el('br'), L('Llenándose: ', 'Filling up: ') + full + ' / ' + BLOCK_COINS + L(' monedas', ' coins'), bar);
  next.appendChild(np); box.appendChild(next);
  [...chain.blocks].reverse().forEach(([h, a, s, t, , x], i, all) => {
    const b = el('div', 'block' + (bad && h >= bad ? ' broken' : '')), p = el('p'), prev = all[i + 1] ? all[i + 1][5] : chain.prev, cut = (v) => v.slice(0, 10) + '…' + v.slice(-6);
    p.append(el('em', '', L('Bloque #', 'Block #') + num(h)), el('br'),
      new Date(t * 1000).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + (s ? ' - ' + num(s) + L(' puntos', ' points') : ''), el('br'),
      el('span', 'hash', cut(x)), el('br'), el('span', 'hash prev', (prev === ZERO_HASH ? L('Primero de la cadena', 'First of the chain') : L('Anterior ', 'Previous ') + cut(prev))));
    p.title = x;
    b.append(spriteCanvas(ANIMALS.find((y) => y.id === a).frames[0], 2), p); box.appendChild(b);
  });
  const note = (text, cls) => el('p', 'note' + (cls ? ' ' + cls : ''), text);
  body.replaceChildren(
    note(L('Cada ' + BLOCK_COINS + ' monedas que recoges cierran un bloque, enlazado con el anterior por su hash. Es un adorno: tus monedas siguen en el monedero.', 'Every ' + BLOCK_COINS + ' coins you collect seal a block, linked to the previous one by its hash. It is just for show: your coins stay in your wallet.')),
    ...(chain.blocks.length ? [bad ? note(L('La cadena está rota en el bloque #', 'The chain is broken at block #') + num(bad) + '.', 'bad') : note(L('Cadena comprobada: todo encaja.', 'Chain checked: everything fits.'), 'good')] : []),
    box,
    ...(chain.base ? [note(chain.blocks.length ? L('Los bloques #1 a #' + num(chain.base) + ' también cuentan, sin detalles.', 'Blocks #1 to #' + num(chain.base) + ' count too, without details.') : L('Ya tienes ' + num(chain.base) + ' bloques por las monedas que habías recogido. Los nuevos saldrán aquí.', 'You already have ' + num(chain.base) + ' blocks from the coins you had collected. New ones will show up here.'))] : []),
    note(L('Son monedas de juego: no valen dinero ni se pueden cambiar por nada fuera de él.', 'These are game coins: they are worth no money and cannot be exchanged for anything outside the game.')));
  return tip;
}
addEventListener('load', () => chainCoins(false));                                       // coins saved without their block (the app closed at a bad moment, or another device had an older version)
