// Creates the game's Nostr key, once, in ~/.config/dinopixel/key (hex, mode 600). It prints only the public key.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generateSecretKey, getPublicKey, nip19 } from 'nostr-tools';
import { bytesToHex, hexToBytes } from 'nostr-tools/utils';
const file = process.env.DINO_KEY || path.join(os.homedir(), '.config/dinopixel/key');
if (!fs.existsSync(file)) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, bytesToHex(generateSecretKey()) + '\n', { mode: 0o600, flag: 'wx' });
}
console.log(nip19.npubEncode(getPublicKey(hexToBytes(fs.readFileSync(file, 'utf8').trim()))));
