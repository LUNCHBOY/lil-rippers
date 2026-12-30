// Do two computers have the same game? A short fingerprint of everything that decides what happens in a battle: what the messages mean, the
// numbers, the parts, the arenas, and a few seconds of battle in each of them worked out here and now. If a browser calculated one bit differently it would show before
// anybody battles, not in the middle. The place around the bowl decides nothing and is not in here.
//
//   print()   '4.<what it does>.<how it is written>'
// What it does: the hands in these battles press numbers, not names, and know no rule: a computer player whose buttons change together with
// the rules plays the same battle as before, and nobody would notice. How it is written: serve.mjs works out one number from the text of every
// file the room uses, all of rip/sim among them, and writes it into the page it hands out (<meta name="rules">). So it is as old as the page:
// asking for it later would give an old page the number of the new rules. From another server it is missing, and the first half has to do.
import { T, GROUPS } from '../../tuning.js';
import { FAIR, WORN, SPEC_KEYS, SHOUTS, specOf } from '../parts/catalogue.js';
import * as WORDS from '../words.js';
import { Battle, PHASE } from '../sim/battle.js';
import { Bot } from '../cup/bot.js';
import { RIVALS, GROUND } from '../cup/rivals.js';
import { CUPS } from '../cup/cups.js';
import { shapeOf } from '../arena/shape.js';
import { PROTO, hashText } from './wire.js';
const { SAMPLES, ARENAS } = WORDS,
  G = 15; // so many places each way
let kept = '';
/** what the text of the rules came to when this page was handed out */
export const written = () => {
  const t = globalThis.document?.querySelector?.('meta[name=rules]')?.content || '';
  return /^[\w-]{8,24}$/.test(t) ? t : '';
};
/** an arena as everything asks it: how high, how steep, how open, how fast, where one lands. Every bit counts */
export function ground(S) {
  const nums = (o) => (typeof o === 'number' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(nums) : []),
    n = [S.n, S.R, S.foot, S.top, ...nums(S.row), ...[...S.spots, ...S.gaps, ...S.lows].flatMap((o) => Object.values(o))],
    q = { gx: 0, gz: 0, ax: 0, az: 0 };
  for (let i = 0; i < G; i++)
    for (let j = 0; j < G; j++) {
      const x = ((2 * i) / (G - 1) - 1) * S.R,
        z = ((2 * j) / (G - 1) - 1) * S.R;
      if (S.out(x, z) > 0) continue;
      S.slope(x, z, q);
      S.push(x, z, z, -x, q);
      n.push(S.y(x, z), S.wall(x, z), S.open(x, z), q.gx, q.gz, q.ax, q.az);
    }
  let h = 2166136261;
  for (const w of new Uint32Array(new Float64Array(n).buffer)) h = Math.imul(h ^ w, 16777619);
  return h >>> 0;
}
export function print() {
  if (kept) return kept;
  const stats = Object.entries(WORN).map(([k, l]) => [k, l.map((p) => [p.id, p.stats])]),
    tuned = Object.keys(GROUPS)
      .filter((g) => GROUPS[g].sim && g.startsWith('rip'))
      .sort()
      .map((g) => [g, Object.entries(T[g]).sort(([a], [b]) => (a < b ? -1 : 1))]);
  let h = hashText(
    JSON.stringify([PROTO, WORDS, SPEC_KEYS, SHOUTS, FAIR, stats, RIVALS, GROUND, tuned, CUPS.map((c) => [c.id, c.arenas]), ARENAS.map((a) => [a, ground(shapeOf(a))])]), // prettier-ignore
  );
  for (const [n, arena] of ARENAS.entries()) {
    const b = new Battle({
        seed: 77 + n,
        arena,
        specs: [1 + (n % 2), 2 - (n % 2)].map((i) =>
          specOf({ ...SAMPLES[i], bond: 145 }, { person: 'p0' + (i + 3), cord: 'zip', fair: true }),
        ),
        rules: { toWin: 3 },
      }),
      // the computer players come to one of them: they decide who wins when somebody leaves
      bots = n ? null : [0, 1].map((seat) => new Bot({ seat, seed: 5 + seat, skill: 0.9, style: ['rusher', 'mirror'][seat] })), // prettier-ignore
      hands = [0, 1].map(() => ({ b: 0, x: 0, z: 0 }));
    for (let t = 0; t < 300 && b.phase < PHASE.FIGHT; t++) {
      hands.forEach((q, i) => (q.b = b.phase === PHASE.RIP && b.phaseT < b.beat - 3 + n + 2 * i ? 1 : 0));
      b.step(bots ? bots.map((q) => q.think(b)) : hands);
    }
    // then blind hands: every button, alone and with others, with little heat, half of it and all of it
    let s = 7919 * (n + 1);
    const dice = (k) => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 374761393) >>> 8) % k;
    for (let t = 0; t < 130; t++) {
      if (t % 40 === 0) b.rippers.forEach((r, i) => (r.heat = [1, 0.5, 0.2][(t / 40 + i) % 3]));
      if (t % 8 === 0)
        for (const [i, q] of hands.entries()) {
          q.b = t % 16 ? 0 : 1 << (t / 16 + n + 3 * i) % 6;
          if (dice(4) === 0) q.b |= 1 << dice(6);
          q.x = dice(255) - 127;
          q.z = dice(255) - 127;
        }
      b.step(hands);
      for (const e of b.events) h = (Math.imul(h, 31) ^ hashText(e.type + e.seat)) >>> 0;
      if (t % 13 === 12) h = (Math.imul(h, 31) ^ b.hash()) >>> 0;
    }
  }
  return (kept = [PROTO, h.toString(36), written()].filter(Boolean).join('.'));
}
