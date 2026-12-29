// The cup is won: the winner with both arms up under the trophy, their Lil Ripper in front, the runner-up and the others clap.
//   const W = win(app, cup, { me, foot })     foot: an element for coins and buttons.   W.root, W.dispose()
import { el, from } from '../../ui/el.js';
import { lines, shout } from '../../ui/shout.js';
import { thumb, play } from '../ui/deps.js';
import { cupOf } from './cups.js';
import { nameOf } from './board.js';
import { reel, film, who } from './people.js';
import { trophy } from './trophy.js';
import { place } from './bracket.js';
const PAPER = ['#f2552c', '#ffd56b', '#fff1d6', '#e8447a', '#8fe3cf', '#3f4bd1'];
/** a few big pieces of paper that turn as they fall. Nothing small, nothing that glitters */
function paper(n = 64) {
  const c = el('canvas.wpaper', { 'aria-hidden': 'true' }),
    x = c.getContext('2d'),
    r = (i, k) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1,
    P = Array.from({ length: n }, (_, i) => ({ x: Math.abs(r(i, 1)), y: -Math.abs(r(i, 2)) * 1.5 - 0.05, v: 0.16 + Math.abs(r(i, 3)) * 0.12, s: 0.016 + Math.abs(r(i, 4)) * 0.014, a: r(i, 5) * 6, w: 1.6 + Math.abs(r(i, 6)) * 2, c: PAPER[i % PAPER.length] })); // prettier-ignore
  c.step = (t) => {
    const W = innerWidth,
      H = innerHeight;
    if (c.width !== W || c.height !== H) Object.assign(c, { width: W, height: H });
    x.clearRect(0, 0, W, H);
    for (const p of P) {
      const y = ((p.y + p.v * t + 1.6) % 1.75) - 0.1,
        f = Math.cos(t * p.w + p.a);
      if (p.y + p.v * t < -0.1) continue;
      x.save();
      x.translate((p.x + Math.sin(t * 0.7 + p.a) * 0.018) * W, y * H);
      x.rotate(p.a + t * 0.5);
      x.scale(1, 0.25 + 0.75 * Math.abs(f));
      x.fillStyle = p.c;
      if (f < 0) x.globalAlpha = 0.82;
      const s = p.s * H;
      x.fillRect(-s, -s * 0.62, s * 2, s * 1.24);
      x.restore();
    }
  };
  return c;
}
export function win(app, cup, { me = null, foot = null, text } = {}) {
  const C = cupOf(cup.id),
    champ = cup.seats[cup.champion],
    p = who(champ.person),
    rest = cup.seats.filter((s) => s.i !== cup.champion).sort((a, b) => place(cup, b.i) - place(cup, a.i)).slice(0, 3), // prettier-ignore
    t = thumb(app.R, champ.ripper, 512),
    clap = (s, i) => {
      const q = who(s.person),
        f = film(reel(app.R, q, { act: 'clap', n: 7, fps: 14, w: 380, h: 430, mid: 0.72, tall: 0.62, turn: [-0.5, 0.5, -0.36][i], start: 0.5 }), 'wman'); // prettier-ignore
      return el('div.wclap.w' + i, {}, f);
    };
  t.className = 'wtop';
  const rays = from(
      `<svg class="wrays" viewBox="-800 -450 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g>${Array.from(
        { length: 9 },
        (_, i) => {
          const a = (i / 9) * 6.2832,
            b = a + 0.34;
          return `<path d="M0 0L${Math.cos(a) * 1500} ${Math.sin(a) * 1500}L${Math.cos(b) * 1500} ${Math.sin(b) * 1500}Z"/>`;
        },
      ).join('')}</g></svg>`,
    ),
    sheet = paper(),
    name = text || champ.ripper.name,
    long = Math.max(...lines(name).map((q) => q.length));
  const root = el(
    'section.cupb.win.c-' + cup.id,
    { 'aria-label': `${nameOf(champ)} won` },
    rays,
    sheet,
    el(
      'div.cbox',
      {},
      ...rest.map(clap),
      film(
        reel(app.R, p, {
          act: 'big',
          n: 10,
          fps: 12,
          w: 700,
          h: 760,
          mid: 0.8,
          tall: 0.86,
          start: 0.24,
          pong: true,
          mood: 'cupJoy',
        }),
        'wchamp',
      ),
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
  let time = 0;
  const stop = app.each((dt) => sheet.step((time += dt)));
  play('buy');
  return {
    root,
    dispose() {
      stop();
      root.remove();
    },
  };
}
