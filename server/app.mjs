// The game's API. Logging in = signing ONE short-lived event (kind 27235, NIP-98); from then on a session cookie says who is playing,
// so no signer is asked anything while you play. The server signs the scores it accepts with the game's key (see nostr.mjs).
import crypto from 'node:crypto';
import { verifyEvent } from 'nostr-tools';
import * as R from './rules.mjs';
import { createNostr } from './nostr.mjs';
import { dropScores, holdScore, isOut, isRecord, oddity, putRace, putScore, raceBest } from './scores.mjs';

const LOGIN_TTL_MS = 10 * 60 * 1000;
const SESSION_MS = 180 * 24 * 3600 * 1000;
const PROFILE_MS = 24 * 3600 * 1000;
const COOKIE = '__Host-dino';
const MAX_BODY = 20000, MAX_SAVE = 60000;               // (what a page may send while closing: 64 kB)
const REV = /^[0-9a-f]{16}$/;
// the progress is the player's own and only goes back to them: it only has to look like what the game stores
const isSave = (d) => !!d && typeof d === 'object' && d.v === 1 && !!d.keys && typeof d.keys === 'object' && !Array.isArray(d.keys)
  && Object.keys(d.keys).length <= 200 && Object.entries(d.keys).every(([k, v]) => /^dp-[a-z0-9-]{1,40}$/.test(k) && typeof v === 'string');
const HEX64 = /^[0-9a-f]{64}$/;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function createApp({ db, secret, key = null, origin, relays = [], profileRelays = [], now = Date.now, log = console.log }) {
  const tokens = R.tokens(secret, now);
  const nostr = createNostr({ db, key, origin, relays, profileRelays, now, log });

  /* ---- limits, in memory: IP addresses are never stored ---- */
  const hits = new Map();
  function limited(name, limit, windowMs = 3600e3) {
    const t = now(), h = hits.get(name);
    if (!h || h.until <= t) { hits.set(name, { n: 1, until: t + windowMs }); return false; }
    return ++h.n > limit;
  }
  // behind Caddy, which replaces whatever X-Forwarded-For the visitor sent with their real address
  const ipOf = (req) => String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress || 'x';

  /** True the first time a token is used. */
  const spend = (nonce, ttl) => db.run('INSERT OR IGNORE INTO used (nonce, expires) VALUES (?, ?)', nonce, now() + ttl) === 1;

  /** Adds one to the day's totals. The address only keeps one visitor from inflating them, and is not stored. */
  function count(req, mode, first, band) {
    if ((mode !== 'open' && !R.PLAY_MODES.includes(mode)) || limited('plays:' + ipOf(req), 240)) return;
    db.run('INSERT INTO plays (day, mode, acct, first, band, n) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1',
      new Date(now()).toISOString().slice(0, 10), mode, session(req) ? 1 : 0, first ? 1 : 0, band);
  }

  function sweep() {
    const t = now();
    for (const [k, h] of hits) if (h.until <= t) hits.delete(k);
    db.run('DELETE FROM used WHERE expires < ?', t);
    db.run('DELETE FROM sessions WHERE expires < ?', t);
    db.run('DELETE FROM runs WHERE expires < ?', t);
    db.run("DELETE FROM scores WHERE period <> 'all' AND period < ?", R.weekInfo(t - 2 * R.WEEK_MS).id);
    const today = R.dayOf(t), yesterday = R.dayBefore(today);
    db.run('DELETE FROM races WHERE day < ?', R.dayBefore(today, R.RACE_KEEP));
    db.run('UPDATE races SET trace = NULL WHERE day < ? AND trace IS NOT NULL', yesterday);
    db.run('DELETE FROM race_tries WHERE day < ?', yesterday);
    db.run('DELETE FROM race_runs WHERE expires < ?', t);
  }

  /* ---- who is asking ---- */
  const cookieOf = (req) => (new RegExp('(?:^|;\\s*)' + COOKIE + '=([a-f0-9]{64})(?:;|$)').exec(req.headers.cookie || '') || [])[1];
  const setCookie = (res, v, maxAge) => res.setHeader('Set-Cookie', `${COOKIE}=${v}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`);
  function session(req) {
    const c = cookieOf(req);
    const s = c && db.get('SELECT hash, pubkey, expires FROM sessions WHERE hash = ? AND expires > ?', sha(c), now());
    return s || null;
  }
  const player = (pk) => { const p = db.get('SELECT * FROM players WHERE pubkey = ?', pk); return { pubkey: pk, name: R.nameOf(pk, p?.name), picture: p?.picture || null }; };
  async function refreshProfile(pk) {
    const p = await nostr.profile(pk);
    // no answer: keep what we had and ask again in an hour, not on every visit
    if (p) db.run('UPDATE players SET name = ?, picture = ?, profile_at = ? WHERE pubkey = ?', p.name, p.picture, now(), pk);
    else db.run('UPDATE players SET profile_at = ? WHERE pubkey = ?', now() - PROFILE_MS + 3600e3, pk);
  }

  const standing = (period, board, pk) => {
    const s = db.get('SELECT score, at FROM scores WHERE period = ? AND board = ? AND pubkey = ?', period, board, pk);
    if (!s) return null;
    const ahead = db.get('SELECT count(*) n FROM scores WHERE period = ? AND board = ? AND (score > ? OR (score = ? AND at < ?))', period, board, s.score, s.score, s.at).n;
    return { rank: ahead + 1, best: s.score, total: db.get('SELECT count(*) n FROM scores WHERE period = ? AND board = ?', period, board).n };
  };

  /* ---- race of the day ---- */
  const race = () => R.raceOf(secret, R.dayOf(now()));
  const triesLeft = (day, pk) => Math.max(0, R.RACE_TRIES - (db.get('SELECT n FROM race_tries WHERE day = ? AND pubkey = ?', day, pk)?.n ?? 0));
  const spendTry = (day, pk) => db.run('INSERT INTO race_tries (day, pubkey, n) VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', day, pk);
  const raceRows = (day, limit) => db.all('SELECT r.*, p.name, p.picture FROM races r LEFT JOIN players p ON p.pubkey = r.pubkey WHERE r.day = ? AND r.held = 0 ORDER BY r.score DESC, r.at LIMIT ?', day, limit);
  const raceTotal = (day) => db.get('SELECT count(*) n FROM races WHERE day = ? AND held = 0', day).n;
  function raceStanding(day, pk) {
    const s = db.get('SELECT score, at FROM races WHERE day = ? AND pubkey = ? AND held = 0', day, pk);
    return s ? { best: s.score, total: raceTotal(day), rank: 1 + db.get('SELECT count(*) n FROM races WHERE day = ? AND held = 0 AND (score > ? OR (score = ? AND at < ?))', day, s.score, s.score, s.at).n } : null;
  }
  // a try is spent when it starts: closing the game half way does not give it back. d: the day the game believes it is
  function startRace(req, query) {
    const { day, end } = race(), pk = session(req)?.pubkey || null;
    if (query.get('d') !== day) return [409, { error: 'day' }];
    if (pk && !triesLeft(day, pk)) return [409, { error: 'tries', left: 0 }];
    const t = tokens.make('race');
    db.tx(() => {
      if (pk) spendTry(day, pk);
      db.run('INSERT INTO race_runs (nonce, day, pubkey, expires) VALUES (?, ?, ?, ?)', t.split('.')[1], day, pk, end + R.RACE_GRACE);
    });
    count(req, 'race', query.get('f') === '1', -1);
    return [200, { t, left: pk ? triesLeft(day, pk) : null }];
  }

  const routes = {
    'GET /api/health': () => [200, { ok: true }],

    'GET /api/challenge': (req) => (limited('ch:' + ipOf(req), 60) ? [429, { error: 'rate' }] : [200, { challenge: tokens.make('login'), url: origin + '/api/login' }]),

    // { event }: the signed login. It must be for this very site and carry a challenge we gave out minutes ago, never used before.
    'POST /api/login': async (req, res, b) => {
      if (limited('login:' + ipOf(req), 60)) return [429, { error: 'rate' }];
      const e = b.event;
      const shaped = e && typeof e === 'object' && e.kind === 27235 && HEX64.test(e.pubkey) && typeof e.content === 'string' && Array.isArray(e.tags) && e.tags.length <= 10
        && e.tags.every((t) => Array.isArray(t) && t.every((x) => typeof x === 'string'));
      if (!shaped) return [400, { error: 'invalid' }];
      const tag = (n) => { const all = e.tags.filter((t) => t[0] === n); return all.length === 1 ? all[0][1] : null; };
      if (tag('u') !== origin + '/api/login' || tag('method') !== 'POST') return [403, { error: 'site' }];
      const tok = tokens.read('login', tag('challenge'), LOGIN_TTL_MS);
      if (!tok || Math.abs(now() / 1000 - e.created_at) > LOGIN_TTL_MS / 1000) return [403, { error: 'expired' }];
      let ok = false;
      try { ok = verifyEvent({ id: e.id, pubkey: e.pubkey, created_at: e.created_at, kind: e.kind, tags: e.tags, content: e.content, sig: e.sig }); } catch { /* malformed */ }
      if (!ok) return [403, { error: 'signature' }];
      if (!spend(tok.nonce, LOGIN_TTL_MS)) return [409, { error: 'used' }];
      const c = crypto.randomBytes(32).toString('hex');
      db.run('INSERT OR IGNORE INTO players (pubkey) VALUES (?)', e.pubkey);
      db.run('INSERT INTO sessions (hash, pubkey, expires) VALUES (?, ?, ?)', sha(c), e.pubkey, now() + SESSION_MS);
      await refreshProfile(e.pubkey);
      setCookie(res, c, SESSION_MS / 1000);
      return [200, player(e.pubkey)];
    },

    'POST /api/logout': (req, res) => {
      const s = session(req);
      if (s) db.run('DELETE FROM sessions WHERE hash = ?', s.hash);
      setCookie(res, '', 0);
      return [200, { ok: true }];
    },

    'GET /api/me': async (req, res) => {
      const s = session(req);
      if (!s) return [401, { error: 'login' }];
      if (s.expires - now() < SESSION_MS - 24 * 3600e3) {          // used once a day at least: it lasts
        db.run('UPDATE sessions SET expires = ? WHERE hash = ?', now() + SESSION_MS, s.hash);
        setCookie(res, cookieOf(req), SESSION_MS / 1000);
      }
      const p = db.get('SELECT profile_at FROM players WHERE pubkey = ?', s.pubkey);
      if (!p || now() - p.profile_at > PROFILE_MS) await refreshProfile(s.pubkey);
      return [200, player(s.pubkey)];
    },

    // a signed token when a run starts: the score is checked against the time gone by. No account needed: you can log in after the run.
    // ?m=<mode>&f=1: for the daily totals (f: nobody has finished a run on that device)
    'GET /api/start': (req, res, b, query) => {
      if (limited('start:' + ipOf(req), 600)) return [429, { error: 'rate' }];
      if (query.get('m') === 'race') return startRace(req, query);
      if (query.get('m') !== 'open') count(req, query.get('m'), query.get('f') === '1', -1);
      return [200, { t: tokens.make('run') }];
    },
    // { f }: the game was opened (once per tab and day), also if nobody plays. Only for the daily totals.
    'POST /api/open': (req, res, b) => { count(req, 'open', b.f === true, -1); return [200, { ok: true }]; },
    // { t, m, f, s }: a run ended, with or without account. Only for the daily totals: each run once, and the points just as a band.
    'POST /api/end': (req, res, b) => {
      const tok = tokens.read(b.m === 'race' ? 'race' : 'run', b.t, R.RUN_TTL_MS);
      if (!tok || !R.PLAY_MODES.includes(b.m) || !Number.isInteger(b.s) || b.s < 0 || b.s > R.MAX_SCORE) return [400, { error: 'invalid' }];
      if (!spend('end:' + tok.nonce, R.RUN_TTL_MS)) return [409, { error: 'used' }];
      count(req, b.m, b.f === true, R.bandOf(b.s));
      return [200, { ok: true }];
    },

    'POST /api/score': (req, res, b) => {
      const s = session(req);
      if (!s) return [401, { error: 'login' }];
      const { animal, score } = b, pk = s.pubkey;
      if (!R.ANIMALS.includes(animal) || !Number.isInteger(score) || score < 1 || score > R.MAX_SCORE) return [400, { error: 'invalid' }];
      const tok = tokens.read('run', b.t, R.RUN_TTL_MS);
      if (!tok) return [403, { error: 'token' }];
      const at = now(), seconds = (at - tok.ts) / 1000;
      const gear = R.GEAR.includes(b.gear) ? b.gear : null, hard = b.hard === true ? 1 : 0, upg = b.upg === true ? 1 : 0;
      if (score > R.limitFor(seconds, animal, hard)) return [422, { error: 'too_fast' }];
      if (isOut(db, pk)) return [403, { error: 'out' }];
      if (limited('score:' + pk, 60) || limited('scoreip:' + ipOf(req), 150)) return [429, { error: 'rate' }];
      const run = { animal, score, gear, hard, upg, seconds: Math.round(seconds), at }, wk = R.weekInfo(at);
      const how = db.tx(() => {
        if (!spend(tok.nonce, R.RUN_TTL_MS)) return 'used';
        const { why, covered } = oddity(db.get('SELECT * FROM runs WHERE nonce = ?', tok.nonce), run, at);
        db.run('DELETE FROM runs WHERE nonce = ?', tok.nonce);
        if (!isRecord(db, pk, run)) return 'ok';
        if (why) { holdScore(db, pk, run, covered, why); return 'held'; }
        putScore(db, nostr, pk, run);
        return 'ok';
      });
      if (how === 'used') return [409, { error: 'used' }];
      if (how === 'held') return [200, { ok: true, held: true }];
      nostr.flush();
      return [200, { ok: true, all: standing('all', 'all', pk), animal: standing('all', animal, pk),
        week: { all: standing(wk.id, 'all', pk), animal: standing(wk.id, animal, pk), endsAt: wk.end } }];
    },
    // { t, s, r }: the score of the run being played, every few seconds (r, in a race: seconds run, to draw it for the others). No account needed, like the token. Nothing is refused here: what does not
    // add up is noted, and weighs when the score is sent.
    'POST /api/beat': (req, res, b) => {
      if (limited('beat:' + ipOf(req), 1800)) return [429, { error: 'rate' }];
      const inRace = b.r !== undefined, tok = tokens.read(inRace ? 'race' : 'run', b.t, R.RUN_TTL_MS), t = now();
      if (!tok || !Number.isInteger(b.s) || b.s < 0 || b.s > R.MAX_SCORE) return [400, { error: 'invalid' }];
      if (db.get('SELECT 1 FROM used WHERE nonce = ?', tok.nonce)) return [409, { error: 'used' }];
      const x = db.get('SELECT * FROM runs WHERE nonce = ?', tok.nonce) || { at: tok.ts, score: 0, seconds: 0, odd: null };
      const since = (t - x.at) / 1000, step = b.s - x.score;
      const odd = x.odd || (step < 0 ? 'the score went down' : step > R.stepFor(since) ? `a jump of ${step} points in ${Math.round(since)} s` : null);
      db.run('INSERT INTO runs (nonce, at, score, seconds, odd, expires) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (nonce) DO UPDATE SET at = excluded.at, score = excluded.score, seconds = excluded.seconds, odd = excluded.odd',
        tok.nonce, t, b.s, x.seconds + Math.min(R.GAP_MAX, since), odd, tok.ts + R.RUN_TTL_MS);
      const live = inRace && db.get('SELECT trace FROM race_runs WHERE nonce = ?', tok.nonce);
      if (live) db.run('UPDATE race_runs SET trace = ? WHERE nonce = ?', JSON.stringify(R.traceAdd(JSON.parse(live.trace), b.r, b.s, (t - tok.ts) / 1000)), tok.nonce);
      return [200, { ok: true }];
    },

    // the race of the day: who is ahead, the tries left and who won yesterday. Not the course: that one comes when you go to run
    'GET /api/race': (req) => {
      if (limited('rank:' + ipOf(req), 900)) return [429, { error: 'rate' }];
      const me = session(req)?.pubkey, { day, animal, end } = race(), before = R.raceOf(secret, R.dayBefore(day));
      const row = (x, i) => ({ r: i + 1, n: R.nameOf(x.pubkey, x.name), p: x.picture, s: x.score, me: x.pubkey === me });
      const rows = raceRows(day, R.TOP).map(row), at = me && raceStanding(day, me);
      return [200, { day, animal, endsAt: end, now: now(), tries: R.RACE_TRIES, left: me ? triesLeft(day, me) : null, total: raceTotal(day), rows,
        me: at ? { ...row(db.get('SELECT r.*, p.name, p.picture FROM races r LEFT JOIN players p ON p.pubkey = r.pubkey WHERE r.day = ? AND r.held = 0 AND r.pubkey = ?', day, me), at.rank - 1) } : null,
        yesterday: { animal: before.animal, total: raceTotal(before.day), rows: raceRows(before.day, 3).map(row) },
        held: me ? db.get('SELECT score FROM races WHERE day = ? AND pubkey = ? AND held = 1', day, me)?.score ?? null : null, out: !!me && isOut(db, me) }];
    },
    // what is needed to run it: the course, and how the best ones of the day ran it (and you)
    'GET /api/race/course': (req) => {
      if (limited('rank:' + ipOf(req), 900)) return [429, { error: 'rate' }];
      const me = session(req)?.pubkey, { day, animal, seed, end } = race(), top = raceRows(day, 6).filter((x) => x.pubkey !== me).slice(0, 5);
      const mine = me && db.get('SELECT score, trace FROM races WHERE day = ? AND pubkey = ? AND held = 0', day, me);
      const ghost = (x) => ({ s: x.score, t: JSON.parse(x.trace || '[]') });
      return [200, { day, animal, seed, endsAt: end, now: now(), left: me ? triesLeft(day, me) : null, rivals: top.map((x) => ({ n: R.nameOf(x.pubkey, x.name), ...ghost(x) })), mine: mine ? ghost(mine) : null }];
    },
    // { t, score, r }: a race ended. It counts for the day it started in. One started without an account spends its try now.
    'POST /api/race': (req, res, b) => {
      const s = session(req);
      if (!s) return [401, { error: 'login' }];
      const pk = s.pubkey, score = b.score, tok = tokens.read('race', b.t, R.RUN_TTL_MS), at = now();
      if (!Number.isInteger(score) || score < 1 || score > R.MAX_SCORE) return [400, { error: 'invalid' }];
      if (!tok) return [403, { error: 'token' }];
      const { day, animal, end } = R.raceOf(secret, R.dayOf(tok.ts)), seconds = (at - tok.ts) / 1000;
      if (at > end + R.RACE_GRACE) return [410, { error: 'closed' }];
      if (score > R.limitFor(seconds, animal, false)) return [422, { error: 'too_fast' }];
      if (isOut(db, pk)) return [403, { error: 'out' }];
      if (limited('score:' + pk, 60) || limited('scoreip:' + ipOf(req), 150)) return [429, { error: 'rate' }];
      const how = db.tx(() => {
        const live = db.get('SELECT * FROM race_runs WHERE nonce = ?', tok.nonce);
        if (!live) return 'used';
        if (live.pubkey && live.pubkey !== pk) return 'token';
        if (!live.pubkey) { if (!triesLeft(day, pk)) return 'tries'; spendTry(day, pk); }
        spend(tok.nonce, R.RUN_TTL_MS);
        const { why, covered } = oddity(db.get('SELECT * FROM runs WHERE nonce = ?', tok.nonce), { score, animal, hard: 0, seconds }, at);
        db.run('DELETE FROM runs WHERE nonce = ?', tok.nonce);
        db.run('DELETE FROM race_runs WHERE nonce = ?', tok.nonce);
        if (score <= raceBest(db, pk, day)) return 'ok';
        putRace(db, pk, day, { score, seconds: Math.round(seconds), covered, trace: JSON.stringify(R.traceAdd(JSON.parse(live.trace), b.r, score, seconds)), at }, why);
        return why ? 'held' : 'ok';
      });
      if (how !== 'ok' && how !== 'held') return [how === 'token' ? 403 : 409, { error: how }];
      return [200, { ok: true, held: how === 'held', left: triesLeft(day, pk), ...(raceStanding(day, pk) || {}) }];
    },

    'GET /api/ranking': (req, res, b, query) => {
      if (limited('rank:' + ipOf(req), 900)) return [429, { error: 'rate' }];
      const board = query.get('board') || 'all', weekly = query.get('period') === 'week';
      if (!R.validBoard(board)) return [400, { error: 'board' }];
      const me = session(req)?.pubkey, wk = R.weekInfo(now()), period = weekly ? wk.id : 'all';
      const sql = 'SELECT s.*, p.name, p.picture FROM scores s LEFT JOIN players p ON p.pubkey = s.pubkey WHERE s.period = ? AND s.board = ?';
      const row = (x, r) => ({ r, pk: x.pubkey, n: R.nameOf(x.pubkey, x.name), p: x.picture, s: x.score, me: x.pubkey === me, a: x.animal, g: x.gear, h: !!x.hard, u: !!x.upg });
      const rows = db.all(sql + ' ORDER BY s.score DESC, s.at LIMIT ?', period, board, R.TOP).map((x, i) => row(x, i + 1));
      const at = me && standing(period, board, me);
      return [200, { board, period: weekly ? 'week' : 'all', total: db.get('SELECT count(*) n FROM scores WHERE period = ? AND board = ?', period, board).n, rows,
        me: at ? row(db.get(sql + ' AND s.pubkey = ?', period, board, me), at.rank) : null, endsAt: weekly ? wk.end : null,
        held: me ? db.get('SELECT max(score) s FROM held WHERE pubkey = ?', me).s : null, out: !!me && isOut(db, me) }];
    },

    // the player's progress. ?have=<rev>: do not send again a copy the device already has
    'GET /api/save': (req, res, b, query) => {
      const s = session(req);
      if (!s) return [401, { error: 'login' }];
      if (limited('load:' + s.pubkey, 600)) return [429, { error: 'rate' }];
      const x = db.get('SELECT * FROM saves WHERE pubkey = ?', s.pubkey);
      return [200, !x ? { rev: null } : { rev: x.rev, savedAt: x.at, ...(x.rev === query.get('have') ? {} : { data: JSON.parse(x.data) }) }];
    },
    // { data, rev, bases, force }: taken if the copy we hold is one the device knew (bases); if not, 409 with ours, and the player decides (force)
    'POST /api/save': (req, res, b) => {
      const s = session(req);
      if (!s) return [401, { error: 'login' }];
      if (limited('save:' + s.pubkey, 300)) return [429, { error: 'rate' }];
      if (!isSave(b.data) || !REV.test(b.rev) || !Array.isArray(b.bases)) return [400, { error: 'invalid' }];
      const x = db.get('SELECT * FROM saves WHERE pubkey = ?', s.pubkey);
      if (x && b.force !== true && !b.bases.includes(x.rev)) return [409, { error: 'newer', rev: x.rev, savedAt: x.at, data: JSON.parse(x.data) }];
      db.run('INSERT INTO saves (pubkey, rev, data, at) VALUES (?, ?, ?, ?) ON CONFLICT (pubkey) DO UPDATE SET rev = excluded.rev, data = excluded.data, at = excluded.at', s.pubkey, b.rev, JSON.stringify({ v: 1, keys: b.data.keys }), now());
      return [200, { ok: true, rev: b.rev, savedAt: now() }];
    },

    // everything about the player who asks: scores, progress, profile, sessions; and the published events, with a deletion request
    'POST /api/delete': (req, res) => {
      const s = session(req);
      if (!s) return [401, { error: 'login' }];
      const removed = db.tx(() => {
        const n = dropScores(db, nostr, s.pubkey);                // (a ban stays: or deleting your data would lift it)
        db.run('DELETE FROM saves WHERE pubkey = ?', s.pubkey);
        db.run('DELETE FROM players WHERE pubkey = ?', s.pubkey);
        db.run('DELETE FROM sessions WHERE pubkey = ?', s.pubkey);
        return n;
      });
      nostr.flush();
      setCookie(res, '', 0);
      return [200, { ok: true, removed }];
    },
  };

  async function readBody(req, max) {
    let raw = '';
    req.setEncoding('utf8');
    for await (const c of req) { raw += c; if (raw.length > max) return null; }
    try { const b = JSON.parse(raw || '{}'); return b && typeof b === 'object' && !Array.isArray(b) ? b : {}; } catch { return {}; }
  }
  async function handle(req, res) {
    const u = new URL(req.url, 'http://x');
    const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
    try {
      const route = routes[req.method + ' ' + u.pathname];
      if (!route) return send(Object.keys(routes).some((k) => k.endsWith(' ' + u.pathname)) ? 405 : 404, { error: 'not_found' });
      let body = {};
      if (req.method === 'POST') {
        // JSON only: another site's form cannot send it, and SameSite keeps the cookie at home anyway
        if (!/^application\/json\b/.test(req.headers['content-type'] || '')) return send(415, { error: 'json' });
        body = await readBody(req, u.pathname === '/api/save' ? MAX_SAVE : MAX_BODY);
        if (!body) { res.setHeader('Connection', 'close'); return send(413, { error: 'too_big' }); }
      }
      return send(...await route(req, res, body, u.searchParams));
    } catch (e) { log(`${req.method} ${u.pathname}: ${e.stack || e}`); if (!res.headersSent) send(500, { error: 'server' }); }
  }

  let timer = null;
  return {
    handle, sweep, nostr,
    start() { sweep(); timer = setInterval(sweep, 600e3); timer.unref(); nostr.start(); },
    close() { clearInterval(timer); nostr.close(); },
  };
}
