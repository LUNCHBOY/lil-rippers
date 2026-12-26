// The dig as numbers: how much sand lies where, what is under it, how sore the bone is. Pure, runs in node: tests/city-orem.test.mjs plays it.
const { min, max, hypot, sin, cos, PI, floor } = Math,
  /** how wide and deep the square is, in cells and metres */
  NX = 32,
  NZ = 22,
  CELL = 0.04,
  SECS = 26,
  WIN = 0.9, // win by tracing the fossil rather than clearing the whole pit
  SPARE = 3, // scratches it can take
  WARN = 0.31, // friction builds when brushing exposed bone
  FREE = 0.3, // so little sand, and the bone shows there: from then on it has its colour (dig.js), and it counts
  /** what may lie there: thick lines, [x, z, x, z, r] in metres round the middle */
  BONES = [
    // a leg with its three toes
    [[-0.42, 0.06, -0.02, 0.0, 0.05], [-0.46, 0.1, -0.44, 0.02, 0.075], [-0.02, 0.0, 0.14, -0.02, 0.07], [0.14, -0.02, 0.44, -0.2, 0.038], [0.14, -0.02, 0.48, 0.0, 0.038], [0.14, -0.02, 0.42, 0.2, 0.038]],
    // a tooth as long as a forearm
    [[-0.36, 0.16, -0.12, 0.12, 0.1], [-0.12, 0.12, 0.12, 0.02, 0.082], [0.12, 0.02, 0.3, -0.12, 0.055], [0.3, -0.12, 0.42, -0.26, 0.03]],
    // a piece of the back: five of them in a bow, with their ribs
    ...[[[0, 1, 2, 3, 4].flatMap((i) => { const x = -0.42 + i * 0.21, z = 0.1 - 0.1 * sin((i / 4) * PI); return [[x, z, x + 0.05, z, 0.062], [x + 0.02, z, x + 0.09, z - 0.24, 0.026]]; })]].map((q) => q[0]),
  ]; // prettier-ignore
export class Dust {
  /** which: 0 1 2, turn: it may lie the other way round */
  constructor(which = 0, turn = 1) {
    this.pressure = 0;
    this.sand = new Float32Array(NX * NZ).fill(1);
    this.bone = new Float32Array(NX * NZ); // how high it stands there, 0: none
    this.marks = []; // [x, z, a]
    this.free = 0;
    this.sore = 0; // so long has one brushed on bare bone
    let n = 0;
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const [x, z] = this.mid(i, j);
        for (const [ax, az, bx, bz, r] of BONES[which]) {
          const [a, b, c, d] = [ax * turn, az, bx * turn, bz],
            l = (c - a) ** 2 + (d - b) ** 2 || 1,
            t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)),
            q = hypot(x - a - (c - a) * t, z - b - (d - b) * t);
          if (q < r) this.bone[j * NX + i] = max(this.bone[j * NX + i], 0.3 + 0.7 * Math.sqrt(1 - (q / r) ** 2));
        }
        if (this.bone[j * NX + i]) n++;
      }
    this.n = n;
    // The highest parts just peek through. Follow those clues instead of sweeping empty sand.
    this.sand.forEach((_, k) => {
      if (this.bone[k]) this.sand[k] = 0.94 - this.bone[k] * 0.36;
    });
  }
  mid(i, j) {
    return [(i + 0.5 - NX / 2) * CELL, (j + 0.5 - NZ / 2) * CELL];
  }
  bare(x, z) {
    const i = floor(x / CELL + NX / 2),
      j = floor(z / CELL + NZ / 2),
      k = j * NX + i;
    return i >= 0 && j >= 0 && i < NX && j < NZ && this.bone[k] > 0 && this.sand[k] < FREE;
  }
  /** the brush at x, z for dt seconds. -> 'scratch' when it hurt the bone */
  brush(x, z, dt) {
    const bare = this.bare(x, z);
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const [u, v] = this.mid(i, j),
          q = hypot(u - x, v - z),
          k = j * NX + i;
        if (q < 0.077) this.sand[k] = max(0, this.sand[k] - dt * 1.55 * (1 - (q / 0.084) ** 2));
      }
    let f = 0;
    for (let k = 0; k < NX * NZ; k++) if (this.bone[k] && this.sand[k] < FREE) f++;
    this.free = f / this.n;
    // Short passes over exposed bone add up. Lift between strokes to release the pressure.
    // Sand packs the bristles on long strokes. Lift to clear them before the next patch.
    this.pressure = min(1.35, this.pressure + dt);
    if (bare) this.sore += dt * (this.pressure > 1 ? 1.7 : 1);
    if (this.sore < WARN) return '';
    this.sore = 0;
    this.pressure = 0;
    this.marks.push([x, z, (this.marks.length * 1.9 + x * 9) % PI]);
    return 'scratch';
  }
  lift(dt) {
    // Lifting the brush is always a safe way to move to another patch.
    this.pressure = max(0, this.pressure - dt * 4);
    this.sore = max(0, this.sore - dt * 3);
  }
  /** how high it stands there over the bottom of the square */
  high(k) {
    return max(this.sand[k] * 0.055 + 0.004 * sin(k * 7.3) * this.sand[k], this.bone[k] * 0.045);
  }
  get won() {
    return this.free >= WIN;
  }
  get lost() {
    return this.marks.length >= SPARE;
  }
  get score() {
    return Math.round(100 * min(1, this.free / WIN)) - this.marks.length * 10;
  }
}
export { SECS, WIN, SPARE, WARN, FREE, NX, NZ, CELL };
