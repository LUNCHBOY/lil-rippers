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
Or film the same fights again with the game they were made with, in the copy only: put the `js` of that film set into `game/was/js` (keep the set: no commit is exactly it, `5c6fb57` comes close,
only its `sim` is the same). `F.duel` takes the rules, the bots, the parts and what the rivals carry from there, and everything you see from the game of today.
Done like that on 29 December 2026, and every hit fell on the same picture as before. The clash has other rules since then: `F.duel` puts its flash
where the beat was.

The Hall of Rippers (`sailport`) has to be in the copy you film on.

`node tools/opening/film.mjs [shots]` films all of it, or only the shots named, into `n/plates` and `n/tracks`. Then `bake.py`, then `encode.sh`.

Between the trips there are battles, each seen from somewhere else (`F.chase`). Magali breaks your top in the storm (`l1` to `l9`), and in the Hall
you meet again: `down` is filmed just as `l4` was. What lies on the ground or is carried is laid there live, from the body of your own Lil Ripper
(`lie` and `carried` in `intro/poses.js`). The last shot ends where the camera of the first battle begins, with that opponent (`intro/first.js`), and
its last picture stays until the battle is there. Move that camera and the cut no longer fits.

The song is `game/audio/opening-36a.mp3`, made to these 36 bars. Move a cut and it no longer lands on its hit.
