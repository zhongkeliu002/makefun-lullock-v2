# Starwheel — a lullaby constellation puzzle

[![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/zhongkeliu002/makefun-lullock-v2/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/zhongkeliu002/makefun-lullock-v2/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

An entry for [Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).

**Starwheel** is a calm bedtime puzzle. The night sky is a great wheel turning,
very slowly, around the North Star. Three small constellations sleep on the
wheel — the Little Boat, the Sleeping Cat, the Lantern. Trace each one's stars
in order and it lights up in soft gold; every constellation you light dims the
sky a little and quiets the lullaby a little. When all three are lit, the
wheel stops and a circle breathes with you — four slow breaths in and out —
until the screen says only: *Sleep well.*

There is no score, no timer, no fail state and no fast action. A star touched
out of order only hums softly. The whole point is winding down.

## How to play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- **Click / tap** a star to trace it, following the faint dotted guide.
- **Arrow keys** move between the stars, **Space / Enter** traces one.
- **M** mutes the song.

## How it is built

Plain static files, no build step, no network, no libraries. The source is
split by job under `game/src/`:

- `config.js` — the numbers and the three constellations
- `random.js` — the seeded sky
- `sky.js` — the wheel, the tracing, the dimming
- `input.js` — mouse and keyboard
- `render.js` — the painting: night, wheel, stars, breathing circle
- `sound.js` — the synthesized lullaby (WebAudio, nothing fetched)
- `shots.js` — the three screenshot scenes
- `main.js` — the boot and the one loop

`main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output`
and writes `/output/dossier.json` with the vendored make.fun library.
