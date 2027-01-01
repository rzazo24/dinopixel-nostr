// DinoPixel - ranking online: API, cola sin conexión, pantalla.
// Classic script: shares the page's global scope with the other js/ files, loaded in order by index.html.
'use strict';

/* ---------- online ranking ---------- */
// Backend: /api/* (server/ in this repo). Everything here degrades silently if it is missing or offline.
// Players are Nostr accounts (see account.js); `nick` is only the short name that goes in duel links.
const rankEl = $('rank'), rankBody = $('rank-body'), rankMsg = $('rank-msg');
let nick = '';
let rankBoard = 'all', rankPeriod = 'week', rankReq = 0, nagged = false;

async function api(path, body) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 7000);
  try {
    const r = await fetch(path, body
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal }
      : { signal: ctl.signal });
    let data = {};
    try { data = await r.json(); } catch { /* not JSON (e.g. a 404 page) */ }
    return { ok: r.ok, status: r.status, data };
  } catch {
    return { ok: false, status: 0, data: {} };     // offline / timeout
  } finally { clearTimeout(to); }
}
const retryable = (r) => r.status === 0 || (r.status >= 500 && r.status !== 503);   // 503 = ranking not configured: don't retry

// Addresses that change the game to try things out (always the same stage, no bosses...) are not for the ranking. (Tests run on localhost.)
const rankable = (q) => !/[?&](stage|extras|season|test)\b/.test(q);
const RANKED = rankable(location.search) || location.hostname === 'localhost';
const onRecord = () => RANKED && runMode !== 'zen' && !duel;   // a run that can enter the ranking
// The server follows the run: a score that nobody saw grow does not enter just like that (see server/rules.mjs).
const BEAT_MS = 8000;
function beat() { if (runToken && inGame && state === 'running' && onRecord()) api('/api/beat', { t: runToken, s: Math.floor(score), ...(race ? { r: Math.round(raceT * 10) / 10 } : {}) }); }
setInterval(() => { if (!paused) beat(); }, BEAT_MS);

// How much the game is played: the server only adds one to the totals of the day (README, "Privacidad").
const playMode = () => (race ? 'race' : duel ? 'duel' : runMode);
function countEnd() { if (RANKED && runToken) api('/api/end', { t: runToken, m: playMode(), f: runFirst, s: Math.floor(score) }); }
// The game was opened: once per tab and day, also after a reload or an update (sessionStorage goes away with the tab).
function countOpen() {
  if (!RANKED || document.hidden) return;
  const day = new Date().toISOString().slice(0, 10);
  try { if (sessionStorage.getItem('dp-open') === day) return; sessionStorage.setItem('dp-open', day); } catch { return; }
  api('/api/open', { f: stats.runs === 0 });
}
countOpen(); document.addEventListener('visibilitychange', countOpen);

function submitRun() {
  if (race) { raceEnd(); return; }
  const sc = Math.floor(score);
  if (sc < 20 || !runToken) return;                 // trivial runs and runs without a server token are not ranked
  if (!onRecord()) return;                         // zen runs are never ranked; nor duels: their course is known and can be practised
  const run = { animal: animal.id, gear, hard: runMode === 'hard', upg: UPGRADES.some((u) => upg[u.id] > 0), score: sc, t: runToken };
  runToken = null;
  if (!account) {
    if (!pendingRun || run.score > pendingRun.score) pendingRun = run;
    if (!nagged) {                                   // offered once per session
      nagged = true;
      setTimeout(() => { if (inGame && state === 'over' && acctEl.hidden && !account) openAcct(L('¡Buena partida! Entra con Nostr para guardar tu puntuación.', 'Nice run! Log in with Nostr to save your score.')); }, 700);
    }
    return;
  }
  sendScore(run);
}
async function sendScore(run) {
  const pk = account && account.pubkey;
  const r = await api('/api/score', run);
  runNote = r.data.held ? 'held' : r.data.error === 'out' ? 'out' : '';
  if (r.ok && r.data.held) flushQueue();             // somebody has to look at it first
  else if (r.ok) {
    lastRank = r.data;
    if (r.data.all && r.data.all.rank <= 3) stats.podium = 1;
    if (r.data.week && r.data.week.all.rank === 1) stats.weekwin = 1;
    checkAch();
    flushQueue();
  }
  else if (r.status === 401) { sessionLost(); pendingRun = run; }
  else if (pk && retryable(r)) queueRun(run, pk);
}
const RACE_NOTES = { tries: L('No te quedaban intentos: esta carrera no cuenta', 'You had no tries left: this race does not count'), day: L('Ya hay otra carrera: esta no cuenta', 'There is a new race: this one does not count'),
  offline: L('Sin conexión al empezar: esta carrera no cuenta', 'No connection at the start: this race does not count'), closed: L('La carrera de ese día ya ha terminado', 'The race of that day is over') };
const noteText = (k) => (/^race-/.test(k) ? RACE_NOTES[k.slice(5)] : k === 'held' ? L('Récord en revisión: saldrá cuando se compruebe', 'Record under review: it will show once checked') : L('Esta cuenta no puede entrar en el ranking', 'This account cannot enter the ranking'));
function readQueue() {
  try { const q = JSON.parse(store.get('dp-queue', '[]')); return Array.isArray(q) ? q : []; } catch { return []; }
}
function queueRun(run, pk) { store.set('dp-queue', JSON.stringify([...readQueue(), { ...run, pk }].slice(-5))); }   // pk: whose run it is
let flushing = false;
async function flushQueue() {
  if (flushing || !account) return;
  const pk = account.pubkey, mine = readQueue().filter((x) => x.pk === pk);
  if (!mine.length) return;
  flushing = true;
  const done = new Set();
  for (const { pk: _, race: inRace, ...run } of mine) {
    const r = await api(inRace ? '/api/race' : '/api/score', run);
    if (r.status === 401) { sessionLost(); break; }   // they wait for the player to log in again
    if (!retryable(r)) done.add(run.t);
  }
  store.set('dp-queue', JSON.stringify(readQueue().filter((x) => !done.has(x.t))));   // read again: a run may have joined meanwhile
  flushing = false;
}
window.addEventListener('online', flushQueue);
setTimeout(flushQueue, 4000);

function buildRankTabs() {
  const box = $('rank-tabs');
  const mk = (board, label, node) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'small tab'; b.dataset.board = board; b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', label); b.title = label;
    if (node) b.appendChild(node); else b.textContent = label;
    b.addEventListener('click', () => loadRank(board));
    box.appendChild(b);
  };
  mk('all', 'Global');
  ANIMALS.forEach((a) => mk(a.id, a.name, spriteCanvas(a.frames[0], 1)));
}
buildRankTabs();

function openRank(msg) {
  if (inGame && state === 'running') setPaused(true);
  rankMsg.textContent = msg || '';
  rankEl.hidden = false;
  loadRank(rankBoard);
  $('rank-close').focus();
}
function closeRank() {
  resetDeleteLabel();
  rankEl.hidden = true;
  (inGame ? $('resume') : $('rank-btn')).focus();
}
async function loadRank(board) {
  rankBoard = board;
  const mine = ++rankReq;
  $('rank-tabs').querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.board === board));
  slideTo($('rank-tabs'), '.on');
  $('rank-period').querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.period === rankPeriod));
  rankBody.innerHTML = '<p class="note">' + L('Cargando...', 'Loading...') + '</p>';
  const r = await api('/api/ranking?board=' + board + '&period=' + rankPeriod);
  if (mine !== rankReq) return;                      // a newer tab was opened meanwhile
  if (!r.ok) {
    const why = r.status === 0 ? L('Sin conexión. Inténtalo más tarde.', 'No connection. Try again later.')
      : (r.status === 503 || r.status === 404) ? L('El ranking aún no está disponible.', 'The ranking is not available yet.') : L('No se pudo cargar el ranking.', 'The ranking could not be loaded.');
    rankBody.innerHTML = '<p class="note"></p>';
    rankBody.firstChild.textContent = why;
    return;
  }
  renderRank(r.data);
}
function countdown(ts) {
  const m = Math.max(0, Math.floor((ts - Date.now()) / 60000));
  const days = Math.floor(m / 1440), hours = Math.floor((m % 1440) / 60);
  return days ? days + 'd ' + hours + 'h' : hours ? hours + 'h ' + (m % 60) + 'min' : (m % 60) + 'min';
}
function renderRank(d) {
  rankBody.replaceChildren();
  if (d.held || d.out) rankMsg.textContent = d.out ? noteText('out') : noteText('held') + ' (' + d.held + ')';
  if (!d.rows.length) {
    const p = document.createElement('p'); p.className = 'note'; p.textContent = rankPeriod === 'week' ? L('Esta semana aún no hay puntuaciones. ¡Sé el primero!', 'No scores yet this week. Be the first!') : L('Aún no hay puntuaciones. ¡Sé el primero!', 'No scores yet. Be the first!');
    rankBody.appendChild(p);
    return;
  }
  const tbl = document.createElement('table'); tbl.className = 'lb';
  let boosted = false, anyHard = false, anyUpg = false;
  const add = ({ r: rk, n, p, s: sc, me, a: aid, g: gid, h: hard, u: up }) => {
    const tr = tbl.insertRow(); if (me) tr.className = 'me';
    tr.insertCell().textContent = '#' + rk;
    const ic = tr.insertCell(); ic.className = 'ico';
    const an = ANIMALS.find((x) => x.id === aid);
    if (an) ic.appendChild(spriteCanvas(an.frames[0], 1));   // the animal that set this score
    const gr = GEAR.find((x) => x.id === gid && x.img);
    if (gr) { const gc = spriteCanvas(gr.img, 1); gc.className = 'gear'; gc.title = gr.name; ic.appendChild(gc); }   // and the gear it wore
    const who = tr.insertCell(); who.className = 'who';
    if (p) who.append(avatar(p, 18));
    who.append(n);                                   // as text: names are never interpreted as HTML
    const nc = tr.insertCell(); nc.textContent = sc + (gr ? ' *' : '') + (up ? ' +' : ''); if (up) anyUpg = true;   // * = made with a power-up accessory, + = with upgrades (legend below)
    if (gr) { tr.classList.add('boosted'); boosted = true; }
    if (hard) { const b = document.createElement('span'); b.className = 'hard'; b.textContent = L('DIF', 'HARD'); b.title = L('Modo difícil', 'Hard mode'); nc.prepend(b); anyHard = true; }
  };
  d.rows.forEach(add);
  if (d.me && !d.rows.some((x) => x.me)) {
    const c = tbl.insertRow().insertCell(); c.colSpan = 4; c.className = 'sep'; c.textContent = '...';
    add(d.me);
  }
  const foot = document.createElement('p'); foot.className = 'note';
  foot.textContent = d.total + (d.total === 1 ? L(' jugador', ' player') : L(' jugadores', ' players')) + (d.endsAt ? L(' - Se reinicia en ', ' - Resets in ') + countdown(d.endsAt) : '');
  if (anyHard) foot.textContent = L('DIF = modo difícil - ', 'HARD = hard mode - ') + foot.textContent;
  if (anyUpg) foot.textContent = L('+ Con mejoras - ', '+ With upgrades - ') + foot.textContent;
  if (boosted) foot.textContent = L('* Con accesorio potenciador - ', '* With a power-up accessory - ') + foot.textContent;
  rankBody.append(tbl, foot);
}
let delTimer = null;
function resetDeleteLabel() {
  clearTimeout(delTimer); delTimer = null;
  $('rank-del').classList.remove('confirm');
  $('rank-del').querySelector('span').textContent = L('Borrar mis datos', 'Delete my data');
}
async function deleteMyData() {
  if (!delTimer) {                                  // first click: ask for confirmation
    $('rank-del').classList.add('confirm');
    $('rank-del').querySelector('span').textContent = L('¿Seguro? Pulsa otra vez', 'Sure? Tap again');
    delTimer = setTimeout(resetDeleteLabel, 4000);
    return;
  }
  resetDeleteLabel();
  rankMsg.textContent = L('Borrando...', 'Deleting...');
  const r = await api('/api/delete', {});
  if (!r.ok && r.status !== 401) { rankMsg.textContent = L('No se pudo borrar. Inténtalo más tarde.', 'Could not delete. Try again later.'); return; }
  if (r.status === 401) { sessionLost(); rankMsg.textContent = L('La sesión ha caducado: entra otra vez para borrar tus datos.', 'Your session has expired: log in again to delete your data.'); return; }
  const pk = account && account.pubkey;
  store.set('dp-queue', JSON.stringify(readQueue().filter((x) => x.pk !== pk)));
  pendingRun = null; pendingRace = null; lastRank = null;
  ['dp-cloud', 'dp-cloud-rev', 'dp-cloud-tries', 'dp-cloud-at'].forEach((k) => store.set(k, ''));   // the copy in the account is gone; what is on this device stays
  setAccount(null);
  rankMsg.textContent = L('Tus datos se han borrado del servidor.', 'Your data has been deleted from the server.');
  loadRank(rankBoard);
}
$('rank-del').addEventListener('click', deleteMyData);
$('rank-period').querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => { rankPeriod = b.dataset.period; loadRank(rankBoard); }));
$('rank-close').addEventListener('click', closeRank);
$('rank-btn').addEventListener('click', () => openRank());
$('rank-btn2').addEventListener('click', () => openRank());
