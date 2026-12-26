// What the six secrets of the mountain do. The kit: docs/notes/secrets.md. Where they are: hidden.js.
import { THREE } from '../../../render.js';
import { lin, dice, tone } from '../../../map/shape.js';
import { KINDS } from './nature.js';
import { AT } from './plan.js';
import { HIDDEN, SIT, YAW, ROAST, Roast } from './hidden.js';
const { sin, cos, PI, max, min, exp, floor } = Math,
  fire = AT.fire.at;
/** Two sticks somebody has cut on the way up and stuck into the snow, a strip of cloth tied to each. It leans here, so they go deep */
const gate = (out, i) => {
  const w = i === 5 ? 1.9 : 1.55, P = (c, o) => ({ m: 'prop', c, s: null, ...o }); // prettier-ignore
  for (const s of [-1, 1]) {
    const h = 1.95 + 0.2 * sin(i * 2.7 + s), x = s * w, lean = 0.1 * sin(i * 1.9 + s * 2), c = s < 0 ? '#d9402f' : '#ffb83e'; // prettier-ignore
    out.rod([x - lean, -0.9, 0], [x + lean, h, 0.04], 0.04, P(i % 2 ? '#7d5a45' : '#8d6a50', { seg: 6, r2: 0.022 }));
    out.rod([x + lean * 0.5, h * 0.62, 0.02], [x + lean * 0.5 + s * 0.26, h * 0.82, -0.05], 0.018, P('#7d5a45', { seg: 4, r2: 0.008 }));
    out.rod([x + lean * 0.9, h - 0.2, 0.035], [x + lean * 0.9, h - 0.1, 0.035], 0.045, P(c, { seg: 7 }));
    for (const [e, l] of [[0.05, 0.62], [-0.04, 0.46]]) out.poly([[x + lean * 0.9, h - 0.1, 0.04], [x + lean * 0.9 + l, h - 0.22 + e, 0.12 + e], [x + lean * 0.9 + l * 0.92, h - 0.36 + e, 0.12 + e], [x + lean * 0.9, h - 0.2, 0.04]], P(e > 0 ? c : tone(c, -0.12), { two: 1 })); // prettier-ignore
  }
};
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
  STEPS = [[0, RAW], [ROAST.gold - 0.04, CREAM], [ROAST.gold + 0.04, GOLD], [ROAST.brown - 0.035, GOLD], [ROAST.brown + 0.035, BROWN], [ROAST.burnt - 0.05, BROWN], [ROAST.burnt, BLACK]]; // prettier-ignore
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
const SECS = 45,
  BIG = 1.25; // so much larger than a real one, for the eye
/** look: what the flames shall do, read by life.js */
export function hidden(L, look) {
  L.climb('timp.summit', HIDDEN['timp.summit']);
  L.course('timp.slide', { ...HIDDEN['timp.slide'], words: 'Down the snow', draw: gate });
  L.gather('timp.meadow', { ...HIDDEN['timp.meadow'], draw: clump });
  L.find('timp.tent', { ...HIDDEN['timp.tent'], words: 'Look into the tent', act: () => L.play('leaves', HIDDEN['timp.tent'].at, 9, 0.8) });
  L.find('timp.hut', { ...HIDDEN['timp.hut'], words: 'Look inside', act: () => L.play('cups', HIDDEN['timp.hut'].at, 9, 0.7) });
  // Hold: into the heat. Let go: out of it, as golden as it looks. A high fire is a hot one. Seven in the bag, and five golden ones and it is yours
  L.game('timp.camp', {
    ...HIDDEN['timp.camp'],
    words: 'Roast a marshmallow',
    show: [fire[0], 1.0, fire[2]],
    start(api) {
      const w = { low: 0, turn: 0, bare: true };
      const back = 0.24; // so far that the marshmallow hangs beside the flame and not in it
      api.screen.body.put(SIT[0] - sin(YAW) * back, SIT[1], SIT[2] - cos(YAW) * back, YAW);
      const d = api.pose('roast', { with: w }),
        u = [sin(YAW), cos(YAW)],
        // the lens looks down on it from the side, close, so that nothing is before the marshmallow
        side = [u[1], -u[0]],
        tip = new THREE.Vector3(SIT[0] + u[0] * (1.1 - back), 0.5, SIT[2] + u[1] * (1.1 - back)),
        on = [tip.x + u[0] * 0.06, 0.47, tip.z + u[1] * 0.06],
        a = mallow(),
        g = new Roast(),
        // what is still in the bag lies on a board over the stones, and behind it what has become of the others
        plate = (i, row) => [tip.x - side[0] * (0.36 + 0.17 * row) + u[0] * (0.2 - 0.13 * i), 0.43, tip.z - side[1] * (0.36 + 0.17 * row) + u[1] * (0.2 - 0.13 * i)], // prettier-ignore
        board = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 1.06), new THREE.MeshBasicMaterial({ color: '#a5714d' })),
        lay = (k, i, row) => { const m = mallow(); m.paint(k); m.m.position.set(...plate(i, row)); m.m.rotation.set(PI / 2, 0, i); api.root.add(m.m); return m; }, // prettier-ignore
        bag = Array.from({ length: g.left }, (_, i) => lay(0, i, 0)),
        made = [];
      api.camera([on[0] - u[0] * 0.42 + side[0] * 0.78, 1.28, on[2] - u[1] * 0.42 + side[1] * 0.78], [on[0] - side[0] * 0.12, on[1], on[2] - side[1] * 0.12], 44, 0.6); // prettier-ignore
      board.position.set(tip.x - side[0] * 0.45 - u[0] * 0.19, 0.345, tip.z - side[1] * 0.45 - u[1] * 0.19);
      board.rotation.y = YAW;
      api.root.add(board);
      api.root.add(a.m);
      let was = '',
        left = g.left;
      api.root.userData.game = { look, g }; // for tools/scenes/timp-secrets.mjs
      api.score(0);
      api.time(SECS, () => api.done(g.n >= ROAST.want, g.n));
      api.say('Low');
      a.paint(0);
      return {
        step(dt) {
          const H = api.hands,
            free = g.wait <= 0;
          w.low += ((H.held && free ? 0.5 : 0) - w.low) * (1 - exp(-14 * dt));
          w.turn += dt * 1.6;
          // a hot fire is a high one
          look.up = 0.75 * min(1, max(0, (g.heat - ROAST.slow) / (ROAST.fast - ROAST.slow)));
          if (d?.at) d.at('tip', tip);
          const is = api.over ? '' : g.step(dt, H.held);
          if (free) a.paint(g.k);
          if (is) {
            was = is;
            made.push(lay(g.k, made.length, 1));
            made.at(-1).m.visible = false;
            api.say(null);
            if (is !== 'burnt') api.play('mallow', fire, 9, is === 'golden' ? 1 : 0.6);
            if (is === 'golden') api.score(g.n), api.sound('piece', { n: g.n });
            else api.sound('late'), is === 'burnt' && api.play('wings', fire, 9, 0.8);
          }
          if (g.left < left) (left = g.left), (bag[left].m.visible = false); // the next one comes out of the bag
          if (g.wait < 0.55) for (const q of made) q.m.visible = true;
          if (g.over && !api.over) api.done(g.n >= ROAST.want, g.n);
          const burnt = g.wait > 0 && was === 'burnt';
          // where the stick ends. A golden one hops off, a black one shakes
          const k = g.wait > 0 ? min(1, (1 - g.wait) * (burnt ? 1.2 : 2.6)) ** (burnt ? 4 : 1) : 0; // prettier-ignore
          a.m.position.set(tip.x, tip.y + 0.55 * k * (1.6 - k), tip.z);
          a.m.rotation.set(0, YAW, burnt ? 0.3 * sin(api.t * 40) : w.turn, 'YXZ');
          a.m.scale.setScalar(BIG * max(0.01, 1 - k * k));
          a.m.visible = !g.over;
          look.burnt = burnt ? tip : null;
        },
        end() {
          look.up = 0;
          look.burnt = null;
          for (const q of [a, ...bag, ...made]) q.drop();
          board.geometry.dispose(), board.material.dispose();
        },
      };
    },
  });
}
