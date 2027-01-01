// DinoPixel - publicar un reto como nota de Nostr: se ve y se edita antes de firmarla.
// Classic script: shares the page's global scope with the other js/ files, loaded in order by index.html.
'use strict';

/* ---------- posting a challenge ---------- */
// The note is the player's: their text, their signer, their relays. Nothing is signed until they press "Post". Our server takes no part.
const postEl = $('post'), postMsg = $('post-msg'), postText = $('post-text');
const POST_NAMES = { dino: ['Dino', 'Dino'], cat: ['Gato', 'cat'], dog: ['Perro', 'dog'], bunny: ['Conejo', 'bunny'], chick: ['Gallina', 'chicken'], peng: ['Pingüino', 'penguin'], frog: ['Rana', 'frog'], fox: ['Zorro', 'fox'],
  turtle: ['Tortuga', 'turtle'], hedge: ['Erizo', 'hedgehog'], roo: ['Canguro', 'kangaroo'], rhino: ['Rino', 'rhino'], coon: ['Mapache', 'raccoon'] };   // (the note can be in the other language)
let postRun = null, postIn = LANG, postStop = null, postSigned = null;   // postSigned: signed but not taken by any relay yet

function postDraft(lang) {                               // the text it starts with, in either language
  const { pts, name, hard, won, race: day, rank } = postRun, n = pts.toLocaleString(lang === 'en' ? 'en-US' : 'es-ES', { useGrouping: 'always' });
  if (day) return lang === 'en' ? n + ' points in today\'s DinoPixel race' + (rank ? ', #' + rank + ' so far' : '') + '. Same course and animal for everybody (' + name[1] + '). Can you beat me?'
    : n + ' puntos en la carrera del día de DinoPixel' + (rank ? ', voy el #' + rank : '') + '. El mismo recorrido y animal para todos (' + name[0] + '). ¿Me superas?';
  return lang === 'en' ? (won ? 'Duel won! ' : '') + n + ' points with the ' + name[1] + (hard ? ' on hard' : '') + ' in DinoPixel. Can you beat me on the same course?'
    : (won ? '¡Duelo ganado! ' : '') + n + ' puntos con ' + name[0] + (hard ? ' en difícil' : '') + ' en DinoPixel. ¿Puedes superarme en el mismo recorrido?';
}
function showPostLang() { $('post-lang').querySelector('span').textContent = postIn === 'en' ? 'Español' : 'English'; }
function openPost() {
  if (!account) { openAcct(L('Entra con Nostr para publicar tu reto.', 'Log in with Nostr to post your challenge.')); return; }
  postRun = { pts: Math.floor(score), name: POST_NAMES[animal.id], pk: account.pubkey, hard: runMode === 'hard', won: !!(duel && duelBeat), race: !!race, rank: race && race.result && race.result.best === Math.floor(score) ? race.result.rank : 0, link: race ? raceLink() : duelLink(runSeed, score, animal, runMode === 'hard', nick) };
  postIn = LANG; postSigned = null;
  postText.value = postDraft(postIn);
  $('post-link').textContent = postRun.link;
  postMsg.textContent = '';
  showPostLang(); postBusy(false);
  postEl.hidden = false;
  $('post-close').focus();
}
function closePost() {
  if (postStop) postStop.abort();
  postStop = null;
  postEl.hidden = true;
  $('post-btn').focus();
}
function postBusy(on) { $('post-go').disabled = on; postText.disabled = on; $('post-lang').disabled = on; }
function postError(e) {
  const m = String((e && e.message) || e);
  if (/may not sign|not authorised/i.test(m)) return L('Tu firmante no deja publicar notas con esta conexión. Olvídala en Tu cuenta y conecta una que pueda.', 'Your signer does not allow notes on this connection. Forget it in Your account and connect one that can.');
  if (/link or mention|hidden characters|too long for/i.test(m)) return L('Tu firmante solo acepta el texto sin otros enlaces ni menciones.', 'Your signer only takes the text without other links or mentions.');
  if (/too many/i.test(m)) return L('Tu firmante no acepta más notas por ahora. Prueba más tarde.', 'Your signer takes no more notes for now. Try later.');
  if (m === 'other-account') return L('Ese firmante es de otra cuenta. No se ha publicado nada.', 'That signer belongs to another account. Nothing was posted.');
  if (m === 'no-relay') return L('Firmada, pero ningún relé la ha aceptado. Pulsa Publicar para reintentarlo.', 'Signed, but no relay took it. Press Post to try again.');
  return loginError(e);
}
async function postNote() {
  const text = postText.value.replace(/\r/g, '').trim(), run = postRun, link = signerLink();
  if (!link && !window.nostr) { openAcct('', postNote); return; }   // no signer here yet: connect it and come back
  const content = (text ? text + '\n\n' : '') + run.link, ctl = postStop = new AbortController(), here = location.hostname === 'localhost';
  if (!account || account.pubkey !== run.pk) { postMsg.textContent = postError('other-account'); return; }
  postBusy(true);
  postMsg.textContent = L('Acéptalo en tu firmante...', 'Approve it in your signer...');
  try {
    const lib = await loadSigner(), o = { signal: ctl.signal, loopback: here, ...(here && window.__postRelays ? { relays: window.__postRelays } : {}) };
    if (!postSigned || postSigned.content !== content) postSigned = await lib.signNote(link, account.pubkey, content, [['t', 'dinopixel'], ['r', run.link]], o);
    if (postStop !== ctl) return;                        // closed meanwhile: signed, but it goes nowhere
    postMsg.textContent = L('Publicando...', 'Posting...');
    const took = await lib.publish(postSigned, o);
    if (!took.length) throw new Error('no-relay');
    stats.shared = 1; checkAch(); saveStats(); cloudSaveSoon();
    if (postStop !== ctl) return;
    postMsg.textContent = took.length === 1 ? L('¡Publicado en 1 relé!', 'Posted to 1 relay!') : L('¡Publicado en ' + took.length + ' relés!', 'Posted to ' + took.length + ' relays!');
    postSigned = null; postStop = null;                  // the button stays off: once is enough
    $('post-close').focus();
  } catch (e) {
    if (postStop !== ctl) return;
    postStop = null; postBusy(false);
    postMsg.textContent = postError(e);
  }
}
$('post-btn').addEventListener('click', openPost);
$('post-go').addEventListener('click', postNote);
$('post-close').addEventListener('click', closePost);
$('post-lang').addEventListener('click', () => { postIn = postIn === 'en' ? 'es' : 'en'; postText.value = postDraft(postIn); showPostLang(); });
