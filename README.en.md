# DinoPixel Nostr

*[Español](README.md) · English*

**[Play now: dino.hivescope.xyz](https://dino.hivescope.xyz/)**

A Nostr version of [DinoPixel](https://github.com/rzazo24/dinopixel-game): log in with your account (**NIP-07** extension or
**NIP-46** signer), the ranking shows your name and picture, and your records are published on Nostr. You can play without an account.

A run-and-jump game in the style of Chrome's dinosaur, in full-color pixel art, with **13 unlockable animals**, each
with its own ability. It runs in the browser and can be installed as a **PWA** (works offline). The game has no
dependencies and no build step: plain HTML, CSS and JavaScript. The game is available in **Spanish and English**.

| Menu | In game |
|---|---|
| ![Menu](docs/menu.png) | ![In game](docs/game.png) |

## How to play

| Action | Keyboard | Touch |
|---|---|---|
| Jump | `Space` / `↑` / `W` | Tap the screen |
| Shorter jump | Let go of the key early | Short tap |
| Fast fall (in the air) | `↓` / `S` | Swipe down |
| Pause | `P` / `Esc` | ⏸ button |
| Fullscreen | `F` | Turns on when you press PLAY |
| Sound effects | `M` | Menu button |
| Music | `N` | Menu button |

There is only one action: **jump** (hold to jump higher), and in the air you can **fast fall**. A jump pressed a
moment before landing is remembered and happens on touchdown. Passing **very close** to an obstacle without touching
it gives **+20 points** (*Close!*), and the screen shakes when a shield breaks or you crash. Jump over ground obstacles and low and middle birds (the
middle ones a bit higher); you can run under high birds without doing anything. Day turns to night every 700
points, and the speed grows with the score: fast at first and then more and more slowly. Without combos, half of the
increase arrives at about four minutes and nearly all of it at about eleven; with good combos, in roughly half that time. Points from
bonus stages do not speed the run up: you come back at the speed you had.

**Moving obstacles:** from 800 points, about 1 in 4 ground obstacles moves faster than the ground, so it arrives
sooner: a bouncing **tumbleweed** (desert), a **snowball** (snow), a **car** (city), a bouncing **coconut**
(jungle) and a rolling **boulder** (volcano). They are never taller than a small cactus, and the game caps their
speed so they never catch up with the obstacle ahead and make an impossible combo.

**Rhythm:** from 600 points, hand-made **sequences** show up now and then (a cactus staircase, cactus-low bird-cactus,
two high birds and a cactus, three cacti in a row) with tight gaps, followed by a long breather. Every obstacle dodged
without a hit adds to the **combo** (top centre): at 10 everything scores **x2**, and at 25 **x3**; a hit breaks it.
From 500 points there are **gold coins** (worth 2) in risky spots: above a low or middle bird, or high over a cactus.

**Missions and bosses:** every run brings **3 random missions** (dodge birds, collect coins, a combo, near misses, gold
coins, reach the second zone or beat a boss) worth 20–30 coins; they show in the pause menu and on the final screen. In
the last 250 points of every zone its **boss** arrives: a wave of its moving obstacle (*Sandstorm*, *Avalanche*, *Rush
hour*, *Coconut rain*, *Eruption*, *Ghost night*). Reaching the next zone beats it and gives **+100 points**.

**Bosses in person:** if at least 40 seconds of running have gone by since the last one, the boss itself comes out instead of the
wave, on the right, with its own attacks. Before each shot a **red strip** shows where it will pass: if it is low, jump; if it is
high, stay on the ground. What falls from the sky is announced by its shadow.

| Zone | Boss | Attacks |
| --- | --- | --- |
| Desert | Cactus king | low and high spines, tumbleweeds |
| Snow | Yeti | snowballs that grow as they roll, icicles |
| City | Mad traffic light | cars, buses (long jump) and high signs; its light warns you too: red, stay; green, jump |
| Jungle | Gorilla | bouncing coconuts (jump some, others go over you) and tremors |
| Volcano | Lava golem | cracks in the ground, rocks and flames |
| Graveyard | Giant pumpkin | ghosts that almost vanish, and bats |
| North Pole | Nutcracker | falling presents, baubles and high candy canes |

It has 3 attacks (4 from the second lap on, and longer ones from the third), one per piece of its life bar. In a breather it lets a
**bomb** slip: catch it with a jump to throw it back, and it loses its last attack and drops 12 coins instead of 6. During the fight
the score moves at its own pace up to the end of the zone; in return, the prize (100, or 200 from the second lap on) is multiplied by
your combo. In a duel, its attacks are the same for both.

**Bonus stages:** beating the second zone's boss (3000 points) clears the road and opens a **portal** that takes
you into a minigame; when it is over you come back out of it and the run goes on where it was. Later another one comes after a boss, with at least 2 minutes of running between them. There are seven and they **take turns** (the first one is random). They last 40 seconds, clearing one gives
**+250 points and 50 coins** (10 more every lap, up to 100), and if you get caught or time runs out, the run goes on and you keep what you got. In a duel they are the same for both.

- **Maze**: swipe (or use the arrow keys / WASD) through the corridors eating crumbs (5 points) and coins while birds chase you; a star scares them for 7
  seconds and lets you catch them (50 points each). It is generated on the spot, and from the second lap there is one more bird.
  Turns can be asked for ahead of time, up to 3 in a row, and one asked for just after passing its corridor counts too.
- **Crossing**: 3 stretches of lanes with the zone's moving obstacle on them (cars, snowballs, coconuts...). A tap goes one step forward and a swipe moves you
  that way (or arrow keys / WASD, and space to go forward). You have 3 lives: each hit sends you back to the last safe strip. Each new row gives 10 points and
  each stretch 50. Traffic gets faster every lap.
- **Line of chicks**: swipe (or use the arrow keys / WASD) to gather 20 chicks (20 points each), which follow you in a line; the more you have, the faster you
  go. Step on the line and the chicks from there on run away and must be gathered again. You can ask for up to three turns ahead, one asked for
  slightly late still counts, and if you ask to go back your animal goes round on its own without stepping on the line. From the second lap a red bird crosses the yard (a **!** shows where)
  and breaks the line too.
- **Climb**: seen from the side. Your animal jumps on its own and you slide your finger sideways (or use the arrow keys / A and D) to go from platform to
  platform up to 70 metres (6 points each) while the lava rises. Blue ones move, brown ones break when you step on them (and grow back) and springs throw you
  higher. You have 3 lives: the lava takes one and throws you up. Every lap the lava rises faster and the platforms are narrower.
- **Dig**: a cut through the ground. Swipe and hold your finger (or the arrow keys / WASD) to dig that way, and let go to stop; a tunnel is quicker than earth.
  You have to unearth 14 fossils (25 points each). A rock with no earth below shakes and falls down the tunnel: if it catches you, you lose one of your 3 lives.
  From the second lap a mole crosses digging (a **!** shows where) and leaves rocks without support; if one falls on it, you get 50 points.
- **Rain of eggs**: the hens on the beam lay eggs (the one about to lay shakes) and you catch them with the basket, sliding your finger sideways (or with the
  arrow keys / A and D). They only count (15 points each) once left in one of the two nests, on the sides; you have to gather 24. The basket holds 8, and golden
  ones are worth 3. Rocks take one of your 3 lives and break the eggs you carry. Every lap everything falls faster and there are more rocks.
- **Pairs**: 16 cards with animals, face down. At first you see them all for about 2 seconds (less every lap) and then you turn them over two at a time, by tapping
  them or with the arrow keys and space. Two alike stay up (50 points and a coin); two different ones go back, and there is no need to wait if you tap another.
  There are 8 pairs and no lives: only the clock counts, and it stops while you see them all. From the second lap there are 9 pairs and, every two misses (every miss from the
  third), two cards swap places in full view.

To try a particular one: `?stage=maze`, `?stage=cross`, `?stage=chicks`, `?stage=climb`, `?stage=dig`, `?stage=eggs` or `?stage=memo` in the address makes it always that one.

**Coins and items:** coins give 10 points and appear in an arc over some cacti (you grab them by jumping) or in a
row after an obstacle, at ground level or up high. From 400 points a **shield** (takes one hit, with any animal;
they stack), a **magnet** (pulls in nearby coins for 6 s; another one adds 6 more seconds), a **star** (+1 to the score
multiplier for 8 s: x1 becomes x2, and a x3 combo x4), a **clock** (slow motion for a few seconds: everything runs 35 %
slower, your jumps included) and a **rocket** (4 s flying after a row of coins that goes up and down: steer it by moving your finger up and down
or with the arrow keys; nothing hurts you, down low you knock the obstacles away, and the landing is protected; what you pass while flying neither adds to the combo nor breaks it) show up now and then. A counter under the score shows
the coins of the run against the ones that came by (e.g. **12/15**: 3 got away; the game over screen also says how many you missed), and the **wallet** in the corner of the menu shows the coins you can spend.

**Shop:** coins are spent in the **Shop** (menu button, or tap the wallet): unlock the next animal without
finishing its quest (from 500 coins, the cat, to 12,000, the raccoon), buy **colors** (Gold, Shadow, Ice, Bubblegum;
300 each) or **hats** (Cap 150, Top hat 250, Cowboy 300, Santa 400, Crown 600). **Gear with powers** (one per animal): **Spring boots** (500, jump 15 % higher), **Magnet scarf** (400, the magnet
lasts 10 s and reaches further), **Lucky collar** (600, coins after many more obstacles) and **Aviator goggles**
(700, birds start further away and a red **!** at the edge warns they are coming). On the ranking (global and per
animal), scores made with gear show its icon next to the animal and a **\***, in orange, with a legend below; those made with any upgrade bought, a **+**.
Colors, hats and gear are bought once,
work on every animal and you choose which one each animal wears; they show in the game and in the menu. Spending
coins does not take away progress from the coin achievements.
**Upgrades** (*Upgrades* tab, for every run and every animal, 5 levels each at 100, 250, 500, 1000 and 2000 coins):
**Lasting magnet** (+1 s of magnet per level), **More power-ups** (they show up more often: from 10 % to 16 % of
obstacles) and **Gold rush** (gold coins more often: from 30 % to 60 %).

**Blocks:** the coins you collect are "mined" as in a blockchain. Every 21 seal a block: the cube next to the counter fills up and, once
sealed, it says so (*Block #58 mined*). The **Blocks** tab in **Achievements** is an explorer: your chain drawn as a row of linked cubes, the one
being filled first and the last 40 after it. Tap one to see its animal, date and score, which coins it holds, how many tries it took and its
SHA-256 hash, which includes the previous one and starts with `000`. The game checks that everything fits when you open it.
The **What if I cheat?** button changes the points of a block in a test copy and shows how the chain breaks from there on. Coins you
already had count as blocks without details. It is just for show: it changes neither the coins you earn nor the prices, each block takes a few
milliseconds of work, and they are game coins, worth nothing outside it. Prize coins and Zen mode do not mine.

**Daily challenge:** there is a different challenge each day (the same all day, renewed at midnight): reach X
points with an animal, collect X coins, dodge X birds or obstacles, or last X seconds, always in one run. It gives
50–70 coins, +10 for each day of streak (up to +50). It shows in the **Daily** button of the menu and on the
start screen of a run. Prize coins can be spent, but they don't count for the coin achievements.

**Weekly challenges:** every week (Monday to Sunday) there are 3 challenges that add up all the runs of the week:
collect 250–400 coins, dodge 30–50 birds or 300–500 obstacles, beat 3–5 bosses, play 15–25 runs or complete 6–10
missions. Each one gives 300 or 400 coins. The goals grow with your best score when the week begins: above 3000 points, 9–15 bosses or 12–20
missions; above 7500, 15–25 bosses, 24–40 missions or 750–1200 coins. They show, with a progress bar, in the **Daily** button of the menu. Zen
runs don't count.

**Record ghost:** a pale, see-through silhouette of your animal, labelled *RECORD*, runs ahead of you when you get
close to your best score with that animal. When you overtake it, *New record!* shows up. It doesn't appear on your
first run or in Zen mode.

**Link duels:** after a run, **Challenge a friend** sends a link with your score, your animal, the mode and your nickname.
Whoever opens it sees the challenge in the menu and, with any animal, runs the **same course** (the same sequence of
obstacles), with your animal's silhouette running where your run ended. Overtaking it wins the duel (*Duellist*
achievement), and they can send the challenge back. There is no limit of tries. Duels give coins and count for your own
records, but they don't enter the ranking, because the course can be practised.

**Race of the day:** every day, at 00:00 UTC, there is a new course and a new animal, the same for everybody; you run with that animal even if you do
not have it. Three tries a day, each spent when it starts, and the best one counts. Shop gear and upgrades do nothing, it is always the normal mode, and the speed is the
default one (80 % with a mouse, 100 % on a touch screen). You see the silhouettes of the five best, and of your best try, where they were at that second of their
run, and a bar with everybody's position. It has its own board, with yesterday's winner. It does not count for the ranking or your records, because the course can be
learnt; coins, challenges and the animals' quests do count. Zones change with the score, so they come sooner to whoever is ahead. You can run without an account (the browser then
keeps the limit of tries) and log in afterwards to make it count. The link `/?race` opens it.

**Stats:** a tab inside **Achievements** with runs, time played, best score, jumps, dodges, coins collected and
spent, and each animal's record.

**Zones:** every 1500 points the scenery changes, with a color transition and a notice: **Desert** (cacti),
**Snow** (snowmen and pine trees), **City** (cones and fire hydrants, with buildings in the background),
**Jungle** (bushes and stumps) and **Volcano** (rocks and lava rocks). Then another **lap** begins. The fixed
obstacles of each zone are the same size, so the landscape changes, not the difficulty.
Each zone has its own background landscape in several layers moving at different speeds: mesas and saguaros, snowy mountains with
cabins, skyscrapers whose windows light up at night, a jungle with fireflies, smoking volcanoes, hills with crosses and a chapel
(Halloween) or northern lights (Christmas). Backgrounds use soft tones and no black outline, so obstacles stand out.

**Laps:** after the last zone (7500 points; 9000 at Halloween and Christmas, which have six zones) another lap begins, each with its own
weather: lap 2 brings **wind** (gusts that make your jumps float), lap 3 **fog** (you see obstacles later), lap 4 a **storm** (rain,
soft lightning and more moving obstacles), and laps 5 and 6 combine them; then they repeat. Each lap pays 50 to 150 coins. From
the second one on, **bosses** last longer (350 points), bring birds and give **+200 points**. With the device's reduced motion
setting there is no lightning.

From the second lap on, zones come **in another order** (drawn with the run's seed, so it is the same in a duel) and under **another
light**: sunset, sea green, violet and pink. And new obstacles show up, taking the place of some of the fixed ones:

- **Pits** (lap 2): there is no ground, jump over them. The volcano's have lava.
- **Red birds** (lap 3): they come in high but swoop down before they arrive: jump over them.
- **Falling rocks** (lap 4): their shadow, with two blinking marks, shows where they will land; then you jump them like any other.

**Surprise events** (from lap 2, one per zone at most and with at least 45 s of running between two): they are announced over a clear road, last
8 to 10 s, never meet a boss, and getting through them gives **+100 points**.

- **Coin rain**: no obstacles; the gold ones (worth 2) stay at jump height.
- **Low gravity**: you jump much higher and fall slowly; obstacles come further apart.
- **Flock**: only birds, high, middle and low.
- **Blackout**: you only see what is near you.

**Perks**: completing each lap stops the run and you choose **1 of 3 perks**, which last the whole run (at most one choice per minute of running).
Tap one, press 1, 2 or 3, or use the arrow keys and Enter; the first 0.7 s do not count, so a tap meant for a jump does not choose for you.
The ones you have are shown at the bottom right and in the pause menu. In a duel both sides get the same offer. In zen, starting in a later lap lets you choose one at the start.

| Perk | What it does |
|---|---|
| Shields | One when you pick it and another every 40 s, up to 3 (not in zen) |
| Double coins | Every coin counts twice |
| Built-in magnet | Always pulls in nearby coins |
| Fast combo | x2 after 6 dodges and x3 after 15 |
| More power | Twice as many power-ups |
| Double jump | Another jump in mid-air (not offered to the cat, which already has it) |
| More time | Power-ups last 50% longer |
| Second life | Saves you once from losing; it may come up again later (not in zen) |
| Daredevil | Close calls give 40 points instead of 20 |

## Halloween (October 24 to November 2)

During those days the game dresses up by itself:

- **Atmosphere:** birds become **bats**, coins become **candies**, **pumpkins** show up among the cacti, and night
  comes sooner (at 350 points), purple, with a full orange moon. The menu turns purple and orange, with bats,
  pumpkins and a *Happy Halloween!*.
- **Graveyard zone:** a sixth zone after the volcano, with tombstones and pumpkins, a floating **ghost** as its
  moving obstacle and its own spooky song.
- **Seasonal shop:** **Witch** (250) and **Pumpkin** (350) hats, and **Zombie** and **Ghost** colors (300). They are
  only on sale those days, but whatever you buy stays forever.
- **Special challenge on the 31st:** *Trick or treat*, collect 31 candies in one run (100 coins).
- ***Trick or treat* achievement:** collect 100 candies at Halloween.

To try it out of season: `?season=halloween` in the URL (and `?season=off` to turn it off).

## Christmas (December 15 to January 6; in 2026, from November 8)

- **Atmosphere:** it **snows** in every zone, coins are **presents** and **Christmas trees** show up among the
  obstacles. The menu turns green and red, with falling snow, two trees and a *Merry Christmas!*.
- **North Pole zone:** a sixth zone after the volcano, with giant presents and Christmas trees, a **runaway
  sleigh** as the moving obstacle, its boss (*Runaway sleigh*, or the *Nutcracker* in person) and its own Christmas song.
- **Seasonal shop:** **Reindeer** and **Elf hat** hats (300), and **Elf** and **Gingerbread** colors (300).
  On sale only those days, but what you buy stays forever.
- **Special challenge on the 25th:** collect 25 presents in one run (100 coins).
- ***Merry Christmas* achievement:** collect 100 presents at Christmas.
- **New Year (December 31 and January 1):** it is night for the whole run, with **fireworks** in the sky (not shown when
  the device asks for reduced motion), coins are **grapes** (a Spanish tradition) and the menu welcomes the new year.
  Special challenge on the 31st: eat the **12 grapes** in one run (120 coins).
- **Three Kings (January 5 and 6):** the **star** guides the three kings on their camels over the hills. Special
  challenge on the 6th: collect 30 presents in one run (100 coins).

To try it out of season: `?season=christmas`, `?season=newyear` or `?season=kings`. If the app stays open from one day to
the next, it reloads by itself on returning to the menu when the season has changed.

## Modes

**Mode** button in the menu (remembered on each device):

- **Normal**: the usual game.
- **Hard**: starts faster (7.5 instead of 6), reaches a higher top speed (15 instead of 11) much sooner and has many more birds,
  from 150 points. It counts for everything, and its scores carry a **HARD** mark in the ranking.
- **Zen**: you cannot lose (a hit only blinks and breaks the combo) and, with the **Start** button, you can begin in
  any zone or lap you have already reached. Nothing counts: no records, ranking, coins, achievements or missions. It's for
  practice.

## Animals and abilities

You start with the dino; each of the others opens with a **quest**, one at a time and in order. What you do in all your runs adds up (except in zen)
from the moment the one before opened; the menu says which one is next and how far it is. Whoever had animals with the rules of before (the best score,
until January 1st 2027) keeps them.

If a quest is too hard, the **next** animal can be bought in the shop. And to live it all again, **Start the animals over**, in *Settings*, leaves you
with only the dino; you keep your coins, records, achievements and everything else you bought.

| Animal | Quest | In the shop | Ability |
|---|---|---|---|
| Dino | From the start | - | Classic, no ability |
| Cat | 1000 points in one run | 500 | **Double jump**: a second jump in the air |
| Dog | Dodge 200 obstacles | 1000 | **Shield**: starts every run with a shield (added to the ones it picks up); only that one counts for the *Iron shield* achievement |
| Bunny | Jump 400 times | 1500 | **High jump** |
| Chicken | Clear 2 bonus stages | 2000 | **Glide**: hold while falling |
| Penguin | Collect 1000 coins | 3000 | **Skater**: scores 50 % more points |
| Frog | Beat 60 zone bosses | 4000 | **Super jump**: charges by itself while running on the ground; after ~¾ s without jumping, the next jump is much higher (a yellow bar above it tells you) |
| Fox | Dodge 250 birds | 5000 | **Dodge**: passes through the first bird that hits it; then recharges in 8 s (orange bar = ready) |
| Turtle | Complete 10 laps | 6000 | **Shell**: birds can't hurt it |
| Hedgehog | Dodge 1500 obstacles | 7500 | **Ball**: in the air, swiping down (or pressing down) drops it as a ball that smashes the obstacle it lands on: +30 points (times the combo), it counts as dodged, and it bounces, so it can chain another one. On landing it rolls for a moment. If it smashes nothing, it takes just over 1 s before the next one (white bar). Pits and tremors cannot be smashed |
| Kangaroo | Clear 5 different bonus stages | 9000 | **Bounce**: jump right as you touch the ground (a moment before or after) and each jump in a row goes higher, up to the third (three little squares above show it). At full height, every bounce gives +20 points (times the combo). Letting go early still cuts the jump short |
| Rhino | Beat 200 zone bosses | 10500 | **Charge**: knocks down the first ground obstacle it touches, keeping the combo; then recharges in 20 s (orange bar = ready). No use against birds, pits or tremors |
| Raccoon | Collect 5000 coins | 12000 | **Sticky paws**: always pulls in nearby coins, and one in 5 counts twice (in the run, not in the bonus stages) |

Records are saved per animal in the browser (`localStorage`).

## Achievements

44 achievements with an on-screen notice when you earn them, worth 25, 50 or 100 coins depending on how hard they are (also the ones you
already had), and an **Achievements** screen (menu button) with the
progress of each one. Among them: scores (500 to 7000), runs played, jumps, obstacles and birds dodged, coins (100
and 1000), lasting 2 minutes, one per ability (cat's double jump, dog's shield, chicken's glide, penguin's slide, hedgehog's ball, kangaroo's bounce, rhino's charge, raccoon's double coins),
1500 with every animal, unlocking all 13, reaching the top 3 of the ranking, being number 1 of the week, completing 7
daily challenges, a 50 combo, completing a lap of every zone, using all 5 power-ups, clearing a maze, a crossing, a line of chicks, a climb, a dig, a rain of eggs and a pairs stage, getting through the 4 surprise events, choosing 5 different perks, beating 5 different bosses in person, sharing, winning a duel, collecting 100 candies at Halloween and 100 presents at Christmas. They are saved in the browser (`localStorage`); the ones you already meet when you
open the game are marked by themselves, without notices.

## Settings

Speed, sound effects, music, volume, vibration, language and **Tips** sit together behind the **Settings** button in
the menu. **Tips** (tutorial): the first time each thing shows up (jumping, fast fall, birds, coins, gold coins, shield,
magnet, star, clock, rocket, moving obstacles, combo, near misses, bosses, missions) a short tip appears in the run, only once. They can be
turned off; turning them back on replays the tutorial.

- **Pause**: Resume, speed, volume, fullscreen, ranking, achievements, help and back to the menu.
- **Speed** (60–100 %): slows the whole game down evenly. Defaults to 100 % on phones and 80 % on computers.
- **Volume** (menu and pause button): 25, 50, 75 or 100 %, for music and effects at once, with a beep so you can hear
  the level. It is remembered.
- **Sound effects** (`M`): sounds generated with WebAudio (no audio files). A soft tick every 500 points (with a
  blink of the score), an arpeggio when you earn an achievement and a fanfare when you unlock an animal.
- **Music** (`N`): chiptune generated live, without audio files, so it works offline. Each zone has its own song,
  with a day and a night version: the desert in a major key (minor at night), the snow calm with a little-bell
  melody, the city faster with an eighth-note bass and a kick on every beat, the jungle cheerful with a marimba
  melody, and the volcano low and dark, the fastest one. The bonus stages have a tune of their own, and each plays it in its own key, with its own
  instruments and at its own pace (the climb is the fastest, the pairs the calmest); on the way back, the zone's song goes on from where it was. The tempo rises with the game's speed (and with the speed
  setting), and the hi-hat and kick come in as it gets faster. It pauses with the pause and stops when you die; the
  menu is silent. Effects and music are turned on separately and remembered.
- **Vibration**: Android only (the button doesn't show on iPhone: Safari doesn't allow web pages to vibrate).
- **Language**: Spanish or English. It is picked from the browser's language and changed with the
  *English* / *Español* button in the menu.
- **Ranking**: *Ranking* button in the menu and the pause screen (see below), with an option to delete your data.
- **Help**: *Help* button in the menu and the pause screen (or the `H` key), with controls, animals and tips.

## Your Nostr account

**Log in** button in the menu. Three ways, and the game never sees your secret key in any of them:

- **Browser extension** (NIP-07), if there is one.
- **Signer app** (NIP-46): a `nostrconnect://` QR for Amber, Clave and the like, or a link to open it on the same phone.
- **`bunker://` address** (NIP-46), pasted by hand. It is not kept.

You sign **once**: a `kind 27235` event (NIP-98) that is only good for this site, for 10 minutes and one time. The server answers
with a session cookie (`HttpOnly`, `SameSite=Strict`; 180 days since last use), so the signer is not needed while you play.
With [HiveScope Bunker](https://github.com/rzazo24/hivescope-bunker), there is a profile that
signs only this login and the game's challenges (with `panel` instead of the second `dino`, only the login):

```bash
./hivescope-bunker add dino dino --url https://dino.hivescope.xyz/
```

The cryptography ([signer/](signer/), bundled into `js/vendor/signer.js` with `npm run signer`) is only downloaded when that screen opens.

## Posting a challenge

After a run, **Post on Nostr** prepares a note with your score and the duel link (or the one of the race of the day). You can change the text and the language; nothing is signed until
you press *Post*. It goes out from your account to the write relays in your list (NIP-65), straight from the browser: our server takes no part.

Signing it takes your signer. An extension is asked there and then. For a remote signer, the game keeps the connection on that device (an app key of its
own, never yours) only if you choose so when logging in or when posting your first challenge. It does not travel with your progress, and goes away
when you log out or press *Forget it* in your account.

## Your progress, in the account

While you are logged in, progress saves itself: records, coins, purchases, looks, achievements, stats and challenges. Device settings
(speed, volume, language...) do not travel. It saves after each run, after a purchase and when you leave the app, and comes back when you
log in on another device.

If the account and the device have different progress (you played offline, or before logging in), the game shows both and you choose which one to
keep: neither is ever overwritten without asking. When you log out, the progress stays on the device.

The copy is on our server; nothing of it is published on Nostr. Endpoints: `GET /api/save?have=<version>` and `POST /api/save`
(`{ data, rev, bases, force }`).

## Global ranking

Two periods: **Week** (resets every Monday at 00:00 UTC) and **All time**, each with a global board and one per animal (top 20 and
your position). Names and pictures come from Nostr profiles; pictures go through our server, so their hosts never see the players.

- **On Nostr:** your best score with each animal is published as a `kind 30762` event,
  [Gamestr's score draft](https://github.com/teamgamestr/gamestr/blob/master/NIP.md), signed by the **game's key** and with your
  public key in `p`. If players signed them, anyone could publish any score.
- **Cheating:** there is no perfect protection in a browser game. The server signs each run when it starts and takes it once; the game
  reports its points every 8 seconds, and no more is accepted than can be earned in that time (measured by letting the game play itself
  without failing). A record that does not fit what was seen, or above 50,000 points, goes **under review**: it is neither on the board
  nor published until somebody looks at it. It stops easy cheating, not a purpose-built bot. Runs with `?stage=`, `?extras=` or `?season=` do not count.
- **Offline:** the score is kept and sent when the network is back.
- **Privacy:** we store your public key, your profile's name and picture, your best scores and your progress. The IP is used for a moment, in
  memory, to limit submissions. *Delete my data* removes everything from the server (if an account is banned from the ranking, only that fact is kept) and asks relays to delete the events (NIP-09);
  relays usually do, but nobody can make them.
- **Race of the day:** the server keeps your best result of each day for a week, how many tries you have used and the points you had every few seconds, which is what
  draws your silhouette for the others and is deleted when the next day ends. It is not published on Nostr. *Delete my data* removes it too.
- **How much it is played:** the server adds up how many times the game is opened and the runs of each day, also without an account: how many start
  and how many end, in which mode, within which points, whether an account was logged in and whether it was the first one on that device. Only the totals are kept: no IP, no
  identifiers, no line per run.

The server is in [server/](server/): Node 24, SQLite and `nostr-tools`. Endpoints: `GET /api/challenge`, `POST /api/login`,
`POST /api/logout`, `GET /api/me`, `GET /api/start`, `POST /api/beat`, `POST /api/open`, `POST /api/end`, `POST /api/score`, `GET /api/ranking?board=all|dino|…&period=week|all`,
`GET /api/race`, `GET /api/race/course`, `POST /api/race` and `POST /api/delete`.

### Looking after the ranking

```bash
./scripts/admin.sh pending            # records under review: who, how much and why
./scripts/admin.sh approve 3          # to the board and to Nostr
./scripts/admin.sh reject 3           # thrown away
./scripts/admin.sh top                # the board, with everybody's npub
./scripts/admin.sh race 2027-01-02    # the race of a day (today if not said); the ones waiting show in pending as r12
./scripts/admin.sh remove npub1...    # takes their scores away (they can go on playing)
./scripts/admin.sh ban npub1... why   # takes them away and accepts no more; unban undoes it, bans lists them
./scripts/admin.sh plays 30           # how much it was played in the last 30 days (14 if not said)
```

When a published score is taken away, relays are asked to delete it (NIP-09).

## Tests

Node 24+, Chrome/Chromium and `npm ci`.

```bash
npm test                  # syntax + API + the game in Chrome (about 10 min)
npm run test:server       # only the API (seconds)
node tests/ui.test.mjs    # only the game
```

They start a mock relay and signer and the real server with its database in memory, and drive Chrome over DevTools under the same
security policy (CSP) as production. The game exposes `window.__dp` only with `?test=1` in the URL. If Chrome is not on the `PATH`,
set `CHROME_BIN`.

## Sharing

When you die a **Challenge a friend** button appears (in Zen mode, **Share**, without a duel): it opens the phone's share menu (or copies the text and link to the
clipboard on desktop). The game link shows a preview with an image on WhatsApp, Telegram and social networks
(`og-image.png`, made with the game itself: `node scripts/make-og.mjs`).

The whole duel is in the link, with nothing stored on the server: `/?duel=<seed>.<score>.<animal>.<n|h>.<nickname>`
(`h` = hard mode; the nickname is optional). Each obstacle is drawn from the seed and its position alone, so the course
matches even if the scores drift apart; what depends on the score (zone, birds, bosses) can vary.

## Running it locally

```bash
npm ci
npm run dev     # open http://localhost:8080
```

The ranking works, with its database in memory and no relays: nothing is published.

## Deploying

```bash
./scripts/deploy.sh ~/proyectos/nostr-relay-khatru dino.hivescope.xyz
```

It builds the API's container ([deploy/compose.yml](deploy/compose.yml)), with no published ports, copies the site and adds its block to
the relay's Caddy, which validates before reloading. The first time it creates the game's key in `~/.config/dinopixel/key` (showing only
the public one); data lives in `~/.local/share/dinopixel`. **Back up both**: without the key, published records can no longer be updated
or deleted. [scripts/backup.sh](scripts/backup.sh) saves both (the key in the clear) and says how to restore them.

## Upright or sideways

On a phone you play the way you hold it. Upright you see the same width of road as sideways (a little less, never more), with more sky above and the ground below for your thumb; jumps, speed and points
are the same. The maze and the chicks are drawn a quarter turn round, on the same course. If you turn the phone half way through a run, it pauses. On Android the pause menu has a button to choose,
even with rotation locked. The race of the day is always run sideways, so that everybody sees the same.

## PWA: releasing a new version

The service worker stores the files in a named cache. For players to get a change and see the **"New version"**
notice, bump the `CACHE` number in [sw.js](sw.js) on every release:

```js
const CACHE = 'dinopixel-nostr-v17';   // -> 'dinopixel-nostr-v18', ...
```

Install notes:

- **Android (Chrome):** ⋮ menu → *Install app*. It opens fullscreen, with no status bar or system buttons. If it was already installed, Chrome updates the app by itself within a day or so; to see it now, uninstall and install it again.
- **iPhone/iPad:** Safari → Share → *Add to Home Screen*. iOS doesn't allow locking the orientation or vibrating;
  with the phone upright you play upright, except for the race of the day, which asks you to turn it.
- If you had installed an old version as a shortcut, delete it and install it again.

## Structure

```
index.html      menu, game stage, overlays and preview tags (Open Graph)
style.css       pixel interface (bevelled buttons, icons, phone/notch layout)
js/             the game, split by topic and loaded in this order:
  i18n.js         language (Spanish/English) and page translation
  sprites.js      constants, animal and obstacle sprites
  helpers.js      utilities, day/night palettes and zones
  canvas.js       canvas at native resolution and notch margins
  audio.js        effects, chiptune music and vibration
  progress.js     unlocks, achievements and abilities
  chain.js        blocks: the chain of the coins collected
  duel.js         link duels and seeded courses
  engine.js       state, obstacles, physics and collisions
  scenery.js      sky, each zone's landscape and ground
  render.js       game drawing and pixel font
  maze.js         bonus stages: the common part and the maze
  cross.js        bonus stage: the crossing
  chicks.js       bonus stage: the line of chicks
  climb.js        bonus stage: the climb
  dig.js          bonus stage: the dig
  eggs.js         bonus stage: the rain of eggs
  memo.js         bonus stage: the pairs
  portal.js       the portal and the iris that lead into them and back
  events.js       surprise events of the laps
  boss.js         zone bosses in person
  perks.js        perks chosen after each lap
  controls.js     icons, volume, speed, loop, pause and input
  screens.js      help, sharing and achievements
  ranking.js      online ranking
  account.js      Nostr account: log in and out
  daily.js        daily challenge
  post.js         posting a challenge as a note
  cloud.js        saving progress in the account
  race.js         race of the day
  vendor/signer.js  NIP-07 and NIP-46, made from signer/
  menu.js         menu, settings, install, PWA and test hook
sw.js           service worker (cache, new version notice)
server/         the API: accounts, ranking and publishing on Nostr
signer/         source of js/vendor/signer.js
deploy/         container and Caddy block
tests/          automated tests (API and browser)
manifest.json   PWA data
icons/          app icons
fonts/          Press Start 2P (OFL license)
docs/           README and manifest screenshots
og-image.png    preview image when sharing the link (1200x630)
```

How it's made, in case you want to tinker with it:

- **Sprites** defined as text in [js/sprites.js](js/sprites.js) (`ANIMALS`), with an automatic outline. To add an
  animal, copy an entry and define its body, legs and ability.
- **Translations**: every text is written as `L('español', 'English')`; static HTML carries its English version in
  `data-en*` attributes ([js/i18n.js](js/i18n.js)).
- **Native resolution**: the canvas uses the screen's real pixels with an integer scale, so the pixel art looks sharp
  at any density.
- **Pixel text and icons** drawn from bitmaps, without images.

## License

The code and art of this project are released under the [MIT](LICENSE) license. The Press Start 2P font (in
`fonts/`) keeps its own license, the [SIL OFL 1.1](fonts/OFL.txt), and so do the libraries bundled in
`js/vendor/signer.js`: [theirs](js/vendor/LICENSES.txt).

## Credits

- [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) font by CodeMan38, under the
  [SIL Open Font License 1.1](fonts/OFL.txt).
- Inspired by Chrome's offline dinosaur. The game's art and code are original; the cryptography is by
  [nostr-tools](https://github.com/nbd-wtf/nostr-tools) and [noble](https://paulmillr.com/noble/), and the QR by [uqr](https://github.com/unjs/uqr).
