// Putting scores on the boards, holding the odd ones and taking them away. Used by the API and by the owner's commands (admin.mjs).
import * as R from './rules.mjs';

export const bestOf = (db, period, board, pk) => db.get('SELECT score FROM scores WHERE period = ? AND board = ? AND pubkey = ?', period, board, pk)?.score ?? 0;
/** Would it be the player's best on any board? */
export const isRecord = (db, pk, s) => { const wk = R.weekInfo(s.at).id; return ['all', s.animal].some((b) => ['all', wk].some((p) => s.score > bestOf(db, p, b, pk))); };

/** On every board where it is the player's best; the best ever with that animal also goes to Nostr. Inside a transaction. */
export function putScore(db, nostr, pk, s) {
  const wk = R.weekInfo(s.at).id;
  const best = (period, board) => db.run(`INSERT INTO scores (period, board, pubkey, score, animal, gear, hard, upg, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (period, board, pubkey) DO UPDATE SET score = excluded.score, animal = excluded.animal, gear = excluded.gear, hard = excluded.hard, upg = excluded.upg, at = excluded.at
    WHERE excluded.score > scores.score`, period, board, pk, s.score, s.animal, s.gear, s.hard, s.upg, s.at) === 1;
  best('all', 'all'); best(wk, 'all'); best(wk, s.animal);
  if (best('all', s.animal)) nostr.queueScore(pk, s);
}
export const holdScore = (db, pk, s, covered, why) => db.run(`INSERT INTO held (pubkey, animal, score, gear, hard, upg, seconds, covered, why, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT (pubkey, animal) DO UPDATE SET score = excluded.score, gear = excluded.gear, hard = excluded.hard, upg = excluded.upg, seconds = excluded.seconds, covered = excluded.covered, why = excluded.why, at = excluded.at
  WHERE excluded.score > held.score`, pk, s.animal, s.score, s.gear, s.hard, s.upg, s.seconds, Math.round(covered), why, s.at);
/** Off every board and out of the queue, asking the relays to delete what was published. How many rows went. Inside a transaction. */
export function dropScores(db, nostr, pk) {
  nostr.queueDeletion(pk);
  return ['scores', 'held', 'races', 'race_runs', 'race_tries'].reduce((n, t) => n + db.run(`DELETE FROM ${t} WHERE pubkey = ?`, pk), 0);
}
/** The best of a player in the race of a day; why: it has to wait for a look, apart from the one on the board. */
export const putRace = (db, pk, day, s, why = null) => db.run(`INSERT INTO races (day, pubkey, held, score, seconds, covered, why, trace, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT (day, pubkey, held) DO UPDATE SET score = excluded.score, seconds = excluded.seconds, covered = excluded.covered, why = excluded.why, trace = excluded.trace, at = excluded.at
  WHERE excluded.score > races.score`, day, pk, why ? 1 : 0, s.score, s.seconds, Math.round(s.covered), why, s.trace, s.at) === 1;
export const raceBest = (db, pk, day) => db.get('SELECT score FROM races WHERE day = ? AND pubkey = ? AND held = 0', day, pk)?.score ?? 0;
export const isOut = (db, pk) => !!db.get('SELECT 1 FROM bans WHERE pubkey = ?', pk);

/** What does not look right about a run that is possible, or null. run: what its reports added up to (or undefined). */
export function oddity(run, s, now) {
  const since = run ? (now - run.at) / 1000 : s.seconds, covered = (run ? run.seconds : 0) + Math.min(R.GAP_MAX, since), step = s.score - (run ? run.score : 0);
  const why = run && run.odd ? run.odd : step < 0 ? 'the score went down' : run && step > R.stepFor(since) ? 'a jump at the end'
    : s.score > R.expertFor(covered, s.animal, s.hard) ? 'too good for the time followed' : s.score > R.REVIEW_OVER ? 'very high' : null;
  return { why, covered };
}
