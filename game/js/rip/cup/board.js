// The painted board: eight people, their Lil Rippers, and the lines between them. It only shows a cup (bracket.js), it decides nothing.
// For the cup screen and for an online room.
//
//   const B = board(app, cup, { me, onMatch(match), foot })
//     me        the id of the human whose path is marked (cup.seats[i].human), or null
//     onMatch   a result is pressed: watch that match again. Without it results cannot be pressed
//     foot      an element for the place under the final: buttons
//   app.ui.append(B.root)
//   await B.show(cup2)        what is new comes in, one result after the other. B.show(cup2, { quick: true }) at once
//   land(app, arenaId, { line, tip })     the picture of an arena with its name. line: what the ground does, and which tips do well there. tip: the one you have on
//   B.title(text)  B.busy([matchId])    these are being played now    B.dispose()
// Everything is in em of one box, 80 x 45, that always fits the window: .cupb in css/rip/cup.css
import { el, from } from '../../ui/el.js';
import { deep, shout } from '../../ui/shout.js';
import { faces } from '../ui/people.js';
import { ROLE, burst, paper } from '../../ui/shapes.js';
import { thumb, play } from '../ui/deps.js';
import { cupOf, ROUNDS, LIKES } from './cups.js';
import { part } from '../parts/catalogue.js';
import { next, seatOf, nextFor, arenaOf } from './bracket.js';
import { thumb as bowl } from '../arena/bowl.js';
import { NAMES } from '../arena/names.js';
import { trophy } from './trophy.js';
import { who } from './people.js';
const Y = [10.4, 18.2, 28.8, 36.6],
  W = 18.6, // a card
  SEMI = [28.9, [14.3, 32.7]],
  FIN = [33.9, 23.4];
// the last result has its own ceremony, in seconds: the two of them draw back and tremble, they clash, the way runs up, and the trophy goes off
const HUSH = 0.5,
  CLIMB = 0.5,
  CHEER = 1.3,
  PAPER = ['#ffd56b', '#f2552c', '#8fe3cf', '#ee5a8b', '#3f4bd1', '#fff8e8'];
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000)),
  calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('calm'); // prettier-ignore
/** the two sheets everything lies on: cream, with the seam in the cup's colour on the outside */
export function sheets(id) {
  const [a, b] = { alley: ROLE.butter, harbour: ROLE.mint, summit: ROLE.pink }[id] || ROLE.butter,
    uri = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`,
    c = ROLE.cream[0];
  return [
    el('i.pl', { style: { 'background-image': uri(paper(c, c, a, b, 'r', 4, 46)) } }),
    el('i.pr', { style: { 'background-image': uri(paper(c, c, a, b, 'l', 5, 46)) } }),
    el('i.pp'),
  ];
}
export const copy = (c) => {
  const d = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height });
  d.getContext('2d').drawImage(c, 0, 0);
  return d;
};
/** what a round is played on: a picture, its name, and on the board what the ground does */
export function land(app, id, { line = true, tip = '' } = {}) {
  const n = NAMES[id],
    called = (t) => part('tip', t).name,
    good = LIKES[id].includes(tip)
      ? `${called(tip)} bonus`
      : `Best tips · ${LIKES[id].map(called).join(', ')}`;
  return el('div.cland', {}, copy(bowl(app.R, id, 320)), el('b', {}, n.name), line && el('em', {}, good)); // prettier-ignore
}
/** a name in one or two lines, whichever can be bigger */
const two = (t) => {
  const w = t.split(' ');
  if (w.length < 2 || t.length < 9) return [t];
  let k = 1;
  const far = (i) => Math.max(w.slice(0, i).join(' ').length, w.slice(i).join(' ').length);
  for (let i = 2; i < w.length; i++) if (far(i) < far(k)) k = i;
  return [w.slice(0, k).join(' '), w.slice(k).join(' ')];
};
/** what somebody is called on the screen */
export const nameOf = (seat) => seat.name || who(seat.person).name;
/** a face on a round patch in their colour. put(canvas) when it is drawn */
export function disc(p, cls = '') {
  const e = el('span.cface' + cls, { style: { '--c': p.colour, '--d': deep(p.colour) } }, el('b', {}, p.name[0]));
  e.put = (c) => (e.replaceChildren(c), e);
  return e;
}
export function board(app, cup, { me = null, onMatch = null, foot = null } = {}) {
  const C = cupOf(cup.id),
    seats = cup.seats,
    P = seats.map((s) => who(s.person)),
    mine = me === null ? -1 : seatOf(cup, me),
    left = (i) => i < 4,
    X = (i, x) => (left(i) ? x : 80 - x);
  let shows = -1,
    now = cup,
    dead = false,
    run = 0;
  // ---- the faces, all of them the same few pictures
  const spots = P.map(() => []),
    got = new Map(),
    face = (i, cls) => {
      const d = disc(P[i], cls),
        t = thumb(app.R, seats[i].ripper, 192);
      t.className = 'cthumb';
      if (got.has(i)) d.put(got.get(i)());
      else spots[i].push(d);
      return [d, t];
    };
  // ---- the lines. Two on top of each other: what could be, and what was
  const svg = from(
      '<svg class="tree" viewBox="0 0 80 45" aria-hidden="true"><g class="may"></g><g class="edge"></g><g class="was"></g></svg>',
    ),
    line = (g, d, c, cls = '') => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      p.setAttribute('pathLength', 1);
      if (c) p.style.stroke = c;
      if (cls) p.setAttribute('class', cls);
      svg.querySelector('.' + g).append(p);
      return p;
    },
    /** the way of the winner of a match, from their place in it: side 0 or 1 */
    way = (m, side) => {
      const flip = m.round === 2 ? side === 1 : m.n >= (m.round ? 1 : 2),
        x = (v) => (flip ? 80 - v : v),
        k = m.n % (m.round ? 1 : 2);
      if (m.round === 0) {
        const y = Y[(k * 2 + side) % 4],
          to = SEMI[1][k];
        return `M${x(W + 1.2)} ${y}L${x(23.2)} ${y + 0.12}L${x(23.5)} ${to}L${x(SEMI[0] - 3)} ${to}`;
      }
      if (m.round === 1) return `M${x(SEMI[0] + 3)} ${SEMI[1][side]}L${x(FIN[0] - 0.2)} ${SEMI[1][side] + (side ? -0.1 : 0.1)}L${x(FIN[0])} ${FIN[1] + (side ? 4 : -4)}`; // prettier-ignore
      return `M${x(FIN[0] + 4)} ${FIN[1]}L${x(39.9)} ${FIN[1] - 0.1}L40 18.800`;
    };
  for (const m of cup.matches) for (const s of [0, 1]) line('may', way(m, s));
  // ---- the eight
  const cards = seats.map((s, i) => {
    const [d, t] = face(i),
      name = two(s.ripper.name),
      long = Math.max(...name.map((q) => q.length));
    return el(
      'div.ccard' + (left(i) ? '' : '.right') + (i === mine ? '.me' : ''),
      { style: { left: X(i, left(i) ? 1.2 : W + 1.2) + 'em', top: Y[i % 4] + 'em', '--i': i } },
      d,
      el(
        'span.txt',
        {},
        el('b', { style: { 'font-size': Math.min(1.3, 9.6 / Math.max(5, long)) + 'em' } }, ...name.map((q) => el('i', {}, q))), // prettier-ignore
        el('small', {}, i === mine ? 'You' : nameOf(s)),
      ),
      t,
    );
  });
  const holes = cup.matches
    .filter((m) => m.round)
    .flatMap((m) =>
      [0, 1].map((side) => {
        const flip = m.round === 2 ? side : m.n,
          [x, y] = m.round === 2 ? FIN : [SEMI[0], SEMI[1][side]],
          e = el('span.chole' + (m.round === 2 ? '.fin' : ''), {
            style: { left: (flip ? 80 - x : x) + 'em', top: y + 'em' },
          });
        e.of = [m.id, side];
        return e;
      }),
    );
  const hole = (id, side) => holes.find((h) => h.of[0] === id && h.of[1] === side);
  // ---- the results, small, where the two lines meet. Press one to see it again
  const chips = new Map(
    cup.matches.map((m) => {
      const flip = m.n >= (m.round ? 1 : 2),
        [x, y] = m.round === 2 ? [40, 26.2] : m.round ? [FIN[0] + (flip ? 0.1 : -0.1), 0] : [22.7, (Y[(m.n % 2) * 2] + Y[(m.n % 2) * 2 + 1]) / 2]; // prettier-ignore
      return [
        m.id,
        el(
          onMatch ? 'button.cchip' : 'span.cchip',
          {
            type: onMatch ? 'button' : undefined,
            hidden: true,
            onclick: onMatch && (() => onMatch(now.matches.find((q) => q.id === m.id))),
            style: { left: (flip ? 80 - x : x) + 'em', top: (m.round === 1 ? 30.4 : y) + 'em' },
          },
          el('b'),
        ),
      ];
    }),
  );
  const cupE = from(trophy(cup.id)),
    head = el('h2', {}, C.name),
    sub = el('p.cround', {}, ''),
    ground = el('div.cwhere'),
    box = el('div.cbox', {}, svg, ground, ...cards, ...holes, ...chips.values(), el('div.ctrophy', {}, cupE), head, sub, el('div.cfoot', {}, foot)); // prettier-ignore
  box.prepend(el('i.crays'));
  const root = el('section.cupb.c-' + cup.id, { 'aria-label': C.name }, sheets(cup.id), box);
  const stop = faces(app, [...new Set(P)], (p, pic) => {
    P.forEach((q, i) => {
      if (q !== p) return;
      got.set(i, () => copy(pic));
      for (const d of spots[i]) d.put(copy(pic));
      spots[i].length = 0;
    });
  });
  // ---- one result
  const nth = (m, seat) => (m.a === seat ? 0 : 1),
    out = (seat) => cards[seat].classList.add('out');
  function put(m, quick) {
    const side = nth(m, m.winner),
      lost = m.winner === m.a ? m.b : m.a,
      my = m.winner === mine,
      d = way(m, side),
      col = my ? 'var(--hot)' : P[m.winner].colour,
      ps = [line('edge', d, null, my ? 'my' : ''), line('was', d, col, my ? 'my' : '')];
    if (!quick) for (const p of ps) p.classList.add('go');
    out(lost);
    for (const h of holes) if (h.seat === lost) h.classList.add('out');
    const [x, y] = m.points,
      chip = chips.get(m.id);
    chip.firstChild.textContent = `${x}–${y}`;
    chip.hidden = false;
    chip.disabled = !seats[m.a].cpu || !seats[m.b].cpu; // what a person did is not kept, so it cannot be shown again
    chip.setAttribute('aria-label', `${nameOf(seats[m.a])} ${x}, ${nameOf(seats[m.b])} ${y}`);
    if (!quick) chip.classList.add('pop');
    if (m.round < 2) {
      const h = hole(`r${m.round + 1}m${m.n >> 1}`, m.n & 1);
      h.seat = m.winner;
      h.replaceChildren(...face(m.winner));
      h.classList.add('full');
      h.classList.toggle('me', my);
      if (!quick) h.classList.add('pop');
    } else {
      root.classList.add('won');
      hole(m.id, side).classList.add('best');
    }
  }
  /** something hits the whole board */
  function quake(hard) {
    root.classList.remove('quake', 'hard');
    void root.offsetWidth; // from the beginning again
    root.classList.add('quake');
    root.classList.toggle('hard', hard);
  }
  /** the final: nobody is just filled in here */
  async function crown(m) {
    const two = [0, 1].map((s) => hole(m.id, s)),
      side = nth(m, m.winner),
      seat = seats[m.winner];
    root.classList.add('hush');
    two[0].classList.add('draw');
    two[1].classList.add('drawb');
    play('hush');
    await wait(HUSH);
    if (dead) return;
    root.classList.remove('hush');
    two[0].classList.remove('draw');
    two[1].classList.remove('drawb');
    now = { ...now, matches: now.matches.map((q) => (q.id === m.id ? m : q)) };
    root.classList.add('final');
    put(m, false);
    two[1 - side].classList.add(side ? 'flung' : 'flungb');
    bang(m, true);
    quake(true);
    play('decide');
    await wait(CLIMB);
    if (dead) return;
    // up there it goes off
    two[side].classList.add(side ? 'risesb' : 'rises');
    root.classList.add('crowned');
    const name = `${nameOf(seat)} wins!`;
    box.append(
      el('div.cwins', {}, el('div', { style: { 'font-size': Math.min(4.6, 46 / name.length) + 'em' }, html: shout(name, 'big') })),
      ...Array.from({ length: 44 }, (_, i) => {
        // out of the trophy to both sides, then down
        const a = ((i * 137.5) % 360) / 57.3,
          far = 9 + ((i * 7) % 11) * 2.1;
        return el('i.cconf', {
          style: {
            background: PAPER[i % PAPER.length],
            '--x': (Math.cos(a) * far * 1.35).toFixed(1) + 'em',
            '--y': (Math.sin(a) * far * 0.62 - 5).toFixed(1) + 'em',
            '--r': ((i * 211) % 900) - 450 + 'deg',
            '--w': (0.7 + ((i * 5) % 4) * 0.22).toFixed(2) + 'em',
            'animation-duration': (1.5 + ((i * 3) % 7) * 0.13).toFixed(2) + 's',
          },
        });
      }),
    );
    quake(false);
    play('crown');
    await wait(CHEER);
  }
  function mark() {
    const m = me === null ? null : nextFor(now, me);
    cards.forEach((c, i) => c.classList.toggle('next', !!m && !m.round && (m.a === i || m.b === i)));
    holes.forEach((h) => h.classList.toggle('next', !!m && h.of[0] === m.id));
    top(now);
  }
  /** the round, and the arena it is played in. For whoever plays on: as soon as they can go on */
  function top(c) {
    const m = me === null ? null : nextFor(c, me),
      o = next(c)[0];
    sub.textContent = o ? ROUNDS[m ? m.round : o.round] : '';
    sub.hidden = !o;
    const r = o ? (m ? m.round : o.round) : -1;
    if (r !== shows)
      ground.replaceChildren(
        ...(r < 0 ? [] : [land(app, arenaOf(cup, r), { tip: me === null ? '' : c.seats[seatOf(c, me)]?.ripper.tip })]),
      );
    shows = r;
  }
  const B = {
    root,
    /** the cup as it is now. Resolves when everything new has come in */
    async show(c, { quick = false } = {}) {
      const mineRun = ++run,
        fresh = c.matches.filter((m) => m.winner !== null && now.matches.find((q) => q.id === m.id).winner === null);
      // your own result first, then whoever you meet next, then the others quickly one after another: battles are short, so is this
      if (me !== null && nextFor(c, me)) top(c);
      const own = fresh.find((m) => nthMine(m)),
        rank = (m) => (m === own ? 0 : own && m.round === own.round && m.n >> 1 === own.n >> 1 ? 1 : 2);
      fresh.sort((a, b) => a.round - b.round || rank(a) - rank(b));
      const one = async (m) => {
        const fast = quick || calm() || mineRun !== run;
        if (!fast && m.round === 2) return crown(m);
        if (!fast) {
          // the two of them meet, then it is known
          const two = m.round ? [0, 1].map((s) => hole(m.id, s)) : [m.a, m.b].map((i) => cards[i]);
          for (const [i, e] of two.entries()) e.classList.add(i ? 'bumpb' : 'bump');
          bang(m);
          await wait(0.2);
          for (const e of two) e.classList.remove('bump', 'bumpb');
        }
        if (dead || now.matches.some((q) => q.id === m.id && q.winner !== null)) return;
        now = { ...now, matches: now.matches.map((q) => (q.id === m.id ? m : q)) };
        put(m, fast);
        if (!fast) play(m.winner === mine ? 'buy' : 'tick');
      };
      let round = fresh[0]?.round;
      for (const m of fresh) {
        if (dead || mineRun !== run) return;
        // the round before has to be on the board first
        if (m.round !== round && !quick) await wait(m.round === 2 ? 0.45 : 0.3);
        round = m.round;
        const p = one(m);
        if (quick) continue;
        if (m === own || calm()) await p;
        await wait(m === own ? 0.35 : 0.2);
        if (m === fresh.at(-1)) await p;
      }
      if (mineRun !== run) return;
      now = c;
      mark();
    },
    title: (t) => ((sub.hidden = !t), (sub.textContent = t || '')),
    busy(ids) {
      for (const m of now.matches) {
        const on = ids.includes(m.id),
          two = m.round ? [0, 1].map((s) => hole(m.id, s)) : [m.a, m.b].map((i) => cards[i]);
        for (const e of two) e?.classList.toggle('busy', on);
      }
    },
    dispose() {
      dead = true;
      stop();
      root.remove();
    },
  };
  const nthMine = (m) => (m.a === mine || m.b === mine ? 1 : 0);
  function bang(m, big) {
    const c = chips.get(m.id),
      e = from(burst('#ffd56b', '#f7a63f', big ? 17 : 11, 3 + m.n));
    e.classList.add('cbang');
    if (big) e.classList.add('big');
    e.style.left = c.style.left;
    e.style.top = c.style.top;
    box.append(e);
    setTimeout(() => e.remove(), big ? 620 : 420);
  }
  // what was already known is simply there
  now = { ...cup, matches: cup.matches.map((m) => ({ ...m, winner: null })) };
  B.show(cup, { quick: true });
  return B;
}
