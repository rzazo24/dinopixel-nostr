# DinoPixel Nostr

Nostr version of the pixel-art dino-runner PWA. The game is plain HTML/CSS/JS with no build step, taken from
https://github.com/rzazo24/dinopixel-game (remote `upstream`, history shared: `git fetch upstream && git merge upstream/main` brings its
improvements; that remote cannot be pushed to). New here: `server/`, `signer/`, `deploy/`, [js/account.js](js/account.js).
Docs: [README.md](README.md) (Spanish) and [README.en.md](README.en.md) (English).

## Working with the owner

- Reply in **Spanish**. **Ask before every push or deploy** (unlike in the original game).
- On every user-visible release bump `CACHE` in [sw.js](sw.js) and the example in both READMEs, so players get the "Nueva versión" notice.
- Keep both READMEs and the in-game help (`HELP` in [js/screens.js](js/screens.js)) up to date.
- The owner tests on an iPhone and an Android phone (notch, landscape, installed PWA), and signs only with their own bunker.
- Production data (`~/.local/share/dinopixel`) and the game's key (`~/.config/dinopixel/key`) are real: never test against them, never print the key.

## Accounts and scores

- Login: ONE signed kind 27235 event (NIP-98 tags `u`, `method` + our `challenge`) → session cookie. Do not add signatures while playing.
- Posting a challenge ([js/post.js](js/post.js)): kind 1 signed by the player after seeing it. `dp-signer` keeps the remote connection only if the player
  chose so; never put it in the cloud save. HiveScope Bunker's `dino` profile checks the note (`internal/signer/challenge.go` in its repo): if the
  draft, the link format or the tags change, that check must change too.
- [js/account.js](js/account.js) loads `js/vendor/signer.js` only when the dialog opens. That file is generated: edit `signer/`, then
  `npm run signer` (the tests fail if they differ).
- [server/app.mjs](server/app.mjs) routes, [rules.mjs](server/rules.mjs) pure rules (animals must match `ANIMALS` in sprites.js),
  [nostr.mjs](server/nostr.mjs) events and outbox. SQLite is the truth for the boards; Nostr gets the all-time best per animal
  (kind 30762, `d` = `dinopixel:<pubkey>:<animal>`), signed by the game.
- Anti-cheat: the game reports its score every 8 s (`beat` in ranking.js, table `runs`); LIMIT and EXPERT in rules.mjs come from measuring the game
  playing itself. **If a change makes points come faster (speed, combos, coins, prizes), measure again**, or good players end up under review.
  [server/scores.mjs](server/scores.mjs) decides; [server/admin.mjs](server/admin.mjs) are the owner's commands.
- Daily totals (table `plays`, `./scripts/admin.sh plays`): only sums per day. Do not add anything that tells players or runs apart, and keep the
  README's privacy text in step.
- Race of the day ([js/race.js](js/race.js), `raceOf` in rules.mjs, tables `races`, `race_tries`, `race_runs`): seed and animal come from the server's secret and the
  day. While `race` is set, read the shop through `gearOf` / `upgNow`, never `upg` directly. Its seed must not leave in a link (sharing gives `/?race`), and
  its results are not for the ranking nor for Nostr. The bunker's check of notes must also allow that link.
- Upright phones ([js/canvas.js](js/canvas.js)): `upright` is set in `resize()`; the world keeps its width (~560) and `GROUND` is no longer `H - 40`, so never use `GROUND` as "the height of the
  sky" in the rules (`SKY()` in engine.js). HUD and messages go inside `ui(fn)`, where W, H, K and GROUND are those of bigger px. Stages get their place from `stageBox` (maze.js); the maze and
  the chicks are only drawn turned (`turned()`, and `mazeDir` turns the swipes). Nothing may be seen sooner upright than sideways in the run.
- Changes are made only in this game: dinopixel-game (the original) is not modified from here.
- Names and pictures come from strangers' profiles: always text nodes, always `cleanName`, pictures only through `/avatar`.
- The CSP lives in [deploy/dino.caddy.template](deploy/dino.caddy.template) and the tests apply it: no inline scripts, nothing from other origins.
- Progress saves in the account ([js/cloud.js](js/cloud.js), table `saves`): each copy has a random `rev`, and the server refuses one that does not follow
  from a copy the device knew (409). Both sides changed → the player chooses; never overwrite without asking.

## Code layout

`js/*.js` are classic scripts sharing one global scope, loaded in order by [index.html](index.html) (and listed
in `sw.js`): i18n, sprites, helpers, canvas, audio, progress, chain, duel, engine, scenery, render, maze, cross, chicks, climb, dig, eggs, memo, portal, events, boss, perks, controls, screens, ranking, account, post, daily,
cloud, race, menu. A file may only use what earlier files define at load time. Match the existing style: dense
one-liners, short trailing `//` comments, English comments, Spanish file headers.

- **Sprites** are row strings + palette, built with `sprite(rows, pal)` (adds a 1-cell outline margin) and drawn
  with `blit(img, x, y, w, h)`. Animal grid 16 cells, scale `S = 3`.
- **Zones**: `BIOMES` in helpers.js (every `BIOME_LEN = 1500` points); each zone needs obstacles in `OBST`, a mover
  in `MOVERS`/`ZONE_MOVER` (sprites.js), a song in `SONGS` (audio.js), a landscape in `SCENES` (scenery.js)
  and a boss in `BOSSES` (boss.js; add new ones at the end: their order is a bit in the save).
- **Course**: everything random about obstacles and pickups uses `rand()` (seeded per spawn, see duel.js), never `Math.random()`:
  link duels replay the same course.
- **Storage**: `store` / `jsonStore` over localStorage. Every `dp-*` key travels in the cloud save except the
  device settings in `CLOUD_SKIP` (cloud.js); add new device-only settings there.
- **Quests** (`QUESTS` in [js/progress.js](js/progress.js)) open the animals in order. They compare `stats` counters with `quest.base`, taken when the
  animal before opened. `dp-quest` also marks that the animals of the old rules were handed over: never delete it. Tests get all 13 with `dp-best` 40000.
- **Shop items** (`SKINS`, `HATS`) are bought once and work on every animal; `season: 'halloween'` items are only
  on sale while `HALLOWEEN` is true (helpers.js, Oct 24 – Nov 2, forced with `?season=halloween|off`).

- **Blocks** ([js/chain.js](js/chain.js)): decoration over `stats.coins` (one block every 21); they never give or take coins. Hashing goes in bites of
  300 tries so no frame is late: do not turn it into real mining (battery, ad blockers) and do not give the coins a name or a value.
  The explorer (`renderChain`, a tab in Achievements) only reads the chain; its "What if I cheat?" works on a copy that is never saved.

## Translations

Every user-visible string is `L('español', 'English')` ([js/i18n.js](js/i18n.js)). Static HTML keeps the Spanish
text and carries English in `data-en` (text, or the button's inner `<span>`), `data-en-html`, `data-en-label`,
`data-en-title`, `data-en-ph`. Canvas text uses the pixel font in render.js (A–Z, 0–9, accents, `.:!-#,?`): keep
canvas strings within it. Numbers use `toLocaleString(LOCALE)`.

## Tests

`node tests/run.mjs` = syntax check + API tests (mock relay, database in memory) + UI tests (headless Chrome over CDP, ~10 min).

- The game exposes `window.__dp` only with `?test=1`; add getters there in [js/menu.js](js/menu.js) when a test
  needs state.
- UI tests load `?test=1&season=off&extras=off` (`extras=off`: no bonus stages, surprise events, bosses in person or perks when a test jumps to a high score), force Spanish (`dp-lang`) and start with today's daily challenge already
  done (see `fresh()` in [tests/ui.test.mjs](tests/ui.test.mjs)), so results don't depend on the date. Seasonal
  features are tested with `&season=halloween`.
- Every feature or fix gets a test; check it fails without the change (mutation check) before committing.
- Obstacles spawn at ~0.7/s: tests that wait for random spawns need generous sleeps, or call `__dp.spawn()` /
  `__dp.spawnMover()` directly.
