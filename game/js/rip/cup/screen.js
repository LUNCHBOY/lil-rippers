// The cup: pick one, see who is in it, meet the next one, battle, watch the others come in, win it.
//   app.go('cup')                    pick a cup, or go on with the one that was interrupted
//   app.go('cup', { cup: 'alley' })  straight into it
//   { at, spot }                     either way: where the battles are played. Handed on to the battle screen
// What is kept (save.data.settings.cup): which cup, its seed, with whom you play it, and the results so far. Everything else follows from the seed.
import { el, from } from '../../ui/el.js';
import { coin } from '../../ui/shapes.js';
import { SAMPLES } from '../words.js';
import { shell } from '../ui/shell.js';
import { play, save } from '../ui/deps.js';
import { equal } from '../ui/strength.js';
import { Local } from '../sim/local.js';
import { Battle } from '../sim/battle.js';
import { makeCup, act, report, nextFor, seatOf, place, settler, setup, shown } from './bracket.js';
import { CUPS, ROUNDS, cupOf } from './cups.js';
import { board, sheets } from './board.js';
import { versus, poses } from './versus.js';
import { win } from './win.js';
import { trophy } from './trophy.js';
import { who } from './people.js';
const ME = 'me',
  btn = (cls, text, onclick) => el('button' + cls, { type: 'button', onclick }, text),
  wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

// ---- the cup that is on. It lives here while a battle has the screen
let where = {}; // { at, spot }: the place and the bowl there that the battles are played at, if whoever opened the cup said so
let on = null; // { id, seed, ripper, person, settler: with everybody's results, shown: what the board last showed }
const results = (c) =>
  c.matches.filter((m) => m.winner !== null).map((m) => [m.id, m.winner === m.a ? 0 : 1, ...m.points]);
const keep = (S) => {
  if (on)
    S.data.settings.cup = {
      id: on.id,
      seed: on.seed,
      kind: on.kind,
      ripper: on.ripper,
      person: on.person,
      log: results(on.settler.cup),
    };
  else delete S.data.settings.cup;
  S.touch?.('cup');
};
function build(S, o) {
  const d = S.data,
    ripper = S.of?.(o.ripper) || S.active?.() || SAMPLES[0],
    person = o.person || d.who || 'p01',
    cup = makeCup({ id: o.id, seed: o.seed, kind: o.kind, humans: [{ id: ME, person, ripper, cord: d.cord || 'string', name: '' }] }); // prettier-ignore
  // every result so far is kept, so going on needs no thinking
  const now = (o.log || []).reduce((c, l) => report(c, l[0], l[1], [l[2], l[3]]), cup);
  on = {
    id: o.id,
    seed: o.seed,
    kind: o.kind || 0,
    ripper: ripper.id,
    person,
    shown: shown(now, ME),
    settler: settler(now),
  };
  return on;
}
/** your own result. The others' are added by the settler */
const mine = (id, winner, points) => on.settler.use(report(on.settler.cup, id, winner, points));
const out = () => {
  const c = on.settler.cup;
  return place(c, seatOf(c, ME));
};

export default (app) => {
  const S = save(app);
  let P,
    B = null, // the board, or the winners' picture
    dead = false,
    stop = null;
  const fill = (...n) => {
    B?.dispose?.();
    B = null;
    P.root.replaceChildren(...n);
  };
  // ---- which cup
  function pick() {
    const kept = S.data.settings?.cup,
      cards = CUPS.map((c) => {
        const open = S.cupOpen ? S.cupOpen(c.id) : !c.needs,
          had = S.data.cups?.[c.id],
          goes = kept?.id === c.id;
        return el(
          'button.ccup.c-' + c.id + (open ? '' : '.shut'),
          { type: 'button', disabled: false, 'aria-disabled': !open || undefined, onclick: () => (open ? start(c.id, goes) : (play('deny'), 0)) }, // prettier-ignore
          from(trophy(c.id, { dark: !open })),
          el('b', {}, c.name),
          open ? el('span.pay', { html: coin() }, `${c.coins[3]}`) : el('span.pay', {}, `Win ${cupOf(c.needs).name}`),
          goes ? el('span.tag.go', {}, 'Go on') : had?.wins ? el('span.tag', {}, had.wins > 1 ? `Won ${had.wins}` : 'Won') : null, // prettier-ignore
        );
      });
    fill(
      el('section.cupb.pickcup', {}, sheets('alley'), el('div.cbox', {}, el('h2', {}, 'Cup'), el('i.shelf'), el('div.three', {}, ...cards), equal(), btn('.txt.cback', 'Back', () => P.back()))), // prettier-ignore
    );
    P.on = {};
    back = () => app.go('hub', { door: 'cup' });
    P.start(cards.find((c) => c.querySelector('.go')) || cards.filter((c) => !c.classList.contains('shut')).pop());
  }
  function start(id, goes) {
    play('pick');
    const k = S.data.settings?.cup,
      had = S.data.cups?.[id];
    // lost a few times and never won it yet: the others are a little kinder now. Nobody says so
    build(S, goes && k ? k : { id, seed: 1 + Math.floor(Math.random() * 2e9), kind: had?.wins ? 0 : had?.played || 0 });
    keep(S);
    path();
  }
  /** your Lil Ripper as it is now: parts may have been changed on the bench */
  function refit() {
    const r = S.of?.(on.ripper);
    if (!r) return;
    const o = { type: 'change', human: ME, ripper: r, cord: S.data.cord };
    on.settler.use(act(on.settler.cup, o));
    on.shown = act(on.shown, o);
  }
  // ---- the board
  let back = null;
  async function path() {
    const foot = el('div.cbtns'),
      b = board(app, on.shown, { me: ME, onMatch: watch, foot });
    fill(b.root);
    B = b;
    back = () => app.go('hub', { door: 'cup' });
    P.start(P.root.querySelector('button'));
    // the others play now, a little in every frame
    stop?.();
    stop = app.each(() => on.settler.step(3) && stop());
    const over = out(),
      news = results(shown(on.settler.cup, ME)).length > results(on.shown).length,
      m = nextFor(on.settler.cup, ME);
    // nothing to wait for: all of the rounds before are known and on the board
    if (m && !news && on.settler.cup.matches.every((q) => q.round >= m.round || q.winner !== null)) {
      ready(b, foot);
      return;
    }
    await wait(0.12);
    while (!on.settler.step(8)) await wait(0.016);
    if (dead) return;
    const now = shown(on.settler.cup, ME);
    on.shown = now;
    if (over === null) ready(b, foot); // whoever is in a hurry goes straight on
    await b.show(now);
    if (!dead && over !== null) await end(now, b, foot, over);
  }
  function ready(b, foot) {
    const m = nextFor(on.settler.cup, ME);
    if (m) for (const [i, s] of setup(on.settler.cup, m.id).seats.entries()) poses(app, s, i); // drawn now, while nobody is waiting
    foot.replaceChildren(
      btn('.hot.big', 'Battle', () => meet(m)),
      btn('.txt', 'Parts', () => app.go('bench', { id: on.ripper, back: ['cup', { go: true, at: app.place?.name, ...where }] })),
      btn('.txt', 'Leave', () => P.back()),
    );
    P.start(foot.firstChild);
  }
  // ---- face to face, then the battle
  const records = (s) => {
    const d = S.data;
    const wins = (S.of?.(on.ripper) || s.ripper).wins;
    if (s.human === ME) return wins ? `${wins} won` : 'New';
    const n = d.met?.[s.person];
    return n ? `Beaten ${n}` : 'First time';
  };
  async function meet(m) {
    if (!m) return;
    play('pick');
    const q = setup(on.settler.cup, m.id),
      me = q.seats[0].human === ME ? 0 : 1,
      title = `${cupOf(on.id).name} · ${ROUNDS[m.round]}`,
      V = versus(app, { seats: q.seats, title, records: q.seats.map(records), n: m.seed, arena: q.arena });
    fill(V.root);
    back = () => V.go();
    P.on = { alt: V.go };
    const go = (e) => /Enter|Space/.test(e.code) && (e.preventDefault(), V.go());
    addEventListener('keydown', go);
    const pads = app.each(() => app.pads().some((g) => g.buttons[0]?.pressed && V.root.isConnected && time > 0.4) && V.go()); // prettier-ignore
    let time = 0;
    const tick = app.each((dt) => (time += dt));
    await V.done;
    removeEventListener('keydown', go);
    pads(), tick();
    if (dead) return;
    app.go('battle', {
      seats: q.seats.map((s) => ({ ...s, name: s.name || who(s.person).name })),
      session: new Local({ seed: q.seed, specs: q.specs, rules: q.rules, arena: q.arena, me: [me], bots: { [1 - me]: q.bots[1 - me] } }), // prettier-ignore
      me,
      ...where,
      title,
      arena: q.arena,
      cup: { id: on.id, round: m.round },
      onLeave: () => app.go('cup', { go: true }), // nothing is lost: the same match is still there
      onEnd(r) {
        if (r && (r.winner === 0 || r.winner === 1) && !r.quit) {
          mine(m.id, r.winner, r.points || [0, 0]);
          keep(S);
        }
        app.go('cup', { go: true });
      },
    });
  }
  /** a match that was played by two computer players, again, from its seed */
  function watch(m) {
    const q = setup(on.settler.cup, m.id);
    if (!q.bots[0] || !q.bots[1]) return play('deny');
    play('pick');
    app.go('battle', {
      seats: q.seats.map((s) => ({ ...s, name: s.name || who(s.person).name })),
      session: new Local({ battle: new Battle(q), me: [], bots: q.bots }),
      me: -1,
      arena: q.arena,
      ...where,
      onLeave: () => app.go('cup', { go: true }),
      title: `${cupOf(on.id).name} · ${ROUNDS[m.round]}`,
      onEnd: () => app.go('cup', { go: true }),
    });
  }
  // ---- it is over for you
  async function end(cup, b, foot, at) {
    let got = on.paid;
    if (!got) {
      got = on.paid = S.cup?.(on.id, at, on.ripper) || { coins: cupOf(on.id).coins[at], achievements: [], opens: [] };
      delete S.data.settings.cup;
      S.touch?.('cup');
    }
    const id = on.id,
      bonus = got.total ?? got.coins,
      coins = bonus ? el('span.pay.slab', { html: coin() }, `+${bonus}`) : el('span.new.slab', {}, 'Win a round for a bonus'),
      opens = got.opens?.length ? el('span.new.slab', {}, `${cupOf(got.opens[0]).name} open`) : null,
      parts = got.unlocked?.length ? el('span.new.slab', {}, `New in the shop: ${got.unlocked[0].name}`) : null,
      leave = () => ((on = null), app.go('hub', { door: 'cup' }));
    back = leave;
    if (at === 3) {
      await wait(0.5);
      if (dead) return;
      const f = el('div.cbtns', {}, el('div.got', {}, coins, opens || parts), btn('.hot.big', 'Done', leave)),
        w = win(app, cup, { me: ME, foot: f });
      fill(w.root);
      B = w;
      play('coin');
      return P.start(f.querySelector('button'));
    }
    foot.replaceChildren(
      el('div.got', {}, coins),
      btn('.hot.big', 'Again', () => ((on = null), start(id))),
      btn('.txt', 'Leave', leave),
    );
    if (bonus) play('coin');
    P.start(foot.querySelector('button'));
  }
  return {
    enter(o = {}) {
      P = shell(app, 'cup', { back: () => back?.() });
      P.eye.to([0, 1.5, 3.4], [0, 0.8, 0], 40, true);
      // from a battle, or from the bench: the board again, with whatever you have changed
      if ((o.go || o.door === 'box') && on) return refit(), path();
      where = { ...(o.at && { at: o.at }), ...(o.spot && { spot: o.spot }) };
      const k = S.data.settings?.cup;
      if (o.cup) return start(o.cup, k?.id === o.cup);
      pick();
    },
    leave() {
      dead = true;
      stop?.();
      B?.dispose?.();
      P?.leave();
    },
  };
};
