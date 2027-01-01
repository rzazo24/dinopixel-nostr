// Shared helpers for the test suites: tiny test reporter, a Nostr relay and a remote signer in memory, the site with
// its real API (server/), and a minimal Chrome DevTools client. Needs Node 24+, `npm ci` and a Chrome/Chromium binary.
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { finalizeEvent, generateSecretKey, getPublicKey, nip44, SimplePool } from 'nostr-tools';
import { openDb } from '../server/db.mjs';
import { createApp } from '../server/app.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function freePort() {
  return new Promise((res) => {
    const s = net.createServer();
    s.listen(0, () => { const p = s.address().port; s.close(() => res(p)); });
  });
}

/* ---------- reporter ---------- */
// on GitHub: shows in the summary of the run, without opening the log
const ciError = (title, text) => { if (process.env.GITHUB_ACTIONS) console.log('::error title=' + title + '::' + text.slice(0, 900).replace(/%/g, '%25').replace(/\r?\n/g, '%0A')); };
export function suite(name) {
  let fails = 0, total = 0;
  console.log('\n== ' + name);
  return {
    check(label, cond, detail) {
      total++;
      if (cond) console.log('  ok    ' + label);
      else {
        fails++;
        const line = label + (detail !== undefined ? '   -> ' + JSON.stringify(detail) : '');
        console.log('  FAIL  ' + line);
        ciError(name + ' test', line);
      }
    },
    done() {
      console.log(`-- ${name}: ${total - fails}/${total} passed`);
      return fails;
    },
  };
}

/* ---------- a Nostr relay in memory: stores what it gets and answers simple filters ---------- */
export async function startMockRelay(port) {
  const events = [], subs = new Map();
  let refuse = false;
  const match = (f, e) => (!f.kinds || f.kinds.includes(e.kind)) && (!f.authors || f.authors.includes(e.pubkey)) && (!f.since || e.created_at >= f.since)
    && Object.entries(f).every(([k, v]) => k[0] !== '#' || e.tags.some((t) => t[0] === k[1] && v.includes(t[1])));
  const wss = new WebSocketServer({ port });
  await new Promise((r) => wss.on('listening', r));
  wss.on('connection', (ws) => {
    subs.set(ws, new Map());
    ws.on('close', () => subs.delete(ws));
    ws.on('message', (m) => {
      const [type, id, ...rest] = JSON.parse(m);
      if (type === 'CLOSE') subs.get(ws)?.delete(id);
      if (type === 'REQ') {
        subs.get(ws).set(id, rest);
        for (const e of events) if (rest.some((f) => match(f, e))) ws.send(JSON.stringify(['EVENT', id, e]));
        ws.send(JSON.stringify(['EOSE', id]));
      }
      if (type === 'EVENT') {
        if (refuse) { ws.send(JSON.stringify(['OK', id.id, false, 'blocked: test'])); return; }
        events.push(id);
        ws.send(JSON.stringify(['OK', id.id, true, '']));
        for (const [w, m2] of subs) for (const [sid, fs] of m2) if (fs.some((f) => match(f, id))) w.send(JSON.stringify(['EVENT', sid, id]));
      }
    });
  });
  return { url: 'ws://localhost:' + port, events, refuse: (v) => { refuse = v; }, close: () => { for (const c of wss.clients) c.terminate(); wss.close(); } };
}

/* ---------- a remote signer (NIP-46) that says yes to everything, or refuses with `error` (everything, or one kind) ---------- */
export function startMockSigner(relayUrl, { error, errorKind, user = generateSecretKey() } = {}) {
  const transport = generateSecretKey(), pk = getPublicKey(transport), pool = new SimplePool(), asked = [];
  const answer = (to, body) => pool.publish([relayUrl], finalizeEvent({ kind: 24133, created_at: Math.floor(Date.now() / 1000), tags: [['p', to]], content: nip44.encrypt(JSON.stringify(body), nip44.getConversationKey(transport, to)) }, transport));
  const sub = pool.subscribe([relayUrl], { kinds: [24133], '#p': [pk], since: Math.floor(Date.now() / 1000) - 5 }, { onevent(e) {
    const q = JSON.parse(nip44.decrypt(e.content, nip44.getConversationKey(transport, e.pubkey)));
    asked.push(q);
    if (error && q.method === 'sign_event' && (!errorKind || JSON.parse(q.params[0]).kind === errorKind)) answer(e.pubkey, { id: q.id, error });
    else if (q.method === 'connect') answer(e.pubkey, { id: q.id, result: 'ack' });
    else if (q.method === 'sign_event') answer(e.pubkey, { id: q.id, result: JSON.stringify(finalizeEvent(JSON.parse(q.params[0]), user)) });
  } });
  return {
    asked, user, pubkey: getPublicKey(user), bunker: `bunker://${pk}?relay=${encodeURIComponent(relayUrl)}&secret=abc`,
    scan(uri) { const u = new URL(uri); return answer(u.hostname || u.pathname.replace(/^\/+/, ''), { id: 'x', result: u.searchParams.get('secret') }); },
    close() { sub.close(); pool.destroy(); },
  };
}

/* ---------- the site as Caddy serves it (static files, same security policy) + the real API with a database in memory ---------- */
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const CSP = /Content-Security-Policy "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, 'deploy/dino.caddy.template'), 'utf8'))[1].replace('connect-src', 'connect-src ws://localhost:*');
export async function startSite(port, { relays = [], profileRelays = [], now, dbFile = ':memory:' } = {}) {
  const origin = 'http://localhost:' + port, key = generateSecretKey(), db = openDb(dbFile), users = new Map();
  const app = createApp({ db, secret: 'test', key, origin, relays, profileRelays, ...(now ? { now } : {}), log: (m) => console.error('  api: ' + m) });
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname.startsWith('/api/')) return app.handle(req, res);
    if (u.pathname === '/__sign') {                          // what a browser extension does in the UI tests: signs as the test user named in ?u=
      let raw = ''; for await (const c of req) raw += c;
      const name = u.searchParams.get('u');
      if (!users.has(name)) users.set(name, generateSecretKey());
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify(finalizeEvent(JSON.parse(raw), users.get(name))));
    }
    const f = path.join(ROOT, u.pathname === '/' ? 'index.html' : u.pathname);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Content-Security-Policy': CSP });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(port, r));
  return { base: origin, app, db, gamePubkey: getPublicKey(key), close: () => { server.close(); server.closeAllConnections(); app.close(); db.close(); } };
}

/* ---------- a player who talks to the API directly ---------- */
export function apiClient(base, { ip = '1.1.1.1', user = generateSecretKey() } = {}) {
  let cookie = '';
  const call = async (method, p, body, headers = {}) => {
    const r = await fetch(base + p, { method, headers: { 'x-forwarded-for': ip, ...(cookie ? { cookie } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const set = r.headers.get('set-cookie');
    if (set) cookie = /Max-Age=0/.test(set) ? '' : set.split(';')[0];
    let data = null; try { data = await r.json(); } catch { /* no body */ }
    return { status: r.status, body: data, set };
  };
  const me = {
    user, pubkey: getPublicKey(user), get: (p) => call('GET', p), post: (p, b, h) => call('POST', p, b, h), get cookie() { return cookie; }, set cookie(v) { cookie = v; },
    async signLogin(change = (t) => t) {
      const { challenge, url } = (await me.get('/api/challenge')).body;
      return finalizeEvent(change({ kind: 27235, created_at: Math.floor(Date.now() / 1000), content: '', tags: [['u', url], ['method', 'POST'], ['challenge', challenge]] }), user);
    },
    async login() { return me.post('/api/login', { event: await me.signLogin() }); },
    async submit(o) { return me.post('/api/score', { animal: 'dino', score: 30, t: (await me.get('/api/start')).body.t, ...o }); },
  };
  return me;
}

/* ---------- Chrome DevTools client ---------- */
function chromeBin() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  for (const b of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    if (spawnSync('which', [b]).status === 0) return b;
  }
  throw new Error('No Chrome/Chromium found (set CHROME_BIN)');
}
export async function launchChrome({ width = 1000, height = 560, mobile = false } = {}) {
  let proc, dir, target;
  const stop = async () => {
    const exited = new Promise((r) => { proc.once('exit', r); setTimeout(r, 3000); });
    proc.kill('SIGKILL');
    await exited;                                       // Chrome may still be writing its profile: wait before deleting it
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 }); } catch { /* temp dir: leaving it is harmless */ }
  };
  for (let attempt = 1; !target; attempt++) {           // on GitHub's machines it sometimes does not come up: try again with a new port and profile
    const port = await freePort();
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dinopixel-chrome-'));
    proc = spawn(chromeBin(), ['--headless=new', '--lang=es-ES', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
      `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
    for (let i = 0; i < 120 && !target && proc.exitCode === null; i++) {
      try { target = (await (await fetch(`http://localhost:${port}/json`, { signal: AbortSignal.timeout(2000) })).json()).find((t) => t.type === 'page'); } catch { /* not up yet */ }
      if (!target) await sleep(250);
    }
    if (target) break;
    await stop();
    console.log('  Chrome did not start (attempt ' + attempt + ')');
    if (attempt === 3) { ciError('Chrome', 'did not start after 3 attempts'); throw new Error('Chrome did not start'); }
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0; const pend = new Map(); const errors = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  async function ev(expr) {
    const r = (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result;
    if (r.exceptionDetails) throw new Error('page error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result?.value;
  }
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  return {
    send, ev, errors,
    async goto(url, wait = 900) { await send('Page.navigate', { url }); await sleep(wait); },
    async waitFor(expr, timeout = 15000, step = 100) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) { try { if (await ev(expr)) return true; } catch { /* page not ready */ } await sleep(step); }
      return false;
    },
    async screenshot(file) { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(file, Buffer.from(r.result.data, 'base64')); },
    async close() {
      try { ws.close(); } catch { /* ignore */ }
      await stop();
    },
  };
}
