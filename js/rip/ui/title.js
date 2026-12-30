// The first thing you see: a few people with their Lil Rippers, the name of the game, and the ways on: Play (on the server, with everybody),
// Play offline, Ranked & rooms (ranked, a tournament, a duel, a room of your own or a code), Settings, and Quit in the Steam program.
import { el, btn, from, pic } from './parts.js';
import { logo } from './logo.js';
import { shell, tall, calm } from './shell.js';
import { Person, Top } from './people.js';
import { openSettings } from './settings.js';
import { fill } from './phone.js';
import { homeSheet } from './home.js';
import { RipperMesh, play, save, thumb } from './deps.js';
import { CAST, personOf } from '../../cast/index.js';
import { blank, SAMPLES } from '../words.js';
import { fetchFilm, seen } from '../intro/film.js';
import { played, tutorial } from '../intro/first.js';
import { wipe } from '../roam/wipe.js';

const paint = (a, b, c, pattern, sticker) => ({ paint: { a, b, c, pattern, sticker } });
// three places to stand: metres from the bowl's place, which way they face, how they stand, and what they brought. floor: it spins by their feet
const CREW = [
  { at: [0.79, 1.4], yaw: -0.2, pose: 'show', r: { ...SAMPLES[0], ...paint('#e8447a', '#fff1d6', '#3f4bd1', 'swirl', 'heart') } },
  { at: [1.62, 1.05], yaw: -0.42, pose: 'cool', floor: [1.1, 1.62], r: { ...SAMPLES[1] } },
  { at: [1.92, 1.52], yaw: -0.62, pose: 'show', r: { ...blank(), core: 'gull', crown: 'petal', ...paint('#ffd56b', '#3f4bd1', '#f2552c', 'rays', 'star') } },
]; // prettier-ignore
// everybody in an order drawn once, when the page is opened: the first of them stand there. Whoever you chose to be stands in the middle, always
const DRAWN = CAST.map((p) => [Math.random(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); // prettier-ignore
const crew = (S) => {
  if (!S.data.rippers.length) return CREW.map((c, i) => ({ ...c, who: DRAWN[i] }));
  const me = personOf(S.data.who),
    [a, b] = DRAWN.filter((p) => p.id !== me.id),
    r = S.active?.();
  return CREW.map((c, i) => ({ ...c, who: [a, me, b][i], r: (i === 1 && r) || c.r }));
};
// the camera in each place: from, to, lens. Metres from the bowl's place, looking the way the bowl stands
const VIEWS = {
  // from over the sofa at the frames: the ceiling of boards up to its ridge, the three windows, the fire beside them
  home: { wide: [[-0.5, 1, 4.1], [0.35, 1.75, -4], 58], tall: [[0.9, 1.2, 4.4], [1.35, 1.2, 0], 62] },
  // outside: lower and further off, so that the lane and its roofs stand behind them. Aim again when the alley is there
  alley: { wide: [[-0.6, 0.7, 4.1], [0.2, 1.12, 0], 38], tall: [[0.4, 0.9, 4.4], [0.75, 0.95, 0], 60] },
}; // prettier-ignore

export function confirmQuit(P, { leaveRoom = false } = {}) {
  if (!window.desktop?.isDesktop) return;
  const stay = btn('Stay', () => P.back()),
    go = btn(
      'Quit',
      async () => {
        play('back');
        try {
          save().flush?.();
        } catch {}
        if (leaveRoom) {
          try {
            const net = await import('../net/screen.js');
            net.current?.()?.leave?.();
          } catch {}
        }
        window.desktop?.quit?.();
      },
      '.hot',
    );
  P.open(
    el(
      'div.sheet.ask',
      { role: 'alertdialog', 'aria-label': 'Quit Lil Rippers?' },
      el('h2', {}, 'Quit Lil Rippers?'),
      el('div.go', {}, go, stay),
    ),
    { focus: stay, word: '' },
  );
}

export default (app) => {
  let P,
    folk = [],
    tops = [],
    t = 0,
    place = 'home';
  // the crew and the camera turn with the place. At home that is 0
  const turn = () => app.square.yaw - Math.PI / 2,
    spun = (x, z, a = turn()) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
  return {
    /** at: 'home' or 'alley', see app.go. said: one line for somebody who wanted to be somewhere else */
    enter({ said = '' } = {}) {
      place = VIEWS[app.place?.name] ? app.place.name : 'home';
      const desktop = !!window.desktop?.isDesktop;
      P = shell(app, 'title', desktop ? { back: () => confirmQuit(P), word: '' } : {});
      const S = save(),
        mine = S.active?.(),
        // on the server, with everybody. Somebody new is asked who they are first, and comes there after the tutorial
        together = () => (play('pick'), fill(true), app.go('online', { shared: true })),
        // alone, on this device
        offline = () => {
          play('pick');
          fill(true);
          if (!S.data.rippers.length) return app.go('start');
          if (!seen(S.data)) return app.go('opening');
          if (played(S.data)) return app.go('hub');
          // the page was closed between the opening and the end of the practice
          wipe.cover('#fff6e0');
          return tutorial(app);
        },
        online = () => (play('pick'), fill(true), app.go(S.data.rippers.length ? 'online' : 'start', { next: 'online', from: 'title' })),
        first = btn('Play', together, '.hot.big');
      if (mine && !seen(S.data)) fetchFilm().catch((e) => console.warn(e.message));
      if (mine) first.append(el('span.yours', {}, pic(thumb(app.R, mine, 192)), el('span.nm.slab', {}, mine.name)));
      P.root.append(
        from(logo()),
        el(
          'nav.menu',
          {},
          first,
          btn('Play offline', offline),
          btn('Ranked & rooms', online),
          btn('Settings', () => (play('pick'), openSettings(P))),
          desktop ? btn('Quit', () => (play('tick'), confirmQuit(P))) : '',
        ),
      );
      if (said) P.root.append(el('p.gone', { role: 'status' }, said));
      P.start(first);
      for (const c of crew(S)) {
        const p = new Person(app, c.who, c.pose).at(...spun(...c.at), c.yaw + turn());
        folk.push(p);
        if (c.floor) {
          const top = new Top(app, c.r).at(...spun(...c.floor)).go(1, true);
          top.wander = 0.08;
          tops.push(top);
        } else p.hold(new RipperMesh(app.R, c.r));
      }
      folk[1]?.watch(tops[0]?.m.root.position);
      this.view(true);
      homeSheet(P);
    },
    view(now) {
      const [p, l, f] = VIEWS[place][tall() ? 'tall' : 'wide'],
        s = calm() ? 0 : Math.sin(t * 0.22) * 0.12; // a slow drift, so that it is a place and not a picture
      const [x, z] = spun(p[0] + s, p[2]),
        [X, Z] = spun(l[0], l[2]);
      P.eye.to([x, p[1], z], [X, l[1], Z], f, now);
    },
    update(dt) {
      t += dt;
      this.view();
      folk.forEach((p) => p.update(dt));
      tops.forEach((q) => q.update(dt));
    },
    leave() {
      P?.leave();
      [...folk, ...tops].forEach((q) => q.dispose());
      folk = tops = [];
    },
  };
};
