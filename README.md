# TIDELEDGER

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/kurakmisan/tideledger-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/kurakmisan/tideledger-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An original fishing game built for the make.fun bounty
["Make the best fishing game"](https://make.fun/bounty/best-fishing-game-20261213-1200)
($100, 50 paid places).

**TIDELEDGER — 6 spots, 28 species, 14 contracts, 18 tackle items, 14 medals, 3 modes**

Every cast is written into the ledger. Fish six named waters — Willowmere
Pond, the Bramble River, Glasspine Lake, Lantern Pier, the Coralglass Reef
and Moonmoth Lagoon — read the weather and the hour, pick a bait the local
species actually want, watch shadows turn curious, nibble and bite, then
fight the fish on a tension line that can snap if you haul through a surge.
Sell the creel, fill contracts, buy better tackle, complete the almanac, and
close the day with a ledger that shows exactly what the day was worth.

## Play

Open `game/index.html` in a desktop browser, or serve `game/` with any
static server. No build step, no libraries, no network requests; all art is
drawn in code and all sound is synthesized with WebAudio.

- **Title screen** — arrow keys or Tab pick a spot (locked spots are
  skipped), **1/2/3** pick the mode, **Enter** or Space casts off; mouse
  clicks work too
- **Aim** — Left/Right arrow keys (or A/D); the dotted arc previews the
  cast, rod power included. Mouse is for casting, striking, reeling and
  buttons
- **Cast** — hold Space or the mouse button to charge power, release to throw
- **Strike** — press Space or click the moment the bite banner flashes
- **Reel** — hold to wind in, release through surges; watch tension and stamina
- **Q / E** — change bait · **B** — shop, catch log and almanac
- **Shop (keyboard)** — arrow keys or Tab move the gold cursor over the
  18 tackle items and down to SELL CREEL, **Enter** buys the highlighted
  item (or sells, on the sell row), **S** sells the creel, **B** or
  **Esc** goes back. Enter in the shop only ever buys/sells — it can
  never restart the session or wipe the day
- **Enter** — end the day and read the ledger while fishing · **M** — mute
- **Time** — the clock runs while you wait, fight and shop; casts and
  catches take extra time, dusk ends a Day Trip, and the Tournament
  timer keeps counting in the shop

## What's inside

- **3 modes** — Day Trip (six spots, star ratings, a clock that runs to
  dusk), Tournament (three minutes, every coin counts), Endless Almanac
  (no clock, chase all 28 species)
- **28 named species** in five rarity tiers, each with its own size range,
  price, strength, temperament and bait preferences, drawn as its own fish
- **6 spots** with distinct palettes, scenery, weather bias and species pools
- **A readable fight** — fish show CURIOUS / NIBBLE / BITE / FIGHTING /
  FLEEING / SURFACED states; tension, stamina and distance meters decide
  whether the catch lands, escapes or snaps the line
- **14 daily contracts** and **14 medals** tracked against real catches
- **18 tackle items** — six baits, four lures, rods, reels, lines and a
  luck charm, every one changing real numbers
- **An honest ledger** — the day-worth panel breaks the total into sold
  fish, creel value and contract bonuses that sum exactly, and the results
  screen charts every catch (very long endless logs are grouped into
  labelled bars that still sum exactly)
- **Saved progress** — coins, gear, almanac, stars and records persist in
  localStorage, validated so a corrupted save can never break the game

## Layout

- `game/` — the playable game (`index.html` plus ES modules in `game/src/`,
  one job per file: data, fish AI, fight, economy, rendering, input, save)
- `screenshots/` — four real renders of the game
- `main.ts` — copies `game/` and `screenshots/` to `/output` (or
  `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `vendor/makefun-game.ts`
- `tools/` — Playwright playtest and screenshot scripts used to verify it

## License

MIT — see `LICENSE`.
