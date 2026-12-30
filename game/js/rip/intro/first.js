// The tutorial battle: straight after the opening, at home, against the gentlest of the family. Its first rounds teach
// (stage/lesson.js), and they count like all the others. After it one stands where the house begins, and the welcome there leads into the journal (ui/welcome.js).
//
//   await tutorial(app, { next, ring })     next: 'home' | 'online' | 'ranked' | 'server', where it goes on after the battle
//                                           ring: so many seconds what was heard before may ring on, then the music of the battle begins
//   played(data)                      it was played, or left: Play on the title need not lead into it any more
// It is asked for by name and waits for nothing else. The lesson inside any other first battle (battle.js) is only for whoever left this one.
import { personOf } from '../../cast/index.js';
import { open as speaker } from '../fx/speaker.js';
import { rivals, save } from '../ui/deps.js';
import { wipe } from '../roam/wipe.js';
/** they only lean in: the easiest one at home, and the next one for whoever is that person */
const FIRST = ['p04', 'p10'];
export const played = (data) => !!(data?.settings?.learned?.lesson || data?.settings?.learned?.battle);
/** who waits there: the opening ends with them on the other side of the bowl */
export const firstFoe = (d) => FIRST.find((id) => id !== d.who);
export async function tutorial(app, { next = 'home', ring = 0 } = {}) {
  const S = save(),
    d = S.data,
    foe = firstFoe(d),
    music = speaker()?.music,
    on = () => {
      music?.expect(false);
      ((d.settings ||= {}).learned ||= {}).battle = 1;
      S.touch?.();
      if (next === 'server') return app.go('online', { shared: true });
      if (next === 'online' || next === 'ranked') return app.go(next);
      // not where one stood in an earlier game: where the house begins
      return app.go('hub', { at: 'home', stand: app.place?.name === 'home' ? app.place.spawn : undefined });
    };
  // the way there, the practice and all rounds after it are one battle, and one music
  music?.expect(true, ring);
  await app.go('battle', {
    at: 'home',
    arena: 'round',
    lesson: true,
    again: false,
    seats: [
      { person: d.who, ripper: S.active(), cord: d.cord || 'string', name: personOf(d.who).name },
      { ...rivals.tutor(foe, S.active()), name: personOf(foe).name },
    ],
    me: 0,
    onEnd: on,
    onLeave: on,
  });
  if (app.name !== 'battle') music?.expect(false);
  wipe.open(app);
}
