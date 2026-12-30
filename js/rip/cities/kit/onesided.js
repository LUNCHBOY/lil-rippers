// Half the work for the shadow pictures. The lump of a bush is closed, so what the light meets first is always its side towards the light: the side
// turned away from the sun, and from straight above, lies behind that one and changes no shadow.
const { sin, cos, PI } = Math;
/** group: a place as it was built. sun: as in its sky, [round, up] in degrees */
export function onesided(group, [az, el]) {
  const [a, b] = [(az * PI) / 180, (el * PI) / 180],
    sun = [sin(a) * cos(b), sin(b), cos(a) * cos(b)];
  group.traverse((m) => {
    if (m.name !== 'plant shadows') return;
    const g = m.geometry,
      P = g.attributes.position.array,
      I = g.index.array,
      keep = [];
    for (let i = 0; i < I.length; i += 3) {
      const [p, q, r] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3],
        [ux, uy, uz] = [P[q] - P[p], P[q + 1] - P[p + 1], P[q + 2] - P[p + 2]],
        [vx, vy, vz] = [P[r] - P[p], P[r + 1] - P[p + 1], P[r + 2] - P[p + 2]],
        [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      if (y > 0 || x * sun[0] + y * sun[1] + z * sun[2] > 0) keep.push(I[i], I[i + 1], I[i + 2]);
    }
    g.setIndex(keep);
  });
}
