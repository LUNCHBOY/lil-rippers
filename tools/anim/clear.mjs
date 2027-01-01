// How thick everybody is, measured on the real bodies in their real clothes: for clear.js, girth.js and tests/anim-through.mjs.
//
//   node tools/anim/clear.mjs                 everybody, a line each, centimetres
//   node tools/anim/clear.mjs p02 n3          only these, with every number
//   node tools/anim/clear.mjs write           measures every piece of the wardrobe and writes game/js/anim/girths.js, which girth.js puts together
//                                             for whoever wears them. Again whenever a piece is new or has another shape
//   node tools/anim/clear.mjs compare         how far girth.js is from the real bodies, millimetres
//
// A limb is measured at five places down the bone: the round that fits
// what is there is taken. Its middle is not always on the bone: [how thick, how far its middle is to their left, and ahead]
import fs from 'node:fs';
import { PEOPLE, BONES, INDEX as I } from '../../tests/anim-puppet.mjs';
import { open, unzip } from '../../game/js/body/store.js';
import { assemble } from '../../game/js/body/assemble.js';
import { LOOKS, WARDROBE, fill } from '../../game/js/body/wardrobe.js';
import { TOWN } from '../../game/js/body/town.js';
import { build, JOINT } from '../../game/js/body/rig.js';
const S = open(await unzip(fs.readFileSync(new URL('../../game/data/body/people.bin', import.meta.url)))),
  { hypot, abs, max, min, floor } = Math,
  js = (s, l) => new Set(l.split(' ').map((n) => JOINT[n + s])),
  OF = { uparm: 'uparm ua el sleeve', forearm: 'forearm el tw wr', hand: 'hand wr', thigh: 'thigh hp kn', shin: 'shin kn an cuff', foot: 'foot toe an' }, // prettier-ignore
  TRUNK = new Set(['hips', 'spine', 'chest', 'hemF', 'hemB', 'hemL', 'hemR', 'clavL', 'clavR', 'shL', 'shR', 'ptL', 'ptR', 'hpL', 'hpR'].map((n) => JOINT[n])), // prettier-ignore
  HEADS = new Set(['head', 'nk', 'hairF', 'hairB', 'hairL', 'hairR', 'tail1', 'tail2'].map((n) => JOINT[n])),
  N = 5;
const share = (m, i, set) => {
  let w = 0;
  for (let q = i * 4; q < i * 4 + 4; q++) if (set.has(m.J[q])) w += m.K[q];
  return w;
};
/** from how far to how far it goes, across and ahead: the round that fits it, and how far its middle is beside the bone */
const ring = ([x0, x1, z0, z1, n]) => (n < 8 ? [0, 0, 0] : [(x1 - x0 + z1 - z0) / 4, (x0 + x1) / 2, (z0 + z1) / 2]);
/** the corners of a mesh that are drawn */
const drawn = (m) => (m ? [...new Set(m.F)] : []);
export function girths(look) {
  look = fill(look);
  const a = assemble(S, look),
    rest = build(look)?.rest || BONES.map((b) => b.at),
    all = Array.from({ length: a.skin.P.length / 3 }, (_, i) => i),
    sets = { skin: [a.skin, all], cloth: [a.cloth, drawn(a.cloth)], bare: [a.skin, drawn(a.skin)] },
    o = {};
  /** round the line from bone a to bone b */
  const limb = (n, [m, l], from, to, over = 0) => {
    const A = rest[I[from + 'L']],
      B = rest[I[to + 'L']],
      d = [0, 1, 2].map((k) => B[k] - A[k]),
      L = hypot(...d),
      u = d.map((x) => x / L),
      e = [u[1], -u[0], 0], // one square to it, in the picture plane
      el = hypot(...e) || 1,
      set = js('L', OF[n]),
      far = Array.from({ length: N }, () => [9, -9, 9, -9, 0]);
    for (let k = 0; k < 3; k++) e[k] /= el;
    for (const i of l) {
      if (share(m, i, set) < 0.5) continue;
      const p = [0, 1, 2].map((k) => m.P[i * 3 + k] - A[k]),
        t = (p[0] * u[0] + p[1] * u[1] + p[2] * u[2]) / L;
      if (t < -0.1 || t > 1 + over) continue;
      const x = p[0] * e[0] + p[1] * e[1],
        z = p[2] - u[2] * t * L,
        f = far[max(0, min(N - 1, floor(t * N)))];
      f[0] = min(f[0], x);
      f[1] = max(f[1], x);
      f[2] = min(f[2], z);
      f[3] = max(f[3], z);
      f[4]++;
    }
    return far.map((f) => {
      const [r, x, z] = ring(f);
      return [r, x * e[0], z, x * e[1]];
    });
  };
  for (const [n, to] of [['uparm', 'forearm'], ['forearm', 'hand'], ['thigh', 'shin'], ['shin', 'foot']])
    o[n] = { skin: limb(n, sets.skin, n, to), cloth: limb(n, sets.cloth, n, to) };
  // the trunk: slices, how wide and from where to where
  const slices = (set, list, lo, hi, n, want = 0.5) => {
    const r = Array.from({ length: n }, () => ({ side: [], z0: 0, z1: 0 }));
    for (const [m, l] of list)
      for (const i of l) {
        if (share(m, i, set) < want) continue;
        const x = m.P[i * 3],
          s = floor(((m.P[i * 3 + 1] - lo) / (hi - lo)) * n);
        if (s < 0 || s >= n) continue;
        const z = m.P[i * 3 + 2];
        r[s].side.push(abs(x));
        if (abs(x) < 0.07) (r[s].z0 = min(r[s].z0, z)), (r[s].z1 = max(r[s].z1, z));
      }
    return r.map((s) => [s.side.sort((a, b) => a - b)[floor(s.side.length * 0.97)] || 0, s.z0, s.z1]);
  };
  const hip = rest[I.hips][1],
    neck = rest[I.neck][1];
  o.low = hip - 0.1; // the first slice begins here, and they end at the neck
  o.trunk = slices(TRUNK, [sets.cloth, sets.bare], o.low, neck, 10, 0.6);
  o.under = slices(TRUNK, [sets.skin], o.low, neck, 10, 0.6);
  o.at = { hip, spine: rest[I.spine][1], chest: rest[I.chest][1], neck, head: rest[I.head][1] };
  // shoes, and the hand: along, across
  const foot = { w: [], h: [], z: [] },
    fs_ = js('L', OF.foot),
    F = rest[I.footL];
  for (const [m, l] of [sets.cloth, sets.bare])
    for (const i of l) {
      if (share(m, i, fs_) < 0.6 || m.P[i * 3 + 1] > F[1]) continue;
      foot.w.push(m.P[i * 3] - F[0]), foot.z.push(m.P[i * 3 + 2] - F[2]), foot.h.push(m.P[i * 3 + 1]);
    }
  const ends = (l) => [min(...l), max(...l)];
  o.foot = { x: ends(foot.w), z: ends(foot.z), y: ends(foot.h), toe: rest[I.toeL].map((v, k) => v - F[k]) };
  // the head with hair and hat, from the head's own joint: the outermost by height. What hangs with the shoulders counts from the chest
  const H = (o.H = rest[I.head]),
    hairs = a.hair ? [a.hair, drawn(a.hair)] : null,
    lists = [sets.bare, ...(hairs ? [hairs] : []), sets.cloth];
  o.head = Array.from({ length: 16 }, () => [0, 0, 0]);
  const lo = H[1] - 0.28;
  for (const [m, l] of lists)
    for (const i of l) {
      const on = share(m, i, HEADS),
        hair = m === a.hair;
      if (!hair && on < 0.6) continue;
      const s = floor((m.P[i * 3 + 1] - lo) / 0.04);
      if (s < 0 || s > 15) continue;
      const q = o.head[s];
      q[0] = max(q[0], abs(m.P[i * 3] - H[0]));
      q[1] = min(q[1], m.P[i * 3 + 2] - H[2]);
      q[2] = max(q[2], m.P[i * 3 + 2] - H[2]);
    }
  return o;
}
// ---- piece by piece, for the game -------------------------------------------------------------------------------------------------
const mm = (x) => Math.round(x * 1000),
  PLAIN = { seed: 1, height: 1.74, skin: 'peach', face: { eyes: 'tall', brows: 'thick', nose: 'button', mouth: 'plain' }, hair: { style: 'none' }, top: { id: 'tank' }, bottom: { id: 'none' }, shoes: { id: 'barefoot' }, hat: null, extra: [] }, // prettier-ignore
  rods = (l) => l.map((q) => mm(q[0])),
  /** how far the middle is beside the bone: at the upper end to their left and ahead, at the lower end the same */
  off = (l) => (l.some((q) => q[0]) ? [0, 3].flatMap((i) => [1, 2].map((k) => mm((l[i][k] + l[i + 1][k]) / 2))) : [0, 0, 0, 0]),
  flat = (l) => l.flatMap((q) => q.map(mm));
async function compare() {
  const { girthOf } = await import('../../game/js/anim/girth.js'),
    sum = {};
  for (const p of PEOPLE) {
    const look = fill(p.look || LOOKS[p.id] || p),
      g = girths(look),
      e = girthOf(look),
      half = (s, c, most) => min(s + max(0, c - s) / 2, max(s, most)),
      say = [];
    for (const [k, most] of [['uparm', 0.05], ['forearm', 0.055], ['thigh', 0.085], ['shin', 0.07]]) {
      const d = g[k].skin.map((s, i) => mm(e[k].r[i] - half(s[0], g[k].cloth[i][0] || s[0], most)));
      say.push(k + ' ' + d.join(' '));
      d.forEach((x) => (sum[k] ||= []).push(abs(x)));
    }
    const t = g.trunk.flatMap((c, i) => c.map((v, k) => mm(abs(e.trunk[i * 3 + k]) - abs((v + (g.under[i][k] || v)) / 2)))),
      h = g.head.flatMap((c, i) => c.map((v, k) => mm(abs(e.head[i * 3 + k]) - abs(v))));
    t.forEach((x) => (sum.trunk ||= []).push(abs(x)));
    h.forEach((x) => (sum.head ||= []).push(abs(x)));
    console.log(p.id.padEnd(7), say.join(' | '), '| trunk', max(...t), min(...t), '| head', max(...h), min(...h));
  }
  for (const k in sum) console.log(k, 'mean', (sum[k].reduce((a, b) => a + b, 0) / sum[k].length).toFixed(1), 'mm, 19 of 20 within', sum[k].sort((a, b) => a - b)[floor(sum[k].length * 0.95)]); // prettier-ignore
}
function write() {
  const all = (k) => [...new Set([...WARDROBE[k], ...(TOWN[k] || [])].map((q) => q.id))],
    each = (k, f) => Object.fromEntries(all(k).map((id) => [id, f(girths({ ...PLAIN, [k === 'hair' ? 'hair' : k]: k === 'hair' ? { style: id, color: '#222222' } : { id } }))])), // prettier-ignore
    bare = girths(PLAIN),
    // what has its own legs is a top and trousers at once
    romper = (g = girths({ ...PLAIN, top: { id: 'romper' } })) => [...leg(g, 'cloth'), ...flat(g.trunk.slice(0, 4))],
    arm = (g) => [...rods(g.uparm.cloth), ...rods(g.forearm.cloth)],
    leg = (g, k) => [...rods(g.thigh[k]), ...rods(g.shin[k]), ...off(g.thigh[k]), ...off(g.shin[k])],
    out = {
      bare: { arm: [...rods(bare.uparm.skin), ...rods(bare.forearm.skin)], leg: leg(bare, 'skin'), trunk: flat(bare.under), head: flat(bare.head) }, // prettier-ignore
      top: each('top', (g) => [...arm(g), ...flat(g.trunk)]),
      bottom: { ...each('bottom', (g) => [...leg(g, 'cloth'), ...flat(g.trunk.slice(0, 4))]), romper: romper() },
      shoes: each('shoes', (g) => [...g.foot.x, ...g.foot.z].map(mm)),
      hair: each('hair', (g) => flat(g.head)),
      hat: each('hat', (g) => flat(g.head)),
      extra: { backpack: flat(girths({ ...PLAIN, extra: ['backpack'] }).trunk) },
    },
    lines = Object.entries(out).map(([k, v]) => `  ${k}: {\n${Object.entries(v).map(([id, l]) => `    ${/^[a-z]\w*$/i.test(id) ? id : `'${id}'`}: '${l.join(' ')}',`).join('\n')}\n  },`); // prettier-ignore
  fs.writeFileSync(
    new URL('../../game/js/anim/girths.js', import.meta.url),
    `// Written by tools/anim/clear.mjs, not by hand: how thick every piece of the wardrobe is on the plain body, millimetres. girth.js reads it.\n// prettier-ignore\nexport const GIRTHS = {\n${lines.join('\n')}\n};\n`,
  );
}
const cm = (x) => (x * 100).toFixed(1).padStart(5);
if (process.argv[1]?.endsWith('clear.mjs')) {
  const asked = process.argv.slice(2);
  if (asked[0] === 'write') write(), process.exit();
  if (asked[0] === 'compare') await compare(), process.exit();
  for (const p of PEOPLE) {
    if (asked.length && !asked.includes(p.id)) continue;
    const look = fill(p.look || LOOKS[p.id] || p),
      g = girths(look);
    console.log(`\n${p.id} ${look.top.id} ${look.bottom.id} ${look.shoes.id} ${look.hair.style} ${look.hat?.id || ''} weight ${look.weight} shoulders ${look.shoulders} limbs ${look.limbs}`);
    for (const k of ['uparm', 'forearm', 'thigh', 'shin']) console.log(k.padEnd(8), 'skin', g[k].skin.map((q) => cm(q[0])).join(' '), '  cloth', g[k].cloth.map((q) => cm(q[0])).join(' '), asked.length ? `  beside ${g[k].cloth.map((q) => cm(q[1])).join(' ')}   ahead ${g[k].cloth.map((q) => cm(q[2])).join(' ')}` : '');
    if (asked.length) {
      console.log('trunk, from below: side back front\n' + g.trunk.map((s) => '   ' + s.map(cm).join(' ')).join('\n'));
      console.log('head, from 28 cm under its joint, every 4: side back front\n' + g.head.map((s) => '   ' + s.map(cm).join(' ')).join('\n'));
    }
    console.log('foot x', g.foot.x.map(cm).join(), 'y', g.foot.y.map(cm).join(), 'z', g.foot.z.map(cm).join(), 'toe', g.foot.toe.map(cm).join());
  }
}
