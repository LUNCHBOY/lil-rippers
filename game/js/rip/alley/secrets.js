// What is hidden in the alley, all six, and the example for every other place (docs/notes/secrets.md). Where everything is stands in plan.js,
// HIDDEN, so that a test without a page can try it out: tests/alley.test.mjs.
import { HIDDEN } from './plan.js';
import { C } from './look.js';
import { disc } from './wood.js';
import { tub, balloons } from './balloons.js';
const { PI, sin, cos } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
export function hidden(L, life) {
  const eye = () => life.app?.cam?.position,
    H = HIDDEN;
  // the one lantern over all the roofs. Stand beside it
  L.climb('alley.roof', H['alley.roof']);
  const run = L.course('alley.run', {
    ...H['alley.run'], words: 'Run the rooftops', draw: gate,
    tips: [
      'Jump onto the crate, then the roof', 'Stay on the tiled ledge', 'Hop right over the noodles',
      'Cross to the wooden deck', 'Drop over the rail into the yard', 'Jump onto the garden wall',
      'Drop left onto the stepping stones', 'Turn right through the garden gate', 'Left towards the red crate',
      'Climb the crate onto the awning', 'Jump left across the lane to finish',
    ],
  });
  // The hanging ribbons otherwise stay between the lens and the next landing.
  L.list.push({
    step() {
      const on = run.state === 'set' || run.state === 'run';
      run.gates.forEach((q, i) => { if (q.g) q.g.visible = !on || i >= run.i; });
    },
  });
  L.game('alley.yoyo', {
    ...H['alley.yoyo'],
    words: 'Sort water balloons',
    show: H['alley.yoyo'].tub,
    start: balloons(tub(L)),
  });
  L.gather('alley.caps', { ...H['alley.caps'], draw: capsule });
  // a crate on its side, and what somebody has put away in it for later
  const [fx, fy, fz] = H['alley.fish'].at,
    dinner = L.thing(fish, 0, [fx, fy, fz], 0.7);
  L.find('alley.fish', {
    ...H['alley.fish'],
    words: 'Look inside',
    act() {
      dinner.userData.hop = 1;
      const c = life.cats[1];
      c.happy = 3;
      life.sounds.play('purr', c.d.at, eye(), 9);
    },
  });
  // the pot beside the little gate. Whoever dips the brush makes it go round
  const [sx, sy, sz] = H['alley.shrine'].at,
    pot = L.thing(paint, 0, [sx + 0.42, sy, sz + 0.42]),
    brush = L.thing(stick, 0, [sx + 0.42, sy + 0.05, sz + 0.42]);
  let stir = 9;
  L.find('alley.shrine', { ...H['alley.shrine'], at: [sx + 0.42, sy + 0.2, sz + 0.42], words: 'Dip the brush', act: () => (stir = 0) }); // prettier-ignore
  brush.rotation.set(0.38, 0.6, 0, 'YXZ');
  L.list.push({
    step(dt) {
      if (stir < 1.6) {
        stir += dt;
        const k = Math.max(0, 1 - stir / 1.6);
        brush.rotation.set(0.38, 0.6 + (1 - k * k) * 2 * PI, 0);
        pot.rotation.z = 0.05 * k * sin(stir * 14);
      }
      const u = dinner.userData;
      if (u.hop > 0) {
        u.hop = Math.max(0, u.hop - dt * 1.4);
        dinner.position.y = fy + 0.09 * Math.abs(sin(u.hop * PI * 2)) * u.hop;
      }
    },
  });
}
// ---- the things, in the hand of the alley. Each stands on its own ground at 0
/** two canes and a string of paper strips: what children tie up when they have run where the cats run */
function gate(out, i) {
  const c = [C.red, C.butter, C.pink, C.mint, C.cream, '#4d5ae0'],
    w = 0.82;
  for (const q of [-1, 1]) {
    out.rod([q * w * 1.01, -0.32, 0], [q * w * 0.94, 2.05, 0], 0.022, W('#bdb868', { seg: 7 }));
    for (const y of [0.55, 1.15, 1.7]) out.lathe([q * w * (1 - 0.029 * y), y, 0], [[0.024, 0], [0.03, 0.012], [0.024, 0.024]], W('#8f8a45', { seg: 7 })); // prettier-ignore
  }
  const at = (u) => [u * w * 0.94, 2.03 - 0.16 * (1 - u * u), 0];
  for (let k = 0; k < 8; k++) out.rod(at(k / 4 - 1), at((k + 1) / 4 - 1), 0.009, W(C.cream, { seg: 5 }));
  for (let k = 0; k < 11; k++) {
    const [x, y] = at((k - 5) / 5.6),
      l = 0.34 + 0.1 * ((k * 3 + i) % 3);
    // folded once: it catches the light on both sides
    out.poly([[x - 0.05, y, 0.012], [x - 0.045, y - l * 0.5, 0.04], [x + 0.045, y - l * 0.5, 0.04], [x + 0.05, y, 0.012]], W(c[(k + i) % 6], { two: 1 })); // prettier-ignore
    out.poly([[x - 0.045, y - l * 0.5, 0.04], [x - 0.04, y - l, -0.02], [x + 0.04, y - l, -0.02], [x + 0.045, y - l * 0.5, 0.04]], W(c[(k + i) % 6], { two: 1 })); // prettier-ignore
  }
  // a cat's paw on the middle strip says whose way it is
  const [, y] = at(0);
  for (const [a, b, r] of [[0, -0.23, 0.05], [-0.05, -0.155, 0.02], [-0.018, -0.14, 0.021], [0.018, -0.14, 0.021], [0.05, -0.155, 0.02]]) // prettier-ignore
    for (const q of [1, -1]) out.poly((q > 0 ? disc(a, y + b, r, 10) : disc(a, y + b, r, 10).reverse()).map(([u, v]) => [u, v, 0.055 * q]), W(C.navy)); // prettier-ignore
}
/** a ball out of the machine, as big as a fist, lying as it rolled */
function capsule(out, i) {
  const c = [C.pink, '#4d5ae0', C.mint, C.red, C.butter][i],
    r = 0.115;
  out.lathe([0, r, 0], [[0, -r], [r * 0.6, -r * 0.8], [r * 0.92, -r * 0.38], [r, 0], [r * 1.04, 0, c], [r * 1.04, r * 0.08, c], [r * 0.93, r * 0.38, c], [r * 0.6, r * 0.8, c], [0, r, c]], W(C.cream, { seg: 18, tilt: [i * 1.3, 0.5, 0.35] })); // prettier-ignore
}
function fish(out) {
  // the crate lies on its side, open towards you
  const c = '#b5764c';
  for (const [a, b] of [[[-0.3, 0, -0.2], [0.3, 0.03, 0.2]], [[-0.3, 0.37, -0.2], [0.3, 0.4, 0.2]], [[-0.3, 0.03, -0.2], [-0.27, 0.37, 0.2]], [[0.27, 0.03, -0.2], [0.3, 0.37, 0.2]], [[-0.27, 0.03, -0.2], [0.27, 0.37, -0.17]]]) out.span(a, b, W(c)); // prettier-ignore
  for (const y of [0.12, 0.26]) for (const q of [-1, 1]) out.span([q * 0.302 - 0.006, y, -0.2], [q * 0.302 + 0.006, y + 0.02, 0.2], W('#8c4c3e')); // prettier-ignore
  // on a leaf, its tail out of the door
  out.poly([[-0.2, 0.034, 0.1], [0.02, 0.034, 0.24], [0.2, 0.034, 0.12], [0.16, 0.034, -0.1], [-0.14, 0.034, -0.12]], W('#6f8f45', { two: 1 })); // prettier-ignore
  const B = [[0, -0.17], [0.03, -0.15], [0.052, -0.08], [0.055, 0], [0.036, 0.09], [0.014, 0.15], [0, 0.155]]; // prettier-ignore
  out.lathe([0, 0.095, 0.02], B, W('#8fb6cf', { seg: 12, tilt: [-0.5, PI / 2, 0] }));
  const T = [0 + sin(-0.5) * 0.15, 0.095, 0.02 + cos(-0.5) * 0.15];
  out.poly([[T[0], T[1], T[2]], [T[0] - 0.09, T[1] + 0.05, T[2] + 0.08], [T[0] - 0.05, T[1], T[2] + 0.07], [T[0] - 0.09, T[1] - 0.05, T[2] + 0.08]], W('#6f97b8', { two: 1 })); // prettier-ignore
  out.ball([0.075, 0.125, -0.075], 0.016, W('#fff1d6', { seg: 8, rings: 6 }));
  out.ball([0.084, 0.128, -0.07], 0.009, W(C.navy, { seg: 6, rings: 5 }));
}
/** a pot of red paint, some of it down the side */
function paint(out) {
  out.lathe([0, 0, 0], [[0.1, 0], [0.105, 0.01], [0.105, 0.19], [0.112, 0.2], [0.098, 0.2], [0.096, 0.165, '#e8452c'], [0, 0.165, '#e8452c']], W('#c9ccd6', { seg: 18 })); // prettier-ignore
  for (const [a, l] of [[0.3, 0.12], [0.62, 0.07], [2.6, 0.09]]) out.rod([sin(a) * 0.107, 0.2, cos(a) * 0.107], [sin(a) * 0.107, 0.2 - l, cos(a) * 0.107], 0.013, W('#e8452c', { seg: 6 })); // prettier-ignore
  out.poly(
    disc(0.19, -0.1, 0.07, 12, 0.05).map(([x, z]) => [x, 0.018, -z]),
    { m: 'mark', c: '#e8452c', s: null },
  );
}
function stick(out) {
  out.rod([0, 0.12, 0], [0, 0.36, 0], 0.013, W(C.pale, { seg: 8 }));
  out.lathe(
    [0, 0.02, 0],
    [
      [0, 0],
      [0.018, 0.02],
      [0.024, 0.08],
      [0.018, 0.12],
      [0, 0.12],
    ],
    W('#e8452c', { seg: 8 }),
  );
}
