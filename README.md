# When the Mountain Calls — The ASCII Roguelike

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Kikuk00/makefun-u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Kikuk00/makefun-u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

**9 regions · 3 quests · 1 seed · 24 gear pieces · 12 encounters · turn-by-turn ASCII**

An original desktop-browser ASCII roguelike. One climber, shown as `@`, crosses a
seeded mountain pass of nine connected regions, one keyboard turn at a time. Each
seed sets exactly one quest — recover a relic, break a curse, or drive out a beast —
and a true clue points at the landmark where it waits. Gear found in the pass gates
danger: Rope crosses the chasm, Lantern lights the dark cave, Ward opens the cursed
shrine, Crampons climb the ice wall. The pass changes on the way back: an avalanche
blocks the old trail, a storm holds a region, a new shortcut opens. Death ends the
run, and the run reports its outcome.

## How to play

- **Move:** Arrow keys, HJKL, or WASD — one cell per turn.
- **Confirm / start:** Enter or Space. **Pause:** P. **New seed:** R.
- **Eat a ration:** E (heals 4 HP, costs 1 turn).
- **Encounters and gates:** press 1–4 to choose. Every option names its cost in HP,
  turns, or gear, and every option changes the run.
- **Win:** settle the seed's quest, then walk back down to the trailhead in Region 1.
  **Lose:** HP reaches 0 and the mountain keeps you.

## Quest, gear, encounters

- **Quests (1 per seed):** Recover the Sunken Bell (Region 9), Break the Curse
  (Region 7), Drive Out the Grey Beast (Region 8). The clue on the title screen
  and in the side panel always names the true region and landmark.
- **Gear (24 pieces):** Rope ×3, Lantern ×3, Crampons ×3, Ward ×3, Bait ×6,
  Rations ×6 — scattered across the pass. Without the right gear a danger still
  lets you through, but it costs HP or turns instead.
- **Ordinary encounters (8 types, 12 in the pass):** wolf pack, rockfall, mountain
  storm, rival climber, mountain goats, frozen stream, lost hiker, loose scree.
  Each offers 3–4 options with real trade-offs — fight, sneak, lure with bait,
  retreat, wait it out, trade, share camp — and the outcome depends on the choice,
  your gear, and the seeded roll.
- **The changed pass:** once the quest is settled, an avalanche blocks the old
  trail in Region 5 (a detour is cut round it), a storm holds Region 7 (every step
  costs double), and a shortcut tunnel opens in Region 2.

## How to run locally

```sh
node serve.ts
```

Then open <http://localhost:8080>. No network requests, no build step — the game
is static files under `game/`. `?seed=N` fixes the pass; `?shot=start|play|return|end`
with `&seed=N` stages one of the screenshot scenes.

## How the screenshots were taken

Each screenshot is a real render of the game's own code in headless Chromium
(`--headless=new --screenshot --window-size=1280,800`), served locally with
`node serve.ts`. The scenes in `game/src/shots.js` play the real rules forward
from a fresh seeded world (seed 7) with a scripted autopilot that walks the trail,
answers menus, and stops where the rules leave it — no image was edited,
composited, or borrowed:

1. `1-cover.jpg` — `?shot=start&seed=7`: title screen with seed, quest, and clue.
2. `2-encounter.jpg` — `?shot=play&seed=7`: an ordinary encounter with its choice menu open.
3. `3-return.jpg` — `?shot=return&seed=7`: the changed pass on the way back, banner up.
4. `4-end.jpg` — `?shot=end&seed=7`: the run's end, with its outcome report.

## Source layout

- `game/src/config.js` — tuning, names, palette.
- `game/src/random.js` — seeded RNG (splitmix32).
- `game/src/world.js` — pass generation, movement, turns, gates, quest, return changes, death.
- `game/src/quest.js` — the seed's one quest and its true clue.
- `game/src/gear.js` — gear, the pack, and what each piece opens.
- `game/src/encounter.js` — the eight ordinary encounter types and the beast.
- `game/src/render.js` — canvas drawing: HUD, map, side panel, menus, screens.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/shots.js` — the four screenshot scenes, played by autopilot.
- `game/src/main.js` — boot and the one loop.

ASCII art original — no external assets.
