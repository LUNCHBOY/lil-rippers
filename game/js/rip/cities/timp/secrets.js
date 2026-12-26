import { numberKeys, tapPlane } from '../../roam/secrets/tap.js';
// What the six secrets of the mountain do. The kit: docs/notes/secrets.md. Where they are: hidden.js.
import { THREE } from '../../../render.js';
import { lin, dice } from '../../../map/shape.js';
import { Slalom } from './descent.js';
import { KINDS } from './nature.js';
import { AT } from './plan.js';
import { HIDDEN, SIT, YAW, ROAST, Roast } from './hidden.js';
const { sin, cos, PI, max, min, floor } = Math,
  fire = AT.fire.at;
/** a clump one stops for: larger than its neighbours, in a ring of small stones */
const clump = (out, i) => {
  const kind = ['bluebell', 'columbine', 'paintbrush', 'lupine', 'sunflower'][i],
    q = dice(77 + i * 31);
  for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.045 * k; KINDS[kind](out, cos(a) * r, 0, sin(a) * r, 0.5 + 0.13 * q() - r * 0.3, q, 2.1); } // prettier-ignore
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI; out.lathe([cos(a) * 0.42, -0.02, sin(a) * 0.42], [[0.075, 0], [0.07, 0.05], [0, 0.075]], { m: 'prop', c: ['#e6d3b6', '#b9a08e', '#c99b78'][k % 3], s: null, seg: 5, flat: 1, turn: k }); } // prettier-ignore
};
// ---- the marshmallow
const SIDES = 12,
  [RAW, CREAM, GOLD, BROWN, BLACK] = ['#fffdf8', '#fff3dc', '#ffc02e', '#7a3f26', '#2b1f2a'].map((c) => lin(c)),
  STEPS = [[0, RAW], [ROAST.gold - 0.04, CREAM], [ROAST.gold + 0.04, GOLD], [ROAST.brown - 0.04, GOLD], [ROAST.burnt - 0.015, BROWN], [ROAST.burnt, BLACK]]; // prettier-ignore
/** its colour, in clear steps: white, golden, brown, black. It changes where Roast changes its mind */
const colour = (k, o) => {
  let i = 1;
  while (i < STEPS.length - 1 && k > STEPS[i][0]) i++;
  const [a, A] = STEPS[i - 1], [b, B] = STEPS[i], t = min(1, max(0, (k - a) / (b - a))); // prettier-ignore
  for (let e = 0; e < 3; e++) o[e] = A[e] + (B[e] - A[e]) * t;
};
function mallow() {
  const g = new THREE.BufferGeometry(),
    P = [],
    ix = [],
    prof = [[-0.062, 0.0], [-0.06, 0.036], [-0.045, 0.05], [0.045, 0.05], [0.06, 0.036], [0.062, 0.0]], // prettier-ignore
    n = prof.length;
  for (let s = 0; s < SIDES; s++) for (const e of [0, 1]) for (const [z, r] of prof) { const a = ((s + e) / SIDES) * 2 * PI; P.push(sin(a) * r, cos(a) * r, z); } // prettier-ignore
  for (let s = 0; s < SIDES; s++) for (let k = 0; k < n - 1; k++) { const a = s * 2 * n + k; ix.push(a, a + 1, a + n, a + n, a + 1, a + n + 1); } // prettier-ignore
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3));
  g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.FrontSide })),
    c = [0, 0, 0];
  const line = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#2b1f3a', side: THREE.BackSide })); // so that golden is golden before a flame, too
  line.scale.set(1.16, 1.16, 1.1);
  m.add(line);
  return {
    drop: () => (g.dispose(), m.material.dispose(), line.material.dispose()),
    m,
    paint(at) {
      const a = g.attributes.color;
      colour(at, c);
      // a little darker at its ends and along two sides, so that one sees it turn
      for (let i = 0; i < a.count; i++) { const k = i % n, l = (k === 0 || k === n - 1 ? 0.9 : 1) * (floor(i / (2 * n)) % 6 ? 1 : 0.93); a.setXYZ(i, c[0] * l, c[1] * l, c[2] * l); } // prettier-ignore
      a.needsUpdate = true;
    },
  };
}
// Numbered handles, one toasted face and one white face. The heat band
// over each skewer uses the same thresholds as the marshmallow.
function camp(api, look) {
  const g = new Roast(), root = api.root, [x, y, z] = fire, h = y + 0.62,
    angle = YAW, sx = -cos(angle), sz = sin(angle), dx = sin(angle), dz = cos(angle),
    at = (i, v, a) => [x + sx * (i - 1) * 0.32 + dx * a, h + v, z + sz * (i - 1) * 0.32 + dz * a],
    eye = at(1, 1.38, -1.16), center = at(1, 0, -0.16), mats = [],
    mat = color => {
      const m = new THREE.MeshBasicMaterial({ color });
      mats.push(m);
      return m;
    },
    ink = mat('#2f2042'), gold = mat('#ffbf35'), white = mat('#fff3d5'), wood = mat('#bf7740'),
    piece = (parent, geo, paint, p) => {
      const m = new THREE.Mesh(geo, paint);
      parent.add(m);
      m.position.set(...p);
      return m;
    },
    box = (parent, w, b, d, m, a, v, l) => piece(parent, new THREE.BoxGeometry(w, b, d), m, [a, v, l]);
  api.screen.body.put(SIT[0] - dx * 0.5, SIT[1], SIT[2] - dz * 0.5, angle);
  api.camera(eye, center, 47, 0.34);
  const racks = g.slots.map((_, i) => {
    const o = mallow(), stick = new THREE.Group(), label = new THREE.Group();
    root.add(o.m, stick, label);
    stick.position.set(...at(i, 0, -0.14));
    stick.rotation.y = angle;
    box(stick, 0.018, 0.018, 0.7, wood, 0, 0, -0.27);
    box(stick, 0.085, 0.06, 0.26, ink, 0, 0, -0.53);
    const ring = piece(stick, new THREE.TorusGeometry(0.106, 0.009, 6, 32), gold, [0, -0.062, 0]);
    ring.rotation.x = -PI / 2;
    label.position.set(...at(i, 0.055, -0.63));
    label.lookAt(...at(i, 1.38, -1.16));
    const badge = piece(label, new THREE.CircleGeometry(0.077, 24), ink, [0, 0, 0]);
    // Compact block numerals, legible on a phone.
    const digits = [['010','110','010','010','111'],['111','001','111','100','111'],['111','001','111','001','111']];
    const num = mat('#fff3d5');
    digits[i].forEach((row, r) => [...row].forEach((b, c) => {
      if (b === '1') box(label, 0.018, 0.018, 0.002, num, (c - 1) * 0.018, (2 - r) * 0.018, 0.005);
    }));
    const gauge = new THREE.Group();
    root.add(gauge);
    gauge.position.set(...at(i, 0.11, 0.015));
    gauge.lookAt(...at(i, 1.38, -1.16));
    const boundary = ROAST.gold / ROAST.burnt;
    box(gauge, 0.245, 0.055, 0.01, ink, 0, 0, 0);
    box(gauge, 0.215, 0.027, 0.005, wood, 0, 0, 0.009);
    box(gauge, 0.215 * (1 - boundary), 0.033, 0.005, gold, 0.1075 * boundary, 0, 0.016);
    const pin = box(gauge, 0.014, 0.05, 0.005, white, 0, 0, 0.022);
    const pips = [0, 1].map(j => piece(gauge, new THREE.CircleGeometry(0.018, 16), white, [(j - 0.5) * 0.054, 0.057, 0]));
    return { o, stick, label, badge, num, ring, gauge, pin, pips };
  });
  api.root.userData.game = { g, look };
  const strikes = [],
    keys = numberKeys(api, 3, i => strikes.push(i)),
    tap = tapPlane(api, h, (a, b) => {
      const lane = 1 + ((a - x) * sx + (b - z) * sz) / 0.32;
      if (lane < -0.5 || lane > 2.5) return false;
      strikes.push(Math.round(lane));
      return true;
    });
  let move = 0, again = 0, notice = 0, message = '', end = 0;
  api.goal('Toast both sides of 5 of 7', 'Gold once to flip · twice to serve');
  api.move('Turn / serve', '1 / 2 / 3');
  api.say('Start roasting');
  api.score(0, '0/5');
  const event = (what, i) => {
    if (!what) return;
    notice = 0.68;
    if (what === 'served') {
      message = 'Served!';
      api.score(g.n, g.n + '/5');
      api.sound('piece', { n: min(5, g.n) });
      api.play('mallow', fire, 9, 1);
    } else if (what === 'burnt' || what === 'raw') {
      message = what === 'burnt' ? 'Burnt · turn sooner' : 'Raw · wait for gold';
      api.sound('late');
    } else if (what === 'flip') {
      message = 'Flipped · toast the other side';
      api.play('mallow', fire, 9, 0.7);
    } else message = 'Wait for gold';
  };
  return {
    step(dt) {
      if (api.over) return;
      const { mx, hit, device } = api.hands, dir = Math.abs(mx) > 0.42 ? Math.sign(mx) : 0;
      if (dir && (dir !== move || (again -= dt) <= 0)) {
        g.cursor = min(2, max(0, g.cursor + dir));
        again = 0.26;
      }
      move = dir;
      if (hit && !strikes.length) strikes.push(g.cursor);
      for (const i of strikes) event(g.act(i), i);
      strikes.length = 0;
      g.step(dt, event);
      look.up = g.playing ? 0.14 : 0;
      if (g.playing) {
        const s = g.slots[g.cursor];
        api.say(s?.face ? 'Serve on gold' : 'Flip on gold');
        api.note((notice -= dt) > 0 ? message : device === 'touch' ? 'Tap a skewer on gold' : (ROAST.bag - g.done) + ' left · 2 gold sides');
      }
      for (const [i, r] of racks.entries()) {
        const s = g.slots[i], selected = i === g.cursor, hot = s && s.heat >= ROAST.gold;
        r.o.m.visible = r.stick.visible = r.label.visible = !!s;
        r.gauge.visible = !!s && !s.result;
        if (!s) continue;
        r.badge.material = selected ? gold : ink;
        r.num.color.set(selected ? '#312044' : '#fff3d5');
        r.ring.visible = selected;
        r.pips.forEach((m, j) => m.material = j < s.face || j === s.face && hot ? gold : white);
        r.pin.position.x = 0.215 * (min(1, s.heat / ROAST.burnt) - 0.5);
        const turn = min(1, s.turn / 0.22), k = s.result ? turn : 0;
        const lift = 0.095 * sin(turn * PI);
        r.o.m.position.set(...at(i, lift + k * 0.19, -0.14));
        r.o.m.rotation.set(0, angle, (s.face ? turn : 0) * PI, 'YXZ');
        r.o.m.scale.setScalar((1 - k) * 1.53);
        r.o.paint(s.result === 'burnt' ? ROAST.burnt : min(s.heat, ROAST.brown - 0.04));
      }
      if (g.over && (end += dt) > 0.22) api.done(g.n >= ROAST.want, g.n, g.n + ' served · ' + (g.done - g.n) + ' missed');
    },
    end() {
      keys(); tap();
      look.up = 0;
      for (const r of racks) r.o.drop();
      for (const m of mats) m.dispose();
    },
  };
}
export function hidden(L, look) {
  L.climb('timp.summit', HIDDEN['timp.summit']);
  L.secrets.list.push(new Slalom(L.secrets, HIDDEN['timp.slide']));
  L.gather('timp.meadow', { ...HIDDEN['timp.meadow'], draw: clump });
  L.find('timp.tent', { ...HIDDEN['timp.tent'], words: 'Look into the tent', act: () => L.play('leaves', HIDDEN['timp.tent'].at, 9, 0.8) });
  L.find('timp.hut', { ...HIDDEN['timp.hut'], words: 'Look inside', act: () => L.play('cups', HIDDEN['timp.hut'].at, 9, 0.7) });
  L.game('timp.camp', {
    ...HIDDEN['timp.camp'],
    words: 'Roast marshmallows',
    show: [fire[0], 1.0, fire[2]],
    start: api => camp(api, look),
  });
}
