// Draws og-image.png (1200x630: what shows when the link is shared) with the game's own background and sprites: CHROME_BIN=... node scripts/make-og.mjs
// Sites keep the old picture for a long time: when it changes, raise the number after og-image.png? in index.html.
import fs from 'node:fs';
import { launchChrome, startSite, freePort, sleep } from '../tests/lib.mjs';

const site = await startSite(await freePort()), chrome = await launchChrome({ width: 600, height: 315 });
await chrome.send('Emulation.setDeviceMetricsOverride', { width: 600, height: 315, deviceScaleFactor: 2, mobile: false });
await chrome.goto(site.base + '/?test=1&season=off&extras=off', 1500);
await chrome.ev(`document.getElementById('play').click()`); await sleep(600);
const data = await chrome.ev(`document.fonts.load('10px "Press Start 2P"').then(() => {
  night = nightTarget = 1; biome = biomePrev = 0; biomeT = 1; worldX = 260; paused = false;
  stars.forEach((s, i) => { s.x = i * 97 % 600; s.y = i * 53 % 200; if (s.x < 400 && s.y > 30) s.y = i % 28; });   // none behind the words
  clouds.forEach((c, i) => { c.x = [60, 300, 520, 455, 700, 700, 700][i]; c.y = [14, 8, 100, 175, 20, 20, 20][i]; });
  drawBackground();
  const put = (img, x, y, k) => ctx.drawImage(img, 0, 0, img.width, img.height, Math.round(x), Math.round(y - img.height * k), img.width * k, img.height * k);
  const text = (t, x, y, size, color, align = 'center') => { ctx.font = size + 'px "Press Start 2P"'; ctx.textAlign = align; ctx.textBaseline = 'top'; const d = Math.max(1, Math.round(size / 12)); ctx.fillStyle = '#0d0f2b'; ctx.fillText(t, x + d, y + d); ctx.fillStyle = color; ctx.fillText(t, x, y); };
  ANIMALS.slice(1).reverse().forEach((a, i) => put(a.frames[i % 2], 8 + i * 36.5, GROUND + 4, 2));
  put(cactusImg, 522, GROUND + 4, 3);
  put(ANIMALS[0].frames[0], 500, GROUND - 48, 4);
  for (let i = 0; i < 5; i++) { const u = i / 4 - 0.5; ctx.drawImage(COIN_IMGS[0], 452 + i * 29, GROUND - 158 + 64 * u * u, 14, 14); }
  ctx.textAlign = 'left';
  text('DINO', 30, 44, 40, '#f4f1de', 'left'); text('PIXEL', 30 + 160, 44, 40, '#ffd23f', 'left');
  text('RUN · JUMP · DODGE', 30, 104, 14, '#ffffff', 'left');
  text('13 animals · 7 bonus stages', 30, 132, 10, '#ffd23f', 'left');
  text('Ranking with your Nostr account', 30, 152, 10, '#cbb5ff', 'left');
  return canvas.toDataURL('image/png');
})`);
fs.writeFileSync(new URL(process.argv[2] || '../og-image.png', import.meta.url), Buffer.from(data.split(',')[1], 'base64'));
await chrome.close(); site.close(); process.exit(0);
