// The cup is won: the winner with both arms up under the trophy, their Lil Ripper in front, the runner-up and the others clap.
//   const W = win(app, cup, { me, foot })     foot: an element for coins and buttons.   W.root, W.dispose()
import { el, from } from '../../ui/el.js';
import { lines, shout } from '../../ui/shout.js';
import { thumb, play } from '../ui/deps.js';
import { cupOf } from './cups.js';
import { nameOf } from './board.js';
import { who } from './people.js';
import { live } from './live.js';
import { trophy } from './trophy.js';
import { place } from './bracket.js';
export function win(app, cup, { me = null, foot = null, text } = {}) {
  const C = cupOf(cup.id),
    champ = cup.seats[cup.champion],
    p = who(champ.person),
    rest = cup.seats.filter((s) => s.i !== cup.champion).sort((a, b) => place(cup, b.i) - place(cup, a.i)).slice(0, 3), // prettier-ignore
    t = thumb(app.R, champ.ripper, 512),
    clap = (s, i) => {
      const box = el('div.wclap.w' + i);
      crew.push({ box, person: who(s.person), act: 'clap', mid: 0.72, tall: 0.62, turn: [-0.5, 0.5, -0.36][i], start: 0.5, mood: 'cupGlad' }); // prettier-ignore
      return box;
    },
    crew = [];
  t.className = 'wtop';
  const name = text || champ.ripper.name,
    long = Math.max(...lines(name).map((q) => q.length)),
    best = el('div.wchamp');
  const root = el(
    'section.cupb.win.c-' + cup.id,
    { 'aria-label': `${nameOf(champ)} won` },
    el(
      'div.cbox',
      {},
      ...rest.map(clap),
      best,
      el('div.wfloor'),
      el('div.wtrophy', {}, from(trophy(cup.id))),
      t,
      el('div.wname', {
        style: { 'font-size': Math.min(4.4, 30 / Math.max(6, long)) + 'em' },
        html: shout(name, 'big'),
      }),
      el('p.vwho.wwho', {}, el('b', {}, champ.human !== null && champ.human === me ? 'You' : nameOf(champ)), el('span', {}, C.name)), // prettier-ignore
      el('div.cfoot.wfoot', {}, foot),
    ),
  );
  crew.push({ box: best, person: p, act: 'big', mid: 0.8, tall: 0.86, turn: 0, start: 0.24, mood: 'cupJoy' });
  const css = getComputedStyle(app.ui.appendChild(root)),
    [rays, ground] = ['--cc', '--cd'].map((k) => css.getPropertyValue(k).trim());
  root.remove();
  const all = live(app, crew, { rays, ground }),
    stop = app.each(all.step);
  play('buy');
  return {
    root,
    dispose() {
      stop();
      all.dispose();
      root.remove();
    },
  };
}
