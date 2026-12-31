// The owner's commands on the ranking. In production: ./scripts/admin.sh <command> (it runs this inside the container).
// Deletions and records are left in the outbox; the server sends them to the relays within a minute.
import fs from 'node:fs';
import path from 'node:path';
import { nip19 } from 'nostr-tools';
import { hexToBytes } from 'nostr-tools/utils';
import { openDb } from './db.mjs';
import { createNostr } from './nostr.mjs';
import { nameOf } from './rules.mjs';
import { dropScores, isRecord, putScore } from './scores.mjs';

const HELP = `usage: admin <command>
  pending                 records waiting for a look
  approve <number>        it goes on the board, and to Nostr
  reject <number>         it is thrown away
  top                     the board, with who is who
  remove <npub>           takes away all the scores of a player (they can play again)
  ban <npub> [reason]     takes them away and accepts no more
  unban <npub>            lets them back
  bans                    who is out`;

export function admin(db, nostr, [cmd, who, ...rest], now = Date.now) {
  const npub = (pk) => nip19.npubEncode(pk), name = (pk) => nameOf(pk, db.get('SELECT name FROM players WHERE pubkey = ?', pk)?.name), day = (t) => new Date(t).toISOString().slice(0, 16).replace('T', ' ');
  const player = () => {
    let pk = /^[0-9a-f]{64}$/.test(who || '') ? who : null;
    if (!pk) try { const d = nip19.decode(who || ''); pk = d.type === 'npub' ? d.data : null; } catch { /* not one */ }
    if (!pk) throw new Error('that is not an npub');
    return pk;
  };
  const held = () => { const h = db.get('SELECT * FROM held WHERE id = ?', Number(who)); if (!h) throw new Error('no such number: see `pending`'); return h; };
  const line = (h) => `${h.score} with ${h.animal}${h.hard ? ' (hard)' : ''}${h.gear ? ' +' + h.gear : ''}${h.upg ? ' +upgrades' : ''}`;
  switch (cmd) {
    case 'pending': {
      const l = db.all('SELECT * FROM held ORDER BY at');
      return l.length ? l.map((h) => `${h.id}. ${line(h)} - ${name(h.pubkey)} ${npub(h.pubkey)}\n   ${day(h.at)} UTC, ${h.seconds} s since it started, ${h.covered} s followed. Why: ${h.why}`).join('\n') : 'nothing is waiting';
    }
    case 'approve': { const h = held(); return db.tx(() => { const good = isRecord(db, h.pubkey, h); if (good) putScore(db, nostr, h.pubkey, h); db.run('DELETE FROM held WHERE id = ?', h.id); return good ? `on the board: ${line(h)} - ${name(h.pubkey)}` : 'they have done better since: nothing to add'; }); }
    case 'reject': { const h = held(); db.run('DELETE FROM held WHERE id = ?', h.id); return `thrown away: ${line(h)} - ${name(h.pubkey)}`; }
    case 'top': return db.all("SELECT * FROM scores WHERE period = 'all' AND board = 'all' ORDER BY score DESC, at LIMIT 20").map((s, i) => `${i + 1}. ${line(s)} - ${name(s.pubkey)} ${npub(s.pubkey)} ${day(s.at)}`).join('\n') || 'nobody yet';
    case 'remove': { const pk = player(); return `${name(pk)}: ${db.tx(() => dropScores(db, nostr, pk))} rows gone`; }
    case 'ban': { const pk = player(); return db.tx(() => { const n = dropScores(db, nostr, pk); db.run('INSERT OR REPLACE INTO bans (pubkey, why, at) VALUES (?, ?, ?)', pk, rest.join(' ') || null, now()); return `${name(pk)} is out: ${n} rows gone`; }); }
    case 'unban': { const pk = player(); return db.run('DELETE FROM bans WHERE pubkey = ?', pk) ? `${name(pk)} can play for the ranking again` : 'they were not out'; }
    case 'bans': return db.all('SELECT * FROM bans ORDER BY at').map((b) => `${name(b.pubkey)} ${npub(b.pubkey)} ${day(b.at)}${b.why ? ': ' + b.why : ''}`).join('\n') || 'nobody is out';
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
