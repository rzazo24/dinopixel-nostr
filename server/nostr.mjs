// What the game says on Nostr: one kind 30762 event (Gamestr's score draft) per player and animal, signed by the game's own key.
// Events wait in the outbox until enough relays have taken them, so a relay that is down (or a restart) loses nothing.
import { finalizeEvent, getPublicKey, SimplePool, verifyEvent } from 'nostr-tools';
import { cleanName, cleanPicture } from './rules.mjs';

export const SCORE_KIND = 30762;
export const GAME = 'dinopixel';
const GIVE_UP_MS = 7 * 24 * 3600 * 1000;
const withTimeout = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('timeout')), ms); })]).finally(() => clearTimeout(t)); };

export function createNostr({ db, key, origin, relays, profileRelays, now = Date.now, log = console.log }) {
  const pool = new SimplePool();
  const pubkey = key ? getPublicKey(key) : null;
  const need = Math.min(2, relays.length);
  let sending = false, again = false, timer = null;

  // dated after the last one for that address, even when two come in the same second
  function stamp(d) {
    const last = db.get('SELECT created_at FROM published WHERE d = ?', d);
    return Math.max(Math.floor(now() / 1000), last ? last.created_at + 1 : 0);
  }
  const queue = (id, event) => db.run('INSERT INTO outbox (id, event, since, tries, next) VALUES (?, ?, ?, 0, 0) ON CONFLICT (id) DO UPDATE SET event = excluded.event, since = excluded.since, tries = 0, next = 0', id, JSON.stringify(event), now());

  /** The player's best with that animal, to be called inside the transaction that stores it. */
  function queueScore(player, s) {
    if (!key) return;
    const d = `${GAME}:${player}:${s.animal}`, at = stamp(d);
    queue(d, finalizeEvent({
      kind: SCORE_KIND, created_at: at, content: `${s.score} points with the ${s.name || s.animal} in DinoPixel`,
      tags: [['d', d], ['game', GAME], ['i', origin + '/'], ['k', 'web'], ['score', String(s.score)], ['p', player], ['state', 'active'],
        ['level', s.animal], ['difficulty', s.hard ? 'hard' : 'normal'], ['mode', 'single-player'], ['duration', String(s.seconds)], ['platform', 'web'], ['t', 'arcade'], ['t', 'casual']],
    }, key));
    db.run('INSERT INTO published (d, pubkey, created_at, live) VALUES (?, ?, ?, 1) ON CONFLICT (d) DO UPDATE SET created_at = excluded.created_at, live = 1', d, player, at);
  }
  /** Asks relays to delete every score event of a player (NIP-09), and drops the ones still waiting. */
  function queueDeletion(player) {
    // all of them, also the ones deleted before: that request may still be waiting, and this one takes its place
    const mine = db.all('SELECT d, created_at, live FROM published WHERE pubkey = ?', player);
    if (!key || !mine.some((m) => m.live)) return;
    const at = Math.max(Math.floor(now() / 1000), ...mine.map((m) => m.created_at));
    for (const m of mine) db.run('DELETE FROM outbox WHERE id = ?', m.d);
    queue('delete:' + player, finalizeEvent({ kind: 5, created_at: at, content: 'The player deleted their data', tags: [...mine.map((m) => ['a', `${SCORE_KIND}:${pubkey}:${m.d}`]), ['k', String(SCORE_KIND)]] }, key));
    db.run('UPDATE published SET live = 0, created_at = ? WHERE pubkey = ?', at, player);
  }

  async function deliver(event) {
    const r = await Promise.allSettled(pool.publish(relays, event).map((p) => withTimeout(p, 8000)));
    return r.filter((x) => x.status === 'fulfilled').length;
  }
  async function flush() {
    if (!key || !relays.length) return;
    if (sending) { again = true; return; }
    sending = true;
    try {
      do {
        again = false;
        for (const row of db.all('SELECT * FROM outbox WHERE next <= ? ORDER BY since LIMIT 50', now())) {
          const ok = await deliver(JSON.parse(row.event));
          const same = [row.id, row.event];                        // a better score may have replaced it while it was being sent
          if (ok >= need || now() - row.since > GIVE_UP_MS) { db.run('DELETE FROM outbox WHERE id = ? AND event = ?', ...same); if (ok < need) log('gave up on an event: ' + row.id); }
          else db.run('UPDATE outbox SET tries = tries + 1, next = ? WHERE id = ? AND event = ?', now() + Math.min(3600e3, 60e3 * 2 ** row.tries), ...same);
        }
      } while (again);
    } catch (e) { log('outbox: ' + e.message); } finally { sending = false; }
  }

  /** The newest profile (kind 0) the relays have, already cleaned; null when none answers. */
  async function profile(player) {
    if (!profileRelays.length) return null;
    let best = null;
    try {
      const events = await pool.querySync(profileRelays, { kinds: [0], authors: [player], limit: 1 }, { maxWait: 4000 });
      for (const e of events) if (e.kind === 0 && e.pubkey === player && verifyEvent(e) && (!best || e.created_at > best.created_at)) best = e;
      if (!best) return null;
      const p = JSON.parse(best.content);
      return { name: cleanName(p.display_name) || cleanName(p.name), picture: cleanPicture(p.picture) };
    } catch { return null; }
  }

  return {
    pubkey, queueScore, queueDeletion, flush, profile,
    start() { timer = setInterval(flush, 60e3); flush(); },
    close() { clearInterval(timer); pool.destroy(); },
  };
}
