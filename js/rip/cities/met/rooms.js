// The rooms, one function each: walls, floor, ceiling, and the upper floor inside it. In world coordinates. Pure, runs in node.
import { tone, flat, floorOn, rect, ring } from '../kit/draw.js';
import { C } from './look.js';
import { DOORS, ROOMS, U, T, SLAB, BALCONY, DOMES, STAIR, COURT, COLUMNS, NILE, IRON, LEDGE, LOGGIA, DECK } from './plan.js';
import { pillar, under, panels, dado } from './light.js';
import { place, walls, floor, ceiling, vault, domes, gallery, parapet, face, hold, onWall, W } from './shell.js';
const { PI, sin, cos, hypot, atan2, max, min } = Math,
  /** a round post with a foot and a head */
  post = (out, x, z, y0, y1, r, c, s = 'stone') =>
    out.lathe([x, y0, z], [[r * 1.45, 0], [r * 1.45, 0.16], [r * 1.1, 0.24], [r, 0.4], [r * 0.88, y1 - y0 - 0.34], [r * 1.3, y1 - y0 - 0.18], [r * 1.4, y1 - y0 - 0.14], [r * 1.4, y1 - y0]], { m: 'wall', c, s, seg: 18 }); // prettier-ignore
/** where the openings of a wall are, those one walks through on the ground */
export const DOORS_OF = (k, s) => DOORS.filter((d) => (d[0] === k || d[1] === k) && d[5] < 1 && place(d, k) === s).map((d) => [d[3], d[4]]); // prettier-ignore
export { post };
/** a star of eight points laid into the stone under the bowl, every point half light and half dark. r: how far it reaches */
const star = (out, r) => {
  const p = (i, q) => [sin((i * PI) / 8) * q, cos((i * PI) / 8) * q];
  for (let i = 0; i < 16; i += 2)
    for (const s of [-1, 1]) floorOn(out, [[0, 0], p(i + s, r * 0.5), p(i, i % 4 ? r * 0.8 : r)], s < 0 ? '#d9ac86' : '#ffeed0', 0.0112);
};
/** the upper side of the beams under the glass of the court: one pulls oneself up from the gallery */
export const BEAM = U + 2.2;
/** panes in an opening to the outside: bars one sees, and something solid */
const panes = (out, k, side, u0, u1, y0, y1, n, c) =>
  onWall(out, k, side, (q, a, b, X) => {
    const [p, r] = [Math.min(X(u0), X(u1)), max(X(u0), X(u1))];
    for (let i = 0; i <= n; i++) { const x = p + ((r - p) * i) / n; q.span([x - 0.05, y0, -0.34], [x + 0.05, y1, -0.24], W(c, { m: 'wall' })); } // prettier-ignore
    for (const y of [y0 + 0.05, y0 + (y1 - y0) * 0.62, y1 - 0.05])
      q.span([p, y - 0.05, -0.33], [r, y + 0.05, -0.25], W(c));
    q.hardBox([(p + r) / 2, (y0 + y1) / 2, -0.3], [r - p, y1 - y0, 0.2], { s: 'house' });
  });
export function hall(out) {
  const r = ROOMS.hall,
    w = BALCONY.w,
    [x, z] = [r.x1 - w, r.z1 - w],
    e = r.x1 - w - 6; // so far the galleries by the stairs and by the doors reach towards the middle
  floor(out, 'hall', C.floor);
  walls(out, 'hall', { c: C.lime, trim: { w: 0.24, key: 1, foot: '#2f5f5a' } });
  const cut = [r.x0 - T, -4.665, 4.665, r.x1 + T];
  domes(out, r.h, DOMES, [0, 1, 2].map((i) => [cut[i], r.z0 - T, cut[i + 1], r.z1 + T]), C.lime, C.lime2); // prettier-ignore
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [r.x0, -x] : [x, r.x1],
      [p, q] = s < 0 ? [-x, -e] : [e, x],
      side = s < 0 ? 'e' : 'w',
      at = (u) => [s * u - 0.75, s * u + 0.75]; // the gap in the wall over a STEP
    gallery(out, [a, r.z0, b, r.z1], C.lime2, { [side]: [-z, z] }, { top: C.upper });
    // the corners: in the north beside the opening to the stairs, in the south beside the doors. One climbs up to them from a plinth
    for (const [k, u] of [[-1, 8.2], [1, 7.6]]) {
      const [g, h] = at(u), rail = [[p, g], [h, q]]; // prettier-ignore
      gallery(out, k < 0 ? [p, r.z0, q, -z] : [p, z, q, r.z1], C.lime2, { [k < 0 ? 's' : 'n']: rail, [side]: k < 0 ? [r.z0, -z] : [z, r.z1] }, { top: C.upper }); // prettier-ignore
      hold(out, [g, k * z], [h, k * z], U, k < 0 ? 0 : PI);
    }
    gallery(out, s < 0 ? [-6.99, r.z0 - 1, -e, r.z0] : [e, r.z0 - 1, 6.99, r.z0], C.lime2, { [side]: [r.z0 - 1, r.z0] }, { top: C.upper, skip: 'zZ' }); // prettier-ignore
  }
  for (const s of [-1, 1]) for (const [a, b] of [[x + 0.35, 1.57], [x + 0.35, -1.57], [x + 0.35, z + 0.35], [x + 0.35, -z - 0.35], [e + 0.35, z + 0.35], [e + 0.35, -z - 0.35]]) pillar(out, s * a, b, 0, U - SLAB, 0.26, [-s * (a - 6), -b]); // prettier-ignore
  // in the shade of the balconies: dark fields overhead, panels of dark stone on the walls
  const y = U - SLAB, D = '#7a5168'; // prettier-ignore
  for (const s of [-1, 1]) under(out, s < 0 ? [r.x0, r.z0, -x, r.z1] : [x, r.z0, r.x1, r.z1], y), [-1, 1].forEach((k) => under(out, [s < 0 ? -x + 0.02 : e, k < 0 ? r.z0 : z, s < 0 ? -e : x - 0.02, k < 0 ? -z : r.z1], y)); // prettier-ignore
  for (const s of ['w', 'e']) panels(out, 'hall', s, y - 0.02, DOORS_OF('hall', s), D);
  for (const s of ['n', 's']) panels(out, 'hall', s, y - 0.02, [[-e, e], ...DOORS_OF('hall', s)], D);
  // round the bowl
  ring(out, 0, 0, 0, 3.1, '#f4e2c4', 0.0075, { n: 40 }), star(out, 3.02), ring(out, 0, 0, 3.1, 3.4, C.red, 0.0075, { n: 40 }), ring(out, 0, 0, 3.4, 3.9, C.knights, 0.0075, { n: 40 }); // prettier-ignore
}
export function stairs(out) {
  const r = ROOMS.stairs,
    { w, z, n, rise, go, rest, side, top } = STAIR,
    g = r.x1 - side;
  floor(out, 'stairs', C.floor);
  walls(out, 'stairs', { c: C.lime });
  ceiling(out, 'stairs', C.lime2, [[-3.4, -14.2, 3.4, -10.4], [-3.4, -19.4, 3.4, -15.6]]); // prettier-ignore
  for (const [f, y] of [[z, 0], [z - go * n - rest, rise * n]]) for (let i = 0; i < n; i++) out.span([-w, 0, f - go * (i + 1)], [w, y + rise * (i + 1), f - go * i], { m: 'wall', c: tone(C.lime, i % 2 ? 0.02 : -0.05), cap: '#f6e4c8', s: 'stone', skip: 'yz' }); // prettier-ignore
  out.span([-w, 0, z - go * n - rest], [w, rise * n, z - go * n], {
    m: 'wall',
    c: C.lime,
    cap: '#f6e4c8',
    s: 'stone',
    skip: 'yz',
  });
  // the low walls beside the flights
  for (const s of [-1, 1])
    out.in(0, 0, 0, PI / 2, (q) => {
      const y = (k) => rise * k,
        a = -z - 0.1,
        b = -z + go * n,
        c = b + rest,
        d = c + go * n,
        L = [[[a, 0], [b, 0], [b, y(12) + 0.62], [a, 0.62]], [[b, 0], [c, 0], [c, y(12) + 0.62], [b, y(12) + 0.62]], [[c, 0], [d, 0], [d, y(24) + 0.6], [c, y(12) + 0.62]]]; // prettier-ignore
      for (const p of L) q.prism(p, s < 0 ? -w - 0.3 : w, s < 0 ? -w : w + 0.3, { m: 'wall', c: C.lime2, s: 'stone' });
      // a rail of paler stone along the top, and below it, in the flank, a field of darker stone that climbs with it
      for (const [p, e] of [[[a - 0.006, 0.62], [b + 0.006, y(12) + 0.62]], [[b + 0.006, y(12) + 0.62], [c + 0.006, y(12) + 0.62]], [[c + 0.006, y(12) + 0.62], [d - 0.006, y(24) + 0.6]]]) q.prism([[p[0], p[1] - 0.13], [e[0], e[1] - 0.13], [e[0], e[1] + 0.012], [p[0], p[1] + 0.012]], (s < 0 ? -w - 0.3 : w) - 0.05, (s < 0 ? -w : w + 0.3) + 0.05, W('#f6e4c8')); // prettier-ignore
    });
  for (const s of [-1, 1])
    out.in(s * (w + 0.3), 0, 0, (s * PI) / 2, (q) => {
      const a = -z - 0.1, e = -r.z0, u = (v) => a + ((v - 0.62) * go) / rise, P = (L, y, k) => { const G = L.map(([m, v]) => [s * m, v]); flat(q, s < 0 ? G.reverse() : G, y, k); }; // prettier-ignore
      P([[a + 0.02, 0.01], [e, 0.01], [e, 0.2], [a + 0.02, 0.2]], 0.012, '#8a6470');
      P([[a + 0.16, 0.26], [e, 0.26], [e, 0.86], [u(1.2), 0.86], [a + 0.16, 0.4]], 0.012, '#c9a08e');
    });
  for (const s of ['w', 'e']) dado(out, 'stairs', s, 1.0, DOORS_OF('stairs', s), '#c9a08e', '#f6e4c8');
  gallery(out, [r.x0, r.z0, r.x1, top], C.lime2, { s: [[-g, -w], [w, g]] }, { top: C.upper }); // prettier-ignore
  out.span([-w - 0.3, 0, r.z0], [w + 0.3, U - SLAB, top], { m: 'wall', c: C.lime2, s: 'stone', skip: 'yYZz' });
  for (const s of [-1, 1]) gallery(out, s < 0 ? [r.x0, top, -g, r.z1] : [g, top, r.x1, r.z1], C.lime2, { [s < 0 ? 'e' : 'w']: [top, r.z1] }, { top: C.upper, skip: 'zZ' }); // prettier-ignore
}
export function entry(out) {
  floor(out, 'entry', C.lime2);
  walls(out, 'entry', { c: C.lime2 });
  ceiling(out, 'entry', C.lime, [[-3, 10.4, 3, 13.4]]);
  panes(out, 'entry', 's', -3.9, 3.9, 0, 7.4, 6, C.wood2);
}
export function cafe(out) {
  floor(out, 'cafe', '#c9805a');
  walls(out, 'cafe', { c: '#e8a06a' });
  ceiling(out, 'cafe', C.wood2);
  panes(out, 'cafe', 's', 6.9, 13.1, 0.8, 3.7, 5, C.wood2);
}
export function greek(out) {
  const r = ROOMS.greek,
    { c, r: rise } = COURT;
  floor(out, 'greek', C.marble2);
  walls(out, 'greek', { c: C.greek, up: 0 }); // the ends of the vault stand on the walls, in one plane with them
  out.in(r.x1, 0, 0, PI / 2, (q) => vault(q, { w: c, l: r.x1 - r.x0, y: r.h, r: rise, bands: 9, c: C.marble, c2: C.marble2, inner: C.marble })); // prettier-ignore
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [r.z0, -c] : [c, r.z1];
    ceiling(out, 'greek', C.greek2, [], { area: s < 0 ? [r.x0 - T, r.z0 - T, r.x1 + T, -c] : [r.x0 - T, c, r.x1 + T, r.z1 + T] }); // prettier-ignore
    gallery(out, [r.x0, a, r.x1, b], C.marble2, { [s < 0 ? 's' : 'n']: [[-42.4, -37.6], [-36, -23.6], [-22, -15]] }, { top: C.greek2 }); // prettier-ignore
    for (const x of [-22.8, -36.8]) hold(out, [x - 0.65, s * c], [x + 0.65, s * c], U, s < 0 ? 0 : PI);
    for (const x of COLUMNS) pillar(out, x, s * (c + 0.35), 0, U - SLAB, 0.36, [0.25, -s], ['#fff3df', '#e6c8c0', '#a87888']), post(out, x, s * (c + 0.45), U, r.h, 0.2, C.marble); // prettier-ignore
  }
  // upstairs the walls stand on a darker field with a ledge, up to where the frieze of the far end begins
  for (const s of ['n', 's', 'w']) dado(out, 'greek', s, U + 1.12, DOORS.filter((d) => (d[0] === 'greek' || d[1] === 'greek') && d[5] === U && place(d, 'greek') === s).map((d) => [d[3], d[4]]), '#7d3444', C.marble, U - 0.2); // prettier-ignore
  gallery(out, [r.x0, -c, r.x0 + 2.4, c], C.marble2, { e: [-c + 0.24, c - 0.24] }, { top: C.greek2, skip: 'zZ' });
  // beams under the glass: across from gallery to gallery, and one along the middle
  for (const x of [-26.35, -33.35, -40.35]) out.span([x - 0.4, BEAM - 0.35, -c - 0.9], [x + 0.4, BEAM, c + 0.9], { m: 'wall', c: C.greek2, cap: C.greek, s: 'deck' }); // prettier-ignore
  // their broad heads over the galleries: one gets hold of them from every side
  for (const x of [-26.35, -33.35, -40.35]) for (const q of [-1, 1]) for (const e of [-1, 1]) out.span([min(x + e * 0.4, x + e * 1.4), BEAM - 0.35, min(q * (c - 0.5), q * (c + 0.9))], [max(x + e * 0.4, x + e * 1.4), BEAM, max(q * (c - 0.5), q * (c + 0.9))], { m: 'wall', c: C.greek2, cap: C.greek, s: 'deck', skip: e < 0 ? 'X' : 'x' }); // prettier-ignore
  // each head stands on a pier over the edge of the gallery: whoever jumps from close by has a wall before them, not a gap
  for (const x of [-26.35, -33.35, -40.35]) for (const q of [-1, 1]) out.span([x - 1.15, U, min(q * (c + 0.02), q * (c + 0.86))], [x + 1.15, BEAM - 0.35, max(q * (c + 0.02), q * (c + 0.86))], { m: 'wall', c: C.greek2, s: 'stone', skip: 'yY' }); // prettier-ignore
  for (const [a, b] of [[-39.95, -33.75], [-32.95, -26.75]]) out.span([a, BEAM - 0.35, -0.4], [b, BEAM, 0.4], { m: 'wall', c: C.greek2, cap: C.greek, s: 'deck', skip: 'xX' }); // prettier-ignore
}
const plain = (k, c, top, holes) => (out) => { floor(out, k, C.floor), walls(out, k, { c }), ceiling(out, k, top || tone(c, -0.3), holes); }; // prettier-ignore
export const vases = plain('vases', '#4a2c58', '#2a1838');
export const store = plain('store', '#8aa0a8', C.wood2, [[-26, -15.6, -23, -12.4], [-14.5, -15.6, -11.5, -12.4]]); // prettier-ignore
export const small = plain('small', '#3a5a9c', '#24386f');
export const works = plain('works', '#d7b48c', C.wood2, [[9.2, -21, 12.8, -16.4], [9.2, -15, 12.8, -10.6]]);
export const music = plain('music', '#1d5a5c', '#174449', [[-9, -33, -4.2, -29], [-2.4, -33, 2.4, -29], [4.2, -33, 9, -29]]); // prettier-ignore
export function crypt(out) {
  floor(out, 'crypt', '#5a1f40');
  walls(out, 'crypt', { c: '#5a1f40' });
  ceiling(out, 'crypt', tone('#5a1f40', -0.15));
  for (const x of [-8.6, -3.2, 3.2, 8.6]) for (const z of [-28.9, -33.1]) pillar(out, x, z, 0, U - SLAB, 0.42, [x > 0 ? 1 : -1, 0.5], ['#e8a070', '#a8506a', '#5a2348']);
}
export function samurai(out) {
  floor(out, 'samurai', '#54313b');
  walls(out, 'samurai', { c: '#672535', trim: { c: '#ba7844', foot: '#311e2e' } });
  ceiling(out, 'samurai', '#2c2035');
}
export function knights(out) {
  const r = ROOMS.knights,
    top = r.h + 3.4,
    eye = [0, 2, -49];
  floor(out, 'knights', '#7d6480');
  walls(out, 'knights', { up: 0, c: C.knights });
  // a steep roof of wood on beams
  for (const s of [-1, 1]) {
    const a = [s * (r.x1 + T), r.h - 0.15], b = [0, top], m = hypot(a[0] - b[0], a[1] - b[1]); // prettier-ignore
    face(
      out,
      [
        [...a, r.z0 - T],
        [...b, r.z0 - T],
        [...b, r.z1 + T],
        [...a, r.z1 + T],
      ],
      eye,
      C.wood2,
    );
    out.hardBox([a[0] / 2 + s * 0.08, (a[1] + b[1]) / 2 + 0.25, (r.z0 + r.z1) / 2], [m + 0.3, 0.5, r.z1 - r.z0 + 1], { s: 'house', roll: atan2(b[1] - a[1], -a[0]) }); // prettier-ignore
    out.span(s < 0 ? [r.x0, U - SLAB, r.z0 + LEDGE] : [r.x1 - LEDGE, U - SLAB, r.z0 + LEDGE], s < 0 ? [r.x0 + LEDGE, U, r.z1 - LOGGIA] : [r.x1, U, r.z1 - LOGGIA], { m: 'wall', c: C.knights2, cap: C.upper, s: 'stone' }); // prettier-ignore
    hold(out, [s * (r.x1 - LEDGE), r.z0 + 2], [s * (r.x1 - LEDGE), r.z1 - LOGGIA - 0.3], U, (-s * PI) / 2);
  }
  for (const z of [r.z0, r.z1]) face(out, [[r.x0 - T + 0.2, r.h, z], [r.x1 + T - 0.2, r.h, z], [0, top, z]], eye, tone(C.knights, -0.1)); // prettier-ignore
  // as firm as the wall below: from the beams nobody leaps out through it
  for (const z of [r.z0 - T / 2, r.z1 + T / 2]) out.hardBox([0, (r.h + top) / 2, z], [r.x1 - r.x0, top - r.h, T], { s: 'stone' }); // prettier-ignore
  out.span([r.x0, U - SLAB, r.z0], [r.x1, U, r.z0 + LEDGE], {
    m: 'wall',
    c: C.knights2,
    cap: C.upper,
    s: 'stone',
    skip: 'z',
  });
  hold(out, [r.x0 + 1.5, r.z0 + LEDGE], [r.x1 - 1.5, r.z0 + LEDGE], U, 0);
  gallery(
    out,
    [r.x0, r.z1 - LOGGIA, r.x1, r.z1],
    C.knights2,
    {
      n: [
        [-9.2, -3],
        [-1.6, 1.6],
        [3, 9.2],
      ],
    },
    { top: C.upper },
  );
  for (const z of [-44, -52.6, -56.6]) out.span([r.x0, 7.4, z - 0.2], [r.x1, 7.8, z + 0.2], { m: 'wall', c: C.wood2, cap: C.wood, s: 'deck', skip: 'xX' }); // prettier-ignore
}
/** the slanting window, and what it stands on. Also the shape of the whole room */
export function egypt(out) {
  const r = ROOMS.egypt,
    { gallery: g, pool: p, way, lean } = NILE,
    foot = r.x1,
    head = r.x1 - lean,
    pools = [[p.x0, p.z0, p.x1, -way], [p.x0, way, p.x1, p.z1]]; // prettier-ignore
  floor(out, 'egypt', C.nile, pools);
  walls(out, 'egypt', { c: '#d3dcc4', skip: 'e', trim: { c: '#eef0dc' } });
  ceiling(out, 'egypt', '#aebfae', [[20.4, -9, 24.4, 9], [28, -9, 32, 9], [35.6, -9, 39.6, 9]], { area: [r.x0 - T, r.z0 - T, head + 0.1, r.z1 + T] }); // prettier-ignore
  for (const [a, b, c, d] of pools) {
    out.span([a, -0.6, b], [c, -0.17, d], { m: 'ground', c: '#1f6f86', s: 'ground', skip: 'XxZzy' });
    for (const q of [[[a, b], [c, b]], [[c, b], [c, d]], [[c, d], [a, d]], [[a, d], [a, b]]]) face(out, [[q[0][0], -0.17, q[0][1]], [q[1][0], -0.17, q[1][1]], [q[1][0], 0, q[1][1]], [q[0][0], 0, q[0][1]]], [(a + c) / 2, 0, (b + d) / 2], '#7fb0a8'); // prettier-ignore
  }
  // bars of the glass, and a wall one does not see
  const y = r.h, n = 14, m = hypot(lean, y), k = atan2(lean, y); // prettier-ignore
  for (let i = 0; i <= n; i++) { const z = r.z0 + ((r.z1 - r.z0) * i) / n; out.box([(foot + head) / 2, y / 2, z], [0.12, m, 0.13], { m: 'wall', c: '#8a7a86', s: null, roll: k }); } // prettier-ignore
  for (const t of [0.02, 0.25, 0.5, 0.75, 0.98]) out.span([foot - lean * t - 0.07, y * t - 0.05, r.z0], [foot - lean * t + 0.07, y * t + 0.05, r.z1], W('#8a7a86')); // prettier-ignore
  out.hardBox([(foot + head) / 2 + 0.3, y / 2, 0], [0.5, m + 1, r.z1 - r.z0 + 1], { roll: k, s: 'house' });
  out.span([foot - 0.75, 0, r.z0 + 0.01], [foot + 0.6, 0.45, r.z1 - 0.01], {
    m: 'wall',
    c: C.sandstone2,
    s: 'stone',
    skip: 'y',
  });
  // the galleries
  gallery(out, [r.x0, r.z0, r.x0 + g, r.z1], '#dfd8bc', { e: [[-r.z1 + g, -8.2], [-6.6, -1.1], [1.1, 6.6], [8.2, r.z1]] }, { top: C.upper }); // prettier-ignore
  for (const s of [-1, 1]) hold(out, [r.x0 + g, s * 8], [r.x0 + g, s * 6.8], U, PI / 2);
  const s = NILE.scaffold;
  gallery(out, [r.x0 + g, r.z0, 39, r.z0 + g], '#dfd8bc', { s: [[r.x0 + g, s.x0], [s.x1, 39]], e: [r.z0, r.z0 + g] }, { top: C.upper }); // prettier-ignore
  for (const z of [-11.15, -5.2, -1.57, 1.57, 5.2, 12.6]) post(out, r.x0 + g - 0.35, z, 0, U - SLAB, 0.26, '#ece4cc');
  for (const x of [24, 30, 37, 38.7]) post(out, x, r.z0 + g - 0.35, 0, U - SLAB, 0.26, '#ece4cc');
}
export function kids(out) {
  const r = ROOMS.kids;
  floor(out, 'kids', '#e9c48f');
  walls(out, 'kids', { c: C.kids });
  ceiling(out, 'kids', '#fff0cf', [[-27, 13, -23, 17], [-15, 13, -11, 17]]); // prettier-ignore
  for (const [a, b] of [[-29.4, -24.4], [-21.8, -16.2], [-13.6, -8.6]]) panes(out, 'kids', 's', a, b, 0.7, 5.6, 4, C.kids2); // prettier-ignore
  gallery(out, [r.x0, r.z0, r.x1, r.z0 + DECK.d], C.kids2, { s: [[r.x0, -24], [-22.6, DECK.slide - 0.7], [DECK.slide + 0.7, -14.6], [-12.6, r.x1]] }, { top: C.wood }); // prettier-ignore
  // posts only where something large stands beside them: a free one would stand between the eye and the player
  for (const x of [-30.75, -24.2, -21.45, -19.55, -14.6]) post(out, x, r.z0 + DECK.d - 0.26, 0, U - SLAB, 0.18, '#e8447a', 'wood');
}
export { parapet, IRON };
