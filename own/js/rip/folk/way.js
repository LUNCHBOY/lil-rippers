const { hypot, abs } = Math;
/** is there a straight way, wide enough for a person? For houses: outside the paths know it all */
export const way =
  (phys) =>
  (a, b, wide = 0.2) => {
    const x = b[0] - a[0],
      z = b[2] - a[2],
      l = hypot(x, z);
    if (abs(a[1] - b[1]) > 0.3) return false;
    if (l < 0.02) return true;
    for (const h of [0.35, 0.8, 1.4])
    for (const s of [-wide, 0, wide])
      if (phys.ray(a[0] + (z / l) * s, a[1] + h, a[2] - (x / l) * s, x / l, 0, z / l, l, 0, 0, 'crew') < l - 0.02) return false; // prettier-ignore
    return true;
  };
