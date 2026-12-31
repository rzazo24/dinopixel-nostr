// Bundles signer/ (login with NIP-07 / NIP-46) into js/vendor/signer.js, which is committed: the site itself needs no build.
//   node scripts/build-signer.mjs          writes it
//   node scripts/build-signer.mjs --check  fails if the committed file is not what the sources make
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'js/vendor/signer.js');
const r = await build({ entryPoints: [path.join(root, 'signer/index.ts')], bundle: true, format: 'esm', target: 'es2022', minify: true, write: false, legalComments: 'none',
  banner: { js: '// Made by scripts/build-signer.mjs from signer/ - do not edit. Includes nostr-tools and @noble (MIT / public domain), uqr (MIT).' } });
const code = r.outputFiles[0].text;
if (process.argv.includes('--check')) {
  if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== code) { console.error('js/vendor/signer.js is out of date: npm run signer'); process.exit(1); }
} else fs.writeFileSync(out, code);
console.log(`signer.js: ${(code.length / 1024).toFixed(0)} kB, ${(zlib.gzipSync(code).length / 1024).toFixed(0)} kB compressed`);
