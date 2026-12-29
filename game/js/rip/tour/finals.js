// The Hall has one challenger. Every Riplord gets a turn, even after the challenger loses.
import { el, from } from '../../ui/el.js';
import { CAST, personOf } from '../../cast/index.js';
import { shell, calm } from '../ui/shell.js';
import { play, thumb } from '../ui/deps.js';
import { thumb as ground } from '../arena/bowl.js';
import { NAMES } from '../arena/names.js';
import { pic } from '../ui/parts.js';
import { trophy } from '../cup/trophy.js';
import { FINAL, REGIONS, region } from './cities.js';
import { load, tour, people } from './index.js';
import { RIPLORD } from '../cities/sailport/people.js';
import { contender, FIELD } from './championship.js';
import { photos } from './photo.js';
import { crest } from './journal.js';
import { styled } from './style.js';

const tactics = {
  fox: 'Feints',
  xolo: 'Dashes',
  bison: 'Heavy hits',
  garibaldi: 'Rushes',
  kangal: 'Counters',
  elk: 'Wide dashes',
  pheasant: 'Flanking',
  crocodile: 'Ambushes',
  rascasse: 'Counters',
  heron: 'Blocking',
  griffin: 'Blocking',
  tiger: 'Heavy hits',
  sovereign: 'Counters',
};

export default (app) => {
  let P,
    way = 'Back',
    dead = false;
  const T = tour(app),
    back = () => app.go('roam', { at: FINAL }),
    button = (label, onclick, hot = false) => el('button' + (hot ? '.hot' : ''), { type: 'button', onclick }, label);

  function battle(q, foe) {
    if (dead) return;
    if (q.total !== T.finals.total || !T.finals.open) return app.go('finals', { at: FINAL });
    play('pick');
    const r = region(q.id),
      title = q.round + 1 === q.size ? 'World Final' : '',
      done = (result) => app.go('finals', { at: FINAL, lost: result?.won === false });
    return app.go('battle', {
      at: FINAL,
      arena: q.arena,
      title,
      finals: q.total,
      lesson: false,
      again: false,
      sweep: true, // the hall is full tonight
      next: 'Hall of Rippers',
      seats: [{ person: app.save.data.who, cord: app.save.data.cord }, foe],
      watchers: REGIONS.slice(0, q.round)
        .slice(-4)
        .map((id) => people(id)?.riplord)
        .filter(Boolean),
      // the family stands behind them. Not everybody has room at once: each match begins with others
      behind: CAST.filter((p) => p.id !== 'p14').map((_, i, l) => l[(i + q.round * 4) % l.length].id), // prettier-ignore
      riplord: {
        place: q.id,
        region: r.name,
        name: foe.name,
        line: foe.person.card?.line || '',
        colour: r.colour,
        person: foe.person,
      },
      onEnd: done,
      onLeave: () => done(null),
    });
  }

  function board(q, foe, lost, podium) {
    const mine = app.save.active(),
      r = region(q.id),
      final = q.round + 1 >= q.size,
      badge = podium ? 'World Champion Ripper' : final ? 'World Final' : 'World Championship',
      person = podium ? personOf(app.save.data.who) : foe.person,
      face = el('div.hface'),
      big = thumb(app.R, podium ? mine : foe.ripper, 440),
      action = podium
        ? button('Back to the Hall', back, true)
        : button(lost ? 'Retry match' : final ? 'Play the finals' : 'Battle', () => battle(q, foe), true),
      other = podium && button('Defend title', () => board(q, foe, false, false)),
      track = el(
        'ol.htrack',
        { 'aria-label': 'Championship opponents' },
        FIELD.map((id, i) => {
          const won = podium || i < q.round,
            now = !podium && i === q.round,
            label = `${i + 1}. ${id === FINAL ? RIPLORD.name : people(id)?.riplord?.name || region(id).name} · ${region(id).name}`;
          return el(
            'li' + (won ? '.won' : now ? '.now' : ''),
            {
              title: label,
              'aria-label': label + (won ? ', defeated' : now ? ', up next' : ''),
            },
            from(id === FINAL ? trophy('world') : crest(id)),
            won && el('b', { 'aria-hidden': 'true' }, '✓'),
          );
        }),
      );
    const main = el(
      'section.hbill' + (podium ? '.champ' : ''),
      {},
      el('header', {}, el('div.nm', {}, 'Sailport / Hall of Rippers'), el('h1', {}, badge)),
      el(
        'div.hbout',
        {},
        el(
          'div.hart',
          { style: { '--hue': podium ? '#ffbc34' : r.colour } },
          face,
          el('div.hspin', {}, big),
          podium && from(trophy('world')),
        ),
        el(
          'div.hinfo',
          {},
          el('h2', {}, podium ? person.name : foe.name),
          el('div.hkit.nm', {}, podium ? mine.name : `${foe.ripper.name} - ${tactics[foe.style] || 'Balanced'}`),
        ),
        !podium && el('div.harena', {}, pic(ground(app.R, q.arena, 384)), el('b.nm', {}, NAMES[q.arena].name)),
      ),
      track,
      el('footer', {}, other, action),
    );
    way = podium ? '' : 'Back'; // the champion's own button leads there
    P.root.replaceChildren(main);
    photos(app, [person], (_, c) => face.replaceChildren(c), 512);
    // both of them on the big screens in the hall
    const screen = app.place?.versus;
    if (podium) screen?.(null);
    else if (screen) {
      const me = personOf(app.save.data.who),
        two = [{ name: me.name, colour: '#e8503a' }, { name: foe.name, colour: '#3f55d8' }]; // prettier-ignore
      screen(two);
      [me, foe.person].forEach((p, i) => photos(app, [p], (_, c) => ((two[i].face = c), app.place?.versus === screen && screen(two)), 512));
    }
    P.start(action);
    if (podium) {
      play('equip');
      if (!calm())
        for (let i = 0; i < 54; i++) {
          const bit = el('i.hconfetti', {
            style: { left: ((i * 71) % 100) + '%', background: ['#ffd56b', '#16bcb5', '#ef4752', '#fff6db'][i % 4] },
          });
          P.root.append(bit);
          bit.animate(
            [
              { transform: 'translate(0,-5vh)' },
              { transform: `translate(${Math.sin(i) * 13}vw,108vh) rotate(${i * 43}deg)` },
            ],
            { duration: 2300 + (i % 9) * 206, delay: (i % 13) * 99 },
          ).onfinish = () => bit.remove();
        }
    }
  }

  return {
    async enter({ lost = false } = {}) {
      if (!app.save.active()) return app.go('start');
      if (!T.finals.open) {
        // everybody may walk about in Sailport. The door says what it is waiting for
        await styled();
        if (dead) return;
        const { crests, required } = T.finals;
        P = shell(app, 'worldfinal', { back, word: () => way });
        P.eye.to([1.5, 3.3, 7.5], [0, 2, 0], 58, true);
        P.root.append(el('section.hbill.hshut', {}, el('header', {}, el('div.nm', {}, 'Sailport / Hall of Rippers'), el('h1', {}, 'World Championship')), el('p', {}, `Beat all ${required} Riplords and you’re in. You’ve got ${crests} so far.`))); // prettier-ignore
        return P.start();
      }
      await Promise.all([styled(), ...REGIONS.map(load)]);
      if (dead) return;
      P = shell(app, 'worldfinal', { back, word: () => way });
      P.eye.to([1.5, 3.3, 7.5], [0, 2, 0], 58, true);
      const q = T.finals,
        foe = contender(T);
      if (!foe) {
        P.root.append(el('div.hinfo', {}, 'Could not load this Riplord.'));
        return P.start();
      }
      board(q, foe, lost, q.titles > 0 && !q.round && !lost);
    },
    leave() {
      dead = true;
      P?.leave();
    },
  };
};
