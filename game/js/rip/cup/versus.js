// Two people, two Lil Rippers, face to face. Short: it goes on by itself, and any press goes on at once.
//   const V = versus(app, { seats: [seatA, seatB], title, records: ['3 won', ...], n })      seats as in bracket.js
//   arena: its id, shown at the bottom between the two
//   app.ui.append(V.root); await V.done;                 V.go() goes on now
import { el, from } from '../../ui/el.js';
import { deep, lines, shout } from '../../ui/shout.js';
import { THREE } from '../../render.js';
import { thumb, play } from '../ui/deps.js';
import { equal } from '../ui/strength.js';
import { reel, film, who } from './people.js';
import { nameOf, land } from './board.js';
import { says } from './rivals.js';
/** it is spinning: two broad strokes round it */
const SWEEP = `<svg class="vsweep" viewBox="-100 -60 200 120" aria-hidden="true"><g><path d="M-96 6C-88 40 -30 56 24 50L20 42C-30 46 -76 32 -84 2Z" fill="#fff1d6"/><path d="M95 -2C94 -30 50 -48 4 -48L8 -42C46 -40 80 -26 84 -2Z" fill="#fff1d6"/></g></svg>`;
const C = (h) => new THREE.Color(h);
/** the colour behind somebody: theirs, deep enough that a face stands out, and never the same twice */
export function ground(p, not) {
  const q = C(p.colour),
    o = {};
  q.getHSL(o);
  if (not) {
    const w = {};
    C(not).getHSL(w);
    const d = Math.abs(o.h - w.h);
    if (Math.min(d, 1 - d) < 0.09) q.setHSL((o.h + (o.h > w.h ? 0.13 : -0.13) + 1) % 1, o.s, o.l);
  }
  q.getHSL(o);
  // a face is orange and bright: behind it the colour goes down and a little towards the navy of all shadows
  q.setHSL(o.h, Math.min(0.78, o.s * 1.1), Math.min(0.3, Math.max(0.2, o.l * 0.6))).lerp(C('#1e1b45'), 0.1);
  return '#' + q.getHexString();
}
/** how somebody waits for the other one: it says how they play. Loops of anim/poses.js: [name, pictures, a second] */
const WAITS = { rusher: ['comeon', 12, 12], gambler: ['comeon', 12, 12], dancer: ['groove', 6, 12], waiter: ['wave', 6, 15], mirror: ['wave', 6, 15] }; // prettier-ignore
export function poses(app, seat, i) {
  const [act, n, fps] = WAITS[seat.style] || WAITS.rusher;
  // the hand that waves or calls is the outer one, or it would cover the face
  return reel(app.R, who(seat.person), { act: i || act === 'groove' ? act : act + 'L', n, fps, w: 840, h: 724, mid: 0.72, tall: 0.62, turn: i ? -0.42 : 0.42, start: 0.5 }); // prettier-ignore
}
export function versus(app, { seats, title = '', records = [], n = 0, arena = '', secs = 2.2 }) {
  const P = seats.map((s) => who(s.person)),
    A = ground(P[0]),
    B = ground(P[1], A),
    tone = (c, k, to = '#1e1b45') => '#' + C(c).lerp(C(to), k).getHexString();
  // two fields that lean, a few broad planes in each, and one cream stroke between them
  const back = from(`<svg class="vback" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <g class="va"><path d="M-900 0H905L735 900H-900Z" fill="${A}"/><path d="M-900 0H250L-120 900H-900Z" fill="${tone(A, 0.24)}"/><path d="M470 0H740L460 900H-10Z" fill="${tone(A, 0.12, '#fff1d6')}"/></g>
    <g class="vb"><path d="M905 0H2500V900H735Z" fill="${B}"/><path d="M1500 0H2500V900H1290Z" fill="${tone(B, 0.24)}"/><path d="M1080 0H1290L1010 900H840Z" fill="${tone(B, 0.12, '#fff1d6')}"/></g>
    <g class="vs"><path d="M893 -20L926 -20L752 920L712 920Z" fill="#fff1d6"/><path d="M926 -20L948 -20L786 920L752 920Z" fill="#f2552c"/><path d="M962 -20L969 -20L842 700L834 700Z" fill="#fff1d6"/></g></svg>`); // prettier-ignore
  const side = (i) => {
    const s = seats[i],
      p = P[i],
      t = thumb(app.R, s.ripper, 512),
      nm = lines(s.ripper.name),
      long = Math.max(...nm.map((q) => q.length)),
      c = s.ripper.paint.a;
    t.className = 'vtop';
    const body = film(poses(app, s, i), 'vman');
    const hi = s.cpu ? says(s.person, 'cup', n) : '';
    return el(
      'div.vside' + (i ? '.right' : ''),
      {},
      body,
      hi && el('p.vhi', {}, hi),
      from(SWEEP),
      t,
      el('div.vname', { style: { 'font-size': Math.min(3.5, 25 / Math.max(5, long)) + 'em' }, html: shout(s.ripper.name, { color: c, deep: deep(c) }) }), // prettier-ignore
      el('p.vwho', {}, el('b', {}, nameOf(s)), records[i] && el('span', {}, records[i])),
    );
  };
  const root = el('section.cupb.versus', { 'aria-label': `${nameOf(seats[0])} and ${nameOf(seats[1])}` }, back, el('div.cbox', {}, side(0), side(1), el('div.vmid', { html: shout('VS') }), title && el('p.vtitle', {}, title), equal(), arena && land(app, arena, { line: false }))); // prettier-ignore
  let end,
    over = false;
  const done = new Promise((r) => (end = r)),
    go = () => {
      if (over) return;
      over = true;
      clearTimeout(t);
      root.classList.add('off');
      setTimeout(end, 200);
    },
    t = setTimeout(go, secs * 1000);
  root.onpointerdown = go;
  play('open');
  return { root, done, go };
}
