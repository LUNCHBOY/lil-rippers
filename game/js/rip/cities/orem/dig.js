// The rake breaks sand, the brush sweeps the loose clay away. White bone is safe under the brush.
// The numbers are in dust.js.   dig(L)   the square with its string, and the game
import { THREE } from '../../../render.js';
import { G } from './plan.js';
import { Dust, WIN, SPARE, FREE, NX, NZ, CELL, SPEED, RAKE, BRUSH, CLAY } from './dust.js';
const { min, max, sin, cos, PI, floor } = Math;
/** the square lies in the pit beside the ribs, its long side along them. Whoever brushes kneels at its north end; x along it, z across */
const [CX, , CZ] = G.at('bones', -1.95, 0.15),
  TURN = -PI / 2,
  Y = 0.155,
  AT = (x, y, z) => [CX + x * cos(TURN) + z * sin(TURN), Y + y, CZ - x * sin(TURN) + z * cos(TURN)],
  SAND = ['#6f4038', '#a5583f', '#c9774f', '#e0986a', '#edb283'].map((c) => new THREE.Color(c)),
  SEAM = ['#c2744c', '#8c3f40', '#80343a'].map((c) => new THREE.Color(c)),
  BONE = ['#d9b98e', '#ecd2ae', '#fff0d2'].map((c) => new THREE.Color(c));
export function dig(L) {
  const w = (NX * CELL) / 2,
    d = (NZ * CELL) / 2;
  // four boards round it, a red peg at each corner
  const pegs = L.put(
    (out) => {
      const m = (c, o) => ({ m: 'prop', c, s: null, ...o });
      for (const q of [-1, 1]) {
        out.box([0, -0.03, q * (d + 0.03)], [2 * w + 0.12, 0.16, 0.06], m('#b5713f', { cap: '#d99a5e' }));
        out.box([q * (w + 0.03), -0.034, 0], [0.06, 0.15, 2 * d], m('#a8623f', { cap: '#c98a50' }));
        for (const k of [-1, 1]) out.lathe([q * (w + 0.03), 0.04, k * (d + 0.03)], [[0.022, 0], [0.022, 0.05], [0.03, 0.05], [0.03, 0.075], [0, 0.08]], m('#e8443f', { seg: 7 })); // prettier-ignore
      }
    },
    [CX, Y, CZ],
    TURN,
  );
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
  sheet.rotation.y = TURN;
  sheet.name = 'the dig';
  sheet.frustumCulled = false;
  L.group.add(sheet);
  L.done.push(() => (geo.dispose(), mat.dispose()));
  const brush = L.put((out) => {
      const m = (c, o) => ({ m: 'prop', c, s: null, ...o });
      out.lathe([0, 0, 0], [[0.058, 0], [0.05, 0.05], [0.036, 0.085], [0.04, 0.085, '#c9c3ea'], [0.04, 0.125, '#c9c3ea'], [0.03, 0.125, '#e8443f'], [0.02, 0.2, '#e8443f'], [0.026, 0.34, '#e8443f'], [0, 0.36, '#e8443f']], m('#f0cf92', { seg: 10 })); // prettier-ignore
    }), // prettier-ignore
    rake = L.put((out) => {
      const copper = { m: 'prop', c: '#cc623a', s: null };
      out.box([0, 0.025, 0], [RAKE * 1.85, 0.03, 0.035], copper);
      for (let i = -3; i <= 3; i++) out.box([i * 0.037, 0.006, -0.019], [0.013, 0.036, 0.056], copper);
      out.rod([0, 0.022, 0], [0.14, 0.25, 0.1], 0.022, { ...copper, c: '#543647' });
      out.rod([0.1, 0.19, 0.07], [0.17, 0.30, 0.12], 0.029, { ...copper, c: '#e99740' });
    }),
    scar = [0, 1, 2].map(() => L.put((out) => { for (const o of [-0.022, 0, 0.022]) out.poly([[-0.05, 0, o - 0.004], [-0.05, 0, o + 0.004], [0.055, 0, o + 0.004 + o * 0.3], [0.055, 0, o - 0.004 + o * 0.3]], { m: 'glow', c: '#b0503f', s: null, two: 1 }); })); // prettier-ignore
  rake.visible = brush.visible = false;
  for (const q of scar) q.visible = false;
  let D = new Dust(0),
    round = floor(Math.random() * 6);
  // what the four cells round a corner say together: height, how much sand, whether it is bone
  const NC = (NX + 1) * (NZ + 1),
    high = new Float32Array(NC),
    bony = new Float32Array(NC),
    X = (k) => ((k % (NX + 1)) - NX / 2) * CELL,
    Z = (k) => (floor(k / (NX + 1)) - NZ / 2) * CELL,
    paint = () => {
      for (let j = 0; j <= NZ; j++)
        for (let i = 0; i <= NX; i++) {
          let h = 0, b = 0, n = 0; // prettier-ignore
          for (let q = 0; q < 4; q++) {
            const u = i - (q & 1), v = j - (q >> 1), k = v * NX + u; // prettier-ignore
            if (u < 0 || v < 0 || u >= NX || v >= NZ) continue;
            (h += D.high(k)), (b += D.bone[k] > 0 && D.sand[k] < FREE ? 1 : 0), n++;
          }
          const k = j * (NX + 1) + i;
          (high[k] = h / n), (bony[k] = b / n);
        }
      let p = 0, cell = 0;
      const tri = (a, b, e) => {
        // the light comes from the left; the sheet is cut into steps of colour, not shaded
        const [xa, za, xb, zb, xe, ze] = [X(a), Z(a), X(b), Z(b), X(e), Z(e)],
          t = (xb - xa) * (ze - za) - (xe - xa) * (zb - za),
          gx = ((high[b] - high[a]) * (ze - za) - (high[e] - high[a]) * (zb - za)) / t,
          gz = ((xb - xa) * (high[e] - high[a]) - (xe - xa) * (high[b] - high[a])) / t,
          l = gx + gz * 0.6,
          // The active tool is readable from the surface. Red clay needs the soft brush.
          c = D.sand[cell] < FREE ? (D.bone[cell] ? BONE[l > 0.22 ? 2 : l < -0.22 ? 0 : 1] : SAND[0]) :
            D.sand[cell] <= CLAY ? SEAM[D.bone[cell] ? (cell % 2 ? 1 : 2) : 0] :
            D.bone[cell] ? SAND[2] : SAND[3 + +(l > -0.17)];
        for (const k of [a, b, e]) (pos[p] = X(k)), (pos[p + 1] = high[k]), (pos[p + 2] = Z(k)), (col[p] = c.r), (col[p + 1] = c.g), (col[p + 2] = c.b), (p += 3); // prettier-ignore
      };
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++) {
          const a = j * (NX + 1) + i, b = a + NX + 1, e = b + 1, f = a + 1; // prettier-ignore
          cell = j * NX + i;
          // cut along the edge of the bone, so that it has no stairs
          if (Math.abs(bony[a] - bony[e]) < Math.abs(bony[b] - bony[f])) tri(a, b, e), tri(a, e, f);
          else tri(a, b, f), tri(b, e, f);
        }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    };
  paint();
  L.zones.things('trees', pegs, sheet);
  L.game('orem.dig', {
    at: AT(-w - 0.3, 0.3, 0),
    r: 1.5,
    words: 'Brush the sand away',
    start(api) {
      const fossil = ['foot', 'tooth', 'ribs'][round % 3];
      D = new Dust(round % 3, round % 2 ? -1 : 1);
      round++;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(BRUSH - 0.009, BRUSH, 32).rotateX(-PI / 2),
        new THREE.MeshBasicMaterial({ color: '#fff6dd', transparent: true, opacity: 0.88, depthWrite: false }),
      );
      api.root.add(ring);
      let x = -w * 0.6, z = 0, wet = 0, done = false, started = false, grains = [];
      for (const q of scar) q.visible = false;
      brush.visible = true;
      paint();
      // from above and a little from the front: one sees the whole square, and how deep it is
      api.camera(AT(0, 1.28, 0.72), AT(0, -0.02, 0.03), 48, 0.6);
      api.goal(`Reveal ${WIN * 100}% · Spare the white bone`, 'Rake the dark outline first');
      api.move('Sweep');
      api.say('Hold to rake');
      api.score(0, '0%');
      const body = L.app?.screen?.body;
      const [kx, , kz] = AT(-w - 0.45, 0, 0);
      body?.put?.(kx, L.app.phys?.ground(kx, 1, kz, 0, 'crew') || 0, kz, PI / 2 + TURN);
      const pose = api.pose('brush', { with: { spot: [0, 0.45], on: 0 } }),
        end = (won) => {
          if (done) return;
          done = true;
          // the rest falls off by itself: one sees what it was
          if (won) D.bone.forEach((b, k) => b > 0 && (D.sand[k] = 0)), paint();
          const result = D.lost ? 'Too many scratches' : won ? `Found the ${fossil}! · ${D.score} pts` : 'Time up';
          api.done(won, max(0, D.score), result);
        };
      // Let the player survey the outline. Time starts on the first scrape.
      const dot = new THREE.BufferGeometry(),
        P = new Float32Array(40 * 3),
        dots = new THREE.Points(dot, new THREE.PointsMaterial({ color: '#edb283', size: 0.022 }));
      dot.setAttribute('position', new THREE.BufferAttribute(P.fill(-9), 3));
      dots.frustumCulled = false;
      api.root.add(dots);
      grains = Array.from({ length: 40 }, () => ({ t: 9, x: 0, y: 0, z: 0, u: 0, v: 0, w: 0 }));
      let g = 0;
      sheet.userData.now = () => [D, x, z]; // for whoever tests
      return {
        step(dt) {
          if (done) return;
          const h = api.hands, hard = h.hit || h.held, ax = x, az = z;
          x = max(-w, min(w, x + h.mx * dt * SPEED + (h.dx || 0) * 0.42));
          z = max(-d, min(d, z - h.mz * dt * SPEED + (h.dy || 0) * 0.42));
          const moving = x !== ax || z !== az;
          if (!started && hard) {
            started = true;
            api.time(D.limit, () => end(D.won));
          }
          const was = D.free;
          if (!hard) D.dragging = false;
          const action = started && (moving || h.hit) && D.stroke(ax, az, x, z, hard);
          if (action) {
            wet += dt * 16;
            if (action === 'scratch') {
              const q = scar[D.marks.length - 1];
              if (q) (q.visible = true), q.position.set(...AT(x, 0.062, z)), (q.rotation.y = TURN + D.marks.at(-1)[2]);
              api.sound('late');
            } else if (floor(D.free * 8) > floor(was * 8)) api.sound('gate', { n: floor(D.free * 8) });
            api.score(max(0, D.score), `${floor(D.free * 100)}%`);
            paint();
            for (let i = 0; i < 2; i++) {
              const q = grains[(g = (g + 1) % 40)], a = g * 2.4, [gx, gy, gz] = AT(x, 0.05, z);
              Object.assign(q, { t: 0, x: gx, y: gy, z: gz, u: cos(a) * 0.5, v: 0.7 + (g % 5) * 0.12, w: sin(a) * 0.5 });
            }
            if (D.lost) end(false);
            else if (D.won) end(true);
          }
          for (const [i, q] of grains.entries()) {
            q.t += dt;
            const on = q.t < 0.42;
            (P[i * 3] = on ? q.x + q.u * q.t : 0), (P[i * 3 + 1] = on ? q.y + q.v * q.t - 3.4 * q.t * q.t : -9), (P[i * 3 + 2] = on ? q.z + q.w * q.t : 0); // prettier-ignore
          }
          dot.attributes.position.needsUpdate = true;
          rake.visible = hard && !done;
          brush.visible = !hard && !done;
          ring.visible = !done;
          ring.position.set(...AT(x, 0.073, z));
          ring.material.color.set(D.dragging ? '#fc2440' : hard ? '#ffbf35' : '#b1ffff');
          ring.scale.setScalar(hard ? RAKE / BRUSH : 1);
          const tip = !D.cleared ? 'Rake the dark outline' :
            D.dragging ? 'Scratch! Keep the rake off white' :
            hard ? `Raked ${floor(D.cleared * 100)}% · Release to brush` :
            D.cleared < WIN ? 'Brush dark clay · Rake more sand' : 'Brush the remaining dark clay';
          api.note(`${tip} · ${D.marks.length}/${SPARE} scratches`);
          api.say(hard ? 'Release for brush' : 'Hold to rake');
          rake.position.set(...AT(x, 0.057, z));
          rake.rotation.y = TURN;
          brush.position.set(...AT(x, 0.05, z));
          brush.rotation.set(0.5, TURN, -0.5 + 0.22 * sin(wet), 'YXZ');
          if (pose?.with)
            (pose.with.on = moving ? 1 : 0), (pose.with.spot[0] = -z), (pose.with.spot[1] = min(0.75, x + w + 0.45));
        },
        end() {
          rake.visible = brush.visible = false;
          ring.material.dispose();
          for (const q of scar) q.visible = false;
          dot.dispose(), dots.material.dispose();
        },
      };
    },
  });
}
