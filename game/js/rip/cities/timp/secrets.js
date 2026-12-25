// What the six secrets of the mountain do. The kit: docs/notes/secrets.md. Where they are: hidden.js.
import { THREE } from '../../../render.js';
import { lin, dice, tone } from '../../../map/shape.js';
import { KINDS } from './nature.js';
import { AT } from './plan.js';
import { HIDDEN, SIT, YAW } from './hidden.js';
const { sin, cos, PI, max, min, exp, abs, floor } = Math,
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
const SIDES = 10,
  [RAW, GOLD, BROWN, BLACK] = ['#fffaf0', '#f0a848', '#8a4a2c', '#33222c'].map((c) => lin(c));
/** its colour after k: 0 white, 1 golden, 1.6 brown, 2 black */
const colour = (k, o) => {
  const [a, b, t] = k < 1 ? [RAW, GOLD, max(0, k)] : k < 1.6 ? [GOLD, BROWN, (k - 1) / 0.6] : [BROWN, BLACK, min(1, (k - 1.6) / 0.4)]; // prettier-ignore
  for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * t;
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
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    c = [0, 0, 0];
  return {
    m,
    paint(B) {
      const a = g.attributes.color;
      for (let s = 0; s < SIDES; s++)
        for (const e of [0, 1]) {
          colour((B[s] + B[(s + (e ? 1 : SIDES - 1)) % SIDES]) / 2, c);
          for (let k = 0; k < n; k++) { const l = k === 0 || k === n - 1 ? 0.92 : 1; a.setXYZ((s * 2 + e) * n + k, c[0] * l, c[1] * l, c[2] * l); } // prettier-ignore
        }
      a.needsUpdate = true;
    },
  };
}
const WIN = 3, // golden ones for the secret
  SECS = 45;
/** look: what the flames shall do, read by life.js */
export function hidden(L, look) {
  L.climb('timp.summit', HIDDEN['timp.summit']);
  L.course('timp.slide', { ...HIDDEN['timp.slide'], words: 'Down the snow', draw: gate });
  L.gather('timp.meadow', { ...HIDDEN['timp.meadow'], draw: clump });
  L.find('timp.tent', { ...HIDDEN['timp.tent'], words: 'Look into the tent', act: () => L.play('leaves', HIDDEN['timp.tent'].at, 9, 0.8) });
  L.find('timp.hut', { ...HIDDEN['timp.hut'], words: 'Look inside', act: () => L.play('cups', HIDDEN['timp.hut'].at, 9, 0.7) });
  // hold: down to the embers. Let go: up. It turns by itself, left and right turn it faster. A flame that shoots up burns whatever hangs in it, and
  // one sees it coming. Three golden ones and it is yours
  L.game('timp.camp', {
    ...HIDDEN['timp.camp'],
    words: 'Roast a marshmallow',
    show: [fire[0], 1.0, fire[2]],
    start(api) {
      const w = { low: 0, turn: 0, bare: true };
      api.screen.body.put(...SIT, YAW);
      const d = api.pose('roast', { with: w }),
        u = [sin(YAW), cos(YAW)],
        a = mallow(),
        B = new Float32Array(SIDES),
        tip = new THREE.Vector3(),
        made = []; // the finished ones wait on the stump
      api.camera([fire[0] + u[1] * 1.55 - u[0] * 0.55, 0.92, fire[2] - u[0] * 1.55 - u[1] * 0.55], [fire[0] - u[0] * 0.34, 0.42, fire[2] - u[1] * 0.34], 44, 0.6); // prettier-ignore
      api.root.add(a.m);
      let n = 0,
        next = 0, // seconds until there is a new one
        flare = 0,
        soon = 3.4,
        burnt = false;
      api.root.userData.game = { look, B }; // for tools/scenes/timp-secrets.mjs
      const fresh = () => (B.fill(0), a.paint(B), (burnt = false));
      api.score(0);
      api.time(SECS, () => api.done(n >= WIN, n));
      api.say('Low');
      fresh();
      return {
        step(dt) {
          const H = api.hands;
          w.low += ((H.held && next <= 0 ? 0.92 : 0.12) - w.low) * (1 - exp(-7 * dt));
          w.turn += dt * (1.15 + 4.2 * (H.mx || 0)) + (H.dx || 0) * 2.2;
          // the fire: calm, then it draws breath, then it shoots up
          soon -= dt;
          flare = max(0, flare - dt);
          if (soon < 0) (flare = 1.1), (soon = 3.2 + 2.4 * abs(sin(api.t * 7.3))), api.play('leaves', fire, 9, 0.9);
          look.up = flare > 0 ? 1 : soon < 0.75 ? 0.35 : 0;
          if (d?.at) d.at('tip', tip);
          else tip.set(SIT[0] + u[0] * 1.1, 0.62 - 0.4 * w.low, SIT[2] + u[1] * 1.1);
          if (next > 0) {
            if ((next -= dt) <= 0 && !api.over) fresh();
          } else if (!api.over) {
            const heat = max(0, w.low - 0.3) * 1.45;
            let least = 9,
              most = 0;
            for (let s = 0; s < SIDES; s++) {
              // the side that looks down gets the heat
              const f = max(0, -cos(((s + 0.5) / SIDES) * 2 * PI + w.turn));
              B[s] += dt * heat * (0.12 + f) * 0.62 + (flare > 0 && w.low > 0.45 ? dt * (0.5 + f) * 1.7 : 0);
              least = min(least, B[s]);
              most = max(most, B[s]);
            }
            a.paint(B);
            if (most > 1.62) {
              // black. Blow, laugh, take a new one
              burnt = true;
              next = 1.15;
              api.sound('late');
              api.play('wings', fire, 9, 0.8);
            } else if (least > 0.72) {
              api.score(++n);
              api.say(null);
              next = 0.95;
              api.sound('piece', { n });
              const m = mallow();
              m.paint(B);
              m.m.position.set(fire[0] + 1.8 + (n % 3) * 0.1, 0.48 + 0.1 * floor(n / 3.01), fire[2] + 1.2 + (n % 2) * 0.09);
              m.m.rotation.set(PI / 2, 0, n);
              api.root.add(m.m);
              made.push(m);
              if (n >= WIN + 2) api.done(true, n);
            }
          }
          // where the stick ends. A golden one hops off, a black one shakes
          const k = next > 0 && !burnt ? min(1, (0.95 - next) * 3) : 0;
          a.m.position.set(tip.x, tip.y + 0.55 * k * (1.6 - k), tip.z);
          a.m.rotation.set(0, YAW, burnt ? 0.3 * sin(api.t * 40) : w.turn, 'YXZ');
          a.m.scale.setScalar(max(0.01, 1 - k * k));
          look.burnt = burnt ? tip : null;
        },
        end() {
          look.up = 0;
          look.burnt = null;
          for (const q of [a, ...made]) q.m.material.dispose();
        },
      };
    },
  });
}
