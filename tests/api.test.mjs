// API tests: login, sessions, validation, anti-cheat, weekly + all-time boards, events published on Nostr, delete, limits.
import { finalizeEvent, generateSecretKey, verifyEvent } from 'nostr-tools';
import * as R from '../server/rules.mjs';
import { sleep, freePort, suite, startMockRelay, startSite, apiClient } from './lib.mjs';

const t = suite('API');
let shift = 0;                                               // moves the server's clock
const relayA = await startMockRelay(await freePort()), relayB = await startMockRelay(await freePort());
const site = await startSite(await freePort(), { relays: [relayA.url, relayB.url], profileRelays: [relayA.url], now: () => Date.now() + shift });
const B = site.base, now = () => Math.floor(Date.now() / 1000);
const until = async (f, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(50); } return false; };
const profile = (user, p, at = now()) => relayA.events.push(finalizeEvent({ kind: 0, created_at: at, tags: [], content: JSON.stringify(p) }, user));

try {
  /* ---- login ---- */
  const ana = apiClient(B);
  profile(ana.user, { name: 'old' }, now() - 100);
  profile(ana.user, { display_name: '  Ana‮  <b>López</b> ', name: 'ana', picture: 'https://example.com/a.png' });
  const anon = apiClient(B);
  t.check('nobody is logged in at first', (await anon.get('/api/me')).status === 401 && (await anon.submit()).status === 401 && (await anon.post('/api/delete', {})).status === 401);
  const ev = await ana.signLogin(), ok = await ana.post('/api/login', { event: ev });
  t.check('login: a signed event opens a session, with the name and picture of the newest profile', ok.status === 200 && ok.body.pubkey === ana.pubkey && ok.body.name === 'Ana <b>López</b>' && ok.body.picture === 'https://example.com/a.png', ok.body);
  t.check('login: the cookie is out of reach of scripts and other sites', /^__Host-dino=[a-f0-9]{64};/.test(ok.set) && ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/'].every((x) => ok.set.includes(x)), ok.set);
  t.check('login: the server keeps only a hash of the cookie', !JSON.stringify(site.db.all('SELECT * FROM sessions')).includes(ana.cookie.split('=')[1]));
  t.check('login: the session is remembered', (await ana.get('/api/me')).body.pubkey === ana.pubkey);
  t.check('login: the same event does not work twice', (await anon.post('/api/login', { event: ev })).body.error === 'used');
  const bad = async (change, after = (e) => e) => (await anon.post('/api/login', { event: after(await anon.signLogin(change)) })).body.error;
  const tag = (n, v) => (x) => ({ ...x, tags: x.tags.map((g) => (g[0] === n ? [n, v] : g)) });
  t.check('login: an event for another site is refused', (await bad(tag('u', 'https://evil.example/api/login'))) === 'site');
  t.check('login: two addresses in one event are refused', (await bad((x) => ({ ...x, tags: [...x.tags, ['u', 'https://evil.example']] }))) === 'site');
  t.check('login: an invented challenge is refused', (await bad(tag('challenge', '1'.repeat(13) + '.' + 'a'.repeat(16) + '.' + 'b'.repeat(32)))) === 'expired');
  const run = (await anon.get('/api/start')).body.t;
  t.check('login: a run token is not a challenge', (await bad(tag('challenge', run))) === 'expired');
  t.check('login: an event of another kind is refused', (await bad((x) => ({ ...x, kind: 1 }))) === 'invalid');
  t.check('login: an old event is refused', (await bad((x) => ({ ...x, created_at: x.created_at - 3600 }))) === 'expired');
  t.check('login: somebody else\'s key on a signature is refused', (await bad((x) => x, (e) => ({ ...e, pubkey: ana.pubkey }))) === 'signature');
  t.check('login: a changed signature is refused', (await bad((x) => x, (e) => ({ ...e, sig: e.sig.replace(/^./, (c) => (c === '0' ? '1' : '0')) }))) === 'signature');
  t.check('login: junk is refused', (await anon.post('/api/login', {})).status === 400 && (await anon.post('/api/login', { event: { kind: 27235, pubkey: 'x', tags: 'y' } })).status === 400);
  t.check('POST needs JSON (a form of another site cannot send it)', (await anon.post('/api/logout', {}, { 'Content-Type': 'text/plain' })).status === 415);
  shift = 11 * 60e3;
  const late = await anon.signLogin(); shift = 22 * 60e3;
  t.check('login: a challenge lasts 10 minutes', (await anon.post('/api/login', { event: late })).body.error === 'expired');
  shift = 0;

  /* ---- names ---- */
  t.check('names: control and direction characters go, long ones are cut', R.cleanName('a\u0000b‮c\n d') === 'a b c d' && [...R.cleanName('x'.repeat(50))].length === R.NAME_MAX);
  t.check('names: stacked accents are thinned out', R.cleanName('a' + '́̂'.repeat(20)).length <= 3);
  t.check('names: insults, empty ones and other types are not used', [R.cleanName('N4z1'), R.cleanName('  '), R.cleanName('***'), R.cleanName({}), R.cleanName(undefined)].every((x) => x === null));
  t.check('pictures: only https', R.cleanPicture('javascript:alert(1)') === null && R.cleanPicture('http://x.com/a.png') === null && R.cleanPicture('https://x.com/a.png') === 'https://x.com/a.png');
  const leo = apiClient(B, { ip: '2.2.2.2' });
  const l = await leo.login();
  t.check('names: without a profile, a short npub', /^npub1.{4}….{4}$/.test(l.body.name) && l.body.picture === null, l.body);

  /* ---- validation + anti-cheat ---- */
  const st = async (o) => (await ana.submit(o)).status;
  t.check('score: unknown animal, decimals, zero, too much', (await st({ animal: 'dragon' })) === 400 && (await st({ score: 1.5 })) === 400 && (await st({ score: 0 })) === 400 && (await st({ score: 1e6 })) === 400);
  t.check('score: without a run token, or with a login challenge', (await st({ t: undefined })) === 403 && (await st({ t: (await ana.get('/api/challenge')).body.challenge })) === 403);
  t.check('score: too many points for the time gone by', (await st({ score: 5000 })) === 422);
  t.check('score: nothing refused was stored or published', (await ana.get('/api/ranking')).body.total === 0 && !relayB.events.length);
  const tok = (await ana.get('/api/start')).body.t;
  const s1 = await ana.submit({ animal: 'cat', score: 50, t: tok });
  t.check('score: a good run is ranked on the four boards', s1.status === 200 && [s1.body.all, s1.body.animal, s1.body.week.all, s1.body.week.animal].every((x) => x.rank === 1 && x.best === 50 && x.total === 1), s1.body);
  t.check('score: a run token works once', (await st({ animal: 'cat', score: 60, t: tok })) === 409);

  /* ---- what is published ---- */
  const scores = (r) => r.events.filter((e) => e.kind === 30762);
  t.check('nostr: the record reaches the relays', await until(() => scores(relayA).length === 1 && scores(relayB).length === 1));
  const e1 = scores(relayB)[0], g1 = Object.fromEntries(e1.tags);
  t.check('nostr: signed by the game, with the tags of the score draft', verifyEvent(e1) && e1.pubkey === site.gamePubkey && g1.d === `dinopixel:${ana.pubkey}:cat` && g1.game === 'dinopixel' && g1.score === '50' && g1.p === ana.pubkey
    && g1.i === B + '/' && g1.k === 'web' && g1.level === 'cat' && g1.difficulty === 'normal' && g1.state === 'active', e1.tags);
  await ana.submit({ animal: 'cat', score: 40 }); await sleep(300);
  t.check('nostr: a run that is not a record is not published', scores(relayB).length === 1);
  await ana.submit({ animal: 'cat', score: 70, hard: true });
  t.check('nostr: a new record replaces the last one, dated later even within the same second', await until(() => scores(relayB).length === 2) && scores(relayB)[1].created_at > e1.created_at && Object.fromEntries(scores(relayB)[1].tags).difficulty === 'hard');
  relayA.refuse(true); relayB.refuse(true);
  await ana.submit({ animal: 'dog', score: 45 }); await sleep(400);
  t.check('nostr: relays that refuse leave the event waiting', site.db.get('SELECT tries FROM outbox').tries === 1);
  relayA.refuse(false); relayB.refuse(false); shift = 2 * 60e3;
  await site.app.nostr.flush(); shift = 0;
  t.check('nostr: it is sent again later', scores(relayB).length === 3 && site.db.get('SELECT count(*) n FROM outbox').n === 0);

  /* ---- boards ---- */
  await leo.submit({ animal: 'dino', score: 80, gear: 'boots' });
  let g = (await ana.get('/api/ranking?board=all&period=all')).body;
  t.check('ranking: sorted, with the player marked and located', g.rows.map((r) => r.s).join() === '80,70' && g.rows[1].me && !g.rows[0].me && g.me.r === 2 && g.total === 2, g);
  t.check('ranking: animal, gear and hard mode of each record', g.rows[0].a === 'dino' && g.rows[0].g === 'boots' && !g.rows[0].h && g.rows[1].a === 'cat' && g.rows[1].h && g.rows[1].g === null);
  t.check('ranking: records made with upgrades are marked, the others are not', !g.rows[0].u && !g.rows[1].u && (await leo.submit({ animal: 'hedge', score: 25, upg: true })).status === 200 && (await ana.get('/api/ranking?board=hedge')).body.rows[0].u === true && (await leo.submit({ animal: 'hedge', score: 26, upg: 'yes' })).status === 200 && (await ana.get('/api/ranking?board=hedge')).body.rows[0].u === false);
  t.check('ranking: visitors see it too, without a "me"', (await anon.get('/api/ranking')).body.me === null);
  t.check('ranking: each animal has its own board', (await ana.get('/api/ranking?board=dog&period=all')).body.rows[0].s === 45 && (await ana.get('/api/ranking?board=fox')).body.total === 0);
  const wk = (await ana.get('/api/ranking?board=all&period=week')).body;
  t.check('ranking: weekly, until Monday 00:00 UTC', wk.total === 2 && new Date(wk.endsAt).getUTCDay() === 1 && wk.endsAt > Date.now());
  t.check('ranking: invalid board', (await ana.get('/api/ranking?board=zzz')).status === 400);
  await leo.submit({ animal: 'dino', score: 85, gear: '<b>', hard: 'yes' });
  g = (await ana.get('/api/ranking?board=dino&period=all')).body;
  t.check('ranking: unknown gear and odd values leave no mark', g.rows[0].s === 85 && g.rows[0].g === null && g.rows[0].h === false);
  for (const a of R.ANIMALS) if ((await leo.submit({ animal: a, score: 20 })).status !== 200) t.check('every animal can enter: ' + a, false);
  shift = 7 * 864e5;
  t.check('ranking: next week starts empty, all time stays', (await ana.get('/api/ranking?period=week')).body.total === 0 && (await ana.get('/api/ranking')).body.total === 2);
  shift = 22 * 864e5; site.app.sweep();
  t.check('ranking: old weeks are cleaned up', site.db.get("SELECT count(*) n FROM scores WHERE period <> 'all'").n === 0);
  shift = 0;

  /* ---- progress saved in the account ---- */
  const save = (c, runs, rev, bases = [], more = {}) => c.post('/api/save', { data: { v: 1, keys: { 'dp-stats': JSON.stringify({ runs }) } }, rev: rev.repeat(16), bases: bases.map((x) => x.repeat(16)), ...more });
  const runsOf = (d) => JSON.parse(d.keys['dp-stats']).runs;
  t.check('save: only for who is logged in', (await save(anon, 1, 'a')).status === 401 && (await anon.get('/api/save')).status === 401);
  t.check('save: nothing at first', (await ana.get('/api/save')).body.rev === null);
  t.check('save: kept and given back', (await save(ana, 1, 'a')).body.ok && runsOf((await ana.get('/api/save')).body.data) === 1);
  t.check('save: not sent again to who already has it', !('data' in (await ana.get('/api/save?have=' + 'a'.repeat(16))).body));
  t.check('save: the next copy follows from the last', (await save(ana, 2, 'b', ['a'])).status === 200);
  const old = await save(ana, 9, 'c', ['a']);
  t.check('save: a device that did not know the last copy is refused, and gets it', old.status === 409 && runsOf(old.body.data) === 2 && runsOf((await ana.get('/api/save')).body.data) === 2);
  t.check('save: unless the player says so', (await save(ana, 9, 'c', [], { force: true })).status === 200 && runsOf((await ana.get('/api/save')).body.data) === 9);
  t.check('save: each player has their own', (await leo.get('/api/save')).body.rev === null);
  const odd = async (data) => (await ana.post('/api/save', { data, rev: 'd'.repeat(16), bases: ['c'.repeat(16)] })).status;
  t.check('save: only what the game stores', (await odd(null)) === 400 && (await odd({ v: 1, keys: [] })) === 400 && (await odd({ v: 1, keys: { other: 'x' } })) === 400 && (await odd({ v: 1, keys: { 'dp-a': 1 } })) === 400 && (await save(ana, 1, 'z')).status === 400);
  t.check('save: room for a big one, not for a huge one', (await odd({ v: 1, keys: { 'dp-a': 'x'.repeat(50000) } })) === 200 && (await odd({ v: 1, keys: { 'dp-a': 'x'.repeat(70000) } })) === 413);

  /* ---- delete ---- */
  await until(() => site.db.get('SELECT count(*) n FROM outbox').n === 0);
  const del = await ana.post('/api/delete', {});
  t.check('delete: removes the scores and closes the session', del.body.ok && (await anon.get('/api/ranking')).body.rows.every((r) => r.pk !== ana.pubkey) && ana.cookie === '' && !site.db.get('SELECT 1 FROM players WHERE pubkey = ?', ana.pubkey) && !site.db.get('SELECT 1 FROM saves WHERE pubkey = ?', ana.pubkey));
  t.check('delete: asks the relays to delete what was published', await until(() => relayB.events.some((e) => e.kind === 5)));
  const d5 = relayB.events.find((e) => e.kind === 5);
  t.check('delete: exactly that player\'s events', d5.pubkey === site.gamePubkey && d5.tags.filter((x) => x[0] === 'a').map((x) => x[1]).sort().join() === ['cat', 'dog'].map((a) => `30762:${site.gamePubkey}:dinopixel:${ana.pubkey}:${a}`).join(), d5.tags);
  await ana.login(); await ana.submit({ animal: 'cat', score: 33 });
  t.check('delete: a record made afterwards is dated after the deletion', await until(() => scores(relayB).some((e) => Object.fromEntries(e.tags).score === '33' && e.created_at > d5.created_at)));
  t.check('others are untouched', (await anon.get('/api/ranking')).body.rows.some((r) => r.pk === leo.pubkey));

  /* ---- sessions ---- */
  const c = leo.cookie;
  t.check('logout closes the session on the server', (await leo.post('/api/logout', {})).body.ok && (leo.cookie = c) && (await leo.get('/api/me')).status === 401);
  shift = 181 * 864e5;
  t.check('sessions end after 180 days without use', (await ana.get('/api/me')).status === 401);
  shift = 0;

  /* ---- weeks, limits ---- */
  const id = (iso) => R.weekInfo(Date.parse(iso)).id;
  t.check('weeks: Monday 00:00 UTC starts one, also across a new year', id('2026-10-18T23:59:59Z') === '2026-10-12' && id('2026-10-19T00:00:00Z') === '2026-10-19' && id('2027-01-01T12:00:00Z') === '2026-12-28');
  t.check('unknown addresses and methods', (await anon.get('/api/nothing')).status === 404 && (await anon.get('/api/login')).status === 405);
  t.check('huge bodies are refused', (await anon.post('/api/login', { event: 'x'.repeat(30000) })).status === 413);
  const eva = apiClient(B, { ip: '3.3.3.3' }); await eva.login();
  let last = 0; for (let i = 0; i < 61; i++) last = (await eva.submit({ score: 20 + i })).status;
  t.check('limit: 60 scores an hour per player', last === 429, last);
  const bot = apiClient(B, { ip: '4.4.4.4' });
  for (let i = 0; i < 61; i++) last = (await bot.get('/api/challenge')).status;
  t.check('limit: 60 logins an hour per address, and others can still log in', last === 429 && (await apiClient(B, { ip: '5.5.5.5' }).login()).status === 200);
} catch (e) { t.check('suite crashed: ' + e.stack, false); }
site.close(); relayA.close(); relayB.close();
process.exit(t.done() ? 1 : 0);
