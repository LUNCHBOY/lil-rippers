# Lil Rippers

A browser game about battling tops. Build a Lil Ripper, name it, look after it, and rip it into the bowl against somebody else's.

- Rounds of a few seconds: steer against your own momentum, dash, block at the right moment, lock crowns, knock the other one out
- Parts that all change how it handles, a bond that unlocks moves, a toy shop, cups filled up with computer players
- A house and a Japanese alley to walk about in, and a tour: Mexico City, Orem, Malibu, Anatolia
- Online with up to twenty people: walk about together, ask each other for a battle, or hold a cup
- Ranked: the game finds you somebody close to your rating. Two leagues with their own standings, one at even strength and one at your Ripper's own, and a new season every week

## Play

You need [Node](https://nodejs.org) 20 or newer. There is nothing to install or build.

```powershell
git clone https://github.com/LUNCHBOY/lil-rippers.git
```

```powershell
node lil-rippers/serve.mjs
```

Then open http://localhost:5190. `--lan` lets everybody in the same network join, `--friends` friends from outside through a tunnel of your own, `--ranked` opens ranked play (`ladder.mjs`, which also has the length of a season and says how cheating is kept out), `--all-cities` opens every city at once. three.js comes from a CDN, so the first start needs the internet.

## Where things are

- `game/js/rip/` is this game: `sim/` the battle (60 steps a second, the same on every computer), `net/` playing together, `roam/` walking, `home/` `alley/` `cities/` the places, `cup/` rivals and cups, `stage/` `fx/` `model/` how it looks
- The rest of `game/js/` is the engine. It, the characters and the look come from [Risky Business](https://github.com/mkandrus/risky-business)
- `node tests/all.mjs` runs the tests, `node tools/level.mjs alley` looks for holes and flickering surfaces in a place

Comments that point to `docs/` mean working notes that are not part of this repository.

There is no licence yet: all rights stay with the people who made it.
