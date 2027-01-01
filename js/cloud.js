// DinoPixel - guardado en la cuenta: el progreso viaja con la cuenta de Nostr y se recupera al entrar en otro dispositivo.
// Classic script: shares the page's global scope with the other js/ files, loaded in order by index.html.
'use strict';

/* ---------- save in the account ---------- */
// What travels: every dp-* key (records, coins, purchases, looks, achievements, stats, daily streak) except device settings and transient data.
// Every copy has a random name (rev). The server takes a new one only if it follows from a copy this device knew: two phones cannot run over each
// other without anyone noticing. If both have progress of their own, the player chooses which one stays; nothing is chosen for them.
const CLOUD_SKIP = new Set(['dp-lang', 'dp-queue', 'dp-acct', 'dp-signer', 'dp-cloud', 'dp-cloud-rev', 'dp-cloud-tries', 'dp-cloud-at', 'dp-cloud-dirty', 'dp-pace', 'dp-vol', 'dp-music', 'dp-muted', 'dp-vibe', 'dp-mode', 'dp-tips', 'dp-race', 'dp-hold']);
const CLOUD_TRIES = 20;
// dp-cloud: whose progress this device holds; -rev: last copy confirmed; -tries: sent, maybe without hearing back; -dirty: played or bought since then
let cloudReady = false, cloudRemote = null, cloudTimer = null, cloudChain = Promise.resolve(), cloudSent = '', cloudPlays = 0;

function snapshot() {
  saveStats();
  const keys = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('dp-') && !CLOUD_SKIP.has(k)) keys[k] = localStorage.getItem(k);
    }
  } catch { /* storage unavailable */ }
  return { v: 1, keys };
}
const cloudTries = () => { try { const t = JSON.parse(store.get('dp-cloud-tries', '[]')); return Array.isArray(t) ? t : []; } catch { return []; } };
const cloudBases = () => [store.get('dp-cloud-rev', ''), ...cloudTries()].filter(Boolean);
const cloudDirty = () => store.get('dp-cloud-dirty', '') === '1';
const hasProgress = () => stats.runs > 0 || best > 0 || stats.coins > 0;
function cloudIs(pk, rev, at) {                          // this device and the account hold the same copy
  store.set('dp-cloud', pk); store.set('dp-cloud-rev', rev); store.set('dp-cloud-tries', '[]');
  store.set('dp-cloud-at', at ? String(at) : '');
}
const cloudCan = () => !!account && cloudReady && !cloudRemote && persist.on && store.get('dp-cloud', '') === account.pubkey;
const cloudJob = (fn) => (cloudChain = cloudChain.then(fn).catch(() => { /* next time */ }));   // one at a time

function cloudPack(data) {                               // written down BEFORE sending: the answer may never arrive
  const bases = cloudBases(), rev = newRev();
  store.set('dp-cloud-tries', JSON.stringify([...cloudTries(), rev].slice(-CLOUD_TRIES)));
  return { data, rev, bases };
}
function newRev() { return [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join(''); }
async function cloudPush(force) {                        // true: saved
  if (navigator.onLine === false) return false;
  const pk = account.pubkey, plays = cloudPlays, data = snapshot(), text = JSON.stringify(data);
  const r = await api('/api/save', { ...cloudPack(data), ...(force ? { force: true } : {}) });
  if (!account || account.pubkey !== pk) return false;
  if (r.ok) {
    cloudIs(pk, r.data.rev, r.data.savedAt); cloudSent = text;
    if (plays === cloudPlays) store.set('dp-cloud-dirty', '');
  } else if (r.status === 409) cloudMeet(r.data, pk);
  else if (r.status === 401) sessionLost();
  showSaved();
  return r.ok;
}
// the account has `remote` ({ rev, data, savedAt }; rev null: nothing). What to do with it and with what is here?
function cloudMeet(remote, pk) {
  const owner = store.get('dp-cloud', ''), mine = !owner || owner === pk;
  if (remote.rev && owner === pk && cloudBases().includes(remote.rev)) {            // it is a copy of ours
    if (remote.rev !== store.get('dp-cloud-rev', '')) cloudIs(pk, remote.rev, remote.savedAt);
    return 'same';
  }
  if (!remote.rev && (mine || !hasProgress())) { cloudIs(pk, '', 0); return 'new'; }
  if (remote.rev && (!hasProgress() || (owner === pk && !cloudDirty()))) { cloudRemote = remote; if (!inGame) cloudTake(); return 'take'; }
  cloudRemote = remote;
  if (!inGame) cloudAsk();
  return 'ask';
}
const cloudCheck = () => cloudJob(async () => {
  if (!account || inGame || !persist.on) return;
  if (cloudRemote) { if (acctEl.hidden) cloudAsk(); return; }
  const pk = account.pubkey, r = await api('/api/save?have=' + store.get('dp-cloud-rev', ''));
  if (!account || account.pubkey !== pk) return;
  if (r.status === 401) { sessionLost(); return; }
  if (!r.ok) { showSaved(); return; }
  cloudReady = true;
  const how = cloudMeet(r.data, pk);
  if ((how === 'same' && cloudDirty()) || (how === 'new' && hasProgress())) await cloudPush();
  showSaved();
});
function cloudSaveSoon() {                               // after a run, a purchase...: batch changes, save 2 s later
  if (!persist.on) return;                               // (a zen run changes nothing)
  cloudPlays++; store.set('dp-cloud-dirty', '1');
  showSaved();
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => cloudJob(async () => { if (cloudCan()) await cloudPush(); }), 2000);
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { cloudCheck(); return; }        // back: maybe you played on another device meanwhile
  if (!cloudCan()) return;                               // leaving: last chance to save (keepalive survives the page closing)
  const data = snapshot(), text = JSON.stringify(data);
  if (text === cloudSent && !cloudDirty()) return;
  try { fetch('/api/save', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cloudPack(data)) }).catch(() => { /* offline */ }); } catch { /* too big */ }
});
window.addEventListener('online', cloudCheck);
$('home').addEventListener('click', cloudCheck);         // (after exitGame, registered before)

/* ---------- putting a copy on this device ---------- */
function cloudTake() {
  const pk = account.pubkey, { rev, data, savedAt } = cloudRemote;
  cloudRemote = null;
  persist.on = false;                                    // nothing may write the old in-memory state from now on
  try {
    const old = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('dp-') && !CLOUD_SKIP.has(k)) old.push(k); }
    old.forEach((k) => localStorage.removeItem(k));
    Object.entries((data && data.keys) || {}).forEach(([k, v]) => { if (k.startsWith('dp-') && !CLOUD_SKIP.has(k) && typeof v === 'string') localStorage.setItem(k, v); });
  } catch { /* storage unavailable */ }
  cloudIs(pk, rev || '', savedAt || 0); store.set('dp-cloud-dirty', '');
  if (store.get('dp-cloud', '') !== pk || store.get('dp-cloud-rev', '') !== (rev || '')) { acctMsg.textContent = L('Este navegador no deja guardar la partida.', 'This browser does not let the game save.'); return; }   // (reloading would start all over)
  acctMsg.textContent = L('Recuperando tu partida...', 'Restoring your progress...');
  setTimeout(() => location.reload(), acctEl.hidden ? 0 : 900);
}
function ago(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return L('hace un momento', 'just now');
  const h = Math.floor(m / 60);
  const t = m < 60 ? m + ' min' : h < 24 ? h + ' h' : Math.floor(h / 24) + L(' días', ' days');
  return L('hace ' + t, t + ' ago');
}
const cloudSum = (record, coins, runs) => L('Récord ', 'Best ') + num(record) + ' - ' + num(coins) + L(' monedas - ', ' coins - ') + num(runs) + L(' partidas', ' runs');
function cloudSumOf(data) {
  const read = (k) => { try { return JSON.parse(data.keys[k]) || {}; } catch { return {}; } }, s = read('dp-stats');
  const n = (v) => Number(v) || 0;
  return cloudSum(n(data.keys['dp-best']), n(s.coins) + n(s.bonus) + achCoins(read('dp-ach')) - n(s.spent), n(s.runs));
}
function cloudAsk() { if (acctEl.hidden) openAcct(); else showSaved(); }   // (already open: what it says stays)
function showSaved() {                                   // the account dialog: how the save is going, or the question
  const ask = !!account && !!cloudRemote, at = Number(store.get('dp-cloud-at', '0'));
  $('acct-choice').hidden = !ask; $('acct-ok').hidden = ask;
  $('acct-chip').classList.toggle('ask', ask);
  if (ask) {
    $('save-there-sum').textContent = cloudRemote.rev ? cloudSumOf(cloudRemote.data) + ' (' + ago(cloudRemote.savedAt) + ')' : L('Vacía: empezar de cero', 'Empty: start from scratch');
    $('save-here-sum').textContent = cloudSum(best, balance(), stats.runs);
  } else if (account) {
    $('acct-saved').textContent = store.get('dp-cloud', '') !== account.pubkey || !at ? L('Tu partida se guardará en la cuenta.', 'Your progress will be saved in the account.')
      : cloudDirty() ? L('Partida pendiente de guardar.', 'Progress waiting to be saved.') : L('Partida guardada ', 'Progress saved ') + ago(at) + '.';
  }
}
$('save-there').addEventListener('click', () => { if (cloudRemote) cloudTake(); });
$('save-here').addEventListener('click', () => cloudJob(async () => {
  if (!cloudRemote || !account) return;
  const was = cloudRemote, pk = account.pubkey, owner = store.get('dp-cloud', '');
  acctMsg.textContent = L('Guardando...', 'Saving...');
  cloudRemote = null; store.set('dp-cloud', pk);
  const ok = await cloudPush(true);
  if (!account) return;                                  // the session was over: said by the dialog itself
  if (!ok) { cloudRemote = was; store.set('dp-cloud', owner); acctMsg.textContent = L('No se pudo guardar. Inténtalo más tarde.', 'Could not save. Try again later.'); } else acctMsg.textContent = L('Guardado.', 'Saved.');
  showSaved();
}));
accountReady.then(cloudCheck);
showSaved();
