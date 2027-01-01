// Ranked: your league, the Riplords, looking for a battle, what it has done to your points, what the end of a season brings, and what you have done
// so far (the tabs: League, Riplords, Rewards, Profile. Even or Full Power above them, `league` in here, counts for all four). Whoever is a Riplord or in a
// list of battles can be opened: then the page is theirs, without tabs, and Back leads to where you were.
//   home(app)            the game has just begun: has a season ended while we were away? Then a sign says so
//   app.go('ranked')     app.go('ranked', { from: 'online' })  where Back leads (or 'title'). Without it: to walking about
// Looking for somebody goes on while you walk about or battle for fun: then a small sign on top says so, and calls you (sign, below).
// Everything that is known comes from ladder.js. Nothing is decided here.
import { el, from } from '../../ui/el.js';
import { shout } from '../../ui/shout.js';
import { shell, legend } from '../ui/shell.js';
import { padPressed } from '../ui/pad.js';
import { play, save, strengthOf, thumb } from '../ui/deps.js';
import { might } from '../ui/strength.js';
import { reel, film, who } from '../cup/people.js';
import { ground } from '../cup/versus.js';
import { checkSeat, part } from '../parts/catalogue.js';
import { itemPic } from '../ui/looks.js';
import { FIGHTS, PRIZES, TIERS } from '../words.js';
import { above, field } from './above.js';
import { self, current } from './screen.js';
import { leagueOf, shell as shellOf } from './leagues.js';
import * as L from './ladder.js';
/** the two ways to play, in a few words. Each has its own points */
export const NAMES = {
  even: { name: 'Even Power', line: 'Every Ripper gets the same strength' },
  full: { name: 'Full Power', line: 'Your Ripper’s own strength' },
};
const btn = (cls, text, onclick, o = {}) => el('button' + cls, { type: 'button', onclick, ...o }, text),
  isDesktop = () => !!globalThis.window?.desktop?.isDesktop,
  isSteam = () => !!globalThis.window?.desktop?.isSteam,
  isSteamId64 = (id) => typeof id === 'string' && /^\d{17,20}$/.test(id.trim()),
  // why a search ended without a battle
  WHY = {
    no: '',
    late: 'You missed that one. Want to look again?',
    busy: 'All the tables are taken. Try again in a minute.',
    other: 'You’re already playing ranked in another tab.',
    server: 'Ranked just closed. Your points are safe.',
    version: 'You’ve got different versions of the game. Load the page again.',
  },
  // why a battle does not count
  NONE = {
    far: 'You two couldn’t connect.',
    gone: 'You both dropped out.',
    stuck: 'The battle got stuck.',
    server: 'The server went away in the middle of it.',
    differs: 'Your two games didn’t agree on what happened.',
    unchecked: 'The server couldn’t check who won.',
    disk: 'The server couldn’t save the result.',
  };
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'),
  won = (p) => (p.w + p.l ? `${p.w} won, ${p.l} lost` : 'No battles yet');
const day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  dates = (x, y) => (day(x) === day(y) ? day(x) : `${day(x)}–${new Date(x).getMonth() === new Date(y).getMonth() ? new Date(y).getDate() : day(y)}`),
  and = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || ''),
  points = (n) => `${n} point${n === 1 ? '' : 's'}`,
  many = (n) => ['no', 'one', 'two', 'three', 'four', 'five'][n] || n,
  /** 'topper.goldcup' -> the look itself. The server may know some that this page does not */
  look_ = (q) => part(...String(q).split('.'));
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
  page = null, // the page, while it is there
  signTimer = 0;
function syncSignTimer() {
  const q = L.now(),
    need = q.state === 'seek' || q.state === 'found' || !!(late && performance.now() < late.until);
  if (need && !signTimer) signTimer = setInterval(sign, 250);
  else if (!need && signTimer) {
    clearInterval(signTimer);
    signTimer = 0;
  }
}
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
    syncSignTimer();
  });
  syncSignTimer();
  addEventListener('keydown', keys, true);
}
/** the game has begun. Whoever has played ranked gets what they have won in the meantime, and hears of it once */
let late = null; // until when the sign about it stays: performance.now()
export async function home(a) {
  if (!L.known()) return;
  const p = await L.profile();
  if (!p) return;
  L.claim(save(a), p);
  const { all, looks } = L.news(save(a), p);
  if (!all.length) return;
  begin(a);
  late = { until: performance.now() + 20000, n: all[0].n, won: looks.length > 0 };
  sign();
  syncSignTimer();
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
  syncSignTimer();
  const q = L.now(),
    call = q.state === 'found',
    // in a battle nothing lies over it, unless it matters
    calm = !page && app.name !== 'battle',
    over = calm && q.state === 'idle' && late && performance.now() < late.until && ['title', 'hub', 'online'].includes(app.name),
    on = ((!page && call) || (calm && q.state === 'seek') || over) && !document.querySelector('#load:not(.gone)');
  if (!on) {
    node?.remove();
    node = null;
    shows = '';
    return;
  }
  const is = call ? 'found' + q.foe.id : over ? 'over' : 'seek';
  if (is !== shows) {
    node?.remove();
    shows = is;
    node = call
      ? el('div.rsign.call', { role: 'alertdialog', 'aria-label': 'Found a battle' },
          el('p', {}, el('b', {}, 'Found one!'), el('span', {}, `${q.foe.name}, ${leagueOf(q.foe.p).name}`)),
          btn('.hot', [el('span', {}, 'Battle '), el('i')], accept), btn('.txt', 'Not now', () => (play('back'), L.answer(false))),
          legend([['Y', 'View', 'Battle'], ['N', '', 'Not now']])) // prettier-ignore
      : el('button.rsign.bare', { type: 'button', onclick: () => (play('pick'), app.go('ranked')), 'aria-label': over ? 'A ranked season is over' : 'Looking for a ranked battle' }, el('i.rspin'),
          el('b', {}, over ? `Season ${late.n} is over. ${late.won ? 'You won something!' : 'See how you did'}` : ''));
    document.body.append(node);
  }
  if (over) return;
  if (!call) return void (node.querySelector('b').textContent = `Looking ${clockOf(q.since)}`);
  node.querySelector('i').textContent = Math.max(0, Math.ceil((q.until - performance.now()) / 1000));
  // the small button on the left of a controller: nothing else uses it
  const now = app.pads().map((g) => padPressed(g, 8));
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
    forfeit: 'Leave now and you lose this one.',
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
    tab = 'table', // table lords prizes me
    week = 'now', // among the Riplords: now last
    mine = null, // our own profile
    guests = [], // whose profile is open: { id, seat, p: null until it is there, no: it does not come, was: where we were }. The last one is shown
    jump = null, // where to go on after the next picture: { k, scroll }
    again = true, // it has to be asked for
    card = null, // a season has ended, and is just being told
    sig = '',
    timer = 0,
    stopTime = null,
    sheet = null,
    marks = null;
  const S = () => save(a),
    me = () => checkSeat(self(a)) || self(a);
  async function load() {
    clearTimeout(timer);
    L.syncAccount(S()).catch(() => null);
    const o = await L.standings();
    if (dead) return;
    asked = true;
    old = !o;
    data = o || L.lastSeen();
    if (!o) mine ||= L.lastProfile();
    else if (again || !mine || mine.season.n !== o.season.n) {
      const p = await L.profile();
      if (dead) return;
      if (p) (again = false), (mine = p), L.claim(S(), p);
      else mine ||= L.lastProfile();
    }
    draw();
    timer = setTimeout(load, 15000);
  }
  // ---- somebody else
  async function visit(id, seat, k) {
    play('pick');
    // whoever finds themself in the standings
    if (!guests.length && id === data?.id) return (tab = 'me'), draw();
    const g = { id, seat, p: null, no: false, was: { k, scroll: P.root.querySelector('.rboard')?.scrollTop || 0 } };
    guests.push(g);
    jump = { k: league, scroll: 0 };
    draw();
    g.p = await L.profileOf(id);
    g.no = !g.p;
    if (!dead && guests.at(-1) === g) draw();
  }
  /** one step back. false: we were not with anybody */
  function home_() {
    const g = guests.pop();
    if (!g) return false;
    jump = g.was;
    draw();
    return true;
  }
  /** the whole row can be pressed */
  const open_ = (id, seat, k) => (typeof id === 'string' && id ? btn('.ropen.bare', '', () => visit(id, seat, k), { 'aria-label': `${seat.name}, profile`, data: { k } }) : '');
  const yours = (l) => data?.leagues[l].you || { p: 0, w: 0, l: 0, place: 0 };
  const sign_ = (i, px, cls) => Object.assign(shellOf(a.R, i, px), { className: cls, title: TIERS[i] });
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
  const look = async () => {
    play('pick');
    if (league === 'full' && S()?.data?.settings?.receipts?.length) {
      await L.syncAccount(S()).catch(() => null);
      if (dead) return;
    }
    L.seek(league, me());
  };
  // ---- both leagues, side by side
  const door = (l) => {
    const g = guests.at(-1),
      y = g ? g.p?.leagues[l].now : yours(l),
      is = y && leagueOf(y.p),
      { name: n, line } = NAMES[l];
    return btn('.rleague.' + l, [
        el('span', {}, el('b', {}, n), el('small', {}, line)),
        el('span.rin', {}, is && sign_(is.i, 192, 'rshell'), is && el('b', {}, is.name)),
      ], () => pick(l), { role: 'tab', 'aria-selected': String(l === league), data: { k: l } }); // prettier-ignore
  };
  // ---- your league, and all of them
  const about = (y, is) => (is.need ? `${points(is.at)}. ${is.need} more to ${is.next}.` : y.place ? `${nth(y.place)} of all Riplords, ${points(is.at)}` : points(is.at));
  const bar = (is) => el('span.rbar', { 'aria-hidden': 'true' }, el('i', { style: { '--at': is.need ? is.at / 100 : 1 } }));
  function table() {
    if (tab === 'lords') return lords();
    if (tab === 'prizes') return prizes();
    if (tab === 'me') return profile();
    if (!data && !asked) return el('p.rnone', {}, 'One moment…');
    const y = yours(league),
      is = leagueOf(y.p);
    return [
      el('div.ryours', {}, sign_(is.i, 512, 'rshell'),
        el('div', {}, el('small', {}, y.w + y.l ? 'You’re in' : 'You start in'), el('b', {}, is.name), bar(is), el('p', {}, y.w + y.l || is.at ? about(y, is) : 'Win battles, fill the bar and climb.'))),
      el('ol.rpath', { 'aria-label': 'All leagues' }, TIERS.map((n, i) => el('li' + (i === is.i ? '.on' : i > is.i ? '.far' : ''), i === is.i ? { 'aria-current': 'true' } : {}, sign_(i, 192, 'rshell'), el('b', {}, n)))),
    ]; // prettier-ignore
  }
  // ---- the Riplords: the only ones with a number
  function lords() {
    const o = week === 'now' ? data : data?.last,
      b = o?.leagues[league],
      row = (r) => {
        // everything comes from other people's browsers: checked again before it is shown
        const s = checkSeat(r);
        if (!s) return null;
        const mine = b.you?.id === r.id;
        return el('li' + (mine ? '.me' : '') + (r.place < 4 ? '.p' + r.place : ''), {}, el('i', {}, r.place), top(s.ripper, 96, 'rtop'), el('span', {}, el('b', {}, s.name), el('small', {}, who(s.person).name === s.name ? s.ripper.name : `${who(s.person).name}, ${s.ripper.name}`)), el('u', {}, `${r.w}–${r.l}`), el('strong', {}, leagueOf(r.p).at), open_(r.id, s, 'r' + r.id)); // prettier-ignore
      };
    const said = !data
      ? asked ? 'The Riplords show up here once ranked is open.' : 'One moment…'
      : !b?.count
        ? week === 'now' ? 'Nobody’s a Riplord yet this season. Climb past Diamond and you’re the first.' : 'There were no Riplords last season.'
        : ''; // prettier-ignore
    const list = el('ol.rboard', { 'aria-label': 'Riplords' }, (b?.rows || []).map(row)),
      out = b?.you?.place > b?.rows.length;
    return [
      el('div.rweeks', { role: 'group', 'aria-label': 'Which season' },
        [['now', 'This season'], ['last', 'Last season']].map(([id, t]) => btn('.nchip', t, () => (play('tick'), (week = id), draw()), { 'aria-pressed': String(week === id), data: { k: 'w' + id } })),
        week === 'last' && b?.count ? el('span', {}, dates(o.start, o.end - 1)) : ''),
      said ? el('p.rnone', {}, said) : list,
      out ? el('ol.rboard.rown', {}, row(b.you)) : '',
    ]; // prettier-ignore
  }
  const TABS = [['table', 'League'], ['lords', 'Riplords'], ['prizes', 'Rewards'], ['me', 'Profile']], // prettier-ignore
    show = (id) => {
      if (tab === id) return;
      tab = id;
      play('tick');
      draw();
    };
  const tabs = () => el('div.rtabs', { role: 'tablist', 'aria-label': 'What to see' }, TABS.map(([id, t]) => btn('.nchip', t, () => show(id), { role: 'tab', 'aria-selected': String(tab === id), 'aria-pressed': String(tab === id), data: { k: 't' + id } }))); // prettier-ignore
  // ---- what the end of a season brings in this league
  const picOf = (p, px) => itemPic(a.R, p.slot, p.id, { px, paint: me().ripper.paint });
  function prizes() {
    const y = data?.leagues[league].you,
      n = y ? y.w + y.l : 0,
      more = FIGHTS - n,
      due = y ? PRIZES[league].filter(([least]) => leagueOf(y.best).i >= least).map(([, slot, id]) => part(slot, id).name) : [],
      line = old || !y
        ? `Battle ${many(FIGHTS)} times in a season and you’re in.`
        : more > 0
          ? `${more === 1 ? 'One more battle' : many(more)[0].toUpperCase() + many(more).slice(1) + ' more battles'} this season and you’re in.`
          : `You’ve made it to ${leagueOf(y.best).name} this season. That gets you ${and(due)}.`; // prettier-ignore
    return [
      el('ul.rprizes', {}, PRIZES[league].map(([least, slot, id]) => {
        const p = part(slot, id);
        return el('li', {},
          el('b.rfor', {}, least ? 'Reach ' + TIERS[least] : FIGHTS + ' battles'),
          picOf(p, 256),
          el('b', {}, p.name),
          S().owned(slot, id) ? el('span.rhave', {}, 'Yours') : el('small', {}, slot[0].toUpperCase() + slot.slice(1)));
      })),
      el('p.rsay', {}, line, el('br'), 'You get it when the season ends, even if you’re away. It’s only for looks.'),
    ]; // prettier-ignore
  }
  // ---- what we have done in this league so far
  const RES = (q) => (q.how === 'none' ? ['.none', '–'] : q.win ? ['.won', 'Won'] : ['.lost', 'Lost']);
  function profile() {
    const g = guests.at(-1),
      p = (g ? g.p : mine)?.leagues[league];
    if (!p && g) return el('p.rnone', {}, g.no ? 'Can’t open this one right now. Try again in a bit.' : 'One moment…');
    if (!p) return el('p.rnone', {}, asked ? 'Your battles show up here once ranked is open.' : 'One moment…');
    const best = p.past.reduce((b, q) => (!b || q.best > b.best ? q : b), null),
      is = leagueOf(p.now.p),
      stat = (what, v, more) => el('li', {}, el('small', {}, what), el('b', {}, v), el('small', {}, more || '')),
      left = (q) => (g ? (q.win ? q.foe.name : g.seat.name) : q.win ? 'They' : 'You') + ' left',
      fight = (q) => {
        const s = checkSeat(q.foe), // from other people's browsers, as everything here
          [cls, word] = RES(q),
          d = q.now - q.was,
          when = new Date(q.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
        return el('li', {}, el('i.rres' + cls, {}, word), s ? top(s.ripper, 96, 'rtop') : el('span'),
          el('span', {}, el('b', {}, q.foe.name), el('small', {}, q.how === 'none' ? 'Didn’t count, ' + day(q.at) : q.how === 'left' ? `${left(q)}, ${day(q.at)}` : q.how === 'lied' && q.win ? `They cheated, ${day(q.at)}` : when)),
          el('strong', {}, q.how === 'none' ? '' : (d < 0 ? '−' : '+') + Math.abs(d)), s ? open_(q.foe.id, s, 'f' + q.at) : '');
      },
      season = (q) => el('li', {}, sign_(leagueOf(q.p).i, 192, 'rshell'), el('span', {}, el('b', {}, leagueOf(q.p).name + (q.place ? ', ' + nth(q.place) : '')), el('small', {}, `Season ${q.n}, ${dates(q.start, q.end - 1)}`)),
        el('span.rgot', {}, q.prizes.map(look_).filter(Boolean).map((x) => Object.assign(picOf(x, 64), { title: x.name })))),
      list = (cls, name, l, f, none) => el('div', {}, el('h3', {}, name), l.length ? el('ol.rboard' + cls, { 'aria-label': name, ...(cls === '.rpast' && { tabIndex: 0, data: { k: 'rpast' } }) }, l.map(f)) : el('p.rnone', {}, none)); // prettier-ignore
    return [
      el('ul.rstats', {},
        stat('Right now', is.name, p.now.place ? `${nth(p.now.place)}, ${points(is.at)}` : points(is.at)),
        stat('Best season', best ? leagueOf(best.best).name : '–', best ? 'Season ' + best.n : 'None yet'),
        stat('Highest ever', leagueOf(p.top).name, points(leagueOf(p.top).at)),
        stat('Won and lost', `${p.w}–${p.l}`, p.w + p.l ? Math.round((100 * p.w) / (p.w + p.l)) + '% won' : '')),
      el('div.rme', {},
        list('.rfights', 'Battles', p.battles, fight, 'No battles yet.'),
        list('.rpast', 'Past seasons', p.past, season, g ? 'No season yet.' : 'Your first one shows up when this season ends.')),
    ]; // prettier-ignore
  }
  // ---- a season is over: where one came in, and what that has brought. Told once
  function ending() {
    if (card || sheet || !mine || L.now().state !== 'idle') return;
    const { all, looks } = L.news(S(), mine);
    if (!all.length) return;
    late = null;
    syncSignTimer();
    const got = looks.map(look_).filter(Boolean),
      newest = all.filter((q) => q.n === all[0].n),
      [first] = newest,
      close = () => (L.tell(S(), all), (card = null), P.close()),
      on = got.find((p) => p.slot === 'topper') || got[0],
      wear = on && btn('.hot.big', 'Equip', () => (play('pick'), close(), a.go('bench', { slot: on.slot, back: ['ranked', { from: leads }] })), { data: { k: 'wear' } }),
      ok = btn(on ? '.txt' : '.hot.big', on ? 'Later' : 'Go on', () => (play('back'), close()));
    card = el('div.rfound.rseason', { role: 'dialog', 'aria-label': `Season ${first.n} is over`, style: { '--c': 'var(--butter)' } },
      el('div.rfoe', {}, got.length ? got.slice(0, 6).map((p) => picOf(p, 320)) : sign_(leagueOf(Math.max(...newest.map((q) => q.best))).i, 512, 'rshell')),
      el('div.rabout', {},
        el('h3', {}, `Season ${first.n} is over!`),
        newest.map((q) => el('p.rplace', {}, el('b', {}, leagueOf(q.p).name), ` in ${NAMES[q.league].name}${q.place ? `, ${nth(q.place)} of all` : ''}`)),
        el('p', {}, got.length ? `You won ${and(got.map((p) => p.name))}.` : newest.some((q) => q.prizes.length) ? 'You’ve got all the prizes for that already.' : `Battle ${many(FIGHTS)} times in a season and you win something.`),
        newest.some((q) => leagueOf(q.p).i) && el('p', {}, 'You start the new season one league lower.'),
        el('div.rgo', {}, wear, ok))); // prettier-ignore
    play(got.length ? 'open' : 'coin');
    P.open(el('div.nveil.rveil', {}, card), { focus: wear || ok, back: () => (play('back'), close()) });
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
        el('p.rsay', {}, q.older ? (isDesktop() ? 'Somebody’s looking too, but with another version of the game. Quit to update.' : 'Somebody’s looking too, but with another version of the game. Loading the page again might fix that.') : n ? `${n} more looking. Finding somebody about as good as you…` : 'Nobody else is looking right now. Go walk around, we’ll call you when somebody shows up.'), // prettier-ignore
        btn('.hot', 'Walk around', () => (play('pick'), away(true)), { data: { k: 'walk' } }),
        btn('.txt', 'Stop looking', () => (play('back'), L.stop()), { data: { k: 'stop' } }),
      );
    } else if (q.state === 'play') l.push(el('p.rlook', { role: 'status' }, el('i.rspin'), el('b', {}, 'Checking the result…')));
    else {
      l.push(strength, el('p.rrec', {}, won(y)), btn('.hot.big', 'Find a battle', look, { disabled: old || !asked, data: { k: 'go' } }));
      const why = old
        ? 'Ranked is closed right now. It opens again when the server is back on. Your points are safe.'
        : q.why === 'version' && isDesktop()
          ? 'You’ve got different versions of the game. Quit to update.'
          : WHY[q.why];
      if (why) l.push(el('p.rsay', { role: 'status' }, why));
      else if (asked && data?.leagues[league].seeking) l.push(el('p.rsay.good', {}, 'Somebody’s looking right now!'));
      if (q.why === 'version' && isDesktop()) {
        l.push(btn('.hot', 'Quit to update', () => globalThis.window?.desktop?.quit?.(), { data: { k: 'quit' } }));
      }
    }
    return l;
  }
  function draw() {
    if (dead || !P) return;
    const q = L.now();
    if (q.state === 'over') return (guests = []), result(q);
    found(q);
    ending();
    const g = guests.at(-1),
      now = JSON.stringify([mine?.leagues, mine?.looks, data?.leagues, data?.last?.n, data?.season.n, old, asked, league, tab, week, q.state, q.others, q.older, q.why, q.league, self(a).name, guests.length, g && [g.id, g.no, g.p]]);
    if (now === sig) return;
    sig = now;
    const guestSteamId = g?.p?.steamId || g?.seat?.steamId || '';
    const steamProfileBtn =
      g && isSteam() && isSteamId64(guestSteamId)
        ? btn('.txt', 'Steam Profile', () => (play('pick'), globalThis.window?.desktop?.openProfile?.(guestSteamId)), { data: { k: 'sprofile' } })
        : '';
    const seat = g?.seat || me(),
      { k, scroll } = jump || { k: document.activeElement?.dataset?.k, scroll: P.root.querySelector('.rboard')?.scrollTop || 0 },
      wide = !!g || tab === 'prizes' || tab === 'me',
      box = el('div.nbox', {},
        el('div.nyou', {}, portrait(seat.person, 0), top(seat.ripper, 512, 'ntop')),
        el('i.nsheet'),
        el('p.nlab.rname', {}, el('b.slab', {}, seat.ripper.name), el('span.slab', {}, seat.name)),
        el('div.rdoor', {},
          el('div.nhead', {}, el('h2', {}, g ? seat.name : 'Ranked'), steamProfileBtn, el('p.rtime', {}, data && [el('small', {}, old ? 'This is from' : 'New season in'), el('b.rleft')])),
          el('div.rleagues', { role: 'tablist', 'aria-label': 'Even or Full Power' }, L.LEAGUES.map(door)),
          g ? '' : tabs(),
          el('div.rmain' + (wide ? '.wide' : ''), {}, el('div.rstand', {}, g ? profile() : table()), wide ? '' : el('div.rside', {}, side(q)))),
      ); // prettier-ignore
    jump = null;
    P.root.replaceChildren(el('section.nroom.at-door.at-ranked' + (g ? '.at-guest' : ''), {}, field(ground(who(seat.person)), ''), box));
    const list = P.root.querySelector('.rboard');
    if (list) list.scrollTop = scroll;
    time();
    if (sheet || card) return;
    const to = P.root.querySelector(`[data-k="${k}"]:not(:disabled)`) || P.root.querySelector('[data-k=go]:not(:disabled),[data-k=walk]') || (wide && P.root.querySelector(`[data-k=t${tab}]`)) || P.root.querySelector(`[data-k=${league}]`);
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
    if (card) (card = null), P.close(); // it is told later
    sheet = is;
    const foe = checkSeat(q.foe) || me(),
      yes = btn('.hot.big', ['Battle ', el('i.rcount')], () => (play('pick'), L.answer(true)), { data: { k: 'yes' } }),
      no = () => (play('back'), L.answer(false)),
      box = el('div.rfound', { role: 'dialog', 'aria-label': 'Found a battle', style: { '--c': ground(who(foe.person)) } },
        el('div.rfoe', {}, portrait(foe.person, 1, 'rman'), top(foe.ripper, 320, 'rrip')),
        el('div.rabout', {},
          el('h3', {}, 'Found one!'),
          el('b.rwho', {}, foe.name),
          el('p', {}, foe.ripper.name),
          el('p.rfin', {}, sign_(leagueOf(q.foe.p).i, 192, 'rshell'), el('b', {}, leagueOf(q.foe.p).name)),
          el('p', {}, won(q.foe)),
          el('div.rgo', {}, q.yes ? el('p.rlook', { role: 'status' }, el('i.rspin'), el('b', {}, `Waiting for ${foe.name}… `), el('b.rcount')) : [yes, btn('.txt', 'Not now', no)]))); // prettier-ignore
    P.open(el('div.nveil.rveil', {}, box), { focus: q.yes ? undefined : yes, back: q.yes ? () => {} : no });
    time();
  }
  // ---- what has become of it
  function result({ result: r, foe, league: l, duel }) {
    if (sig === 'result') return;
    sig = 'result';
    again = true;
    if (sheet) (sheet = null), P.close();
    const seat = me(),
      other = duel.seats[1 - duel.me],
      counts = r.how !== 'none',
      from = leagueOf(r.was),
      to = leagueOf(r.now),
      n = el('div.rnow'),
      put = (p) => {
        const is = leagueOf(p);
        if (n.dataset.i !== String(is.i)) (n.dataset.i = is.i), n.replaceChildren(sign_(is.i, 320, 'rshell'), el('div', {}, el('b', {}, is.name), bar(is), el('small')));
        n.querySelector('.rbar i').style.setProperty('--at', is.need ? is.at / 100 : 1);
        n.querySelector('small').textContent = points(is.at);
      },
      word = !counts ? 'No result' : r.win ? 'Won' : 'Lost',
      line = !counts
        ? `${NONE[r.why] || 'Something went wrong.'} Nobody won or lost any points.`
        : r.how === 'left'
          ? r.win ? `${other.name} left, so you win.` : 'You were gone, so this one’s a loss.'
          : r.how === 'lied'
            ? r.win ? `${other.name} got caught cheating, so you win.` : 'Your game got caught cheating, so this one’s a loss.'
          : `${NAMES[l].name}, against ${other.name}`,
      moved = to.i > from.i ? `You made it to ${to.name}!` : to.i < from.i ? `Back to ${to.name}. You’ll get there again.` : !r.to ? `${to.need} more to ${to.next}` : r.to < r.from ? `Up from ${nth(r.from)} to ${nth(r.to)}` : r.to > r.from ? `Down from ${nth(r.from)} to ${nth(r.to)}` : `Still ${nth(r.to)} of all Riplords`,
      next = (f) => () => (play('pick'), L.done(), (sig = ''), f?.()); // prettier-ignore
    league = l;
    tab = 'table';
    week = 'now';
    P.root.replaceChildren(
      el('section.nroom.at-door.at-ranked.at-result' + (counts && !r.win ? '.lost' : ''), {}, field(ground(who(seat.person)), ''),
        el('div.nbox', {},
          el('div.nyou', {}, portrait(seat.person, 0), top(seat.ripper, 512, 'ntop')),
          el('i.nsheet'),
          el('div.rdoor', {},
            el('div.rword', { html: shout(word, counts && r.win ? 'good' : 'bad') }),
            el('p.rline', {}, line),
            counts && el('div.rmove', {}, n, el('b.rdiff' + (r.d < 0 ? '.down' : ''), {}, (r.d < 0 ? '−' : '+') + Math.abs(r.d)), el('p', {}, moved)),
            el('div.rgo', {}, btn('.hot.big', 'Find another', next(look), { data: { k: 'again' } }), btn('.txt', 'Your league', next(load), { data: { k: 'table' } }))))), // prettier-ignore
    );
    P.start(P.root.querySelector('[data-k=again]'));
    if (!counts) return;
    put(r.was);
    play(r.win ? 'coin' : 'back');
    const t0 = performance.now() + 450;
    marks = () => {
      const k = Math.min(1, Math.max(0, (performance.now() - t0) / 900));
      put(Math.round(r.was + (r.now - r.was) * (1 - (1 - k) ** 3)));
      if (k >= 1) (marks = null), to.i > from.i && play('open');
    };
  }
  const away = (walk) => a.go(!walk && (leads === 'title' || leads === 'online') ? leads : 'hub', { door: 'ranked' });
  return {
    enter(o = {}) {
      begin(a);
      if (!S().data.rippers.length) return a.go('start', { next: 'ranked' });
      P = shell(a, 'ranked', { back: () => home_() || (L.done(), away()), inner: '' });
      P.eye.to([0, 1.5, 3.4], [0, 0.8, 0], 40, true);
      P.on = { page: (step) => (L.now().state !== 'over' && !guests.length && show(TABS[(TABS.findIndex(([id]) => id === tab) + step + TABS.length) % TABS.length][0]), true) };
      // the page with the result has no tabs
      Object.defineProperty(P, 'tips', { get: () => (sig === 'result' || guests.length ? null : [['Q E', 'LB RB', 'Tabs']]) });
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
