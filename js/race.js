// DinoPixel - carrera del día: el mismo recorrido y el mismo animal para todos, con las siluetas de los mejores.
// Classic script: shares the page's global scope with the other js/ files, loaded in order by index.html.
'use strict';

/* ---------- race of the day ---------- */
// The server gives the course (a new one at 00:00 UTC) and the animal, yours or not. While `race` is set (progress.js), the shop's gear and upgrades do
// nothing and everybody runs at the speed of their kind of device. Three tries a day; each one is spent when it starts. The runs pay coins and count for the
// quests like any other, but not for your records nor the ranking: the course can be learnt.
const RACE_TRIES = 3, RACE_STEP = 4;                     // RACE_STEP: seconds between two points of your own trace
const raceEl = $('race'), raceBody = $('race-body'), raceMsg = $('race-msg');
let raceT = 0, raceTrace = [], raceNo = 0, raceReq = 0, pendingRace = null;   // raceT: seconds of this run, whatever the speed of the game; raceNo: number of the try going on
const racePace = () => (fine ? 0.8 : 1);                 // as the game comes out of the box: with a mouse, 80 %
const raceLink = () => location.origin + '/?race';

// the tries without an account are counted here (the server counts the others)
function raceUsed(day) { try { const x = JSON.parse(store.get('dp-race', 'null')); return x && x.day === day && Number.isInteger(x.n) ? x.n : 0; } catch { return 0; } }
const raceLeft = (d) => (d.left === null ? Math.max(0, RACE_TRIES - raceUsed(d.day)) : d.left);
const triesText = (n) => (n === 0 ? L('No te quedan intentos: mañana hay otra', 'No tries left: there is another one tomorrow') : n === 1 ? L('Te queda 1 intento', '1 try left') : L('Te quedan ' + n + ' intentos', n + ' tries left'));

/* ---------- running it ---------- */
async function enterRace() {
  raceMsg.textContent = L('Preparando el recorrido...', 'Getting the course ready...'); $('race-go').disabled = true;
  const r = await api('/api/race/course');
  $('race-go').disabled = false;
  if (raceEl.hidden) return;                             // closed meanwhile
  const a = r.ok && ANIMALS.find((x) => x.id === r.data.animal);
  if (!a || raceLeft(r.data) <= 0) { raceMsg.textContent = a ? '' : L('Sin conexión. Inténtalo más tarde.', 'No connection. Try again later.'); if (a) loadRace(); return; }
  const d = r.data;
  race = { day: d.day, seed: d.seed, left: raceLeft(d), ends: d.endsAt - d.now + Date.now(), rivals: d.rivals, mine: d.mine, best: d.mine ? d.mine.s : 0, result: null, was: animal, duel };
  animal = a; duel = null;                               // both come back in leaveRace
  raceEl.hidden = true;
  enterGame();
}
function leaveRace() {
  if (!race) return;
  animal = race.was; duel = race.duel; race = null; runNote = '';
  hi = Number(store.get('dp-hi-' + animal.id, '0'));
}
function raceReady() {                                   // before each try: is there one left, and is it still the same day?
  if (race.left > 0 && Date.now() < race.ends) return true;
  exitGame(); openRace();
  return false;
}
function raceToken() {                                   // asks for the signed token, which spends the try
  const mine = race, no = ++raceNo;
  raceT = 0; raceTrace = []; race.left--; race.result = null;
  api('/api/start?m=race&d=' + race.day + (runFirst ? '&f=1' : '')).then((r) => {
    if (r.ok && !account) store.set('dp-race', JSON.stringify({ day: mine.day, n: raceUsed(mine.day) + 1 }));
    if (race !== mine || raceNo !== no) return;
    if (r.ok) { runToken = r.data.t; if (r.data.left !== null) mine.left = r.data.left; return; }
    if (r.data.error === 'tries') mine.left = 0; else if (r.data.error === 'day') mine.ends = 0; else mine.left++;
    mine.off = r.data.error === 'tries' || r.data.error === 'day' ? r.data.error : 'offline';
    banner = { text: noteText('race-' + mine.off), t: 260 };
    if (state === 'over') runNote = 'race-' + mine.off;
  });
  race.off = null;
}
function raceStep(dt) {                                  // every frame of the run
  raceT += dt / 60;
  if (raceT >= (raceTrace.length + 1) * RACE_STEP) raceTrace.push([raceT, Math.floor(score)]);
  const k = 1 - Math.exp(-dt / 60 / RACE_EASE);
  raceField().forEach(({ g, pts }) => {
    const gap = pts - score;
    if (g.no !== raceNo) { g.no = raceNo; g.mid = g.gap = gap; }   // first frame of this try
    g.mid += (gap - g.mid) * k; g.gap += (g.mid - g.gap) * k;
  });
}
function raceEnd() {                                     // the run is over
  const s = Math.floor(score);
  if (s > race.best) { race.best = s; race.mine = { s, t: [...raceTrace, [raceT, s]] }; }
  if (race.off) runNote = 'race-' + race.off;
  if (!runToken || s < 1 || !RANKED) return;
  const run = { race: true, t: runToken, score: s, r: Math.round(raceT * 10) / 10 };
  runToken = null;
  if (account) { sendRace(run); return; }
  if (!pendingRace || run.score > pendingRace.score) pendingRace = run;
  if (!nagged) {
    nagged = true;
    setTimeout(() => { if (inGame && state === 'over' && acctEl.hidden && !account) openAcct(L('¡Buena carrera! Entra con Nostr para salir en la clasificación.', 'Nice race! Log in with Nostr to enter the board.')); }, 700);
  }
}
const raceNote = (error) => (error === 'out' ? 'out' : error === 'closed' || error === 'tries' ? 'race-' + error : '');
async function sendRace(run) {
  const pk = account && account.pubkey, no = raceNo, { race: _, ...body } = run, r = await api('/api/race', body), here = race && raceNo === no;
  if (here) runNote = r.data.held ? 'held' : raceNote(r.data.error);
  if (r.ok) { if (here) { race.result = r.data; refreshRivals(); } flushQueue(); }
  else if (r.status === 401) { sessionLost(); pendingRace = run; }
  else if (pk && retryable(r)) queueRun(run, pk);
  return r;
}
async function refreshRivals() {                         // somebody may have run meanwhile
  const mine = race, r = await api('/api/race/course');
  if (race !== mine || !r.ok || r.data.day !== mine.day) return;
  mine.rivals = r.data.rivals;
  if (r.data.mine && r.data.mine.s > mine.best) { mine.mine = r.data.mine; mine.best = r.data.mine.s; }
}

/* ---------- the rivals, where they were at this second of their run ---------- */
// Points come in jumps (a coin at x3 is 30 at once) and what is known of the rivals is a point every few seconds, so the raw difference would throw them back
// and forth. What is drawn is that difference eased twice (raceStep), at fewer px per point than the record's ghost; the place in the bar is always the exact one.
const RACE_PX = 2, RACE_EASE = 0.4;                      // px per point; seconds of each easing
const gapOf = ({ g, pts }) => (g.no === raceNo ? g.gap : pts - score);
function rivalAt(g) {                                    // [points, already over]
  const t = g.t, n = t.length;
  let i = g.i || 0;
  if (i && t[i - 1][0] > raceT) i = 0;
  while (i < n && t[i][0] <= raceT) i++;
  g.i = i;
  if (i === n) return [g.s, true];
  const [x0, y0] = i ? t[i - 1] : [0, 0], [x1, y1] = t[i];
  return [y0 + (y1 - y0) * (raceT - x0) / (x1 - x0), false];
}
const raceField = () => [...race.rivals.map((g, i) => ({ g, name: duelName(g.n) || '#' + (i + 1) })), ...(race.mine ? [{ g: race.mine, name: L('TÚ, ANTES', 'YOU, BEFORE'), me: true }] : [])]
  .map((x) => { const [pts, over] = rivalAt(x.g); return { ...x, pts, over }; });
function drawRivals() {
  const look = { pad: 0, frames: animal.frames }, step = Math.floor(animT / 40) % 2;
  raceField().forEach((f, i) => {
    const { name, me, over } = f, x = PX + gapOf(f) * RACE_PX;
    if (x > W + 60 || x < -60) return;
    ctx.globalAlpha = me ? 0.3 : 0.5;
    blit(ghostImg(look.frames[over ? 0 : step]), Math.round(x), GROUND - SP * S, SP * S, SP * S);
    ctx.globalAlpha = 0.75;
    if (Math.abs(x - PX) > 30) pixText(name, Math.round(x) + SP * S / 2, GROUND - SP * S - 16 - (i % 3) * 16, 2, 'center', me ? '#ffffff' : '#ffd23f');
    ctx.globalAlpha = 1;
  });
}
function drawTrack(y) {                                  // everybody at once, under the HUD: the last one on the left, the first on the right
  const f = raceField(), all = [...f.map((x) => score + gapOf(x)), score], hiP = Math.max(...all), loP = Math.min(Math.min(...all), hiP - 300);
  const place = 1 + f.filter((x) => !x.me && x.pts > score).length, text = '#' + place + ' / ' + (1 + race.rivals.length), tw = text.length * 12 - 2;
  const len = Math.min(240, W - insetL - insetR - tw - 50), x0 = Math.round(insetL + (W - insetL - insetR - tw - 14 - len) / 2), bar = x0 + tw + 14, at = (p) => Math.round(bar + (len - 8) * (p - loP) / (hiP - loP));
  pixText(text, x0, y, 2, 'left', place === 1 ? '#ffd23f' : '#ffffff');
  ctx.fillStyle = 'rgba(10,10,30,.55)'; ctx.fillRect(bar - 4, y - 1, len + 8, 16);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(bar, y + 6, len, 2);
  f.forEach((x) => { ctx.fillStyle = x.me ? '#9aa0d0' : x.over ? '#ff8a80' : '#ffffff'; ctx.fillRect(at(score + gapOf(x)), y + 3, 6, 8); });
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(at(score), y + 1, 8, 12);
  return 20;
}
function raceLines() {                                   // for the end of a run
  const l = [], r = race.result, n = num(race.best);
  if (r && r.rank) l.push([L('Carrera del día: #', 'Race of the day: #') + r.rank + L(' de ', ' of ') + r.total + L(' - tu mejor: ', ' - your best: ') + num(r.best), '#7fd0ff']);
  else l.push([L('Carrera del día - tu mejor: ', 'Race of the day - your best: ') + n, '#7fd0ff']);
  l.push([triesText(race.left), race.left ? '#ffffff' : '#ffd23f']);
  return l;
}

/* ---------- its screen ---------- */
function openRace() { raceMsg.textContent = ''; raceEl.hidden = false; loadRace(); $('race-close').focus(); }
function closeRace() { raceEl.hidden = true; raceReq++; $('race-btn').focus(); }
async function loadRace() {
  const mine = ++raceReq, say = (t) => { const p = document.createElement('p'); p.className = 'note'; p.textContent = t; raceBody.replaceChildren(p); };
  $('race-go').hidden = true; $('race-login').hidden = true;
  say(L('Cargando...', 'Loading...'));
  const r = await api('/api/race');
  if (mine !== raceReq) return;
  if (!r.ok) { say(r.status === 0 ? L('Sin conexión. Inténtalo más tarde.', 'No connection. Try again later.') : L('No se pudo cargar la carrera.', 'The race could not be loaded.')); return; }
  renderRace(r.data);
}
function raceRow(tbl, { r, n, p, s, me }) {
  const tr = tbl.insertRow(), who = tr.insertCell(), pts = document.createElement('td');
  if (me) tr.className = 'me';
  who.textContent = '#' + r;
  const nc = tr.insertCell(); nc.className = 'who';
  if (p) nc.append(avatar(p, 18));
  nc.append(n);                                          // as text: names are never interpreted as HTML
  pts.textContent = num(s); tr.append(pts);
}
function renderRace(d) {
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const a = ANIMALS.find((x) => x.id === d.animal), left = raceLeft(d), y = d.yesterday, won = y.rows[0], ya = ANIMALS.find((x) => x.id === y.animal);
  const tbl = el('table', 'lb');
  d.rows.forEach((x) => raceRow(tbl, x));
  if (d.me && !d.rows.some((x) => x.me)) { const c = tbl.insertRow().insertCell(); c.colSpan = 3; c.className = 'sep'; c.textContent = '...'; raceRow(tbl, d.me); }
  raceBody.replaceChildren(
    el('div', 'race-top', spriteCanvas(a.frames[0], 4), el('div', '', el('p', 'goal', L('Hoy corre: ', 'Running today: ') + a.name), el('p', '', ABILITY[a.id][0] + ': ' + ABILITY[a.id][1]),
      el('p', 'left', triesText(left)), el('p', 'note', L('Termina en ', 'Ends in ') + countdown(Date.now() + d.endsAt - d.now)))),
    ...(d.out || d.held ? [el('p', 'note', d.out ? noteText('out') : noteText('held') + ' (' + num(d.held) + ')')] : []),
    d.rows.length ? tbl : el('p', 'note', L('Hoy aún no ha corrido nadie. ¡Sé el primero!', 'Nobody has run today yet. Be the first!')),
    ...(d.total > d.rows.length ? [el('p', 'note', num(d.total) + L(' corredores', ' runners'))] : []),
    ...(won ? [el('p', 'note won', L('Ayer ganó ', 'Yesterday\'s winner: ') + won.n + L(' con ', ' with ') + num(won.s) + L(' puntos (', ' points (') + ya.name + ')')] : []),
    el('p', 'note', L('Los mismos obstáculos y el mismo animal para todos, aunque no lo tengas. Tres intentos al día, cuenta el mejor, y se gastan al empezar. Sin accesorios ni mejoras de la tienda. No cuenta para el ranking ni para tus récords; las monedas y las pruebas, sí.',
      'The same obstacles and the same animal for everybody, even if you do not have it. Three tries a day, the best one counts, and each is spent when it starts. Shop gear and upgrades do nothing. It does not count for the ranking or your records; coins and quests do.')));
  raceBody.scrollTop = 0;
  $('race-go').hidden = left <= 0 || d.out || !RANKED; $('race-go').disabled = false;
  $('race-login').hidden = !!account;
  if (!$('race-go').hidden && !raceEl.hidden && acctEl.hidden) $('race-go').focus();
}
$('race-btn').addEventListener('click', openRace);
$('race-go').addEventListener('click', enterRace);
$('race-close').addEventListener('click', closeRace);
$('race-login').addEventListener('click', () => openAcct(L('Entra con Nostr para salir en la clasificación.', 'Log in with Nostr to enter the board.')));
if (new URLSearchParams(location.search).has('race')) {   // the link people share
  const u = new URL(location.href); u.searchParams.delete('race'); history.replaceState(null, '', u);
  document.addEventListener('DOMContentLoaded', openRace, { once: true });
}
