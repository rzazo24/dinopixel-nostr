// DinoPixel - cuenta: entrar con Nostr (extensión NIP-07 o firmante NIP-46), quién juega, salir.
// Classic script: shares the page's global scope with the other js/ files, loaded in order by index.html.
'use strict';

/* ---------- account ---------- */
// You sign once, to log in: the server answers with a session cookie and no signer is needed while you play. The page never sees a secret key.
// 'dp-signer' is the connection to a remote signer, kept on this device ONLY if the player ticks the box, to sign the challenges they post (post.js).
// js/vendor/signer.js (the cryptography) is downloaded only when this dialog opens. 'dp-acct' keeps the public data of who is logged in, so the
// menu shows it at once and offline; without it the server is not even asked.
const acctEl = $('acct'), acctMsg = $('acct-msg'), acctIn = $('acct-bunker');
let account = null, acctStop = null, acctRound = 0, signerLib = null, acctFor = null;   // acctFor: logging in again to connect the signer; what to do then
try { const a = JSON.parse(store.get('dp-acct', 'null')); if (a && /^[0-9a-f]{64}$/.test(a.pubkey) && typeof a.name === 'string') account = a; } catch { /* damaged: logged out */ }

// the name that goes in a duel link: same rules as always (1-10 plain characters, capitals)
const duelName = (n) => [...n.normalize('NFC').toUpperCase().replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/^[ ._-]+/, '')].slice(0, 10).join('').trim();
function avatar(url, size) {                             // through our own server: the picture's host never sees the players
  const im = new Image(size, size);
  im.className = 'avatar'; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
  im.addEventListener('error', () => im.remove());
  im.src = '/avatar?s=' + (size > 24 ? 96 : 48) + '&u=' + encodeURIComponent(url);
  return im;
}
function showAccount() {
  nick = account ? duelName(account.name) : '';
  const chip = $('acct-chip');
  chip.classList.toggle('on', !!account);
  chip.querySelector('span').textContent = account ? account.name : L('Entrar', 'Log in');
  const out = !account || !!acctFor;
  $('acct-out').hidden = !out;
  $('acct-in').hidden = out;
  $('acct-why').hidden = !!acctFor; $('acct-why2').hidden = !acctFor;
  $('acct-signer').hidden = !signerLink();
  $('rank-login').hidden = !!account;
  $('rank-del').hidden = !account;
  if (account) {
    $('acct-name').textContent = account.name;
    $('acct-pic').replaceChildren(...(account.picture ? [avatar(account.picture, 48)] : []));
  }
}
function signerLink() {                                  // for the player who is logged in, or null
  try { const l = JSON.parse(store.get('dp-signer', 'null')); return l && account && l.pubkey === account.pubkey && Array.isArray(l.relays) ? l : null; } catch { return null; }
}
function setAccount(a) {
  if (!a) store.set('dp-signer', 'null');
  if (!a || !account || a.pubkey !== account.pubkey) { cloudReady = false; cloudRemote = null; }   // another player: ask again what they have saved
  account = a;
  store.set('dp-acct', JSON.stringify(a));
  showAccount(); showSaved();
}
function sessionLost() {                                 // the server says nobody is logged in (it expired, or the data was deleted elsewhere)
  if (account) setAccount(null);
}
async function checkAccount() {
  if (!account) return;
  const pk = account.pubkey, r = await api('/api/me');
  if (!account || account.pubkey !== pk) return;          // logged out or changed meanwhile
  if (r.ok) setAccount(r.data); else if (r.status === 401) sessionLost();
}

/* ---------- logging in ---------- */
const loadSigner = () => (signerLib = signerLib || import('/js/vendor/signer.js').catch((e) => { signerLib = null; throw e; }));
async function getChallenge() {
  const r = await api('/api/challenge');
  if (!r.ok) throw new Error(r.status === 0 ? 'offline' : r.status === 429 ? 'rate' : 'server');
  return r.data;
}
function loginError(e) {
  const m = String((e && e.message) || e);
  if (/locked/i.test(m)) return L('El firmante está bloqueado. Desbloquéalo y prueba otra vez.', 'The signer is locked. Unlock it and try again.');
  if (/timeout|did not answer/.test(m)) return L('El firmante no ha contestado. Ábrelo y prueba otra vez.', 'The signer did not answer. Open it and try again.');
  if (m === 'nsec') return L('¡Eso es tu clave secreta! No la pegues nunca en una web. Aquí hace falta una dirección bunker://', 'That is your secret key! Never paste it in a web page. A bunker:// address is needed here');
  if (/bad-address/.test(m)) return L('Esa dirección no vale: tiene que empezar por bunker:// y llevar un relé wss://', 'That address is not valid: it must start with bunker:// and have a wss:// relay');
  if (/offline|dynamically imported|Importing a module|error loading/i.test(m)) return L('Sin conexión. Inténtalo más tarde.', 'No connection. Try again later.');
  if (/^rate$/.test(m)) return L('Demasiados intentos. Espera un rato.', 'Too many tries. Wait a while.');
  if (/could not reach|no relay accepted/.test(m)) return L('No se pudo contactar con los relés del firmante.', 'Could not reach the signer\'s relays.');
  if (/^(server|bad-answer)$/.test(m)) return L('No se pudo entrar. Inténtalo otra vez.', 'Could not log in. Try again.');
  return L('El firmante lo ha rechazado.', 'The signer refused.');
}
function stopLogin() {                                   // cancels whatever is waiting for a signer
  acctRound++;
  if (acctStop) acctStop.abort();
  acctStop = null;
  $('acct-qr').hidden = true;
  $('acct-start').hidden = false;
  ['acct-ext', 'acct-link', 'acct-go'].forEach((id) => { $(id).disabled = false; });
}
// `ask(lib, options)` brings the signed login; everything around it is the same for the three ways in
async function login(ask) {
  stopLogin();
  const round = acctRound, ctl = acctStop = new AbortController();
  ['acct-ext', 'acct-link', 'acct-go'].forEach((id) => { $(id).disabled = true; });
  const keep = $('acct-keep').checked;
  acctMsg.textContent = L('Acéptalo en tu firmante...', 'Approve it in your signer...');
  try {
    const { event, link } = await ask(await loadSigner(), { keep, signal: ctl.signal, onAuthUrl: (u) => { if (round === acctRound) authLink(u); } });
    if (round !== acctRound) return;
    acctMsg.textContent = L('Entrando...', 'Logging in...');
    const r = await api('/api/login', { event });
    if (round !== acctRound) { if (r.ok) api('/api/logout', {}); return; }   // closed at the last moment: that session is not wanted
    if (!r.ok) throw new Error(r.status === 0 ? 'offline' : r.status === 429 ? 'rate' : 'server');
    stopLogin();
    if (link) store.set('dp-signer', JSON.stringify({ ...link, pubkey: r.data.pubkey })); else if (keep) store.set('dp-signer', 'null');   // (an extension needs no connection)
    const then = acctFor; acctFor = null;
    setAccount(r.data);
    if (then) { closeAcct(); then(); return; }
    acctMsg.textContent = L('¡Hola, ' + account.name + '!', 'Hello, ' + account.name + '!');
    $('acct-close').focus();
    await sendPending();
    cloudCheck();                                        // and the progress the account keeps
  } catch (e) {
    if (round !== acctRound) return;
    stopLogin();
    acctMsg.textContent = loginError(e);
  }
}
function authLink(url) {                                 // some signers ask you to approve on a page of theirs
  const a = document.createElement('a');
  a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = new URL(url).host;
  acctMsg.replaceChildren(L('Acéptalo en ', 'Approve it at '), a);
}
async function sendPending() {                           // the run that was waiting for a name
  if (pendingRace) {
    const run = pendingRace; pendingRace = null;
    const { ok, data } = await sendRace(run);
    acctMsg.textContent = data.held ? noteText('held') : ok && data.rank ? L('¡Guardado! Eres el #' + data.rank + ' en la carrera del día.', 'Saved! You are #' + data.rank + ' in the race of the day.') : raceNote(data.error) ? noteText(raceNote(data.error)) : acctMsg.textContent;
  }
  if (!raceEl.hidden) loadRace();
  if (!pendingRun) { flushQueue(); return; }
  const run = pendingRun; pendingRun = null;
  await sendScore(run);
  if (runNote) acctMsg.textContent = noteText(runNote);
  if (lastRank && lastRank.all) acctMsg.textContent = L('¡Guardado! Eres el #' + lastRank.all.rank + ' del ranking global.', 'Saved! You are #' + lastRank.all.rank + ' in the global ranking.');
  if (!rankEl.hidden) loadRank(rankBoard);
}
const loginExtension = () => login(async (s, o) => s.viaExtension(await getChallenge(), o));
const loginBunker = () => login(async (s, o) => {
  const v = acctIn.value.trim();
  acctIn.value = '';                                     // it is a password: it does not stay on the screen (nor anywhere else)
  if (/^nsec1/i.test(v)) throw new Error('nsec');
  return s.viaBunker(v, await getChallenge(), { ...o, loopback: location.hostname === 'localhost' });
});
const loginLink = () => login(async (s, o) => {
  const { uri, qr, done } = s.viaLink(getChallenge, { ...o, ...(location.hostname === 'localhost' && window.__pairRelays ? { relays: window.__pairRelays } : {}) });
  const cut = qr.indexOf(' '), size = qr.slice(0, cut), box = $('acct-code'), NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`); path.setAttribute('d', qr.slice(cut + 1));
  svg.append(path); box.replaceChildren(svg);
  $('acct-open').href = uri;
  $('acct-start').hidden = true; $('acct-qr').hidden = false;
  acctMsg.textContent = L('Esperando a tu firmante...', 'Waiting for your signer...');
  return done;
});

/* ---------- dialog ---------- */
function openAcct(msg, then) {
  acctFor = typeof then === 'function' ? then : null;
  $('acct-keep').checked = !!acctFor;
  if (inGame && state === 'running') setPaused(true);
  stopLogin(); resetDeleteLabel();
  acctMsg.textContent = typeof msg === 'string' ? msg : '';
  acctEl.hidden = false;
  showAccount(); showSaved();
  if (!account || acctFor) loadSigner().then((s) => { $('acct-ext').hidden = !s.hasExtension(); }).catch(() => { /* offline: said when they try */ });
  $('acct-close').focus();
}
function closeAcct() {
  stopLogin(); acctIn.value = '';
  acctEl.hidden = true;
  if (acctFor) { acctFor = null; showAccount(); }
  (!postEl.hidden ? $('post-close') : !raceEl.hidden ? $('race-close') : !rankEl.hidden ? $('rank-close') : inGame ? $('resume') : $('acct-chip')).focus();
}
async function logout() {
  acctMsg.textContent = L('Saliendo...', 'Logging out...');
  const r = await api('/api/logout', {});
  if (!r.ok) { acctMsg.textContent = L('Sin conexión. Inténtalo más tarde.', 'No connection. Try again later.'); return; }
  setAccount(null); lastRank = null;
  acctMsg.textContent = L('Has salido. Tu progreso sigue en este dispositivo.', 'Logged out. Your progress stays on this device.');
}
$('acct-chip').addEventListener('click', openAcct);
$('acct-chip').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAcct(); } });
$('rank-login').addEventListener('click', () => openAcct());
$('acct-close').addEventListener('click', closeAcct);
$('acct-ext').addEventListener('click', loginExtension);
$('acct-link').addEventListener('click', loginLink);
$('acct-go').addEventListener('click', loginBunker);
acctIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); loginBunker(); } });
$('acct-back').addEventListener('click', () => { stopLogin(); acctMsg.textContent = ''; });
$('acct-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('acct-open').getAttribute('href')); acctMsg.textContent = L('Enlace copiado: pégalo en tu firmante.', 'Link copied: paste it in your signer.'); } catch { acctMsg.textContent = L('No se pudo copiar', 'Could not copy'); } });
$('acct-logout').addEventListener('click', logout);
$('acct-forget').addEventListener('click', () => { store.set('dp-signer', 'null'); showAccount(); acctMsg.textContent = L('Hecho. Para quitarle el permiso del todo, bórralo también en tu firmante.', 'Done. To take the permission away for good, delete it in your signer too.'); });
showAccount();
// once every script is there: the answer must not arrive before cloud.js does
const accountReady = new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true })).then(checkAccount);
