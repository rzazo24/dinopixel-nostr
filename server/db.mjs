// Storage: one SQLite file. It holds players, sessions, scores and the Nostr events still to be delivered.
import { DatabaseSync } from 'node:sqlite';

export function openDb(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS players (pubkey TEXT PRIMARY KEY, name TEXT, picture TEXT, profile_at INTEGER NOT NULL DEFAULT 0) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, pubkey TEXT NOT NULL, expires INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS used (nonce TEXT PRIMARY KEY, expires INTEGER NOT NULL) STRICT;
    -- period: 'all' or the Monday of the week; board: 'all' or an animal. One row per player: their best.
    CREATE TABLE IF NOT EXISTS scores (period TEXT NOT NULL, board TEXT NOT NULL, pubkey TEXT NOT NULL, score INTEGER NOT NULL,
      animal TEXT NOT NULL, gear TEXT, hard INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (period, board, pubkey)) STRICT;
    CREATE INDEX IF NOT EXISTS scores_rank ON scores (period, board, score DESC, at);
    -- date of the last event made for each address: a newer one must be dated later or relays would keep the old one
    CREATE TABLE IF NOT EXISTS published (d TEXT PRIMARY KEY, pubkey TEXT NOT NULL, created_at INTEGER NOT NULL, live INTEGER NOT NULL) STRICT;
    -- each player's progress, as the game sends it; rev names the copy, so an old device cannot run over a newer one
    CREATE TABLE IF NOT EXISTS saves (pubkey TEXT PRIMARY KEY, rev TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL) STRICT;
    -- runs being played, as the game reports them: seconds counts only the time covered by reports; odd: something did not add up
    CREATE TABLE IF NOT EXISTS runs (nonce TEXT PRIMARY KEY, at INTEGER NOT NULL, score INTEGER NOT NULL, seconds REAL NOT NULL, odd TEXT, expires INTEGER NOT NULL) STRICT;
    -- records that somebody has to look at before they count: the best one of each player and animal
    CREATE TABLE IF NOT EXISTS held (id INTEGER PRIMARY KEY, pubkey TEXT NOT NULL, animal TEXT NOT NULL, score INTEGER NOT NULL, gear TEXT, hard INTEGER NOT NULL, upg INTEGER NOT NULL,
      seconds INTEGER NOT NULL, covered INTEGER NOT NULL, why TEXT NOT NULL, at INTEGER NOT NULL, UNIQUE (pubkey, animal)) STRICT;
    -- how much the game is played: totals of each day (UTC) and nothing else, no run or player can be told apart. band: -1, runs started; if not, runs
    -- finished with at least those points; mode 'open' is not a run but the page being opened. acct: played with an account. first: whoever played had not finished a run on that device before
    CREATE TABLE IF NOT EXISTS plays (day TEXT NOT NULL, mode TEXT NOT NULL, acct INTEGER NOT NULL, first INTEGER NOT NULL, band INTEGER NOT NULL, n INTEGER NOT NULL,
      PRIMARY KEY (day, mode, acct, first, band)) STRICT;
    -- race of the day. races: each player's best of a day (held 0) and, apart, the best one waiting for a look (held 1, with its why); trace: [[seconds, points]...]
    CREATE TABLE IF NOT EXISTS races (id INTEGER PRIMARY KEY, day TEXT NOT NULL, pubkey TEXT NOT NULL, held INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL, seconds INTEGER NOT NULL,
      covered INTEGER NOT NULL, why TEXT, trace TEXT, at INTEGER NOT NULL, UNIQUE (day, pubkey, held)) STRICT;
    CREATE TABLE IF NOT EXISTS race_tries (day TEXT NOT NULL, pubkey TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, pubkey)) STRICT;
    -- races being run; pubkey: who started it, null without an account
    CREATE TABLE IF NOT EXISTS race_runs (nonce TEXT PRIMARY KEY, day TEXT NOT NULL, pubkey TEXT, trace TEXT NOT NULL DEFAULT '[]', expires INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS bans (pubkey TEXT PRIMARY KEY, why TEXT, at INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS outbox (id TEXT PRIMARY KEY, event TEXT NOT NULL, since INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, next INTEGER NOT NULL) STRICT;
  `);
  if (!db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'upg')) db.exec('ALTER TABLE scores ADD COLUMN upg INTEGER NOT NULL DEFAULT 0');   // added on 2026-12-31: made with upgrades
  const cache = new Map();
  const q = (sql) => { let s = cache.get(sql); if (!s) cache.set(sql, s = db.prepare(sql)); return s; };
  return {
    get: (sql, ...a) => q(sql).get(...a),
    all: (sql, ...a) => q(sql).all(...a),
    run: (sql, ...a) => q(sql).run(...a).changes,
    tx(fn) { db.exec('BEGIN IMMEDIATE'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } },
    close: () => db.close(),
  };
}
