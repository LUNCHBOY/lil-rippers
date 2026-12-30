// What lies on the other side of the water, as flat shapes of air: the city with its needle, the port with its cranes, the huge mountain, islands, the
// forest that goes on behind the banks. Angles are measured from straight out (-z) to the right. Pure, runs in node.
import { tone, mix, dice } from '../kit/draw.js';
import { SEA, groundAt } from './ground.js';
import { C } from './look.js';
const { sin, cos, PI, max, min, abs, floor } = Math,
  D = PI / 180,
  GL = (c) => ({ m: 'glow', c, s: null });
/** something flat on a circle r metres away. a: degrees, y: metres over the water. What lies further than the eye of the game reaches is brought nearer and
 * made smaller, so that it looks the same: 1500 m stand at 948 */
const on = (r) => {
  const R = r > 880 ? 880 + (r - 880) * 0.11 : r,
    k = R / r;
  const q = (a, y, near = 0) => [sin(a * D) * (R - near), SEA + y * k + 16 * (1 - k), -cos(a * D) * (R - near)];
  q.ring = R;
  return q;
};
/** what already stands out there: a shape that covers part of another one stands a step nearer than that one, or the two would flicker. The further off,
 * the wider the step: the graphics card tells two depths apart from r * r / 1.7 million metres on, which is 0.33 m at 750 m */
const stood = new WeakMap(),
  step = (r) => 0.05 + (2.3 * r * r) / 1.7e6;
const before = (out, q, pts) => {
  if (!q.ring) return 0;
  const list = stood.get(out.root || out) || stood.set(out.root || out, []).get(out.root || out),
    at = q.to ? pts.map(q.to) : pts,
    A = at.map((p) => p[0]),
    Y = at.map((p) => p[1]),
    b = [min(...A), max(...A), min(...Y), max(...Y), q.ring, q.ring];
  for (const o of list) if (o[5] >= q.ring && o[0] < b[1] && o[1] > b[0] && o[2] < b[3] && o[3] > b[2]) b[4] = min(b[4], o[4] - step(q.ring));
  list.push(b);
  return q.ring - b[4];
};
/** 0 at both ends of the forest behind us, where the open water begins, 1 further in */
const ends = (a, w = 16) => max(0, min(1, (a - 73) / w, (289 - a) / w));
/** a flat shape [[a, y], ..], any way round, that looks at the middle */
const shape = (out, q, pts, c) => {
  const s = pts.reduce((v, [a, b], i) => v + a * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * b, 0);
  const near = before(out, q, pts);
  out.poly(
    (s > 0 ? pts : [...pts].reverse()).map(([a, y]) => q(a, y, near)),
    GL(c),
  );
};
/** the edge of land on the horizon: [[a, y], ..] filled down to the water */
const ridge = (out, q, pts, c, foot = -1) => {
  for (let i = 0; i < pts.length - 1; i++) shape(out, q, [[pts[i][0], foot], [pts[i + 1][0], foot], pts[i + 1], pts[i]], c); // prettier-ignore
};
const line = (a0, a1, n, f) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [a, f(a)]; }); // prettier-ignore
/** the mountain: far higher than everything, white, its shade a soft blue, its foot lost in the air */
export function mountain(out) {
  const q = on(1500),
    M = 31; // south of the downtown silhouette
  // [degrees from the top, height]: the long shoulder on the left, the notch, the broad crown, the lower shoulder on the right
  const T = [[-21, 62], [-17, 84], [-13.6, 118], [-11, 150], [-9.2, 186], [-7.4, 232], [-6.4, 246], [-5.2, 288], [-3.6, 334], [-2.6, 356], [-1.2, 374], [0.4, 378], [1.8, 366], [2.8, 372], [3.8, 352], [5.0, 306], [6.0, 262], [6.9, 244], [8.0, 236], [9.4, 188], [11.4, 146], [14, 116], [18, 88], [23, 66]]; // prettier-ignore
  const P = T.map(([a, y]) => [M + a, y]);
  ridge(out, q, P, '#c3d5e8', 40);
  // the sun is on its right side: clean white planes between ridges of rock
  const F = (pts, c) => shape(out, on(1498), pts.map(([a, y]) => [M + a, y]), c); // prettier-ignore
  const s = '#fbf6f0',
    w = '#f3ecee';
  F([[-1.2, 374], [0.4, 378], [1.8, 366], [2.8, 372], [3.8, 352], [5, 306], [4.0, 300], [3.2, 316], [2.2, 300], [1.4, 322], [0.2, 330], [-0.6, 352]], s); // prettier-ignore
  F(
    [
      [5, 306],
      [6, 262],
      [6.9, 244],
      [8, 236],
      [9.4, 188],
      [8.2, 190],
      [7.2, 208],
      [5.9, 214],
      [5.2, 236],
      [4.6, 268],
      [4.0, 300],
    ],
    s,
  );
  F(
    [
      [1.4, 322],
      [2.2, 300],
      [2.4, 262],
      [3.4, 224],
      [3.0, 186],
      [1.8, 214],
      [1.4, 252],
      [0.6, 288],
    ],
    s,
  );
  F(
    [
      [-2.6, 356],
      [-1.2, 374],
      [-0.6, 352],
      [-1.4, 318],
      [-1.2, 280],
      [-2.4, 240],
      [-2.2, 292],
    ],
    w,
  );
  F(
    [
      [-5.2, 288],
      [-3.6, 334],
      [-3.2, 306],
      [-3.8, 262],
      [-5.4, 214],
      [-5.0, 254],
    ],
    w,
  );
  F(
    [
      [-7.4, 232],
      [-6.4, 246],
      [-6.6, 214],
      [-8.2, 172],
      [-8.0, 204],
    ],
    w,
  );
  F(
    [
      [3.4, 224],
      [4.4, 230],
      [5.2, 186],
      [6.6, 156],
      [5.4, 150],
      [4.2, 172],
    ],
    w,
  );
  F(
    [
      [-0.6, 236],
      [0.4, 226],
      [0.8, 178],
      [-0.2, 142],
      [-1.0, 172],
    ],
    w,
  );
  // bare rock shows, blue with distance
  for (const p of [[[-3.0, 262], [-2.2, 232], [-2.6, 196], [-3.6, 206]], [[2.4, 262], [2.9, 240], [2.6, 214], [2.0, 236]], [[-6.2, 196], [-5.2, 168], [-6.4, 142], [-7.4, 160]], [[7.2, 208], [8.0, 192], [7.4, 160], [6.4, 176]], [[0.2, 300], [0.7, 284], [0.4, 256], [-0.2, 276]]]) F(p, '#9db5d2'); // prettier-ignore
  // the lower ranges before it, each one nearer and darker, then air
  ridge(
    out,
    on(1300),
    line(-8, 62, 60, (a) => 66 + 14 * sin(a * 0.42) + 8 * sin(a * 1.1 + 1) + 5 * sin(a * 2.7) - 0.02 * (a - 25) ** 2),
    '#b3cadd',
  );
  ridge(
    out,
    on(1200),
    line(
      -30,
      74,
      70,
      (a) =>
        (42 + 9 * sin(a * 0.3 + 2) + 6 * sin(a * 0.9) + 3 * sin(a * 2.3)) *
        min(1, (a + 30) / 14 + 0.02, (74 - a) / 14 + 0.02),
    ),
    '#a3bfd2',
  );
}
/** green hills with houses on them: left the one with the masts, right the long one behind the port */
function hills(out) {
  const r = dice(5),
    town = (q, a0, a1, y0, y1, n, k, c) => {
      for (let i = 0; i < n; i++) {
        const a = r.in(a0, a1),
          e = (a - a0) / (a1 - a0),
          y = y0 + (y1(a) - y0) * r(),
          w = r.in(0.16, 0.42) * k,
          h = r.in(3, 7) * k;
        if (e < 0) continue;
        shape(out, q, [[a - w, y], [a + w, y], [a + w, y + h], [a - w, y + h]], r.of(c)); // prettier-ignore
        shape(out, q, [[a - w * 1.1, y + h], [a + w * 1.1, y + h], [a + w * 0.7, y + h + 2 * k], [a - w * 0.7, y + h + 2 * k]], r.of(['#8c9db0', '#a5949c', '#7f93a6'])); // prettier-ignore
      }
    };
  const top = (a) => 30 + 24 * sin(max(0, min(1, (a + 47) / 27)) * PI) ** 0.8 + 2.4 * sin(a * 1.7) + 1.6 * sin(a * 4.1);
  ridge(out, on(880), line(-47, -17, 46, top), '#7fa69b');
  town(on(878), -44, -19, 5, (a) => top(a) - 10, 74, 1, ['#dfe3e0', '#cdd8dc', '#e8d8cc', '#c3cfd6']);
  // trees between the houses
  for (let i = 0; i < 90; i++) { const a = r.in(-45, -18), y = r() * (top(a) - 6), w = r.in(0.14, 0.3), h = r.in(5, 10); shape(out, on(876), [[a - w, y], [a + w, y], [a, y + h]], r.of(['#5f8f80', '#6b9a88', '#578476'])); } // prettier-ignore
  for (const [a, h] of [[-33.4, 40], [-31.8, 36], [-30.4, 42]]) { shape(out, on(879), [[a - 0.05, 40], [a + 0.05, 40], [a + 0.02, 52 + h], [a - 0.02, 52 + h]], '#b98a90'); } // prettier-ignore
  const west = (a) => 20 + 22 * min(1, (a - 41) / 12) + 2.6 * sin(a * 0.9) + 1.7 * sin(a * 2.9);
  ridge(out, on(860), line(41, 92, 60, west), '#7ba394');
  town(on(858), 43, 88, 4, (a) => west(a) - 9, 80, 1, ['#dfe3e0', '#cdd8dc', '#e8d8cc', '#b9c9cf']);
  for (let i = 0; i < 130; i++) { const a = r.in(42, 91), y = r() * (west(a) - 5), w = r.in(0.14, 0.32), h = r.in(5, 10); shape(out, on(856), [[a - w, y], [a + w, y], [a, y + h]], r.of(['#5a8b78', '#6b9a88', '#4f7f70'])); } // prettier-ignore
}
/** a tower of the city. a: its middle, w: half its width in degrees, h. o: c, top: 'flat' 'step' 'peak' 'slope' 'round', side: how much of it lies in shade */
function tower(out, q, a, w, h, o = {}) {
  const c = o.c || '#a9bccb',
    dark = o.dark || mix(tone(c, -0.12), '#6d8cae', 0.42),
    m = a - w * (o.side ?? 0.24), // the sun comes from the right: the left part lies in shade
    y0 = o.y ?? 0,
    f = (p, k) => shape(out, q, p, k);
  let t = h;
  if (o.top === 'step') (t = h * 0.88), f([[a - w * 0.62, t], [a + w * 0.62, t], [a + w * 0.62, h], [a - w * 0.62, h]], c), f([[a - w * 0.62, t], [m, t], [m, h], [a - w * 0.62, h]], dark); // prettier-ignore
  if (o.top === 'peak')
    (t = h * 0.84),
      f(
        [
          [a - w, t],
          [m, t],
          [a, h],
        ],
        dark,
      ),
      f(
        [
          [m, t],
          [a + w, t],
          [a, h],
        ],
        tone(c, 0.1),
      );
  if (o.top === 'slope')
    (t = h * 0.86),
      f(
        [
          [a - w, t],
          [a + w, t],
          [a + w, h],
        ],
        c,
      );
  if (o.top === 'round') { t = h * 0.93; const n = 7, p = Array.from({ length: n + 1 }, (_, i) => [a + w * cos((i / n) * PI), t + (h - t) * sin((i / n) * PI)]); f(p, c); } // prettier-ignore
  f(
    [
      [a - w, y0],
      [m, y0],
      [m, t],
      [a - w, t],
    ],
    dark,
  );
  f(
    [
      [m, y0],
      [a + w, y0],
      [a + w, t],
      [m, t],
    ],
    c,
  );
  // rows of windows, only hinted at, and a window here and there that throws the sun back
  const n = o.rows ?? Math.round(h / 13);
  for (let i = 1; i < n; i++) { const y = y0 + ((t - y0) * i) / n; f([[m + w * 0.1, y], [a + w * 0.86, y], [a + w * 0.86, y + 1.5], [m + w * 0.1, y + 1.5]], mix(c, dark, 0.5)); } // prettier-ignore
  if (o.shine) f([[m + w * 0.1, t * o.shine], [a + w * 0.9, t * o.shine], [a + w * 0.9, t * o.shine + h * 0.13], [m + w * 0.1, t * o.shine + h * 0.13]], '#fff4d2'); // prettier-ignore
  if (o.mast)
    f(
      [
        [a - 0.03, h],
        [a + 0.03, h],
        [a, h + o.mast],
      ],
      dark,
    );
}
/** the needle: three slim legs that draw in to a waist and open again, the round top like a saucer, a mast */
function needle(out, a, k) {
  const q = on(690),
    W1 = '#fffaf0',
    W2 = '#b8c4d6',
    y = (v) => v * k,
    d = (v) => (v * k) / 12.04, // degrees for metres at this distance
    leg = (s, c) => {
      const L = [[0, 8.2], [30, 5.2], [62, 2.9], [92, 2.2], [118, 3.0], [134, 5.2]]; // prettier-ignore
      for (let i = 0; i < L.length - 1; i++) shape(out, q, [[a + s * d(L[i][1]), y(L[i][0])], [a + s * d(L[i][1] - 2.0), y(L[i][0])], [a + s * d(L[i + 1][1] - 1.7), y(L[i + 1][0])], [a + s * d(L[i + 1][1]), y(L[i + 1][0])]], c); // prettier-ignore
    };
  shape(
    out,
    q,
    [
      [a - d(1.2), 0],
      [a + d(1.2), 0],
      [a + d(1.0), y(136)],
      [a - d(1.0), y(136)],
    ],
    '#93a3bb',
  );
  leg(-1, W2), leg(1, W1);
  shape(
    out,
    q,
    [
      [a - d(6), y(26)],
      [a + d(6), y(26)],
      [a + d(6), y(30)],
      [a - d(6), y(30)],
    ],
    W1,
  );
  // the saucer
  const S = (y0, y1, w0, w1, c) =>
    shape(
      out,
      on(688),
      [
        [a - d(w0), y(y0)],
        [a + d(w0), y(y0)],
        [a + d(w1), y(y1)],
        [a - d(w1), y(y1)],
      ],
      c,
    );
  S(132, 137, 5, 12.5, W2), S(137, 140, 12.5, 21, '#8fa0ba'), S(140, 143.5, 21, 21, W1), S(143.5, 148, 15.5, 14.5, '#6d84a6'), S(148, 151, 18, 16.5, W1), S(151, 157, 13, 5, W2), S(157, 163, 4, 2.4, W1); // prettier-ignore
  shape(
    out,
    on(686),
    [
      [a + d(3), y(140)],
      [a + d(21), y(140)],
      [a + d(21), y(143.5)],
      [a + d(3), y(143.5)],
    ],
    '#ffffff',
  );
  shape(
    out,
    q,
    [
      [a - d(0.8), y(163)],
      [a + d(0.8), y(163)],
      [a, y(186)],
    ],
    W2,
  );
}
// Extend the downtown seawall past the two ends of the playable
// promenade. The main piers are modeled in pier.js at street scale.
function waterfront(out) {
  const r=dice(52);
  out.box([0,SEA+.29,-157],[192,2.28,53.86],GL('#4b626c'));
  out.box([0,SEA+1.2,-138],[176,.25,15.55],GL('#9f8468'));
  for (const side of [1,-1]) {
    for(let i=0;i<5;i++){
      const x=side*(44+i*9.6), w=5.4+r()*2.2,d=9+r()*10;
      const z=-130+d*.5;
      out.box([x,SEA+.54,z],[w+1.38,1.32,d+.24],GL('#594f4d'));
      out.box([x,SEA+2.73,z],[w,3,d-.64],GL(r.of(['#934e3b','#5c8483','#97644b','#3f6774'])));
      const tip=z+d*.5-.3;
      out.poly([[x-w*.5,SEA+4.22,tip],[x+w*.5,SEA+4.22,tip],[x,SEA+5.91,tip]],GL('#b4866a'));
      for(const s of [-1,1]){
        const edge=x+s*w*.56;
        out.poly([[x,SEA+6,tip+.24],[edge,SEA+4.1,tip+.24],[edge,SEA+4.1,-130.6],[x,SEA+6,-130.6]],{...GL('#405465'),two:1});
      }
      for(let j=-1;j<=1;j++)out.box([x+j*1.54,SEA+2.54,tip],[1.2,2.2,.08],GL('#3e5269'));
      if(i>1)continue;
      // the nearest two on the side one sees from the deck: posts, high doors, a row of lit panes, skylights in the roof
      const u=x-side*(w*.5+.03), n=5, l=(d-1)/n;
      for(let k=0;k<=n;k++)out.box([u,SEA+2.6,z-d*.5+.5+k*l],[.16,2.8,.22],GL('#e3c39a'));
      out.box([u,SEA+3.9,z],[.2,.24,d-.7],GL('#e3c39a')); out.box([u,SEA+1.34,z],[.2,.3,d-.7],GL('#3e4658'));
      for(let k=0;k<n;k++){
        const v=z-d*.5+.5+(k+.5)*l;
        if(k%2){out.box([u,SEA+2.42,v],[.1,2,l*.7],GL('#4a3f50')); out.box([u,SEA+2.42,v],[.13,2.03,.08],GL('#e3c39a'));}
        else for(const e of [-.24,.24])out.box([u,SEA+2.9,v+e*l],[.1,.9,l*.34],GL('#ffd98f'));
        const R=(t,b)=>[x-side*w*.56*t,SEA+6.05-1.9*t,b];
        if(k%2)out.poly([R(.25,v-l*.36),R(.62,v-l*.36),R(.62,v+l*.36),R(.25,v+l*.36)],{...GL('#8fb0bd'),two:1});
      }
    }
    // Belltown on the north end, and warehouses toward the stadiums.
    for(let i=0;i<12;i++){
      const x=side*(7+i*7.4),h=r.in(3.4,8.2)*(side<0?1.28:1);
      const z=-144+r(), c=r.of(['#928a88','#bd9281','#986c60','#a6a89a']);
      // in the middle stand the houses of Alaskan Way (street.js)
      if(i>6)out.box([x,SEA+h*.5+1.13,z], [7.33,h,6.24],GL(c));
    }
    for(let i=0;i<18;i++){
      const x=side*(87+i*6.6),z=-142-i*3;
      out.box([x,SEA+.05,z],[7,2.5,21],GL('#72877d'));
      if(side<0)out.box([x,SEA+3,z-7],[6.46,5+r()*2,7.9],GL('#918d82'));
    }
  }
}
export function city(out) {
  hills(out);
  waterfront(out);
  const r = dice(14),
    q1 = on(800),
    q2 = on(760),
    q3 = on(720);
  // the ground it stands on
  ridge(
    out,
    on(830),
    line(-22, 45, 40, (a) => 20 + 7 * sin(a * 0.35 + 1) + 2 * sin(a * 1.9)),
    '#93b0b4',
  );
  // behind: pale, close together
  for (let i = 0; i < 34; i++) { const a = -15.5 + i * 0.92 + r.in(-0.3, 0.3), m = Math.exp(-(((a - 4) / 9) ** 2)); tower(out, q1, a, r.in(0.42, 0.72), 34 + 62 * m * r.in(0.5, 1) + r.in(0, 14), { c: r.of(['#b9cad6', '#c6d2da', '#adc2d2', '#cfd3d6']), rows: 0, top: r.of(['flat', 'flat', 'step']) }); } // prettier-ignore
  // the towers one knows by their shape. All a little otherwise than they are
  const B = '#8ea9c0', S = '#d9d3cf', T = '#e3cdbb', K = '#5e7595', G = '#9cc0cc'; // prettier-ignore
  for (const [a, w, h, o] of [
    [-9.4, 0.62, 58, { c: G, shine: 0.6 }], [-7.9, 0.6, 72, { c: S }], [-6.3, 0.72, 66, { c: B, top: 'slope' }], [-4.9, 0.6, 88, { c: G, shine: 0.7 }], [-3.4, 0.66, 74, { c: T, top: 'step' }],
    [-1.9, 0.7, 96, { c: B }], [-0.2, 0.62, 84, { c: S, top: 'round' }], [1.5, 0.78, 128, { c: '#e6d3c6', top: 'peak', mast: 8 }], [3.2, 0.62, 104, { c: G, shine: 0.45 }], [4.7, 0.66, 118, { c: K, dark: '#4c6285' }],
    [6.0, 0.7, 98, { c: S, top: 'step' }], [7.5, 0.66, 122, { c: B, top: 'round', shine: 0.66 }], [9.4, 0.92, 158, { c: '#51678a', dark: '#3f5378', top: 'step', mast: 9 }], [11.2, 0.66, 92, { c: T }], [12.7, 0.56, 70, { c: G }],
  ]) tower(out, q2, a, w, h, o); // prettier-ignore
  // before them, down to the water: low and warm
  for (let i = 0; i < 46; i++) { const a = -17.5 + i * 0.74 + r.in(-0.2, 0.2); tower(out, q3, a, r.in(0.3, 0.62), r.in(16, 34) * (a > 13 ? 0.7 : 1), { c: r.of(['#e9d6c4', '#d9b9a6', '#cfd6d8', '#c08f82', '#efe4d6', '#b9c9cf']), rows: 2, top: r.of(['flat', 'flat', 'step', 'slope']) }); } // prettier-ignore
  // the old white one with the pointed hat, that was the highest once
  tower(out, on(716), 14.6, 0.42, 62, { c: '#fff6e8', dark: '#c9cede', top: 'peak', mast: 4 });
  needle(out, -14.9, 0.89);
  cranes(out);
}
/** the port: rows of high cranes like animals that drink, red and white, stacks of boxes under them, a ship */
function cranes(out) {
  const q = on(700),
    d = 12.2;
  shape(
    out,
    on(702),
    [
      [17, -1],
      [44, -1],
      [44, 4],
      [17, 4],
    ],
    '#8796a6',
  );
  for (let i = 0; i < 9; i++) {
    const a = 19.6 + i * 2.15 + (i % 3) * 0.3,
      c = i % 4 === 3 ? '#dfe6ea' : '#e2704f',
      s = tone(c, -0.25),
      k = 1 + 0.1 * (i % 2),
      p = (u, v) => [a + (u * k) / d, 4 + v * k],
      bar = (u0, v0, u1, v1, w, col = c) => { const l = Math.hypot(u1 - u0, v1 - v0), x = (-(v1 - v0) / l) * w, y = ((u1 - u0) / l) * w; shape(out, q, [p(u0 + x, v0 + y), p(u1 + x, v1 + y), p(u1 - x, v1 - y), p(u0 - x, v0 - y)], col); }; // prettier-ignore
    bar(-6, 0, -5, 28, 0.8, s), bar(6, 0, 5, 28, 0.8), bar(-6, 13, 6, 13, 0.7, s), bar(-13, 28, 12, 28, 1.0);
    // the long arm: half of them have lifted it
    if (i % 2) bar(12, 28, 27, 50, 0.8), bar(0, 44, 27, 50, 0.35, s);
    else bar(12, 28, 38, 28, 0.9), bar(0, 44, 37, 29, 0.35, s);
    bar(-2, 28, 0, 44, 0.7, s), bar(4, 28, 0, 44, 0.7), bar(0, 44, -13, 29, 0.35, s);
  }
  const r = dice(3);
  for (let i = 0; i < 58; i++) { const a = 18 + r() * 23, y = 4 + Math.floor(r() * 4) * 2.8; shape(out, on(698), [[a, y], [a + 0.62, y], [a + 0.62, y + 2.6], [a, y + 2.6]], r.of(['#c9604c', '#4f7fa6', '#e3b45c', '#5f9c8c', '#dfe3e0', '#a86a7c'])); } // prettier-ignore
  // the ship: long, dark, piled up
  shape(
    out,
    on(690),
    [
      [29.6, 0],
      [40.6, 0],
      [41.4, 7],
      [29.2, 7],
    ],
    '#3f5678',
  );
  shape(
    out,
    on(690),
    [
      [29.6, 0],
      [40.6, 0],
      [40.7, 1.6],
      [29.55, 1.6],
    ],
    '#a8483f',
  );
  for (let i = 0; i < 26; i++) { const a = 30.1 + (i % 13) * 0.72, y = 7 + Math.floor(i / 13) * 3; shape(out, on(689), [[a, y], [a + 0.66, y], [a + 0.66, y + 2.8], [a, y + 2.8]], r.of(['#e2704f', '#4f8fb0', '#e8c06a', '#6fae98', '#e9e4dc', '#b5708a'])); } // prettier-ignore
  shape(
    out,
    on(688),
    [
      [39.6, 7],
      [40.5, 7],
      [40.5, 18],
      [39.6, 18],
    ],
    '#f6f1e6',
  );
}
/** the other side of the sound: long dark green islands, the mountains of the peninsula far behind them */
export function islands(out) {
  const west = (r) => {
    const q = on(r),
      w = (a, y, near) => q(180 + a, y * 3.3, near);
    w.ring = q.ring;
    w.to = ([a, y]) => [180 + a, y * 3.3];
    return w;
  };
  // The Olympic range appears over Bainbridge Island, due west. Break
  // the long ridge into blue planes and irregular snowfields.
  const peaks = [
    [-68, 0],
    [-59, 41],
    [-47, 73],
    [-38, 95],
    [-32, 123],
    [-27, 93],
    [-22, 118],
    [-15, 159],
    [-11, 131],
    [-8, 143],
    [-4, 118],
    [1, 150],
    [4, 136],
    [9, 173],
    [11, 168],
    [15, 139],
    [18, 146],
    [24, 111],
    [27, 133],
    [30, 113],
    [35, 129],
    [41, 80],
    [58, 31],
    [66, 0],
  ];
  ridge(out, west(1400), peaks, '#8faecc');
  for (let i = 1; i < peaks.length - 1; i++) {
    const [a, h] = peaks[i];
    if (peaks[i - 1][1] > h || peaks[i + 1][1] > h) continue;
    shape(
      out,
      west(1398),
      [
        [a - 6, h - 66],
        [a, h],
        [a + 7, h - 72],
        [a + 3, h - 63],
        [a - 1, h - 27],
      ],
      '#7695b7',
    );
    shape(
      out,
      west(1396),
      [
        [a - 4, h - 25],
        [a, h + 1],
        [a + 3.3, h - 17],
        [a + 1, h - 15],
        [a + 0.5, h - 22],
        [a - 1, h - 9],
        [a - 2, h - 20],
      ],
      '#f6f8fd',
    );
  }
  for (const [r, y, c] of [
    [1270, 69, '#7594a7'],
    [1010, 35, '#68888b'],
    [960, 24, '#436d73'],
  ]) {
    ridge(
      out,
      west(r),
      line(-61, 80, 150, (a) => y * min(1, (a + 61) / 13, (80 - a) / 13) ** 0.7 * (1 + 0.16 * sin(a * 0.28 + r) + 0.1 * sin(a * 0.81) + 0.046 * sin(a * 2.83))),
      c,
    );
  }


  ridge(out, on(1400), line(-150, -50, 90, (a) => max(0, 46 + 26 * sin(a * 0.23 + 0.6) + 15 * sin(a * 0.61) + 8 * abs(sin(a * 1.3)) + 4 * abs(sin(a * 3.1))) * min(1, (-50 - a) / 22 + 0.02)), '#b4cde0'); // prettier-ignore
  ridge(out, on(1000), line(-134, -52, 70, (a) => max(0, 17 + 5 * sin(a * 0.3) + 2.4 * sin(a * 1.1) + 1.4 * abs(sin(a * 4.3))) * min(1, (-52 - a) / 8 + 0.1)), '#86b0a8'); // prettier-ignore
  ridge(
    out,
    on(1400),
    line(86, 150, 50, (a) => max(0, 40 + 12 * sin(a * 0.3)) * min(1, (a - 86) / 14 + 0.02)),
    '#b4cde0',
  );
}
/** the forest goes on behind the banks: three ranks of trunks in ever paler air, and pale air behind them */
export function mist(out) {
  const r = dice(66),
    // how far round it goes: the open side is the water. From the right over the back to the left
    A0 = 78,
    A1 = 286;
  const wall = (R, y0, y1, c) => { for (let a = A0 - 4; a < A1 + 4; a += 8) { const p = (t, y) => [sin(t * D) * R, y, -cos(t * D) * R], Y = (t, v) => -20 + (v + 20) * ends(t, 24) ** 0.7, m = a + 4; for (const P of [[p(a, -20), p(m, -20), p(m, Y(m, y1) + 3), p(m - 1.8, Y(m, y1) - 4), p(a, Y(a, y1) - 3)], [p(m, -20), p(a + 8, -20), p(a + 8, Y(a + 8, y1) - 3), p(m + 1.6, Y(m, y1) - 5), p(m, Y(m, y1) + 3)]]) out.poly(P, { ...GL(c), two: 1 }); } }; // prettier-ignore
  wall(108, 0, 14, '#cfe2d6'), wall(108.5, 0, 27, '#bfd8cd'), wall(109, 0, 42, '#abcbc0');
  for (const [
    R,
    n,
    c,
    c2,
    w,
  ] of [[96, 62, '#a9c6b8', '#9dbfb0', 0.8], [80, 50, '#86aa98', '#7da592', 0.8], [64, 40, '#64897a', '#5a8473', 0.75]]) // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = A0 + 2 + ((A1 - A0 - 4) * (i + r.in(-0.35, 0.35))) / n,
        q = (u, y, k = 0) => { const t = a * D + u / R; return [sin(t) * (R - k), y, -cos(t) * (R - k)]; }, // prettier-ignore
        h = r.in(26, 40),
        b = w * r.in(0.6, 1.25),
        y0 = 3,
        z = (i % 3) * 0.55; // neighbours reach into each other: never two of them equally far away
      // the sun comes through on the right: fewer and lower there
      const low = (abs(a - 116) < 9 ? 0.45 : 1) * (0.4 + 0.6 * ends(a, 14));
      out.poly([q(-b, y0, z), q(b, y0, z), q(b * 0.3, h * low, z), q(-b * 0.3, h * low, z)], { ...GL(c), two: 1 });
      const m = 9;
      for (let k = 0; k < m; k++) {
        const y = (0.24 + (0.72 * k) / m) * h * low,
          l = (1 - (k / m) * 0.75) * r.in(4.2, 6.4) * (R / 80),
          s = k % 2 ? 1 : -1,
          e = z + 0.08 + k * 0.05;
        out.poly([q(0, y + 2.6, e), q(s * l * 0.55, y + 0.6, e), q(s * l, y - 1.4, e), q(s * l * 0.62, y - 0.9, e), q(s * l * 0.3, y - 1.6, e), q(0, y - 0.2, e)], { ...GL(k % 3 ? c2 : c), two: 1 }); // prettier-ignore
      }
    }
}
/** the ground goes on under them */
export function beyondBanks(out) {
  // the bluff does not end where our ground ends: both arms of the bay run on a little and go down into the sea, and so do their outer sides
  for (const s of [-1, 1])
    for (const north of [1, 0]) {
      const n = 10,
        P = (j, i) => {
          const t = i / 6,
            x = north ? 31 + j * 1.5 : 45.98,
            z = north ? -35.98 : -36 + j * 3.4,
            h = groundAt(s * x, z),
            y =
              SEA -
              0.6 +
              (h - SEA + 0.6) * max(0, 1 - t ** (north ? 1.5 : 1.9)) +
              (i && i < 6 ? 0.4 * sin(i * 3 + j * 1.7) : 0),
            w = i % 6 ? 0.6 * sin(i * 2.3 + j) : 0;
          return north ? [s * (x + 5 * t * t + w), y, z - 19 * t] : [s * (x + 13 * t), y, z + w - 6 * t];
        };
      for (let j = 0; j < n; j++)
        for (let i = 0; i < 6; i++)
          for (const T of [
            [P(j, i), P(j, i + 1), P(j + 1, i + 1)],
            [P(j, i), P(j + 1, i + 1), P(j + 1, i)],
          ]) {
            // prettier-ignore
            const y = (T[0][1] + T[1][1] + T[2][1]) / 3;
            out.poly(T, { m: 'wall', c: y > -7.6 ? '#7c9c5c' : ['#cdb092', '#b9947f', '#c7a68a', '#ad8878'][floor((y + 40) / 1.5) & 3], s: null, two: 1 }); // prettier-ignore
          }
    }
  // Headlands continue past either side of the forest. From the deck
  // across the Sound the ridgeline stays below the distant Olympics.
  for (const side of [-1, 1]) {
    const ridge = (x) => [side * x, SEA + 11 + 8 * sin(x * 0.064) + 4 * cos(x * 0.153), -1 + x * 0.11];
    const shore = (x) => [x * side, SEA - 0.46, -48 + 24 * sin(x * 0.029) + x * 0.14];
    for (let i = 0; i < 42; i++) {
      const u = 39 + i * 5.6,
        v = u + 5.6;
      out.poly([ridge(u), ridge(v), shore(v), shore(u)], { ...GL(i % 2 ? '#457670' : '#4a7b72'), two: 1 });
      const [x, y, z] = ridge(u);
      for (let j = 0; j < 4; j++) {
        const h = 5 + sin(u * 0.67 + j) * 2.8, depth = z + j * .081;
        out.poly(
          [
            [x + j * 1.4 * side - 2, y - 2.1, depth],
            [x + j * 1.4 * side, y + h, depth],
            [x + j * 1.4 * side + 2, y - 2.1, depth],
          ],
          { ...GL(j % 2 ? '#356767' : '#4a7b72'), two: 1 },
        );
      }
    }
  }
  const R = [44, 60, 84, 110],
    y = (r, a) => 7.5 + (r - 44) * 0.03 + 1.2 * sin(a * 0.09 + r);
  for (let a = 72; a < 290; a += 9)
    for (let j = 0; j < 3; j++) {
      const p = (r, t) => [
        sin(t * D) * r,
        -18 + (18 + (j === 0 && r === 44 ? 5.5 : y(r, t))) * ends(t, 20) ** 0.6,
        -cos(t * D) * r,
      ];
      out.poly([p(R[j], a), p(R[j], a + 9), p(R[j + 1], a + 9), p(R[j + 1], a)], {
        m: 'wall',
        c: ['#7c9c5c', '#93b48c', '#b5cfba'][j],
        s: null,
        two: 1,
      });
    }
}
export { cos, C };
