# How the opening is filmed

`game/video/opening.mp4` holds the places, rivals and Riplords. You and your Lil Ripper are not in it: `game/js/rip/intro/opening.js` paints them in live, from the tracks in `game/data/opening.json`.

- `cut.mjs`: every shot, in beats of 126 a minute. Change the film here.
- `lords.mjs`: the twelve Riplords, each before the landmark of their own region, one beat each. `lordpaint.py` paints the strokes round them.
- `kit.mjs`: the set. Film on a copy of the game, never on the one people play.
  Copy the build that is running, the one the host put together. This repository alone is older than what people see: the Hall, the bodies and the light come together only there.
- Check with all sixteen bodies, in motion and with pictures left out, not with one tall person and stills.
- `check.mjs`: run it after every change. For each shot it says how far everybody's feet are from the ground, and whether something of the place
  stands before you (you are painted over the film, so you would show through it). Then look at every shot in the game with a tall and a small person.
- `feet.mjs`: the same in the game itself, where it counts: how high the lowest toe is over the floor in every picture. Anything but a jump, a ride or a
  fall has to say 0.
- `bake.py`: puts the rays round the Riplords and rivals, and writes the tracks.
- `encode.sh <out.mp4> <crf>`: makes the film. 60 pictures a second, 1920 by 1080, no sound.

The battles are real ones. `F.duel` in `kit.mjs` opens the battle screen at a certain moment of a certain fight (a seed and two bots) and hides both tops
and you. Everything the battle tells them is written into the tracks, and `game/js/rip/intro/duel.js` tells it to yours, live. If the rules of battle
change, a seed gives another fight: look for a new one before filming again. The finished film does not care.

The Hall of Rippers (`sailport`) has to be in the copy you film on.

The song is `game/audio/opening.mp3`, written to the same bars. Move a cut and it no longer lands on its hit.
