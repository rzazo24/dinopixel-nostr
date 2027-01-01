// API tests: login, sessions, validation, anti-cheat, weekly + all-time boards, events published on Nostr, delete, limits.
import { finalizeEvent, generateSecretKey, verifyEvent } from 'nostr-tools';
import * as R from '../server/rules.mjs';
import { admin } from '../server/admin.mjs';
import { nip19 } from 'nostr-tools';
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

  /* ---- runs followed while they are played ---- */
  {
  const kim = apiClient(B, { ip: '7.7.7.7' }); await kim.login();
  const adm = (...a) => admin(site.db, site.app.nostr, a), np = nip19.npubEncode(kim.pubkey);
  const t0 = shift, wait = (s) => { shift += s * 1000; };
  // steps: [seconds, score reported]; then the final score, some seconds later
  const play = async (steps, last, final, o = {}) => { const t = (await kim.get('/api/start')).body.t; for (const [s, pts] of steps) { wait(s); await kim.post('/api/beat', { t, s: pts }); } wait(last); return kim.post('/api/score', { animal: 'dino', score: final, t, ...o }); };
  const steady = (secs, rate) => Array.from({ length: Math.floor(secs / 8) }, (_, i) => [8, Math.floor((i + 1) * 8 * rate)]);
  t.check('limits: the best run measured fits in every setup, and what used to pass does not', [[10, 839], [30, 2701], [60, 10529], [120, 29836], [600, 220292]].every(([s, p]) => p < R.limitFor(s, 'dino', 0)) && [[10, 1311], [60, 19436], [120, 47700], [600, 340759]].every(([s, p]) => p < R.limitFor(s, 'peng', 1)) && R.limitFor(3, 'dino', 0) < 800);
  t.check('limits: they only grow with time', Array.from({ length: 700 }, (_, i) => i).every((s) => R.limitFor(s + 1, 'cat', 0) > R.limitFor(s, 'cat', 0) && R.expertFor(s, 'cat', 0) < R.limitFor(s, 'cat', 0)));
  const good = await play(steady(96, 140), 4, 13900);
  t.check('run: a very good one that was followed goes straight to the board', good.body.all?.best === 13900 && !good.body.held, good.body);
  const pub = () => scores(relayB).filter((e) => e.tags.some((x) => x[0] === 'p' && x[1] === kim.pubkey)).length;
  await until(() => pub() === 1);
  const idle = await play([], 600, 60000);
  t.check('run: waiting ten minutes and sending a number is held, not published', idle.body.held === true && (await kim.get('/api/ranking')).body.me.s === 13900 && pub() === 1, idle.body);
  t.check('run: the player is told, nobody else is', (await kim.get('/api/ranking')).body.held === 60000 && (await anon.get('/api/ranking')).body.held === null);
  t.check('run: a jump half way is noticed', (await play([[8, 500], [8, 900], [8, 40000], [8, 41000]], 300, 41500, { animal: 'cat' })).body.held === true && /a jump of 39100 points in 8 s/.test(adm('pending')));
  t.check('run: so is a score that goes down, or one far from the last report', (await play([[8, 900], [8, 300], [8, 1000]], 30, 1500, { animal: 'dog' })).body.held === true && (await play(steady(80, 20), 2, 30000, { animal: 'fox', hard: true })).status === 200 && /the score went down/.test(adm('pending')) && /a jump at the end|too good/.test(adm('pending')));
  t.check('run: a long pause changes nothing', (await play([[8, 700], [900, 720], [8, 1500], [8, 2300]], 4, 2500, { animal: 'frog' })).body.animal?.best === 2500);
  t.check('run: a short one without a single report is fine (no signal)', (await play([], 25, 1400, { animal: 'hedge' })).body.animal?.best === 1400);
  t.check('run: a held one that would not be a record is not kept', (await play([], 600, 1300, { animal: 'hedge' })).body.held === undefined);
  const tb = (await kim.get('/api/start')).body.t;
  t.check('beat: bad ones are refused', (await kim.post('/api/beat', { t: 'x', s: 1 })).status === 400 && (await kim.post('/api/beat', { t: tb, s: -1 })).status === 400 && (await kim.post('/api/beat', { t: tb, s: 1.5 })).status === 400 && (await anon.post('/api/beat', { t: tb, s: 10 })).status === 200);
  // the owner's commands
  const num = (re) => (adm('pending').split('\n').find((x) => re.test(x)) || '').split('.')[0];
  t.check('admin: the list says who, what and why', new RegExp('60000 with dino - .*' + np + '\\n.*Why: too good for the time followed').test(adm('pending')), adm('pending'));
  adm('reject', num(/41500 with cat/));
  t.check('admin: a rejected one is gone', !/41500/.test(adm('pending')) && (await kim.get('/api/ranking?board=cat')).body.me === null);
  adm('approve', num(/60000 with dino/)); await site.app.nostr.flush();
  t.check('admin: an approved one goes on the board and to Nostr', (await kim.get('/api/ranking')).body.me.s === 60000 && await until(() => scores(relayB).some((e) => Object.fromEntries(e.tags).score === '60000')));
  t.check('admin: wrong orders do nothing', ['approve', 'ban', 'dance'].every((c) => { try { adm(c, 'zzz'); return false; } catch { return true; } }));
  adm('ban', np, 'made', 'up'); await site.app.nostr.flush();
  t.check('admin: a ban takes everything away, asks relays to delete it, and accepts no more', (await anon.get('/api/ranking')).body.rows.every((r) => r.pk !== kim.pubkey) && !adm('pending').includes(np) && await until(() => relayB.events.some((e) => e.kind === 5 && e.tags.some((x) => x[1]?.includes(kim.pubkey))))
    && (await play([], 20, 100)).body.error === 'out' && (await kim.get('/api/ranking')).body.out === true && /made up/.test(adm('bans')));
  await kim.post('/api/delete', {}); await kim.post('/api/login', { event: await kim.signLogin((x) => ({ ...x, created_at: x.created_at + Math.round(shift / 1000) })) });
  t.check('admin: deleting your data does not lift it; unban does', (await play([], 20, 100)).status === 403 && /again/.test(adm('unban', np)) && (await play([], 20, 100)).status === 200);
  adm('remove', np);
  t.check('admin: remove takes the scores away, and they can go on playing', (await kim.get('/api/ranking')).body.me === null && (await play([], 20, 100)).status === 200);
  adm('remove', np); shift += 864e5; site.app.sweep();
  t.check('runs left half way are cleaned up', site.db.get('SELECT count(*) n FROM runs').n === 0);
  shift = t0; await until(() => site.db.get('SELECT count(*) n FROM outbox').n === 0);
  }

  /* ---- race of the day ---- */
  {
    const t0 = shift, at = (iso) => { shift = Date.parse(iso) - Date.now(); }, wait = (sec) => { shift += sec * 1000; }, day = '2027-03-10', stamp = (x) => ({ ...x, created_at: x.created_at + Math.round(shift / 1000) });
    at(day + 'T10:00:00Z');
    const who = async (ip) => { const c = apiClient(B, { ip }); await c.post('/api/login', { event: await c.signLogin(stamp) }); return c; };
    const adm = (...a) => admin(site.db, site.app.nostr, a, () => Date.now() + shift);
    const go = (c, d = day) => c.get('/api/start?m=race&d=' + d), info = async (c) => (await c.get('/api/race')).body, course = async (c) => (await c.get('/api/race/course')).body;
    // pace: points per second; secs: how long
    const race = async (c, secs, pace, o = {}) => {
      const t = o.t || (await go(c)).body.t;
      for (let i = 8; i <= secs; i += 8) { wait(8); await c.post('/api/beat', { t, s: Math.floor(i * pace), r: i }); }
      return (o.as || c).post('/api/race', { t, score: o.score || Math.floor(secs * pace), r: secs });
    };
    // the course
    const S = 'some secret', days = Array.from({ length: 400 }, (_, i) => R.raceOf(S, R.dayOf(Date.parse('2027-01-01') + i * R.DAY_MS)));
    t.check('race: every animal comes up once in 13 days, and never twice in a row', days.every((d, i) => !i || d.animal !== days[i - 1].animal) && Object.values(Object.groupBy(days, (d) => Math.floor(Date.parse(d.day) / R.DAY_MS / 13))).slice(1, -1).every((c) => c.length === 13 && new Set(c.map((d) => d.animal)).size === 13), days.slice(0, 14).map((d) => d.animal));
    t.check('race: a course a day, that depends on the secret', new Set(days.map((d) => d.seed)).size === 400 && R.raceOf('other', '2027-01-01').seed !== days[0].seed && R.raceOf(S, '2027-01-01').seed === days[0].seed && days[0].end === Date.parse('2027-01-02'));
    const ana2 = await who('9.1.1.1'), ben = await who('9.1.1.2'), guest = apiClient(B, { ip: '9.1.1.3' });
    profile(ben.user, { name: 'Ben' });
    const i0 = await info(ana2), c0 = await course(ana2), cg = await course(guest);
    t.check('race: the same course and animal for everybody, with or without an account', c0.seed === cg.seed && c0.animal === cg.animal && R.ANIMALS.includes(c0.animal) && i0.animal === c0.animal && i0.left === 3 && cg.left === null && c0.endsAt === Date.parse('2027-03-11'), [c0, cg]);
    t.check('race: the board does not give the course away', !('seed' in i0) && !JSON.stringify(i0).includes(String(c0.seed)));
    // tries
    const r1 = await race(ana2, 40, 20);
    t.check('race: a run enters the board of the day, and only there', r1.body.ok && r1.body.rank === 1 && r1.body.best === 800 && r1.body.left === 2 && (await ana2.get('/api/ranking')).body.me === null && (await info(ana2)).me.s === 800, r1.body);
    await go(ana2);
    t.check('race: a try is spent when it starts, even if it never ends', (await info(ana2)).left === 1);
    const r3 = await race(ana2, 24, 20), r4 = await go(ana2);
    t.check('race: the best one stays, and after three there are no more', r3.body.best === 800 && r3.body.left === 0 && r4.status === 409 && r4.body.error === 'tries' && !r4.body.t, [r3.body, r4.body]);
    t.check('race: nothing starts for another day', (await go(ben, '2027-03-11')).body.error === 'day' && (await info(ben)).left === 3);
    // tokens
    const tr = (await go(ben)).body.t, normal = (await ben.get('/api/start')).body.t;
    wait(20);
    t.check('race: its token is not for the ranking, nor the other way round', (await ben.post('/api/score', { animal: 'dino', score: 50, t: tr })).status === 403 && (await ben.post('/api/race', { score: 50, t: normal })).status === 403);
    t.check('race: nobody sends the run of another player', (await race(ana2, 0, 0, { t: tr, score: 60 })).status === 403);
    t.check('race: nor without logging in, or an impossible one', (await guest.post('/api/race', { t: tr, score: 60 })).status === 401 && (await ben.post('/api/race', { t: tr, score: 90000 })).status === 422 && (await ben.post('/api/race', { t: tr, score: 1.5 })).status === 400);
    t.check('race: each run enters once', (await ben.post('/api/race', { t: tr, score: 60, r: 19 })).status === 200 && (await ben.post('/api/race', { t: tr, score: 61, r: 19 })).status === 409);
    // silhouettes
    const rb = await race(ben, 48, 25);
    const c1 = await course(ana2);
    t.check('race: the rivals come with how they ran it, and yours apart', rb.body.rank === 1 && c1.rivals.length === 1 && c1.rivals[0].s === 1200 && JSON.stringify(c1.rivals[0].t) === JSON.stringify([[8, 200], [16, 400], [24, 600], [32, 800], [40, 1000], [48, 1200]]) && c1.mine.s === 800 && !('pk' in c1.rivals[0]), c1);
    t.check('race: a trace that makes no sense is left out', R.traceAdd([[8, 100]], 7, 200, 60).length === 1 && R.traceAdd([[8, 100]], 16, 50, 60).length === 1 && R.traceAdd([], 90, 50, 60).length === 0 && R.traceAdd([], 'x', 50, 60).length === 0 && R.traceAdd([[8, 100]], 16.04, 200, 60)[1][0] === 16);
    // without an account: the try is spent when the run is sent
    const tg = (await go(guest)).body;
    t.check('race: without an account you can run it too', !!tg.t && tg.left === null);
    const cat = await who('9.1.1.4'), rg = await race(guest, 16, 10, { t: tg.t, as: cat });
    t.check('race: and it counts if you log in afterwards, as one of your tries', rg.body.ok && rg.body.best === 160 && rg.body.left === 2, rg.body);
    const tg2 = (await go(guest)).body.t; wait(10);
    t.check('race: but not as a fourth one', (await ana2.post('/api/race', { t: tg2, score: 90, r: 9 })).body.error === 'tries');
    // odd ones
    const tc = (await go(cat)).body.t; wait(600);
    const odd = await cat.post('/api/race', { t: tc, score: 60000, r: 590 });
    t.check('race: an odd one waits for a look, and the other stays', odd.body.held === true && odd.body.best === 160 && (await info(cat)).held === 60000 && (await info(ben)).rows[0].s === 1200 && (await info(ben)).held === null, odd.body);
    const num = (/(r\d+)\. 60000 in the race of 2027-03-10/.exec(adm('pending')) || [])[1];
    t.check('race: the owner sees it', !!num && /too good for the time followed/.test(adm('pending')), adm('pending'));
    t.check('race: and can let it in, or not', /in the race/.test(adm('approve', num)) && (await info(ben)).rows[0].s === 60000 && !/60000 in/.test(adm('pending')) && /^1\. 60000 - /.test(adm('race')) && /nobody ran/.test(adm('race', '2027-03-01')));
    const dan = await who('9.1.1.5'), td = (await go(dan)).body.t; wait(600); await dan.post('/api/race', { t: td, score: 61000, r: 590 });
    adm('reject', /(r\d+)\. 61000/.exec(adm('pending'))[1]);
    t.check('race: a rejected one is gone', !/61000/.test(adm('pending')) && (await info(dan)).held === null && (await info(dan)).me === null);
    adm('ban', nip19.npubEncode(cat.pubkey));
    t.check('race: a ban also takes you out of it', (await info(ben)).rows[0].s === 1200 && (await race(cat, 16, 10)).body.error === 'out' && (await info(cat)).out === true);
    // midnight
    at('2027-03-10T23:59:30Z');
    const tm = (await go(dan)).body.t, rm = await race(dan, 64, 15, { t: tm });
    const nd = await info(dan);
    t.check('race: one started before midnight counts for its day', rm.body.ok && rm.body.best === 960 && nd.day === '2027-03-11' && nd.me === null && nd.left === 3 && nd.total === 0, [rm.body, nd]);
    t.check('race: the new day has another course, and says who won yesterday', (await course(dan)).seed !== c0.seed && nd.animal !== c0.animal && nd.yesterday.animal === c0.animal && nd.yesterday.rows[0].n === (await info(ben)).yesterday.rows[0].n && nd.yesterday.rows[0].s === 1200 && nd.yesterday.total === 3, nd.yesterday);
    at('2027-03-10T23:58:00Z'); const tl = (await go(dan)).body.t; at('2027-03-11T00:31:00Z');
    t.check('race: but not half an hour later', (await dan.post('/api/race', { t: tl, score: 100, r: 50 })).body.error === 'closed');
    // what is kept
    const rows = (sql) => site.db.get('SELECT count(*) n FROM ' + sql).n;
    at('2027-03-11T12:00:00Z'); site.app.sweep();
    t.check('race: the silhouettes stay the day after', rows('races WHERE trace IS NOT NULL') === 3);
    at('2027-03-12T00:10:00Z'); site.app.sweep();
    t.check('race: then they go, and the results stay', rows('races WHERE trace IS NOT NULL') === 0 && rows('races') === 3 && rows('race_tries') === 0 && rows('race_runs') === 0);
    await ben.post('/api/delete', {});
    t.check('race: deleting your data takes them too', rows("races WHERE pubkey = '" + ben.pubkey + "'") === 0 && rows('races') === 2);
    at('2027-03-18T00:10:00Z'); site.app.sweep();
    t.check('race: after a week there is nothing left', rows('races') === 0);
    site.db.run('DELETE FROM plays'); shift = t0; await until(() => site.db.get('SELECT count(*) n FROM outbox').n === 0);
  }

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
  const ofAna = (e) => e.kind === 5 && e.tags.some((x) => x[1]?.includes(ana.pubkey));
  const del = await ana.post('/api/delete', {});
  t.check('delete: removes the scores and closes the session', del.body.ok && (await anon.get('/api/ranking')).body.rows.every((r) => r.pk !== ana.pubkey) && ana.cookie === '' && !site.db.get('SELECT 1 FROM players WHERE pubkey = ?', ana.pubkey) && !site.db.get('SELECT 1 FROM saves WHERE pubkey = ?', ana.pubkey));
  t.check('delete: asks the relays to delete what was published', await until(() => relayB.events.some(ofAna)));
  const d5 = relayB.events.find(ofAna);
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

  /* ---- how much it is played ---- */
  {
    const plays = () => site.db.all('SELECT mode, acct, first, band, n FROM plays ORDER BY mode, acct, first, band').map((x) => Object.values(x).join(' '));
    site.db.run('DELETE FROM plays');
    const gus = apiClient(B, { ip: '8.8.1.1' }), go = async (c, q) => (await c.get('/api/start' + q)).body.t, end = (c, t, o) => c.post('/api/end', { t, m: 'normal', f: false, s: 30, ...o });
    const t1 = await go(gus, '?m=normal&f=1'), t2 = await go(gus, '?m=normal'), t3 = await go(gus, '?m=duel');
    t.check('plays: a start without a mode, or an invented one, is not counted but gets its token', !!(await go(gus, '')) && !!(await go(gus, '?m=x')) && !!(await go(gus, '?m=open')) && plays().join() === 'duel 0 0 -1 1,normal 0 0 -1 1,normal 0 1 -1 1', plays());
    const e1 = await end(gus, t1, { f: true, s: 499 }), again = await end(gus, t1, { f: true, s: 499 });
    await end(gus, t2, { s: 500 }); await end(gus, t3, { m: 'duel', s: 30000 });
    t.check('plays: each end counts once, in its band of points', e1.status === 200 && again.status === 409 && plays().join() === 'duel 0 0 -1 1,duel 0 0 20000 1,normal 0 0 -1 1,normal 0 0 500 1,normal 0 1 -1 1,normal 0 1 100 1', plays());
    const t4 = await go(gus, '');
    t.check('plays: odd ends are refused', (await Promise.all([{ t: 'x' }, { s: -1 }, { s: 1.5 }, { s: 1e9 }, { m: 'x' }].map((o) => end(gus, t4, o)))).every((r) => r.status === 400) && plays().length === 6);
    const pia = apiClient(B, { ip: '8.8.1.2' }); await pia.login();
    const t5 = await go(pia, '?m=hard'); await end(pia, t5, { m: 'hard', s: 12000 });
    t.check('plays: counting a run does not spend it for the ranking', (await pia.post('/api/score', { animal: 'dino', score: 20, t: t5 })).status === 200);
    t.check('plays: with an account, apart; and nothing says whose', plays().filter((x) => x.startsWith('hard')).join() === 'hard 1 0 -1 1,hard 1 0 10000 1' && !JSON.stringify(site.db.all('SELECT * FROM plays')).includes(pia.pubkey.slice(0, 16)) && !JSON.stringify(site.db.all('SELECT * FROM plays')).includes('8.8.1'));
    await gus.post('/api/open', { f: true }); await gus.post('/api/open', {}); await pia.post('/api/open', {});
    t.check('plays: opening the game is counted, and is not a run', plays().filter((x) => x.startsWith('open')).join() === 'open 0 0 -1 1,open 0 1 -1 1,open 1 0 -1 1', plays());
    const d0 = new Date(Date.now() + shift).toISOString().slice(0, 10);
    site.db.run("INSERT INTO plays VALUES ('2026-01-05', 'zen', 0, 0, -1, 7)");
    const out = admin(site.db, site.app.nostr, ['plays']), cells = (re, s = out) => (s.split('\n').find((l) => re.test(l)) || '').trim().split(/\s+/).join(' ');
    t.check('plays: the owner sees the days and the points', cells(new RegExp('^' + d0)) === d0 + ' 3 1 4 4 3 1 1 0 0' && cells(/^100-499/) === '100-499 1 1' && cells(/^500-999/) === '500-999 1 0' && cells(/^20000\+/) === '20000+ 1 0' && !/2026-01-05/.test(out), out);
    t.check('plays: as many days as asked', cells(/^2026-01-05/, admin(site.db, site.app.nostr, ['plays', '3650'])) === '2026-01-05 0 0 7 0 7 0 0 7 0');
    for (let i = 0; i < 300; i++) await go(gus, '?m=normal');
    t.check('plays: one address cannot inflate them without end', plays().find((x) => x.startsWith('normal 0 0 -1')).split(' ')[4] < 241 && !!(await go(gus, '?m=normal')), plays());
  }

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
