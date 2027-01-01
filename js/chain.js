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
const blockRedo = (prev, b) => shaHex(blockHash(shaBlock(SHA_0, codes(prev)), blockText(b), b[4]));   // the hash its data gives now
function chainCheck(c = chain) {                         // height of the first kept block that does not match, or 0
  let prev = c.prev;
  for (const b of c.blocks) {
    const x = blockRedo(prev, b);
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

/* ---------- the explorer: a tab inside Logros ---------- */
// A row of cubes, the newest first after the one being filled, and the card of the chosen one. It only reads the chain:
// "What if I cheat?" changes the score of a block in a copy that is never saved, to see what breaks.
let chainSel = 0;                                        // height of the chosen block
const CHEAT = 1000;                                      // points added by the trick
const blockEl = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k !== null)); return e; };
function agoText(t) {                                    // seconds since 1970 -> "hace 5 min"
  const s = Math.max(0, Math.floor(Date.now() / 1000) - t), [n, u] = s < 60 ? [0, ''] : s < 3600 ? [s / 60, 'min'] : s < 86400 ? [s / 3600, 'h'] : [s / 86400, 'd'];
  return u ? L('hace ', '') + num(Math.floor(n)) + ' ' + u + L('', ' ago') : L('ahora', 'now');
}
const spanText = (s) => (s < 60 ? s + ' s' : s < 3600 ? Math.floor(s / 60) + ' min' : s < 86400 ? Math.floor(s / 3600) + ' h' : Math.floor(s / 86400) + ' d');
const CUBE = 28, CUBE_D = 5;                             // front face and depth, in pixels of the drawing
function cubeCanvas(kind, img, fill) {                   // kind: 'ok', 'bad', 'next' (fill: 0-1) or 'old'
  const c = document.createElement('canvas'), g = c.getContext('2d'), S = CUBE, D = CUBE_D;
  const [face, top, side] = { ok: ['#ff9f43', '#ffc98a', '#b8641c'], bad: ['#c23b32', '#ff8a80', '#7a1f1a'], next: ['#3a3f7a', '#565ca6', '#23264d'], old: ['#4a4f86', '#666cab', '#2d315f'] }[kind];
  c.width = S + D; c.height = S + D;
  for (let i = 0; i < D; i++) {                          // top and right sides, one step per pixel
    g.fillStyle = top; g.fillRect(D - i, i, S, 1);
    g.fillStyle = side; g.fillRect(S + D - 1 - i, i, 1, S);
  }
  g.fillStyle = face; g.fillRect(0, D, S, S);
  if (kind === 'next') { const f = Math.round(S * fill); g.fillStyle = '#ff9f43'; g.fillRect(0, D + S - f, S, f); }
  g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, D, S, 1); g.fillRect(0, D, 1, S);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, D + S - 1, S, 1); g.fillRect(S - 1, D, 1, S);
  if (img) g.drawImage(img, Math.floor((S - img.width) / 2), D + Math.floor((S - img.height) / 2));
  return c;
}
const blockFace = (id, cell) => spriteCanvas(ANIMALS.find((a) => a.id === id).frames[0], cell);
function blockCard(c, h, bad, cheat, go, trick) {        // everything about one block; cheat: height of the changed one, or 0
  const i = h - c.base - 1, [, a, s, t, nonce, x] = c.blocks[i], prev = i ? c.blocks[i - 1][5] : c.prev, broken = bad && h >= bad;
  const jump = (to, icon, text) => { const b = blockEl('button', 'small', text); b.type = 'button'; b.dataset.go = icon; b.disabled = to <= c.base || to > chainTip(); b.addEventListener('click', () => go(to)); return b; };
  const hash = (v, cls = '') => blockEl('span', 'hash' + cls, blockEl('b', '', v.slice(0, BLOCK_ZEROS.length)), v.slice(BLOCK_ZEROS.length));
  const rows = [
    [L('Minado', 'Mined'), new Date(t * 1000).toLocaleString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' (' + agoText(t) + ')'],
    [L('Animal', 'Animal'), ANIMALS.find((y) => y.id === a).name],
    ...(s ? [[L('Puntos', 'Points'), num(s)]] : []),
    [L('Monedas', 'Coins'), L('de la ', '') + num((h - 1) * BLOCK_COINS + 1) + L(' a la ', ' to ') + num(h * BLOCK_COINS)],
    [L('Intentos', 'Tries'), num(nonce + 1) + L(' hasta dar con ', ' until hitting ') + BLOCK_ZEROS],
    ['Hash', hash(x)],
    ...(h === cheat ? [[L('Ahora da', 'Now it gives'), blockEl('span', 'hash wrong', blockRedo(prev, c.blocks[i]))]] : []),
    [L('Anterior', 'Previous'), prev === ZERO_HASH ? L('Ninguno: es el primero de la cadena', 'None: it is the first of the chain') : hash(prev, ' prev')],
  ];
  const tbl = blockEl('table', ''), what = blockEl('button', 'small cheat', L('¿Y si hago trampa?', 'What if I cheat?'));
  what.type = 'button'; what.addEventListener('click', () => trick(h));
  rows.forEach(([k, v]) => { const tr = tbl.insertRow(); tr.insertCell().append(k); tr.insertCell().append(v); });
  return blockEl('div', 'block-card' + (broken ? ' broken' : ''),
    blockEl('div', 'block-top', jump(h + 1, 'newer', L('< Siguiente', '< Next')), blockFace(a, 2), blockEl('em', '', L('Bloque #', 'Block #') + num(h)), jump(h - 1, 'older', L('Anterior >', 'Previous >'))),
    tbl, blockEl('p', 'state', broken ? L('No encaja con la cadena', 'It does not fit the chain') : L('Comprobado: encaja con el anterior', 'Checked: it fits the previous one')),
    bad ? null : what);
}
function cheatNote(h, old, tip, undo) {                  // what the trick broke, and the way back
  const n = tip - h, b = blockEl('button', 'small', L('Deshacer', 'Undo'));
  b.type = 'button'; b.id = 'cheat-undo'; b.addEventListener('click', undo);
  return blockEl('div', 'cheat-note', blockEl('p', '',
    L('Has cambiado los puntos del bloque #', 'You changed the points of block #') + num(h) + L(' de ', ' from ') + num(old) + L(' a ', ' to ') + num(old + CHEAT) + L('. Su hash ya no es el que tenía apuntado, así que se nota. ', '. Its hash is no longer the one written down, so it shows. ')
    + (n ? (n === 1 ? L('También cae el que vino después, que se apoyaba en él', 'The one after it falls too, because it was built on it') : L('También caen los ' + n + ' que vinieron después, que se apoyaban en él', 'The ' + n + ' after it fall too, because they were built on it')) + L(': para colar la trampa habría que volver a minarlos todos.', ': to get away with it, you would have to mine them all again.')
      : L('Es el último de la cadena, así que solo cae él. Prueba con uno más antiguo.', 'It is the last one of the chain, so it falls alone. Try an older one.'))),
    blockEl('p', 'safe', L('Es una copia de prueba: tu cadena no ha cambiado.', 'This is a test copy: your chain has not changed.')), b);
}
function renderChain(body, cheat = 0) {
  chainFlush();
  const c = cheat ? { ...chain, blocks: chain.blocks.map((b) => (b[0] === cheat ? [b[0], b[1], b[2] + CHEAT, ...b.slice(3)] : b)) } : chain;
  const tip = chainTip(), full = (zenStats ? JSON.parse(zenStats).coins : stats.coins) % BLOCK_COINS, bad = chainCheck(c), list = [...c.blocks].reverse();
  const again = (h, focus) => { const s = body.querySelector('.cubes').scrollLeft; renderChain(body, h); body.querySelector('.cubes').scrollLeft = s; body.scrollTop = 0; body.querySelector(focus).focus({ preventScroll: true }); };   // up, where the cubes are
  const note = (text, cls) => blockEl('p', 'note' + (cls ? ' ' + cls : ''), text);
  const strip = blockEl('div', 'cubes'), card = blockEl('div', '');
  const label = (top, low) => [blockEl('em', '', top), blockEl('span', '', low)];
  strip.append(blockEl('div', 'cube next', cubeCanvas('next', null, full / BLOCK_COINS), ...label('#' + num(tip + 1), full + ' / ' + BLOCK_COINS)));
  const go = (h) => {
    chainSel = h;
    strip.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.h === h)));
    card.replaceChildren(blockCard(c, h, bad, cheat, (to) => { const f = document.activeElement && document.activeElement.dataset.go; go(to); slideTo(strip, '[aria-pressed=true]'); const b = f && card.querySelector('[data-go=' + f + ']'); if (b) b.focus(); }, (x) => again(x, '#cheat-undo')));
  };
  list.forEach(([h, a, , t]) => {
    const b = blockEl('button', 'cube' + (bad && h >= bad ? ' broken' : ''), cubeCanvas(bad && h >= bad ? 'bad' : 'ok', blockFace(a, 1)), ...label('#' + num(h), agoText(t)));
    b.type = 'button'; b.dataset.h = h; b.addEventListener('click', () => go(h)); strip.append(b);
  });
  if (chain.base) strip.append(blockEl('div', 'cube old', cubeCanvas('old'), ...label(chain.base > 1 ? '#1-' + num(chain.base) : '#1', L('sin detalles', 'no details'))));
  const gaps = chain.blocks.slice(1).map((b, i) => b[3] - chain.blocks[i][3]).filter((s) => s > 0), fact = (k, v) => blockEl('div', '', blockEl('em', '', v), k);
  const facts = list.length ? blockEl('div', 'facts', fact(L('último bloque', 'latest block'), agoText(list[0][3])), ...(gaps.length ? [fact(L('el más rápido', 'the fastest'), spanText(Math.min(...gaps)))] : []), fact(L('intentos de media', 'tries on average'), num(Math.round(list.reduce((n, b) => n + b[4] + 1, 0) / list.length)))) : null;
  if (list.length) go(chainSel > chain.base && chainSel <= tip ? chainSel : tip);
  body.replaceChildren(
    strip,
    ...(cheat ? [cheatNote(cheat, chain.blocks[cheat - chain.base - 1][2], tip, () => again(0, '.cheat'))] : []),
    ...(list.length ? [card, facts, bad ? note(L('La cadena está rota en el bloque #', 'The chain is broken at block #') + num(bad) + '.', 'bad') : note(L('Cadena comprobada: todo encaja.', 'Chain checked: everything fits.'), 'good')] : []),
    note(L('Cada ' + BLOCK_COINS + ' monedas que recoges cierran un bloque, enlazado con el anterior por su hash. Es un adorno: tus monedas siguen en el monedero.', 'Every ' + BLOCK_COINS + ' coins you collect seal a block, linked to the previous one by its hash. It is just for show: your coins stay in your wallet.')),
    ...(chain.base ? [note(list.length ? L('Los bloques #1 a #' + num(chain.base) + ' también cuentan, sin detalles.', 'Blocks #1 to #' + num(chain.base) + ' count too, without details.') : L('Ya tienes ' + num(chain.base) + ' bloques por las monedas que habías recogido. Los nuevos saldrán aquí.', 'You already have ' + num(chain.base) + ' blocks from the coins you had collected. New ones will show up here.'))] : []),
    note(L('Son monedas de juego: no valen dinero ni se pueden cambiar por nada fuera de él.', 'These are game coins: they are worth no money and cannot be exchanged for anything outside the game.')));
  return tip;
}
addEventListener('load', () => chainCoins(false));                                       // coins saved without their block (the app closed at a bad moment, or another device had an older version)
