// The way of the hero to the bowl, along the paths of the place. Plain, runs in node.
//   way(paths, a, b)     -> [{ x, z }, ..] from a to b      paths: { points: [[x, y, z]], links: [[i, j]] }
//   new Stroll(list)     .step(dt, speed) -> { x, z, yaw, vx, vz, there }     never faster than `speed`, slows down at the end
const { hypot, atan2, min, max, exp, PI } = Math;
export function way(paths, a, b) {
  const P = (paths?.points || []).map(([x, , z]) => ({ x, z })),
    straight = [a, b].map(({ x, z }) => ({ x, z }));
  if (P.length < 2) return straight;
  const near = (q) => P.reduce((m, p, i) => (hypot(p.x - q.x, p.z - q.z) < hypot(P[m].x - q.x, P[m].z - q.z) ? i : m), 0), // prettier-ignore
    [from, to] = [near(a), near(b)],
    far = P.map(() => Infinity),
    was = [],
    open = new Set(P.keys());
  far[from] = 0;
  while (open.size) {
    let i = -1;
    for (const k of open) if (i < 0 || far[k] < far[i]) i = k;
    open.delete(i);
    if (i === to || far[i] === Infinity) break;
    for (const [p, q] of paths.links || []) {
      const j = p === i ? q : q === i ? p : -1;
      if (j < 0) continue;
      const d = far[i] + hypot(P[i].x - P[j].x, P[i].z - P[j].z);
      if (d < far[j]) (far[j] = d), (was[j] = i);
    }
  }
  if (far[to] === Infinity) return straight;
  const l = [];
  for (let i = to; i !== undefined; i = was[i]) l.unshift(P[i]);
  // nobody walks back to a point only because it is a point
  if (l.length > 1 && hypot(l[1].x - a.x, l[1].z - a.z) < hypot(l[1].x - l[0].x, l[1].z - l[0].z)) l.shift();
  if (l.length > 1) {
    const [p, q] = l.slice(-2);
    if (hypot(p.x - b.x, p.z - b.z) < hypot(p.x - q.x, p.z - q.z)) l.pop();
  }
  return [straight[0], ...l, straight[1]];
}
export class Stroll {
  constructor(list) {
    this.l = list;
    this.i = 1;
    const [a, b = a] = list;
    this.s = { x: a.x, z: a.z, yaw: atan2(b.x - a.x, b.z - a.z), vx: 0, vz: 0, there: list.length < 2 };
  }
  step(dt, speed = 1.7) {
    const { s, l } = this;
    if (s.there || !(dt > 0)) return (s.vx = s.vz = 0), s;
    const q = l[this.i],
      end = this.i === l.length - 1,
      dx = q.x - s.x,
      dz = q.z - s.z,
      d = hypot(dx, dz),
      v = end ? min(speed, max(0.35, d * 1.6)) : speed;
    if (d <= max(end ? 0.03 : 0.3, v * dt)) {
      if (!end) return this.i++, s;
      s.x = q.x;
      s.z = q.z;
      s.there = true;
      s.vx = s.vz = 0;
      return s;
    }
    // they turn as they go, and do not cut corners by more than a step
    const want = atan2(dx, dz),
      off = ((((want - s.yaw + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
    s.yaw += off * (1 - exp(-7 * dt));
    s.vx = (dx / d) * v;
    s.vz = (dz / d) * v;
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    return s;
  }
}
