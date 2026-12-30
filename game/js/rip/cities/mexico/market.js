// West of the tiled arch. A wide square: stalls along both sides, their backs to the houses, a kiosco alone in the middle,
// and a raised walk at the far end with a stair from either side of the square.
import { HUE, flat, floorOn, cable, rect, disc, tone } from '../kit/draw.js';
import { stairs, awning, railing } from '../kit/build.js';
import { bench, bush, crate, pot } from '../kit/things.js';
import { C } from './look.js';
import { MARKET as M } from './plan.js';
import { flags } from './park.js';
import { sign } from './signs.js';
const { PI, sin, cos } = Math,
  trim = (c) => ({ m: 'wall', c, s: null }),
  colors = [C.teal, C.coral, C.ochre, C.blue, C.rose, C.aqua];

function houses(out, width, n, k) {
  const w = width / n;
  for (let i = 0; i < n; i++) out.in((i + 0.5) * w - width / 2, 0, 0, 0, (o) => {
    const h = 6.4 + ((i + k) % 3) * 1.3,
      c = colors[(i + k) % colors.length];
    o.box([0, h / 2, -0.6], [w, h, 1.2], { m: 'wall', c, s: 'house' });
    for (const y of k === 1 ? [3.2, h - 0.25] : [0.35, 3.2, h - 0.25]) o.box([0, y, 0.072], [w - 0.03, 0.15, 0.14], trim(C.cream));
    for (const s of [-1, 1]) {
      const x = s * w * 0.238;
      for (const y of [1.6, 4.72]) {
        const door = y < 2 && s > 0, bottom = door ? 0 : y - 0.87;
        flat(o, rect(x - 0.76, bottom, x + 0.76, y + 0.96), 0.17, C.stone);
        flat(o, rect(x - 0.62, bottom, x + 0.62, y + 0.82), 0.18, door ? C.wood : '#3e4167');
        for (const a of [-1, 1]) {
          const m = x + a * 0.3;
          const [q, u] = [bottom + 0.15, y + 0.71], g = (i + k) % 2 ? '#fed993' : '#98b7c7';
          flat(o, rect(m - 0.23, q, m + 0.23, u), 0.19, door ? C.wood2 : g);
          if (door) for (const [b, t] of [[q + 0.1, q + 0.95], [q + 1.08, u - 0.1]]) flat(o, rect(m - 0.15, b, m + 0.15, t), 0.196, tone(C.wood2, -0.2));
          // the lintel's shadow on the pane, and a curtain drawn aside
          else flat(o, rect(m - 0.23, u - 0.2, m + 0.23, u), 0.196, tone(g, -0.3)), flat(o, [[m + a * 0.23, q], [m + a * 0.05, q], [m - a * 0.02, q + 0.55], [m - a * 0.2, u - 0.2], [m + a * 0.23, u - 0.2]][a > 0 ? 'reverse' : 'slice'](), 0.202, (i + k) % 2 ? '#fff3d8' : '#d8e2e4');
        }
        if (!door) o.box([x, y - 0.84, 0.13], [1.65, 0.1, 0.28], trim(C.cream));
      }
    }
    if (i % 2) o.box([0, 3.79, 0.22], [w * 0.8 + 0.12, 0.09, 0.44], trim(C.cream)), railing(o, -w * 0.4, w * 0.4, 3.81, 0.4, { c: C.iron, pitch: 0.21 });
  });
}

function stall(o, k) {
  const c = colors[k];
  awning(o, -1.79, 1.79, 2.88, 0.32, 2.12, [c, HUE.cream], { w: 0.4, bar: 1 });
  for (const x of [-1.62, 1.62]) for (const z of [0.11, 1.86])
    o.box([x, 1.32, z], [0.07, 2.64, 0.07], { m: 'wall', c: C.wood, s: 'wood' });
  o.box([0, 0.44, 1.36], [3.15, 0.88, 0.88], { m: 'wall', c: tone(c, -0.22), s: 'wood' });
  o.box([0, 0.89, 1.36], [3.2, 0.08, 0.95], trim(C.pale));
  for (let i = 0; i < 9; i++) flat(o, disc((i - 4) * 0.33, 0.47, 0.09, 4), 1.809, HUE.cream);
  for (const x of [-1, 0, 1]) {
    if (k % 3 === 0) {
      pot(o, x, 1.38, { y: 0.94, h: 0.27, r: 0.19, c: C.terra, s: null });
      bush(o, x, 1.38, 1.38, 0.3, { bloom: [C.rose, HUE.butter, HUE.cream][1 + x], tufts: 6, dabs: 4 });
    } else if (k % 3 === 1) {
      crate(o, x, 1.36, 0.87, 0.22, 0.65, { y: 0.94, s: null, fill: ['#ff9628', '#c8d951', '#db413d'][1 + x], r: 0.105 });
    } else {
      for (let i = 0; i < 6; i++) o.box([x, 0.984 + i * 0.09, 1.42], [0.7, 0.088, 0.52], trim(colors[(i + x + 1) % 6]));
    }
  }
}

function kiosco(o) {
  const p = (i, y, r) => [r * sin((i + 0.5) * PI / 4), y, r * cos((i + 0.5) * PI / 4)];
  for (const [y, r] of [[0.2, 2.6], [0.4, 2.24]]) {
    o.drum([0, y - 0.2, 0], r, 0.2, { ...trim(y > 0.2 ? C.teal : C.stone), seg: 32, cap: C.cream });
    o.hard({ t: 'cyl', c: o.P(0, y - 0.1, 0), r, h: 0.1 }, { s: 'stone' });
  }
  for (let i = 0; i < 8; i++) {
    // Widen the opening facing the throwing line so both outside pegs are visible.
    const post = (y) => p(i === 1 ? 0.58 : i === 2 ? 2.42 : i, y, 2);
    o.rod(post(0.4), post(3.68), 0.075, { m: 'wall', c: C.green2, s: 'metal', seg: 8 });
    for (const y of [0.62, 3.1]) o.rod(post(y), post(y + 0.12), 0.1, trim(C.mustard));
    o.rod(p(i, 3.35, 2.65), p(i + 1, 3.35, 2.65), 0.095, trim(C.cream));
    o.poly([p(i, 3.35, 2.65), p(i + 1, 3.35, 2.65), [0, 4.75, 0]], { m: 'wall', c: i % 2 ? C.teal : C.green2, s: 'roof', two: 1 });
    floorOn(o, [[0, 0], ...[i, i + 0.5, i + 1].map((j) => {
      const [x, , z] = p(j, 0, j === i + 0.5 ? 1.85 : 0.7);
      return [x, z];
    })], i % 2 ? C.ochre : C.terra, 0.41);
  }
  o.ball([0, 4.84, 0], 0.16, trim(C.mustard));
}

export function market(out) {
  const w = M.east - M.west, d = M.south - M.north, x = (M.east + M.west) / 2;
  flags(out, M.west, M.north, M.east, M.south, 1, { w: 1.76, l: 1.76, check: 1, cs: ['#edbd8e', '#ebaf80'], joint: '#c38867', gap: 0.03 });
  // a large star on the floor, the kiosco on it
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8, q = (r, t) => [-35 + cos(a + t) * r, sin(a + t) * r]; // prettier-ignore
    floorOn(out, [q(2.5, -0.22), q(i % 2 ? 4.3 : 6.4, 0), q(2.5, 0.22)], i % 2 ? C.cream : '#d98a5e', i % 2 ? 0.032 : 0.024);
  }
  out.in(x, 0, M.north, 0, (o) => houses(o, w, 5, 0));
  out.in(x, 0, M.south, PI, (o) => houses(o, w, 5, 3));
  out.in(M.west, 0, 0, PI / 2, (o) => houses(o, d, 4, 1));
  out.in(M.east, 0, 7.53, -PI / 2, (o) => houses(o, 6.94, 1, 3));
  out.in(M.east, 0, -7.93, -PI / 2, (o) => houses(o, 6.14, 1, 2));
  out.in(-35, 0, 0, 0, kiosco);
  // The three turned targets are a single low stall, facing the market entrance.
  out.in(-35, .4, 0, PI/2, (q) => {
    q.box([0,.225,0],[2.96,.45,.86],{m:'wall',s:'wood',c:C.teal});
    q.box([0,.455,0],[3.04,.08,.95],trim(C.cream));
    for(const [i,c] of [C.coral,C.ochre,C.blue].entries()){
      const x=(i-1)*1.02;
      flat(q,disc(x,.235,.17,8),.44,c);
      flat(q,disc(x,.235,.104,8),.45,C.cream);
      q.lathe([x,.5,0],[[.13,0],[.13,.055],[.077,.081],[.066,.36],[.093,.42],[.059,.48],[0,.496]],trim(c));
      q.lathe([x,.776,0],[[.072,0],[.072,.052]],trim(C.cream));
    }
  });
  // Inlaid throwing line.
  for(let i=-4;i<=4;i++)floorOn(out,disc(-31.14,i*.23,.107,4),i%2?C.teal:C.coral,.036);

  out.span([M.west - 0.04, 0, -8.7], [-44, M.terrace, 8.7], { m: 'wall', s: 'stone', c: C.blue2, cap: C.stone });
  for (const u of [-47.3, -44.25]) floorOn(out, rect(u, -8.68, u + 0.1, 8.68), C.teal, M.terrace + 0.008);
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6;
    floorOn(out, disc(-45.7 + 0.84 * cos(a), 0.84 * sin(a), 0.16, 4), i % 2 ? C.blue : C.terra, M.terrace + 0.008);
  }
  out.in(-44, 0, 0, PI / 2, (o) => {
    for (let i = -21; i <= 21; i++) for (const y of [0.28, 2.1]) {
      const c = i % 2 ? HUE.cream : C.aqua;
      flat(o, rect(i * 0.4 - 0.18, y - 0.18, i * 0.4 + 0.18, y + 0.18), 0.012, c);
      flat(o, disc(i * 0.4, y, 0.13, 4), 0.016, i % 2 ? C.coral : HUE.cream);
    }
    sign(o, 'mercado', 0, 1.2, 0.03, 4.8);
  });
  for (const s of [-1, 1]) {
    out.in(-40.4, 0, 6.6 * s, PI / 2, (o) => stairs(o, 2.1, 12, { rise: 0.2, go: 0.3, c: C.terra, rail: 'lr' }));
    for (const [j, u] of [-29, -33.6, -37.6].entries()) out.in(u, 0, 10.68 * s, s > 0 ? PI : 0, (o) => stall(o, j + (s > 0 ? 3 : 0)));
    bench(out, -22.95, s * 7.6, -PI / 2, { w: 2.2, c: C.teal });
    out.in(-47, M.terrace, 7.8 * s, 0, (o) => {
      pot(o, 0, 0, { r: 0.4, h: 0.6, c: C.blue });
      bush(o, 0, 1.02, 0, 0.56, { bloom: C.bougain, hard: 1 });
    });
  }
  for (const u of [-27.5, -32, -38, -42.5]) {
    const at = cable(out, [u, 6.1, -11], [u + 1.2, 6.1, 11], 1.85);
    for (let i = 0; i < 24; i++) {
      const a = at(i / 24), b = at((i + 0.88) / 24), m = at((i + 0.44) / 24);
      m[1] -= 0.49;
      out.poly([a, b, m], { m: 'thin', c: colors[i % 6], s: null, two: 1 });
    }
  }
}
