// Runs the API. Settings come from the environment (see deploy/compose.yml); the game's key from a file, never printed.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { nip19 } from 'nostr-tools';
import { hexToBytes } from 'nostr-tools/utils';
import { openDb } from './db.mjs';
import { createApp } from './app.mjs';

const DATA = process.env.DATA_DIR || './data';
const PORT = Number(process.env.PORT || 8080);
const origin = process.env.ORIGIN;
const list = (s) => (s || '').split(',').map((x) => x.trim()).filter(Boolean);
if (!origin || new URL(origin).origin !== origin) throw new Error('ORIGIN must be the public address of the game, like https://dino.example.com');

// session and token secret: made once, stays with the data
const secretFile = path.join(DATA, 'secret');
if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
const secret = fs.readFileSync(secretFile, 'utf8').trim();
if (!/^[0-9a-f]{64}$/.test(secret)) throw new Error('the secret file is damaged');

let key = null;
if (process.env.KEY_FILE) {
  const k = fs.readFileSync(process.env.KEY_FILE, 'utf8').trim();
  if (!/^[0-9a-f]{64}$/.test(k)) throw new Error('KEY_FILE must hold a hex key');
  key = hexToBytes(k);
}
const db = openDb(path.join(DATA, 'dinopixel.sqlite'));
const app = createApp({ db, secret, key, origin, relays: list(process.env.RELAYS), profileRelays: list(process.env.PROFILE_RELAYS) });
const server = http.createServer(app.handle);
server.requestTimeout = 15000;
server.listen(PORT, () => {
  app.start();
  console.log(`DinoPixel API on :${PORT} for ${origin}; ` + (key ? 'scores are signed by ' + nip19.npubEncode(app.nostr.pubkey) : 'no key: scores are not published'));
});
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => { app.close(); db.close(); process.exit(0); }); server.closeAllConnections(); });
