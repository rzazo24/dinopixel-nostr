// The owner's commands on the ranking. In production: ./scripts/admin.sh <command> (it runs this inside the container).
// Deletions and records are left in the outbox; the server sends them to the relays within a minute.
import fs from 'node:fs';
import path from 'node:path';
import { nip19 } from 'nostr-tools';
import { hexToBytes } from 'nostr-tools/utils';
import { openDb } from './db.mjs';
import { createNostr } from './nostr.mjs';
import { BANDS, dayOf, nameOf } from './rules.mjs';
import { dropScores, isRecord, putRace, putScore, raceBest } from './scores.mjs';

const HELP = `usage: admin <command>
  pending                 records waiting for a look (r<number>: of the race of the day)
  approve <number>        it goes on the board, and to Nostr
  reject <number>         it is thrown away
  top                     the board, with who is who
  race [day]              the race of a day (2027-01-02), today's if not said
  remove <npub>           takes away all the scores of a player (they can play again)
  ban <npub> [reason]     takes them away and accepts no more
  unban <npub>            lets them back
  bans                    who is out
  plays [days]            how much it is played: totals of each day, 14 if not said`;

export function admin(db, nostr, [cmd, who, ...rest], now = Date.now) {
  const npub = (pk) => nip19.npubEncode(pk), name = (pk) => nameOf(pk, db.get('SELECT name FROM players WHERE pubkey = ?', pk)?.name), day = (t) => new Date(t).toISOString().slice(0, 16).replace('T', ' ');
  const player = () => {
    let pk = /^[0-9a-f]{64}$/.test(who || '') ? who : null;
    if (!pk) try { const d = nip19.decode(who || ''); pk = d.type === 'npub' ? d.data : null; } catch { /* not one */ }
    if (!pk) throw new Error('that is not an npub');
    return pk;
  };
  const held = () => { const h = db.get('SELECT * FROM held WHERE id = ?', Number(who)); if (!h) throw new Error('no such number: see `pending`'); return h; };
  const inRace = /^r\d+$/.test(who || '');                      // a number of the race of the day
  const raceHeld = () => { const h = db.get('SELECT * FROM races WHERE id = ? AND held = 1', Number(who.slice(1))); if (!h) throw new Error('no such number: see `pending`'); return h; };
  const line = (h) => `${h.score} with ${h.animal}${h.hard ? ' (hard)' : ''}${h.gear ? ' +' + h.gear : ''}${h.upg ? ' +upgrades' : ''}`;
  switch (cmd) {
    case 'pending': {
      const l = db.all('SELECT * FROM held ORDER BY at'), r = db.all('SELECT * FROM races WHERE held = 1 ORDER BY at')
        .map((h) => `r${h.id}. ${h.score} in the race of ${h.day} - ${name(h.pubkey)} ${npub(h.pubkey)}\n   ${day(h.at)} UTC, ${h.seconds} s since it started, ${h.covered} s followed. Why: ${h.why}`);
      return l.length || r.length ? [...l.map((h) => `${h.id}. ${line(h)} - ${name(h.pubkey)} ${npub(h.pubkey)}\n   ${day(h.at)} UTC, ${h.seconds} s since it started, ${h.covered} s followed. Why: ${h.why}`), ...r].join('\n') : 'nothing is waiting';
    }
    case 'race': {
      const d = who || dayOf(now());
      return db.all('SELECT * FROM races WHERE day = ? AND held = 0 ORDER BY score DESC, at LIMIT 50', d).map((s, i) => `${i + 1}. ${s.score} - ${name(s.pubkey)} ${npub(s.pubkey)} ${day(s.at)}`).join('\n') || 'nobody ran on ' + d;
    }
    case 'approve': {
      if (inRace) { const h = raceHeld(); return db.tx(() => { db.run('DELETE FROM races WHERE id = ?', h.id); const good = h.score > raceBest(db, h.pubkey, h.day); if (good) putRace(db, h.pubkey, h.day, h); return good ? `in the race of ${h.day}: ${h.score} - ${name(h.pubkey)}` : 'they have done better since: nothing to add'; }); }
      const h = held(); return db.tx(() => { const good = isRecord(db, h.pubkey, h); if (good) putScore(db, nostr, h.pubkey, h); db.run('DELETE FROM held WHERE id = ?', h.id); return good ? `on the board: ${line(h)} - ${name(h.pubkey)}` : 'they have done better since: nothing to add'; }); }
    case 'reject': {
      if (inRace) { const h = raceHeld(); db.run('DELETE FROM races WHERE id = ?', h.id); return `thrown away: ${h.score} in the race of ${h.day} - ${name(h.pubkey)}`; }
      const h = held(); db.run('DELETE FROM held WHERE id = ?', h.id); return `thrown away: ${line(h)} - ${name(h.pubkey)}`; }
    case 'top': return db.all("SELECT * FROM scores WHERE period = 'all' AND board = 'all' ORDER BY score DESC, at LIMIT 20").map((s, i) => `${i + 1}. ${line(s)} - ${name(s.pubkey)} ${npub(s.pubkey)} ${day(s.at)}`).join('\n') || 'nobody yet';
    case 'remove': { const pk = player(); return `${name(pk)}: ${db.tx(() => dropScores(db, nostr, pk))} rows gone`; }
    case 'ban': { const pk = player(); return db.tx(() => { const n = dropScores(db, nostr, pk); db.run('INSERT OR REPLACE INTO bans (pubkey, why, at) VALUES (?, ?, ?)', pk, rest.join(' ') || null, now()); return `${name(pk)} is out: ${n} rows gone`; }); }
    case 'unban': { const pk = player(); return db.run('DELETE FROM bans WHERE pubkey = ?', pk) ? `${name(pk)} can play for the ranking again` : 'they were not out'; }
    case 'bans': return db.all('SELECT * FROM bans ORDER BY at').map((b) => `${name(b.pubkey)} ${npub(b.pubkey)} ${day(b.at)}${b.why ? ': ' + b.why : ''}`).join('\n') || 'nobody is out';
    case 'plays': {
      const days = Math.min(3650, Math.max(1, Math.floor(Number(who)) || 14)), from = new Date(now() - (days - 1) * 864e5).toISOString().slice(0, 10);
      const sum = (where = '1', ...a) => db.get(`SELECT coalesce(sum(n), 0) n FROM plays WHERE day >= ? AND ${where}`, from, ...a).n;
      const list = db.all('SELECT DISTINCT day FROM plays WHERE day >= ? ORDER BY day', from).map((x) => x.day);
      if (!list.length) return 'no runs counted';
      const row = (...c) => c.map((x, i) => String(x)[i ? 'padStart' : 'padEnd'](i ? 11 : 10)).join('');
      const bands = (where) => BANDS.map((b, i) => row(b + (BANDS[i + 1] ? '-' + (BANDS[i + 1] - 1) : '+'), sum(`band = ? AND mode <> 'zen' AND ${where}`, b)));
      const firsts = bands('first = 1'), all = bands('1');
      return [row('day (UTC)', 'opened', 'newcomers', 'started', 'finished', 'no account', 'first run', 'duels', 'zen', 'race'),
        ...list.map((d) => row(d, ...["mode = 'open'", "mode = 'open' AND first = 1", "mode <> 'open'", "mode <> 'open' AND acct = 0", "mode <> 'open' AND first = 1", "mode = 'duel'", "mode = 'zen'", "mode = 'race'"].map((w) => sum(`band = -1 AND day = ? AND ${w}`, d)).toSpliced(3, 0, sum('band >= 0 AND day = ?', d)))),
        '', row('points', 'all runs', 'first run'), ...all.map((l, i) => l + firsts[i].slice(-11)),
        '', 'opened: once per tab and day; newcomers: devices where no run was ever finished.', 'no account, first run, duels, zen and race (of the day) are runs started. Zen runs never finish: you cannot lose.'].join('\n');
    }
    default: throw new Error(HELP);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const db = openDb(path.join(process.env.DATA_DIR || './data', 'dinopixel.sqlite'));
  const key = process.env.KEY_FILE ? hexToBytes(fs.readFileSync(process.env.KEY_FILE, 'utf8').trim()) : null;
  const nostr = createNostr({ db, key, origin: process.env.ORIGIN, relays: [], profileRelays: [] });
  try { console.log(admin(db, nostr, process.argv.slice(2))); } catch (e) { console.error(e.message); process.exitCode = 1; }
  nostr.close(); db.close();
}
