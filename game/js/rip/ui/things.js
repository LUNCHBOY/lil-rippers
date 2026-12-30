// The box and the workbench as objects, in metres, standing on y 0. Drawn only. Each is whole by itself and can stand anywhere in a home.
//   makeCase(stickers)  -> { root, wells: [Vector3], top, dispose }     stickers: [{ id, colour }], inside the lid
//   makeBench(parts)    -> { root, top, mat, dispose }                  top: height of the table, mat: where the Lil Ripper stands
//   makeCloth()         -> { root, fold(0..1), dispose }
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { ART } from './stickers.js';
const { PI, sin, cos } = Math;
function kit() {
  const root = new THREE.Group(),
    mats = new Map(),
    m = (color, o = {}) => {
      const k = color + JSON.stringify(o);
      if (!mats.has(k)) mats.set(k, paint({ color, kind: 'prop', rim: 0, brush: 0.4, gloss: 0, ...o }));
      return mats.get(k);
    },
    add = (geo, mat, at = [0, 0, 0], rot = [0, 0, 0], to = root) => {
      const q = new THREE.Mesh(geo, mat);
      q.position.set(...at);
      q.rotation.set(...rot);
      q.castShadow = q.receiveShadow = true;
      to.add(q);
      return q;
    },
    /** a slab with round corners, seen from above, w along x and d along z. holes: [[x, z, r]] */
    slab = (w, d, h, r = 0.04, holes = [], bevel = 0.008) => {
      const s = new THREE.Shape(),
        x = w / 2 - bevel,
        y = d / 2 - bevel;
      s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y); // prettier-ignore
      s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y); // prettier-ignore
      for (const [hx, hz, hr] of holes) s.holes.push(new THREE.Path().absarc(hx, -hz, hr, 0, PI * 2, true));
      const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 20 }); // prettier-ignore
      return g.rotateX(-PI / 2).translate(0, bevel, 0);
    };
  return {
    root,
    m,
    add,
    slab,
    dispose() {
      root.removeFromParent();
      root.traverse((q) => q.geometry?.dispose());
      for (const q of mats.values()) q.map?.dispose(), q.dispose();
    },
  };
}
export const COLS = 4,
  ROWS = 2;
const STEP = 0.365;
/** the stickers inside the lid: a picture, because they lie over each other. It fills in a moment after it is asked for */
function lidPicture(stickers, w, h) {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: Math.round((1024 * h) / w) }),
    x = c.getContext('2d'),
    t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  x.fillStyle = '#f4e0bd';
  x.fillRect(0, 0, c.width, c.height);
  const n = stickers.length,
    per = Math.max(4, Math.ceil(Math.sqrt(n * 2.2))),
    rows = Math.max(1, Math.ceil(n / per));
  stickers.forEach(({ id, colour }, i) => {
    const row = Math.floor(i / per),
      inRow = Math.min(per, n - row * per),
      size = Math.min(c.width / (per + 0.6), c.height / (rows + 0.35)),
      X = c.width / 2 + ((i % per) - (inRow - 1) / 2) * size * 1.02 + sin(i * 7.3) * size * 0.07,
      Y = c.height * ((row + 0.5) / rows) + sin(i * 4.1) * size * 0.08,
      im = new Image();
    im.onload = () => {
      x.save();
      x.translate(X, Y);
      x.rotate(sin(i * 5.7) * 0.32);
      x.drawImage(im, -size / 2, -size / 2, size, size);
      x.restore();
      t.needsUpdate = true;
    };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-150 -150 300 300"><circle r="139" fill="#fff8e8"/><circle r="121" fill="${colour}"/><path fill="#1e1b45" d="${ART[id].c}"/><path fill="#fff1d6" d="${ART[id].p || ''}"/><path fill="${colour}" d="${ART[id].i || ''}"/></svg>`); // prettier-ignore
  });
  return t;
}
export function makeCase(stickers = []) {
  const { root, m, add, slab, dispose } = kit(),
    W = COLS * STEP + 0.12,
    D = ROWS * STEP + 0.1,
    H = 0.2,
    wall = 0.035,
    wells = [],
    holes = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const x = (c - (COLS - 1) / 2) * STEP,
        z = (r - (ROWS - 1) / 2) * STEP;
      holes.push([x, z, 0.166]);
      wells.push(new THREE.Vector3(x, H - 0.1, z));
    }
  const out = m('#e8447a'),
    edge = m('#c22f68'),
    gold = m('#ffc94d');
  add(slab(W + wall * 2, D + wall * 2, 0.03, 0.05), edge);
  add(slab(W, D, H - 0.1, 0.03), m('#2a2463')); // the floor of the cut-outs
  add(slab(W, D, 0.1, 0.03, holes), m('#5a4aa6'), [0, H - 0.1, 0]);
  for (const s of [-1, 1]) {
    add(slab(wall, D + wall * 2, H + 0.02, 0.012), out, [s * (W / 2 + wall / 2), 0, 0]);
    add(slab(W + wall * 2, wall, H + 0.02, 0.012), out, [0, 0, s * (D / 2 + wall / 2)]);
    add(slab(0.11, 0.02, 0.09, 0.012), gold, [s * W * 0.32, H - 0.055, D / 2 + wall + 0.008]);
  }
  // a handle in front
  add(new THREE.TorusGeometry(0.085, 0.014, 8, 20, PI), gold, [0, 0.13, D / 2 + wall + 0.006], [PI - 0.3, 0, 0]);
  // the lid, open, leaning back
  const lid = new THREE.Group();
  lid.position.set(0, H + 0.02, -D / 2 - wall);
  lid.rotation.x = -0.3;
  root.add(lid);
  const LH = D + wall * 2,
    face = m('#ffffff');
  face.map = lidPicture(stickers, W, LH - wall * 2);
  face.receiveShadow = true;
  add(slab(W + wall * 2, 0.03, LH, 0.012), edge, [0, 0, -0.05], [0, 0, 0], lid);
  for (const s of [-1, 1]) {
    add(slab(wall, 0.09, LH, 0.012), out, [s * (W / 2 + wall / 2), 0, -0.01], [0, 0, 0], lid);
    add(slab(W + wall * 2, 0.09, wall, 0.012), out, [0, s < 0 ? 0 : LH - wall, -0.01], [0, 0, 0], lid);
  }
  add(new THREE.PlaneGeometry(W, LH - wall * 2), face, [0, LH / 2, -0.03], [0, 0, 0], lid).castShadow = false;
  return { root, wells, top: H, dispose };
}
/** the corner with the workbench: a wooden top, a board with tools, a lamp, a tray for parts. parts: things to lie in the tray, about 0.3 wide */
export function makeBench(parts = []) {
  const { root, m, add, slab, dispose } = kit(),
    top = 0.8,
    wood = m('#cf8b3e'),
    dark = m('#8a4a2c'),
    ink = m('#2f2768'),
    cream = m('#fff1d6'),
    red = m('#e8442f'),
    mint = m('#7fd6bd'),
    steel = m('#b9bfe0'),
    group = (x, y, z, rx = 0, ry = 0, rz = 0, to = root) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.set(rx, ry, rz);
      to.add(g);
      return g;
    },
    /** light is painted here, as a flat lighter shape that lies on things */
    light = (geo, color, opacity, at, rot = [0, 0, 0]) => {
      const q = add(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false }), at, rot); // prettier-ignore
      q.castShadow = q.receiveShadow = false;
      return q;
    };
  // the table: thick, three planks
  for (const [i, z] of [-0.31, 0, 0.31].entries()) add(slab(2.9, 0.304, 0.07, 0.012, [], 0.008), i === 1 ? wood : m('#c98338'), [0, top - 0.07, z]); // prettier-ignore
  add(slab(2.8, 0.8, 0.09, 0.03), dark, [0, top - 0.16, 0]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(slab(0.1, 0.1, top - 0.1, 0.02), dark, [x * 1.3, 0, z * 0.3]);
  // the wall behind it: a board to hang tools on, with a shelf rail below
  add(new THREE.BoxGeometry(5, 3.2, 0.04), m('#2a7a6d'), [0, 1.2, -0.62]);
  add(new THREE.BoxGeometry(5, 0.07, 0.08), dark, [0, top + 0.13, -0.58]);
  light(new THREE.CircleGeometry(0.62, 48), '#8fd6a8', 0.26, [0.06, 1.1, -0.596]);
  light(new THREE.CircleGeometry(0.4, 48), '#a8e0b0', 0.3, [0.06, 1.04, -0.594]);
  light(
    new THREE.CircleGeometry(0.52, 48).scale(1, 0.72, 1),
    '#ffe2a0',
    0.34,
    [0.02, top + 0.0015, 0.04],
    [-PI / 2, 0, 0],
  );
  // three tools on the board
  const driver = group(0.34, top + 0.027, 0.27, PI / 2, 0, 1.9); // this one is in use
  add(new THREE.CylinderGeometry(0.026, 0.03, 0.13, 14), red, [0, 0, 0], [0, 0, 0], driver);
  add(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 10), steel, [0, -0.14, 0], [0, 0, 0], driver);
  const mallet = group(0.14, 1.27, -0.575);
  add(new THREE.CylinderGeometry(0.014, 0.018, 0.26, 12), wood, [0, -0.1, 0], [0, 0, 0], mallet);
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.17, 20), m('#ffc94d'), [0, 0.05, 0], [0, 0, PI / 2], mallet);
  const spanner = group(0.29, 1.2, -0.585, PI / 2);
  add(slab(0.036, 0.2, 0.018, 0.01), steel, [0, 0, 0], [0, 0, 0], spanner);
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.036, 0.016, 8, 20, s < 0 ? PI * 2 : PI * 1.5), steel, [0, 0.01, s * 0.12], [PI / 2, 0, s < 0 ? 0 : -PI * 0.25], spanner); // prettier-ignore
  // what they hang on: a peg on each side of the handle, and one through the ring
  for (const [px, py] of [[0.112, 1.268], [0.168, 1.268], [0.29, 1.331]]) {
    add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.08, 10), cream, [px, py, -0.562], [PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(0.015, 0.015, 0.008, 14), red, [px, py, -0.522], [PI / 2, 0, 0]);
  } // prettier-ignore
  // the lamp: foot, two arms, a big shade over the table
  const foot = group(0.56, top, -0.32);
  add(new THREE.CylinderGeometry(0.075, 0.085, 0.03, 28), mint, [0, 0.015, 0], [0, 0, 0], foot);
  add(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 10), cream, [0.05, 0.18, 0], [0, 0, -0.3], foot);
  add(new THREE.SphereGeometry(0.022, 14, 10), mint, [0.1, 0.345, 0], [0, 0, 0], foot);
  add(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 10), cream, [-0.02, 0.44, 0.02], [0, 0, 0.9], foot);
  const shade = group(-0.15, 0.53, 0.05, 0.18, 0, -0.42, foot);
  add(new THREE.CylinderGeometry(0.035, 0.12, 0.12, 32, 1, true), mint, [0, 0, 0], [0, 0, 0], shade).material.side = THREE.DoubleSide; // prettier-ignore
  shade.children[0].castShadow = false;
  add(new THREE.CylinderGeometry(0.03, 0.036, 0.03, 20), mint, [0, 0.07, 0], [0, 0, 0], shade);
  shade.add(light(new THREE.SphereGeometry(0.045, 18, 12), '#fff3c4', 1, [0, -0.035, 0]));
  // the round stand
  add(new THREE.CylinderGeometry(0.2, 0.215, 0.03, 48), ink, [0, top + 0.015, 0]);
  add(new THREE.CylinderGeometry(0.178, 0.178, 0.012, 48), cream, [0, top + 0.034, 0]);
  // a pot with brushes
  const pot = group(-0.46, top, -0.36);
  add(new THREE.CylinderGeometry(0.062, 0.05, 0.12, 24), m('#ffc94d'), [0, 0.06, 0], [0, 0, 0], pot);
  add(new THREE.CylinderGeometry(0.054, 0.054, 0.002, 24), ink, [0, 0.121, 0], [0, 0, 0], pot);
  [['#e8447a', -0.2, 0.12], ['#3f4bd1', 0.16, -0.1], ['#f2552c', 0.02, 0.26]].forEach(([c, a, b], i) => {
    const g = group(a * 0.1, 0.08, b * 0.1, b, i, -a, pot);
    add(new THREE.CylinderGeometry(0.007, 0.005, 0.17, 8), wood, [0, 0.06, 0], [0, 0, 0], g);
    add(new THREE.SphereGeometry(0.017, 10, 8).scale(1, 1.7, 0.7), m(c), [0, 0.165, 0], [0, 0, 0], g);
  }); // prettier-ignore
  // the tray, with what else you own
  const tray = group(-0.42, top, -0.02, 0, 0.12);
  add(slab(0.32, 0.4, 0.014, 0.03), ink, [0, 0, 0], [0, 0, 0], tray);
  for (const s of [-1, 1]) {
    add(slab(0.018, 0.4, 0.045, 0.008), red, [s * 0.155, 0, 0], [0, 0, 0], tray);
    add(slab(0.32, 0.018, 0.045, 0.008), red, [0, 0, s * 0.195], [0, 0, 0], tray);
  }
  parts.slice(0, 4).forEach((g, i) => {
    g.scale.setScalar(0.42);
    g.position.set(i % 2 ? 0.072 : -0.072, 0.034, i < 2 ? -0.095 : 0.09);
    g.rotation.y = i * 1.3;
    tray.add(g);
  });
  return {
    root,
    top,
    mat: top + 0.04,
    dispose() {
      parts.forEach((g) => g.userData.dispose?.()); // their shapes belong to the model
      root.traverse((q) => q.material?.isMeshBasicMaterial && q.material.dispose());
      dispose();
    },
  };
}
/** a small yellow cloth. fold 1: lying flat, 0: a hand is in it */
export function makeCloth() {
  const { root, m, add, dispose } = kit(),
    N = 14,
    g = new THREE.PlaneGeometry(0.2, 0.2, N, N).rotateX(-PI / 2),
    p = g.attributes.position,
    at = Float32Array.from(p.array),
    q = add(g, m('#ffd56b'));
  q.material.side = THREE.DoubleSide;
  let was = -1;
  return {
    root,
    fold(k, t = 0) {
      if (k === was && k === 1) return;
      was = k;
      for (let i = 0; i < p.count; i++) {
        const x = at[i * 3],
          z = at[i * 3 + 2],
          r = Math.hypot(x, z),
          a = Math.atan2(z, x),
          hand = 0.035 * cos(Math.min(1, r / 0.11) * PI * 0.5) + 0.01 * sin(a * 5 + t * 9) * (r / 0.1);
        p.setXYZ(i, x * (1 - 0.18 * (1 - k)), 0.016 + (0.011 * sin(x * 46 + z * 25) + 0.008 * sin(z * 61 - x * 18)) * k + (hand + 0.004) * (1 - k), z * (1 - 0.18 * (1 - k))); // prettier-ignore
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    },
    dispose,
  };
}
