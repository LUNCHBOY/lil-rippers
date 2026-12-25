// The dig: something is still under the sand. Brush it free before the light goes, and stop brushing where the bone shows, or it gets a scratch.
// The numbers are in dust.js.   dig(L)   the square with its string, and the game
import { THREE } from '../../../render.js';
import { G } from './plan.js';
import { Dust, SECS, NX, NZ, CELL } from './dust.js';
const { min, max, sin, cos, PI, floor } = Math;
/** the square lies at the edge of the pit, before whoever kneels there */
const [CX, , CZ] = G.at('bones', -2.05, 1.95),
  Y = 0.09,
  SAND = ['#6f4038', '#a5583f', '#c9774f', '#e0986a', '#edb283'].map((c) => new THREE.Color(c)),
  BONE = ['#d9b98e', '#ecd2ae', '#fff0d2'].map((c) => new THREE.Color(c));
export const SQUARE = [CX, Y, CZ];
export function dig(L) {
  const w = (NX * CELL) / 2,
    d = (NZ * CELL) / 2;
  // four pegs and a string, a heap of what has been brushed away
  const pegs = L.put((out) => {
    const m = (c, o) => ({ m: 'prop', c, s: null, ...o }),
      C = [[-w, -d], [w, -d], [w, d], [-w, d]]; // prettier-ignore
    for (const [i, [x, z]] of C.entries()) {
      const [u, v] = C[(i + 1) % 4];
      out.rod([x * 1.06, -Y, z * 1.08], [x * 1.06, 0.13, z * 1.08], 0.016, m('#e8443f', { seg: 5 })), out.rod([x * 1.06, 0.09, z * 1.08], [u * 1.06, 0.09, v * 1.08], 0.006, m('#fff6e4', { seg: 3, open: 1 })); // prettier-ignore
    }
  }, [CX, Y, CZ]); // prettier-ignore
  // the sand itself: one sheet, its corners and colours follow the numbers
  const n = NX * NZ,
    pos = new Float32Array(n * 18),
    col = new Float32Array(n * 18),
    geo = new THREE.BufferGeometry(),
    mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    sheet = new THREE.Mesh(geo, mat);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  sheet.position.set(CX, Y, CZ);
  sheet.name = 'the dig';
  sheet.frustumCulled = false;
  L.group.add(sheet);
  L.done.push(() => (geo.dispose(), mat.dispose()));
  const brush = L.put((out) => {
      const m = (c, o) => ({ m: 'prop', c, s: null, ...o });
      out.lathe([0, 0, 0], [[0.058, 0], [0.05, 0.05], [0.036, 0.085], [0.04, 0.085, '#c9c3ea'], [0.04, 0.125, '#c9c3ea'], [0.03, 0.125, '#e8443f'], [0.02, 0.2, '#e8443f'], [0.026, 0.34, '#e8443f'], [0, 0.36, '#e8443f']], m('#f0cf92', { seg: 10 })); // prettier-ignore
    }), // prettier-ignore
    scar = [0, 1, 2].map(() => L.put((out) => { for (const o of [-0.022, 0, 0.022]) out.poly([[-0.05, 0, o - 0.004], [-0.05, 0, o + 0.004], [0.055, 0, o + 0.004 + o * 0.3], [0.055, 0, o - 0.004 + o * 0.3]], { m: 'glow', c: '#b0503f', s: null, two: 1 }); })); // prettier-ignore
  brush.visible = false;
  for (const q of scar) q.visible = false;
  let D = new Dust(0),
    round = 0;
  const c = new THREE.Color(),
    paint = () => {
      const H = (i, j) => { let s = 0, e = 0; for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) if (a >= 0 && b >= 0 && a < NX && b < NZ) (s += D.high(b * NX + a)), e++; return i && j && i < NX && j < NZ ? s / e : 0.03; }; // prettier-ignore
      let p = 0;
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++) {
          const k = j * NX + i,
            [x0, z0, x1, z1] = [
              (i - NX / 2) * CELL,
              (j - NZ / 2) * CELL,
              (i + 1 - NX / 2) * CELL,
              (j + 1 - NZ / 2) * CELL,
            ],
            [a, b, e, f] = [H(i, j), H(i, j + 1), H(i + 1, j + 1), H(i + 1, j)],
            slope = f + e - a - b + (a + f - b - e) * 0.6, // the light comes from the left
            bone = D.bone[k] > 0 && D.sand[k] < 0.3;
          if (bone) c.copy(BONE[slope > 0.02 ? 2 : slope < -0.02 ? 0 : D.bone[k] > 0.7 ? 2 : 1]);
          else c.copy(SAND[max(0, min(4, floor(D.sand[k] * 3.99) + (slope > 0.012 ? 1 : slope < -0.012 ? -1 : 0)))]);
          for (const [x, y, z] of [[x0, a, z0], [x0, b, z1], [x1, e, z1], [x0, a, z0], [x1, e, z1], [x1, f, z0]]) (pos[p] = x), (pos[p + 1] = y), (pos[p + 2] = z), (col[p] = c.r), (col[p + 1] = c.g), (col[p + 2] = c.b), (p += 3); // prettier-ignore
        }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    };
  paint();
  L.zones.things('trees', pegs, sheet);
  L.game('orem.dig', {
    at: [CX - w - 0.25, Y + 0.3, CZ],
    r: 1.5,
    words: 'Brush the sand away',
    start(api) {
      D = new Dust(round % 3, round % 2 ? -1 : 1);
      round++;
      let x = -w * 0.6, z = 0, wet = 0, done = false, grains = []; // prettier-ignore
      for (const q of scar) q.visible = false;
      brush.visible = true;
      paint();
      // from above and a little from the front: one sees the whole square, and how deep it is
      api.camera([CX, Y + 1.28, CZ + 0.72], [CX, Y - 0.02, CZ + 0.03], 48, 0.6);
      api.say('Hold to brush. Stop at the bone');
      api.score(0);
      const body = L.app?.screen?.body;
      body?.put?.(CX - w - 0.42, 0, CZ, PI / 2);
      const pose = api.pose('brush', { with: { spot: [0, 0.45], on: 0 } }),
        end = (won) => {
          if (done) return;
          done = true;
          api.say(won ? null : D.lost ? 'Too hard. Softer next time' : 'Nearly');
          api.done(won, max(0, D.score));
        };
      api.time(SECS, () => end(D.won));
      const dot = new THREE.BufferGeometry(),
        P = new Float32Array(40 * 3),
        dots = new THREE.Points(dot, new THREE.PointsMaterial({ color: '#edb283', size: 0.022 }));
      dot.setAttribute('position', new THREE.BufferAttribute(P.fill(-9), 3));
      dots.frustumCulled = false;
      api.root.add(dots);
      grains = Array.from({ length: 40 }, () => ({ t: 9, x: 0, y: 0, z: 0, u: 0, v: 0, w: 0 }));
      let g = 0;
      return {
        step(dt) {
          const h = api.hands,
            free = h.held && !done;
          // the mouse and the thumb pull it along, a stick or keys push it
          x = max(-w, min(w, x + h.mx * dt * 0.62 + (h.dx || 0) * 0.42));
          z = max(-d, min(d, z - h.mz * dt * 0.62 + (h.dy || 0) * 0.42));
          if (free) {
            const was = D.free,
              hurt = D.brush(x, z, dt);
            wet += dt * 13;
            if (hurt) {
              const q = scar[D.marks.length - 1];
              if (q) (q.visible = true), q.position.set(CX + x, Y + 0.085, CZ + z), (q.rotation.y = D.marks.at(-1)[2]);
              api.sound('late');
              api.say(D.lost ? null : 'Careful!');
            } else if (floor(D.free * 8) > floor(was * 8)) api.sound('gate', { n: floor(D.free * 8) }), api.say(null);
            if (D.free !== was) api.score(max(0, D.score));
            paint();
            for (let i = 0; i < 2; i++) { const q = grains[(g = (g + 1) % 40)], a = g * 2.4; Object.assign(q, { t: 0, x: CX + x, y: Y + 0.05, z: CZ + z, u: cos(a) * 0.5, v: 0.7 + (g % 5) * 0.12, w: sin(a) * 0.5 }); } // prettier-ignore
            if (D.won) end(true);
            else if (D.lost) end(false);
          }
          for (const [i, q] of grains.entries()) {
            q.t += dt;
            const on = q.t < 0.42;
            (P[i * 3] = on ? q.x + q.u * q.t : 0), (P[i * 3 + 1] = on ? q.y + q.v * q.t - 3.4 * q.t * q.t : -9), (P[i * 3 + 2] = on ? q.z + q.w * q.t : 0); // prettier-ignore
          }
          dot.attributes.position.needsUpdate = true;
          // over bare bone it trembles: a warning one feels before one reads it
          const sore = max(0, D.sore) / 0.42;
          brush.position.set(CX + x + sin(wet) * 0.028 * (free ? 1 : 0) + sore * 0.012 * sin(api.t * 60), Y + (free ? 0.035 : 0.12) + (D.bare(x, z) ? 0.05 : 0), CZ + z); // prettier-ignore
          brush.rotation.set(0.5, 0, -0.5 + 0.22 * sin(wet) * (free ? 1 : 0));
          if (pose?.with)
            (pose.with.on = free ? 1 : 0), (pose.with.spot[0] = -z), (pose.with.spot[1] = min(0.75, x + w + 0.42));
        },
        end() {
          brush.visible = false;
          for (const q of scar) q.visible = false;
          dot.dispose(), dots.material.dispose();
        },
      };
    },
  });
}
