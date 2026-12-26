// A rake lifts the crust in a broad pass. A small soft brush removes the red
// sediment underneath. A stroke covers the whole segment the hand described.
const { min, max, hypot, sin, PI } = Math,
  NX = 32, NZ = 22, CELL = 0.04,
  SECS = 14, WIN = 0.9, SPARE = 3, SPEED = 0.62,
  RAKE = 0.133, BRUSH = 0.063, CLAY = 0.5, FREE = 0.3,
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
    this.dragging = false;
    this.sand = new Float32Array(NX * NZ).fill(1);
    this.bone = new Float32Array(NX * NZ); // how high it stands there, 0: none
    this.marks = []; // [x, z, a]
    this.free = 0;
    this.limit = which === 1 ? 9 : SECS; // shorter, unbranched tooth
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

    // Raised fossil ridges show as darker seams even before the first scrape.
    this.bone.forEach((b, k) => { if (b > 0) this.sand[k] = 0.99 - 0.23 * b; });
    this.cleared = 0;
  }
  mid(i, j) {
    return [(i + 0.5 - NX / 2) * CELL, (j + 0.5 - NZ / 2) * CELL];
  }
  stroke(ax, az, x, z, rake) {
    if (this.won || this.lost) return;
    const dx = x - ax, dz = z - az, l = dx * dx + dz * dz;
    const r = rake ? RAKE : BRUSH;
    let contact = false, dug = 0, found = 0, open = 0;
    for (let k = 0; k < this.sand.length; k++) {
      const bone = this.bone[k], depth = this.sand[k];
      if (bone && depth < FREE) found++;
      if (bone && depth <= CLAY) open++;
      const u = (k % NX + 0.5 - NX / 2) * CELL - ax, v = (Math.floor(k / NX) + 0.5 - NZ / 2) * CELL - az;
      const t = l ? min(1, max(0, (u * dx + v * dz) / l)) : 0;
      const distance = (u - dx * t) ** 2 + (v - dz * t) ** 2;
      if (distance > r * r) continue;
      if (rake && bone && depth < FREE && distance < 0.047 ** 2) contact = true;
      if (rake && depth > CLAY) {
        this.sand[k] = CLAY;
        if (bone) open++;
        dug++;
      } else if (!rake && depth <= CLAY && depth >= FREE) {
        this.sand[k] = 0;
        if (bone) found++;
        dug++;
      }
    }
    this.free = found / this.n;
    this.cleared = open / this.n;
    const scratch = contact && !this.dragging;
    this.dragging = contact;
    if (scratch) {
      this.marks.push([x, z, Math.atan2(dz, dx)]);
      return 'scratch';
    }
    return dug ? 'dust' : '';
  }
  high(k) {
    return max(this.sand[k] * 0.063 + 0.004 * sin(k * 7.3) * this.sand[k], this.bone[k] * 0.039);
  }
  get won() { return this.free >= WIN; }
  get lost() { return this.marks.length >= SPARE; }
  get score() {
    return Math.round(100 * min(1, this.free / WIN)) - this.marks.length * 10;
  }
}
export { SECS, WIN, SPARE, FREE, NX, NZ, CELL, SPEED, CLAY, RAKE, BRUSH };
