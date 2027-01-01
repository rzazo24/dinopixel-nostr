// The rules of the ranking: which boards exist, what a run may score, signed run tokens, weeks and names. No I/O here.
import crypto from 'node:crypto';
import { nip19 } from 'nostr-tools';

export const ANIMALS = ['dino', 'cat', 'dog', 'bunny', 'chick', 'peng', 'frog', 'fox', 'turtle', 'hedge', 'roo', 'rhino', 'coon'];
export const GEAR = ['boots', 'scarf', 'collar', 'goggles'];      // shop accessories (shown next to the animal)
export const TOP = 20;
export const MAX_SCORE = 999999;
// the daily totals (table `plays`): how a run is played, and the bands its points fall in
export const PLAY_MODES = ['normal', 'hard', 'zen', 'duel', 'race'];
export const BANDS = [0, 100, 500, 1000, 2500, 5000, 10000, 20000];
export const bandOf = (score) => BANDS.findLast((b) => score >= b);
export const RUN_TTL_MS = 24 * 3600 * 1000;
export const validBoard = (b) => b === 'all' || ANIMALS.includes(b);

/* ---- what a run can score ---- */
// Measured by letting the game play itself without ever failing, 10 minutes with each setup (2026-12-31). [seconds, points], and points per second from
// the last one on. LIMIT is above the best of them (every obstacle a near miss, every coin taken, all the upgrades): more is impossible. EXPERT is
// what an excellent player gets: more is worth a look before it goes on the board.
const LIMIT = { at: [[0, 150], [10, 1100], [20, 2000], [30, 3600], [60, 13500], [90, 25000], [120, 38000]], then: 480 };
const EXPERT = { at: [[0, 150], [10, 800], [20, 1700], [30, 2700], [60, 9500], [90, 18000], [120, 25000], [180, 45000]], then: 340 };
const LATE = 3;                                                   // seconds: the token may be asked for a moment after the run starts
export const REVIEW_OVER = 50000;                                 // these are few: somebody looks at them all
function curve({ at, then }, t) {
  const last = at[at.length - 1];
  if (t >= last[0]) return last[1] + (t - last[0]) * then;
  const i = at.findIndex((p) => p[0] > t), [a, x] = at[i - 1], [b, y] = at[i];
  return x + (y - x) * (t - a) / (b - a);
}
const setup = (animal, hard) => (animal === 'peng' ? 1.45 : 1) * (hard ? 1.3 : 1);
export const limitFor = (seconds, animal, hard) => curve(LIMIT, seconds + LATE) * setup(animal, hard);
export const expertFor = (seconds, animal, hard) => curve(EXPERT, seconds + LATE) * setup(animal, hard);
// While you play, the game reports its score every BEAT seconds. Each report is worth, as time played, what has gone by since the last one, up to
// GAP_MAX: waiting with the game closed, or sending a number out of nowhere, adds nothing.
export const GAP_MAX = 20;
/** The most that fits between two reports (a boss beaten with a combo pays at once). The report does not say animal nor mode: the widest. */
export const stepFor = (seconds) => (2000 + 700 * Math.min(GAP_MAX, seconds)) * 1.9;

/* ---- signed tokens: stateless; each use ('run', 'login') has its own signature, so one cannot stand in for the other ---- */
export function tokens(secret, now = Date.now) {
  const sign = (use, s) => crypto.createHmac('sha256', secret).update(use + ':' + s).digest('hex').slice(0, 32);
  return {
    make(use) {
      const s = now() + '.' + crypto.randomBytes(8).toString('hex');
      return s + '.' + sign(use, s);
    },
    read(use, tok, ttlMs) {
      const m = typeof tok === 'string' && /^(\d{13})\.([a-f0-9]{16})\.([a-f0-9]{32})$/.exec(tok);
      if (!m || !crypto.timingSafeEqual(Buffer.from(m[3]), Buffer.from(sign(use, m[1] + '.' + m[2])))) return null;
      const age = now() - Number(m[1]);
      return age < 0 || age > ttlMs ? null : { ts: Number(m[1]), nonce: m[2] };
    },
  };
}

/* ---- weekly boards: a new set every Monday 00:00 UTC ---- */
export const WEEK_MS = 7 * 24 * 3600 * 1000;
export function weekInfo(now = Date.now()) {
  const d = new Date(now), day = (d.getUTCDay() + 6) % 7;         // Monday = 0
  const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day);
  return { id: new Date(start).toISOString().slice(0, 10), start, end: start + WEEK_MS };
}

/* ---- race of the day: one course and one animal for everybody, from 00:00 UTC; both come out of the secret, so nobody can work out tomorrow's ---- */
export const DAY_MS = 24 * 3600 * 1000;
export const RACE_TRIES = 3;
export const RACE_GRACE = 30 * 60 * 1000;                         // a run started before midnight counts for its day if it gets here in time
export const RACE_KEEP = 7;                                       // days the results are kept (the traces that draw the rivals: until the next day ends)
export const dayOf = (now) => new Date(now).toISOString().slice(0, 10);
export const dayBefore = (day, n = 1) => dayOf(Date.parse(day) - n * DAY_MS);
export function raceOf(secret, day) {
  const mac = (s) => crypto.createHmac('sha256', secret).update(s).digest();
  const d = Math.floor(Date.parse(day) / DAY_MS), N = ANIMALS.length, cycle = Math.floor(d / N);
  // every animal once in each cycle of 13 days, in an order of its own; never the same one two days in a row
  const order = (c) => ANIMALS.map((a) => [mac(`race-animal:${c}:${a}`).readUInt32BE(0), a]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const o = order(cycle);
  if (o[0] === order(cycle - 1)[N - 1]) [o[0], o[1]] = [o[1], o[0]];
  return { day, seed: mac('race:' + day).readUInt32BE(0), animal: o[d % N], end: Date.parse(day) + DAY_MS };
}
/** Adds a moment of the run (seconds run, points) to its trace, if it makes sense: it only draws a silhouette. */
export function traceAdd(trace, r, s, elapsed) {
  const last = trace[trace.length - 1];
  if (typeof r !== 'number' || !Number.isFinite(r) || r < 0 || r > elapsed + 5 || trace.length >= 400 || (last && (r <= last[0] || s < last[1]))) return trace;
  return [...trace, [Math.round(r * 10) / 10, s]];
}

/* ---- names: they come from Nostr profiles, so anyone can write anything in them ---- */
const BANNED = ['puta', 'puto', 'mierda', 'joder', 'cabron', 'pendejo', 'gilipollas', 'verga', 'follar', 'fuck',
  'shit', 'bitch', 'nigger', 'nigga', 'faggot', 'cunt', 'nazi', 'hitler', 'porn'];
export function isBanned(n) {
  const s = n.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
    .replace(/[^a-z]/g, '');
  return BANNED.some((w) => s.includes(w));
}
export const NAME_MAX = 20;
/** A profile name fit for the board: one line, no control or direction characters, no stacks of accents, short. Null if nothing is left. */
export function cleanName(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.slice(0, 200).normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}]/gu, ' ').replace(/(\p{M})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();
  const cut = [...s].slice(0, NAME_MAX).join('').trim();
  return /[\p{L}\p{N}]/u.test(cut) && !isBanned(s) ? cut : null;
}
export const shortNpub = (pubkey) => { const n = nip19.npubEncode(pubkey); return n.slice(0, 9) + '…' + n.slice(-4); };
export const nameOf = (pubkey, name) => name || shortNpub(pubkey);
export function cleanPicture(raw) {
  if (typeof raw !== 'string' || raw.length > 600) return null;
  try { const u = new URL(raw.trim()); return u.protocol === 'https:' && !u.username ? u.href.slice(0, 600) : null; } catch { return null; }
}
