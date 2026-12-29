// You, your Lil Ripper, and what to do next (menu.js). The camera looks from somewhere else for each choice.
// The quick menu as a page of its own, without walking: app.go('menu', { door }). The hub itself is walking about (roam), with the same choices on Esc
import { shell, tall } from './shell.js';
import { Person, Top } from './people.js';
import { choices } from './menu.js';
import { save } from './deps.js';
import { personOf } from '../../cast/index.js';

/** where things are and where the camera looks from, all in metres from app.square */
export const SPOTS = { you: [1.15, -0.35, -0.3], ripper: [0.2, 1.25] };
export const VIEWS = {
  // everywhere the fire burns between the choices and you.   from, look at, lens
  battle: [[-0.25, 0.3, 2.9], [0.45, 0.78, 0], 48], // low, close to the Lil Ripper, you behind it
  cup: [[-0.3, 0.2, 3.1], [0.45, 1.05, 0], 54], // from below, up to the ridge
  tour: [[-0.4, 0.75, 3.5], [0.4, 1, 0], 52],
  box: [[0.05, 0.75, 3.05], [0.5, 0.74, 0], 45],
  shop: [[-1.0, 0.45, 2.85], [0.55, 0.8, 0], 47],
  online: [[-0.5, 0.9, 3.9], [0.35, 1.05, 0], 52], // the whole room
  settings: [[-0.1, 0.5, 3.2], [0.5, 0.8, 0], 46],
  tall: [[0.45, 0.75, 3.7], [0.62, 0.62, 0], 56],
}; // prettier-ignore

export default (app) => {
  let P, you, top;
  const look = (id, now) => {
    const [p, l, f] = VIEWS[tall() ? 'tall' : id] || VIEWS.battle;
    P.eye.to(p, l, f, now);
  };
  return {
    enter({ door } = {}) {
      const S = save(),
        mine = S.active();
      if (!mine) return app.go('start');
      P = shell(app, 'hub', { back: () => app.go('title') });
      P.eye.k = 3;
      const all = choices(app, P, { look }),
        at = all[door] ? door : 'battle';
      you = new Person(app, personOf(S.data.who), 'cool').at(...SPOTS.you);
      top = new Top(app, mine).at(...SPOTS.ripper).go(1, true);
      you.watch(top.m.root.position);
      look(at, true);
      P.start(all[at]);
    },
    update(dt) {
      you?.update(dt);
      top?.update(dt);
    },
    leave() {
      P?.leave();
      you?.dispose();
      top?.dispose();
    },
  };
};
