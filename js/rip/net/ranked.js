// Ranked: the two leagues with their standings, looking for a battle, and what it has done to your rating.
//   app.go('ranked')     app.go('ranked', { from: 'online' })  where Back leads (or 'title'). Without it: to walking about
// Looking for somebody goes on while you walk about or battle for fun: then a small sign on top says so, and calls you (sign, below).
// Everything that is known comes from ladder.js. Nothing is decided here.
import { el, from } from '../../ui/el.js';
import { shout } from '../../ui/shout.js';
import { shell, legend } from '../ui/shell.js';
import { play, save, strengthOf, thumb } from '../ui/deps.js';
import { might } from '../ui/strength.js';
import { reel, film, who } from '../cup/people.js';
import { ground } from '../cup/versus.js';
import { checkSeat } from '../parts/catalogue.js';
import { above, field } from './above.js';
import { self, current } from './screen.js';
import * as L from './ladder.js';
/** what the leagues are called, and what they are, in a few words */
export const NAMES = {
  even: { name: 'Even Power', line: 'Every Ripper gets the same strength' },
  full: { name: 'Full Power', line: 'Your Ripper’s own strength' },
};
const btn = (cls, text, onclick, o = {}) => el('button' + cls, { type: 'button', onclick, ...o }, text),
  // why a search ended without a battle
  WHY = {
    no: '',
    late: 'You missed that one. Want to look again?',
    busy: 'All the tables are taken. Try again in a minute.',
    other: 'You’re already playing ranked in another tab.',
    server: 'Ranked just closed. Your rating is safe.',
    version: 'You’ve got different versions of the game. Load the page again.',
  },
  // why a battle does not count
  NONE = {
    far: 'You two couldn’t connect.',
    gone: 'You both dropped out.',
    stuck: 'The battle got stuck.',
    server: 'The server went away in the middle of it.',
    differs: 'Your two games didn’t agree on what happened.',
    disk: 'The server couldn’t save the result.',
  };
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'),
  won = (p) => (p.w + p.l ? `${p.w} won, ${p.l} lost` : 'No battles yet');
/** a span of time as somebody would say it */
export function span(ms) {
  const m = Math.floor(ms / 60000),
    h = Math.floor(m / 60),
    d = Math.floor(h / 24),
    s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (d > 1) return s(d, 'day');
  if (d) return h % 24 ? `1 day, ${s(h % 24, 'hour')}` : '1 day';
  if (h) return s(h, 'hour');
  return m > 0 ? s(m, 'minute') : 'less than a minute';
}
const clockOf = (t) => {
  const s = Math.max(0, Math.floor((performance.now() - t) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
// ---------- on every screen ----------
let app = null,
  page = null; // the page, while it is there
/** once, the first time somebody opens the page */
function begin(a) {
  if (app) return;
  app = a;
  L.onLadder((q) => {
    if (q.state === 'found' && was !== 'found') play('open');
    if (q.state === 'play') battle(q);
    if (q.state === 'over') ended(q);
    was = q.state;
    title(q);
    page?.draw();
    sign();
  });
  setInterval(sign, 250);
  addEventListener('keydown', keys, true);
}
let was = '',
  name = '';
/** the tab says it too: whoever waits is often somewhere else */
function title(q) {
  name ||= document.title;
  document.title = q.state === 'found' ? `Found one! · ${name}` : name;
}
const accept = () => {
  // a battle in a room does not go on without us
  const room = current();
  if (room?.game?.seat >= 0) room.quit();
  play('pick');
  app.go('ranked', { yes: true });
};
const keys = (e) => {
  if (page || e.repeat || L.now().state !== 'found' || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.code !== 'KeyY' && e.code !== 'KeyN') return;
  e.preventDefault();
  e.stopImmediatePropagation();
  e.code === 'KeyY' ? accept() : (play('back'), L.answer(false));
};
let node = null,
  shows = '',
  pads = [];
/** while somebody does something else: that we are still looking, and that somebody was found */
function sign() {
  const q = L.now(),
    call = q.state === 'found',
    // in a battle nothing lies over it, unless it matters
    on = !page && (call || (q.state === 'seek' && app.name !== 'battle')) && !document.querySelector('#load:not(.gone)');
  if (!on) {
    node?.remove();
    node = null;
    shows = '';
    return;
  }
  const is = call ? 'found' + q.foe.id : 'seek';
  if (is !== shows) {
    node?.remove();
    shows = is;
    node = call
      ? el('div.rsign.call', { role: 'alertdialog', 'aria-label': 'Found a battle' },
          el('p', {}, el('b', {}, 'Found one!'), el('span', {}, `${q.foe.name}, ${q.foe.r}`)),
          btn('.hot', [el('span', {}, 'Battle '), el('i')], accept), btn('.txt', 'Not now', () => (play('back'), L.answer(false))),
          legend([['Y', 'View', 'Battle'], ['N', '', 'Not now']])) // prettier-ignore
      : el('button.rsign.bare', { type: 'button', onclick: () => (play('pick'), app.go('ranked')), 'aria-label': 'Looking for a ranked battle' }, el('i.rspin'), el('b'));
    document.body.append(node);
  }
  if (!call) return void (node.querySelector('b').textContent = `Looking ${clockOf(q.since)}`);
  node.querySelector('i').textContent = Math.max(0, Math.ceil((q.until - performance.now()) / 1000));
  // the small button on the left of a controller: nothing else uses it
  const now = app.pads().map((g) => !!g.buttons[8]?.pressed);
  if (now.some((p, i) => p && !pads[i])) accept();
  pads = now;
}
async function battle({ duel: D, league }) {
  const back = () => app.go('ranked');
  await app.go('battle', {
    session: D.session,
    seats: D.seats,
    me: D.me,
    arena: D.arena,
    watchers: [],
    title: NAMES[league].name,
    next: 'Go on',
    forfeit: 'Then you lose this one.',
    onEnd: back,
    onLeave: () => (D.quit(), back()),
  });
  if (app.name !== 'battle' || L.now().duel !== D) return;
  if (D.over && !D.session.over) return void back();
  above(app, D, D.silent / 1000);
}
/** the server has spoken. After a whole battle its card stays until it is put away */
function ended({ duel }) {
  if (app.name === 'battle' && !duel.session.over && app.screen?.now?.session !== null) app.go('ranked');
}
// ---------- the page ----------
export default (a) => {
  let P,
    dead = false,
    leads = '',
    data = null, // what the server said last
    old = false, // it is off, and that is from before
    asked = false,
    league = 'even',
    week = 'now',
    sig = '',
    timer = 0,
    stopTime = null,
    sheet = null,
    marks = null;
  const S = () => save(a),
    me = () => checkSeat(self(a)) || self(a);
  async function load() {
    clearTimeout(timer);
    const o = await L.standings();
    if (dead) return;
    asked = true;
    old = !o;
    data = o || L.lastSeen();
    draw();
    timer = setTimeout(load, 15000);
  }
  const yours = (l) => data?.leagues[l].you || { r: data?.start || 1000, w: 0, l: 0 };
  const portrait = (person, i, cls = 'nman') => film(reel(a.R, who(person), { n: 1, w: 560, h: 634, mid: 0.72, tall: 0.62, turn: i ? -0.42 : 0.42, start: 0.8 }), cls); // prettier-ignore
  const top = (ripper, n, cls) => Object.assign(thumb(a.R, ripper, n), { className: cls });
  const pick = (l) => {
    if (league === l) return;
    league = l;
    S().data.settings.league = l;
    S().touch?.();
    play('tick');
    draw();
  };
  const look = () => {
    play('pick');
    L.seek(league, me());
  };
  // ---- both leagues, side by side
  const door = (l) => {
    const y = yours(l),
      { name: n, line } = NAMES[l];
    return btn('.rleague.' + l, [
        el('span', {}, el('b', {}, n), el('small', {}, line)),
        el('span.rnum', {}, el('b', {}, y.r), el('small', {}, y.place ? `${nth(y.place)} of ${data.leagues[l].count}` : 'Not placed yet')),
      ], () => pick(l), { role: 'tab', 'aria-selected': String(l === league), data: { k: l } }); // prettier-ignore
  };
  // ---- the standings
  function table() {
    const o = week === 'now' ? data : data?.last,
      b = o?.leagues[league],
      row = (r) => {
        // everything comes from other people's browsers: checked again before it is shown
        const s = checkSeat(r);
        if (!s) return null;
        const mine = b.you?.id === r.id;
        return el('li' + (mine ? '.me' : '') + (r.place < 4 ? '.p' + r.place : ''), {}, el('i', {}, r.place), top(s.ripper, 96, 'rtop'), el('span', {}, el('b', {}, s.name), el('small', {}, who(s.person).name === s.name ? s.ripper.name : `${who(s.person).name}, ${s.ripper.name}`)), el('u', {}, `${r.w}–${r.l}`), el('strong', {}, r.r)); // prettier-ignore
      };
    const day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      dates = (x, y) => (day(x) === day(y) ? day(x) : `${day(x)}–${new Date(x).getMonth() === new Date(y).getMonth() ? new Date(y).getDate() : day(y)}`);
    const said = !data
      ? asked ? 'The standings show up here once ranked is open.' : 'One moment…'
      : !b?.count
        ? week === 'now' ? 'Nobody’s played this season yet. Go first!' : 'There’s no last season yet.'
        : ''; // prettier-ignore
    const list = el('ol.rboard', { tabIndex: 0, 'aria-label': 'Standings', data: { k: 'list' } }, (b?.rows || []).map(row)),
      out = b?.you && b.you.place > b.rows.length;
    return [
      el('div.rweeks', { role: 'group', 'aria-label': 'Which season' },
        [['now', 'This season'], ['last', 'Last season']].map(([id, t]) => btn('.nchip', t, () => (play('tick'), (week = id), draw()), { 'aria-pressed': String(week === id), data: { k: 'w' + id } })),
        week === 'last' && b?.count ? el('span', {}, dates(o.start, o.end - 1)) : ''),
      said ? el('p.rnone', {}, said) : list,
      out ? el('ol.rboard.rown', {}, row(b.you)) : '',
    ]; // prettier-ignore
  }
  // ---- what there is to do
  function side(q) {
    const y = yours(league),
      even = league === 'even',
      strength = el('div.rpower', {}, might(strengthOf(even ? null : me().ripper, { fair: even }), even ? 'even' : 'mine'), el('span', {}, even ? 'Everybody’s strength here' : 'Your strength')),
      l = []; // prettier-ignore
    if (q.state === 'seek' || q.state === 'found') {
      const n = q.others || 0;
      l.push(
        el('p.rlook', { role: 'status' }, el('i.rspin'), el('b', {}, 'Looking'), el('b.rclock', {}, clockOf(q.since || performance.now()))),
        el('p.rsay', {}, q.older ? 'Somebody’s looking too, but with another version of the game. Loading the page again might fix that.' : n ? `${n} more looking. Finding somebody close to your rating…` : 'Nobody else is looking right now. Go walk around, we’ll call you when somebody shows up.'), // prettier-ignore
        btn('.hot', 'Walk around', () => (play('pick'), away(true)), { data: { k: 'walk' } }),
        btn('.txt', 'Stop looking', () => (play('back'), L.stop()), { data: { k: 'stop' } }),
      );
    } else if (q.state === 'play') l.push(el('p.rlook', { role: 'status' }, el('i.rspin'), el('b', {}, 'Checking the result…')));
    else {
      l.push(strength, el('p.rrec', {}, won(y)), btn('.hot.big', 'Find a battle', look, { disabled: old || !asked, data: { k: 'go' } }));
      const why = old ? 'Ranked is closed right now. It opens again when the server is back on. Your rating is safe.' : WHY[q.why];
      if (why) l.push(el('p.rsay', { role: 'status' }, why));
      else if (asked && data?.leagues[league].seeking) l.push(el('p.rsay.good', {}, 'Somebody’s looking right now!'));
    }
    return l;
  }
  function draw() {
    if (dead || !P) return;
    const q = L.now();
    if (q.state === 'over') return result(q);
    found(q);
    const now = JSON.stringify([data?.leagues, data?.last?.n, data?.season.n, old, asked, league, week, q.state, q.others, q.older, q.why, q.league, self(a).name]);
    if (now === sig) return;
    sig = now;
    const seat = me(),
      k = document.activeElement?.dataset?.k,
      scroll = P.root.querySelector('.rboard')?.scrollTop || 0,
      box = el('div.nbox', {},
        el('div.nyou', {}, portrait(seat.person, 0), top(seat.ripper, 512, 'ntop')),
        el('i.nsheet'),
        el('p.nlab.rname', {}, el('b.slab', {}, seat.ripper.name), el('span.slab', {}, seat.name)),
        el('div.rdoor', {},
          el('div.nhead', {}, el('h2', {}, 'Ranked'), el('p.rtime', {}, data && [el('small', {}, old ? 'Standings from' : 'New season in'), el('b.rleft')]), btn('.txt', 'Back', () => P.back(), { data: { k: 'back' } })),
          el('div.rleagues', { role: 'tablist', 'aria-label': 'League' }, L.LEAGUES.map(door)),
          el('div.rmain', {}, el('div.rstand', {}, table()), el('div.rside', {}, side(q)))),
      ); // prettier-ignore
    P.root.replaceChildren(el('section.nroom.at-door.at-ranked', {}, field(ground(who(seat.person)), ''), box));
    const list = P.root.querySelector('.rboard');
    if (list) list.scrollTop = scroll;
    time();
    if (sheet) return;
    const to = P.root.querySelector(`[data-k="${k}"]:not(:disabled)`) || P.root.querySelector('[data-k=go]:not(:disabled),[data-k=walk]') || P.root.querySelector(`[data-k=${league}]`);
    // before the server has answered there is nothing to press yet, and what has the focus then keeps it
    if (asked || k) P.start(to);
  }
  /** once in a while: all that only counts down or up */
  function time() {
    const q = L.now(),
      put = (s, t) => {
        const e = a.ui.querySelector(s);
        if (e && e.textContent !== t) e.textContent = t;
      };
    if (data) put('.rleft', old ? new Date(data.at || Date.now()).toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' }) : span(Math.max(0, data.ends - performance.now())));
    if (q.since) put('.rclock', clockOf(q.since));
    if (q.state === 'found') put('.rcount', String(Math.max(0, Math.ceil((q.until - performance.now()) / 1000))));
    if (data && !old && performance.now() > data.ends + 500 && !time.late) (time.late = true), load().finally(() => (time.late = false));
  }
  // ---- somebody was found
  function found(q) {
    if (q.state !== 'found') {
      if (sheet) (sheet = null), P.close();
      return;
    }
    const is = q.foe.id + q.yes;
    if (sheet === is) return;
    if (sheet) P.close();
    sheet = is;
    const foe = checkSeat(q.foe) || me(),
      yes = btn('.hot.big', ['Battle ', el('i.rcount')], () => (play('pick'), L.answer(true)), { data: { k: 'yes' } }),
      no = () => (play('back'), L.answer(false)),
      box = el('div.rfound', { role: 'dialog', 'aria-label': 'Found a battle', style: { '--c': ground(who(foe.person)) } },
        el('div.rfoe', {}, portrait(foe.person, 1, 'rman'), top(foe.ripper, 320, 'rrip')),
        el('div.rabout', {},
          el('h3', {}, 'Found one!'),
          el('b.rwho', {}, foe.name),
          el('p', {}, `${foe.ripper.name}, rating ${q.foe.r}`),
          el('p', {}, won(q.foe)),
          el('div.rgo', {}, q.yes ? el('p.rlook', { role: 'status' }, el('i.rspin'), el('b', {}, `Waiting for ${foe.name}… `), el('b.rcount')) : [yes, btn('.txt', 'Not now', no)]))); // prettier-ignore
    P.open(el('div.nveil.rveil', {}, box), { focus: q.yes ? undefined : yes, back: q.yes ? () => {} : no });
    time();
  }
  // ---- what has become of it
  function result({ result: r, foe, league: l, duel }) {
    if (sig === 'result') return;
    sig = 'result';
    if (sheet) (sheet = null), P.close();
    const seat = me(),
      other = duel.seats[1 - duel.me],
      counts = r.how !== 'none',
      n = el('b.rnow', {}, counts ? r.was : ''),
      word = !counts ? 'No result' : r.win ? 'Won' : 'Lost',
      line = !counts
        ? `${NONE[r.why] || 'Something went wrong.'} Nobody’s rating changed.`
        : r.how === 'left'
          ? r.win ? `${other.name} left, so you win.` : 'You were gone, so this one’s a loss.'
          : `${NAMES[l].name}, against ${other.name}`,
      moved = !r.from ? `You’re ${nth(r.to)} now` : r.to < r.from ? `Up from ${nth(r.from)} to ${nth(r.to)}` : r.to > r.from ? `Down from ${nth(r.from)} to ${nth(r.to)}` : `Still ${nth(r.to)}`,
      next = (f) => () => (play('pick'), L.done(), (sig = ''), f?.()); // prettier-ignore
    league = l;
    week = 'now';
    P.root.replaceChildren(
      el('section.nroom.at-door.at-ranked.at-result' + (counts && !r.win ? '.lost' : ''), {}, field(ground(who(seat.person)), ''),
        el('div.nbox', {},
          el('div.nyou', {}, portrait(seat.person, 0), top(seat.ripper, 512, 'ntop')),
          el('i.nsheet'),
          el('div.rdoor', {},
            el('div.rword', { html: shout(word, counts && r.win ? 'good' : 'bad') }),
            el('p.rline', {}, line),
            counts && el('div.rmove', {}, el('span.rnum', {}, n, el('small', {}, 'Your rating')), el('b.rdiff' + (r.d < 0 ? '.down' : ''), {}, (r.d < 0 ? '−' : '+') + Math.abs(r.d)), el('p', {}, moved)),
            el('div.rgo', {}, btn('.hot.big', 'Find another', next(look), { data: { k: 'again' } }), btn('.txt', 'Standings', next(load), { data: { k: 'table' } }), btn('.txt', 'Back', () => P.back(), { data: { k: 'back' } }))))), // prettier-ignore
    );
    P.start(P.root.querySelector('[data-k=again]'));
    if (!counts) return;
    play(r.win ? 'coin' : 'back');
    const t0 = performance.now() + 450;
    marks = () => {
      const k = Math.min(1, Math.max(0, (performance.now() - t0) / 900));
      n.textContent = Math.round(r.was + (r.now - r.was) * (1 - (1 - k) ** 3));
      if (k >= 1) marks = null;
    };
  }
  const away = (walk) => a.go(!walk && (leads === 'title' || leads === 'online') ? leads : 'hub', { door: 'ranked' });
  return {
    enter(o = {}) {
      begin(a);
      if (!S().data.rippers.length) return a.go('start', { next: 'ranked' });
      P = shell(a, 'ranked', { back: () => (L.done(), away()) });
      P.eye.to([0, 1.5, 3.4], [0, 0.8, 0], 40, true);
      P.on = { page: (step) => (L.now().state !== 'over' && pick(L.LEAGUES[(L.LEAGUES.indexOf(league) + step + 2) % 2]), true) };
      if (o.from) leads = o.from;
      const last = S().data.settings.league;
      if (L.LEAGUES.includes(last)) league = last;
      if (L.now().league) ({ league } = L.now());
      data = L.lastSeen();
      if (data) (old = true), (asked = false);
      page = { draw };
      let t = 0;
      stopTime = a.each((dt) => {
        marks?.();
        if ((t += dt) < 0.2) return;
        t = 0;
        time();
      });
      if (o.yes) L.answer(true);
      draw();
      sign();
      load();
    },
    leave() {
      dead = true;
      page = null;
      clearTimeout(timer);
      stopTime?.();
      P?.leave();
    },
  };
};
