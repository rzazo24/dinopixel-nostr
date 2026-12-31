// The rules of the ranking: which boards exist, what a run may score, signed run tokens, weeks and names. No I/O here.
import crypto from 'node:crypto';
import { nip19 } from 'nostr-tools';

export const ANIMALS = ['dino', 'cat', 'dog', 'bunny', 'chick', 'peng', 'frog', 'fox', 'turtle', 'hedge', 'roo', 'rhino', 'coon'];
export const GEAR = ['boots', 'scarf', 'collar', 'goggles'];      // shop accessories (shown next to the animal)
export const TOP = 20;
export const MAX_SCORE = 999999;
// Anti-cheat: no animal can earn more than this many points per second (penguin x combo x3 in hard mode is ~485, ~650 with a star).
export const MAX_RATE = 900;
export const SLACK = 100;
export const RUN_TTL_MS = 24 * 3600 * 1000;
export const validBoard = (b) => b === 'all' || ANIMALS.includes(b);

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
