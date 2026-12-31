// The very top somebody wears in a photo, as a few flat colours on the board all our clothes are cut from (body/rig.js): its stripes, its
// picture, where it is open, what colour the sleeves are. likeness.js calls it, body/garb.js paints it.
//
//   garb(seen, tone, coated)   coated: how sure it is that something is worn open over something else (garments.js), 0..1.  null when there is too little of it to see, or { text (body/garb.js), ground: its colour, inner: that of the shirt under it,
//                      open, reach: how far the sleeves go, crop, .. }         tone(rgb): a colour of the photo as '#rrggbb' in our light
import { W, H, S, N, MOST, bodyAt, armAt, pack } from '../body/garb.js';
const SKIN = 2,
  CLOTH = 4,
  OTHER = 5;
const FINE = 3,
  hyp = Math.hypot,
  mix = (a, b, k) => a + (b - a) * k;
function lab(r, g, b) {
  const l = [r, g, b].map((v) => ((v /= 255), v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92)),
    f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116),
    X = f((l[0] * 0.4124 + l[1] * 0.3576 + l[2] * 0.1805) / 0.95047),
    Y = f(l[0] * 0.2126 + l[1] * 0.7152 + l[2] * 0.0722),
    Z = f((l[0] * 0.0193 + l[1] * 0.1192 + l[2] * 0.9505) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
/** is a only b in another light: the same colour, a little deeper or paler. Black shines a good deal */
function shade(a, b, crisp = 0.5) {
  const [d, l] = a[0] < b[0] ? [a, b] : [b, a],
    k = (d[0] + 12) / (l[0] + 12),
    far = l[0] - d[0],
    [u, v] = [hyp(d[1], d[2]), hyp(l[1], l[2])],
    hue = (d[1] * l[1] + d[2] * l[2]) / (u * v || 1);
  // both nearly black. One colour, a little deeper. And at a rim (crisp 0) also where the sun has bleached it
  if (l[0] < 17 || (hue > 0.95 && u > 14 && v > 14 && far < 25 && crisp < 0.72)) return true;
  if (!crisp && hue > 0.88 && u > 12 && v > 12 && far < 42) return true;
  const soft = crisp < 0.42 ? 1.3 : crisp > 0.75 ? 0.8 : 1;
  return far < (l[0] < 38 ? 30 : 34) * soft && hyp(d[1] - l[1] * (0.45 + 0.55 * k), d[2] - l[2] * (0.45 + 0.55 * k)) < (7 + far * 0.14) * soft * (hyp(l[1], l[2]) > 30 ? 1.5 : 1);
}
/** how different two cloths are: light and shade count less than colour */
const apart = (a, b, k = 0.5) => hyp((a[0] - b[0]) * k, a[1] - b[1], a[2] - b[2]);

export function garb(seen, tone = (c) => c, coated = 0.5, moved = 0, tries = 0, shut = coated < 0.1) {
  const p = seen.pose,
    { w, h, px, n, mask, lm } = seen;
  const at = (i) => [p[i][0] * w, p[i][1] * h],
    face = hyp((lm[454][0] - lm[234][0]) * w, (lm[454][1] - lm[234][1]) * h),
    there = p?.[11]?.[2] > 0.4 && p[12]?.[2] > 0.4,
    // shoulders nobody has found are where they mostly are under a face
    chin = [lm[152][0] * w, lm[152][1] * h],
    L = there ? at(11) : [chin[0] + face * 1.02, chin[1] + face * 0.52],
    R = there ? at(12) : [chin[0] - face * 1.02, chin[1] + face * 0.52],
    top = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2],
    wide = Math.max(hyp(L[0] - R[0], L[1] - R[1]), face * 1.3);
  // where the hips are, or where they would be
  let low = there ? [(p[23][0] + p[24][0]) * 0.5 * w, (p[23][1] + p[24][1]) * 0.5 * h] : top,
    hip = there ? [((p[23][0] - p[24][0]) * w) / 2, ((p[23][1] - p[24][1]) * h) / 2] : [0, 0];
  const long = hyp(low[0] - top[0], low[1] - top[1]);
  if (!(long > wide * 0.95 && long < wide * 2.3)) (low = [top[0], top[1] + wide * 1.5]), (hip = [((L[0] - R[0]) / 2) * 0.68, 0]);
  const sh = [(L[0] - R[0]) / 2 / 0.104, (L[1] - R[1]) / 2 / 0.104],
    hi = [hip[0] / 0.075, hip[1] / 0.075];
  // no narrower than somebody is who stands askew
  const spread = (t) => {
    const x = mix(sh[0], hi[0], Math.min(1.2, Math.max(0, t))),
      y = mix(sh[1], hi[1], Math.min(1.2, Math.max(0, t)));
    return [x, y];
  };
  const onBody = (x, y) => {
    const t = (1.23 - y) / 0.365,
      [a, b] = spread(t);
    return [mix(top[0], low[0], t) + a * x, mix(top[1], low[1], t) + b * x];
  };
  const get = (x, y, r) => {
    // the middle of a few dots
    let c = [0, 0, 0],
      k = 0,
      kinds = [0, 0, 0, 0, 0, 0];
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const i = Math.round(x + a * r) + Math.round(y + b * r) * w;
        if (x + a * r < 0 || y + b * r < 0 || x + a * r > w - 1 || y + b * r > h - 1) continue;
        kinds[mask[i]]++;
        if (mask[i] !== CLOTH) continue;
        k++;
        for (let j = 0; j < 3; j++) c[j] += px[n * i + j];
      }
    const all = kinds.reduce((s, v) => s + v, 0);
    return { kind: !all ? -1 : k > all / 2 ? CLOTH : kinds.indexOf(Math.max(...kinds)), c: k ? c.map((v) => v / k) : null };
  };
  // ---- everything there is to see, three times as fine as it is kept
  const FW = W * FINE,
    FH = H * FINE,
    dot = (Math.abs(sh[0]) * 0.01) / FINE / 2.5,
    B = [];
  for (let j = 0; j < FH; j++)
    for (let i = 0; i < FW; i++) {
      const [x, y] = bodyAt((i + 0.5) / FINE, (j + 0.5) / FINE);
      B.push(get(...onBody(x + moved, y), dot));
    }
  const armOf = (a, b, c) => {
    if (!there) return Array.from({ length: S * N * 4 }, () => ({ kind: -1 }));
    const [P, Q, T] = [a, b, c].map(at),
      sure = p[a][2] > 0.5 && p[b][2] > 0.5,
      out = [];
    for (let j = 0; j < S * 2; j++)
      for (let i = 0; i < N * 2; i++) {
        const [s, q] = armAt((j + 0.5) / 2, (i + 0.5) / 2),
          up = s < 0.235,
          [A, Z] = up ? [P, Q] : [Q, T],
          k = up ? s / 0.235 : (s - 0.235) / 0.215,
          dx = Z[0] - A[0],
          dy = Z[1] - A[1],
          l = hyp(dx, dy) || 1,
          o = (q * wide) / 0.208;
        out.push(!sure || (!up && p[c][2] < 0.4) ? { kind: -1 } : get(A[0] + dx * k - (dy / l) * o, A[1] + dy * k + (dx / l) * o, dot * 1.5));
      }
    return out;
  };
  const arms = [armOf(11, 13, 15), armOf(12, 14, 16)];
  const some = [...B.filter((q) => q.kind === CLOTH), ...arms.flat().filter((q) => q.kind === CLOTH)];
  const body = B.filter((q) => q.kind === CLOTH).length / B.length;
  if (body < 0.12) return null;
  for (const q of some) q.l = lab(...q.c);

  // ---- its colours, and which of them is where: what fits, and what is beside it
  const C = groups(some.map((q) => q.l), 8),
    label = (list, wd, hg) => {
      const D = list.map((q) => (q.l ? C.map((c) => apart(q.l, c.l) ** 2 / 90) : null)),
        out = D.map((d) => (d ? d.indexOf(Math.min(...d)) : -1));
      for (let r = 0; r < 5; r++)
        for (let j = 0; j < hg; j++)
          for (let i = 0; i < wd; i++) {
            const k = j * wd + i,
              d = D[k];
            if (!d) continue;
            const v = d.slice();
            for (let b = -1; b <= 1; b++)
              for (let a = -1; a <= 1; a++) {
                if ((!a && !b) || i + a < 0 || i + a >= wd || j + b < 0 || j + b >= hg) continue;
                const o = out[k + a + b * wd];
                if (o >= 0) v[o] -= a && b ? 0.35 : 0.6;
              }
            out[k] = v.indexOf(Math.min(...v));
          }
      return out;
    };
  // ---- as fine as it is kept: the most of nine. -1: nothing to see, -2: skin
  const small = (list, src, wd, k, W1, H1) => {
    const out = new Int8Array(W1 * H1).fill(-1);
    for (let j = 0; j < H1; j++)
      for (let i = 0; i < W1; i++) {
        const v = new Array(C.length).fill(0);
        let some = 0,
          bare = 0;
        for (let b = 0; b < k; b++)
          for (let a = 0; a < k; a++) {
            const q = (j * k + b) * wd + i * k + a;
            if (src[q] >= 0) v[src[q]]++, some++;
            else if (list[q].kind === SKIN || list[q].kind === 3) bare++;
          }
        if (some * 2 > k * k) out[j * W1 + i] = v.indexOf(Math.max(...v));
        else if (bare * 2 > k * k) out[j * W1 + i] = -2;
      }
    return out;
  };
  const fine = label(B, FW, FH),
    cell = small(B, fine, FW, FINE, W, H),
    sleeves = arms.map((l) => small(l, label(l, N * 2, S * 2), N * 2, 2, N, S)),
    MID = W / 2,
    count = (l) => {
      const n = new Array(C.length).fill(0);
      for (const v of l) if (v >= 0) n[v]++;
      return n;
    },
    most = (l) => {
      const n = count(l),
        m = Math.max(...n);
      return m ? n.indexOf(m) : -1;
    },
    row = (j, a = 0, b = W) => cell.subarray(j * W + a, j * W + b);

  // light and shade run into each other, two cloths have an edge between them
  const edges = C.map(() => C.map(() => [0, 0]));
  for (let j = 0; j < FH; j++)
    for (let i = 0; i < FW; i++)
      for (const o of [1, FW]) {
        const q = j * FW + i,
          a = fine[q],
          b = fine[q + o];
        if (a < 0 || !(b >= 0) || a === b || (o === 1 && i > FW - 2)) continue;
        const e = edges[Math.min(a, b)][Math.max(a, b)];
        e[0] += Math.min(1.2, apart(B[q].l, B[q + o].l, 1) / Math.max(1, apart(C[a].l, C[b].l, 1)));
        e[1]++;
      }
  const crisp = (a, b) => {
      const [s, n] = edges[Math.min(a, b)][Math.max(a, b)];
      return n > 12 ? s / n : 0.5;
    },
    same = (a, b) => a === b || (a >= 0 && b >= 0 && shade(C[a].l, C[b].l, crisp(a, b)));

  // ---- bare skin below the neck: it gets narrower on its way down. An arm across the chest does not
  let deep = 0,
    neckWide = 0;
  for (let j = 0, was = 12; j < 30; j++) {
    let a = MID,
      b = MID;
    const r = row(j);
    if (r[MID] !== -2 && r[MID - 1] !== -2) {
      if (j < 3) continue;
      break;
    }
    while (a > 0 && r[a - 1] === -2) a--;
    while (b < W && r[b] === -2) b++;
    const half = (b - a) / 2;
    if (j > 4 && half > was + 1.5) break;
    was = Math.min(was, Math.max(half, 1));
    deep = j + 1;
    if (j === 4) neckWide = half;
  }

  // an arm in front of it, without a sleeve
  let arms2 = 0;
  for (let j = Math.max(12, deep + 3); j < 42; j++) for (const v of row(j)) if (v === -2) arms2++;

  // ---- where it ends: bare skin all across, or another cloth from there on down
  const trunk = most([...Array(14)].flatMap((_, j) => [...row(j + 12, 6, 30)])),
    crossed = (j) => row(j, 7, 29).filter((v) => v === -2).length;
  let end = H,
    crop = false;
  for (let j = 24; j < H - 2; j++) {
    const same = [0, 1, 2].every((d) => crossed(j + d) > 16);
    if (same && deep < j - 4) {
      end = j;
      crop = true;
      break;
    }
  }
  for (let j = 31; j < end - 1; j++) {
    const a = most(row(j, 8, 28)),
      over = most([...row(j - 3, 8, 28), ...row(j - 2, 8, 28)]);
    if (a < 0 || over < 0 || a === over || apart(C[a].l, C[over].l) < 16) continue;
    // from here to the bottom it never comes back
    let back = 0,
      all = 0;
    for (let q = j; q < H; q++) for (const v of row(q, 8, 28)) if (v >= 0) all++, (back += apart(C[v].l, C[over].l) < 10 ? 1 : 0);
    if (all > 30 && back < all * 0.16) {
      end = j;
      break;
    }
  }
  for (let j = end; j < H; j++) row(j).fill(-1);

  // ---- open over something else? The middle is another cloth, from the neck all the way down
  const outer = most([...Array(26)].flatMap((_, j) => [...row(j + 8, 3, 9), ...row(j + 8, 27, 33)])),
    alike = C.map((c, k) => outer >= 0 && same(k, outer)),
    gapAt = [];
  for (let j = 0; j < Math.min(end, 42); j++) {
    const r = row(j),
      go = (from, d) => {
        // the first place with two of the coat side by side
        for (let i = from, n = 0; i >= 0 && i < W; i += d, n++) if (r[i] === -1 && n > 3) return n;
          else if (r[i] >= 0 && alike[r[i]] && (r[i + d] === undefined || r[i + d] < 0 || alike[r[i + d]])) return n;
        return -1;
      };
    const a = go(MID - 1, -1),
      b = go(MID, 1);
    gapAt.push(a < 0 || b < 0 || r.filter((v) => v >= 0).length < 10 ? null : [a, b]);
  }
  // somebody who stands askew has the opening to one side: everything moves until it is in the middle
  if (tries < 3 && !shut) {
    const at = [];
    for (let j = 6; j < Math.min(end, 40); j++) {
      const r = row(j);
      let best = null;
      for (let i = 0, from = -1; i <= W; i++) {
        const on = i < W && r[i] >= 0 && !alike[r[i]];
        if (on && from < 0) from = i;
        if (on || from < 0) continue;
        const wide = i - from,
          mid = (i + from) / 2 - MID;
        if (wide > 3 && wide < 20 && r[from - 1] >= 0 && r[i] >= 0 && Math.abs(mid) < 13 && (!best || wide > best[0])) best = [wide, mid];
        from = -1;
      }
      at.push(best?.[1] ?? null);
    }
    const l = at.filter((v) => v !== null).sort((a, b) => a - b),
      off = Math.round(l[Math.floor(l.length / 2)] || 0);
    if (l.length > at.length * 0.55 && at.length > 9 && Math.abs(off) > 1 && l[Math.floor(l.length * 0.85)] - l[Math.floor(l.length * 0.15)] < 10) return garb(seen, tone, coated, moved + off / 100, tries + 1);
  }
  const looked = gapAt.slice(6).filter(Boolean),
    wides = looked.map(([a, b]) => a + b).sort((a, b) => a - b),
    half = wides[Math.floor(wides.length / 2)] || 0,
    isOpen = !shut && looked.length > 9 && wides[Math.floor(wides.length * 0.2)] >= 3 && half >= 5 && half <= 26;
  let open = null,
    flat = -1;
  // or the coat is the busy one, and what is in it is one calm colour
  const mids = most([...Array(24)].flatMap((_, j) => [...row(j + 6, MID - 4, MID + 4)])),
    calm = [];
  if (!shut && !isOpen && mids >= 0 && count([...Array(24)].flatMap((_, j) => [...row(j + 6, MID - 4, MID + 4)])).reduce((x, y) => x + y, 0) > 60) {
    for (let j = 4; j < Math.min(end, 40); j++) {
      const r = row(j),
        is = (v) => v === -2 || (v >= 0 && same(v, mids)),
        go = (from, d) => {
          let n = 0;
          for (let i = from; i >= 0 && i < W && (is(r[i]) || is(r[i + d])); i += d) n++;
          return n;
        };
      const a = go(MID - 1, -1),
        b = go(MID, 1),
        within = r.subarray(Math.max(0, MID - a), MID + b),
        rest = [...r.subarray(0, Math.max(0, MID - a)), ...r.subarray(MID + b)].filter((v) => v >= 0);
      if (r.filter((v) => v >= 0).length < 10) continue;
      // one side may be lost in a shadow: then it is like the other
      const [p, q] = [a < 14 ? a : b, b < 14 ? b : a];
      calm.push(p < 14 && p + q >= 5 && within.filter((v) => v >= 0).length > within.length * 0.3 && rest.length > 5 && rest.filter(is).length < rest.length * 0.4 ? [j, p, q] : null);
    }
    const good = calm.filter(Boolean);
    if (calm.length > 9 && good.length > calm.length * 0.5) {
      gapAt.fill(null);
      for (const [j, a, b] of good) gapAt[j] = [a, b];
      open = [];
    }
  }
  const coatOf = (j) => [...row(j, 0, MID - 9), ...row(j, MID + 9, W)];
  if (isOpen || open) {
    open = [0, 1, 2, 3, 4].map((k) => {
      const near = gapAt.map((g, j) => g && Math.abs(j - k * 10) <= 5 && (g[0] + g[1]) / 2).filter((v) => v !== null && v !== false);
      return near.length ? near.sort((a, b) => a - b)[Math.floor(near.length / 2)] : null;
    });
    for (let k = 0; k < 5; k++) open[k] ??= open[k - 1] ?? open.find((v) => v !== null) ?? half / 2;
  }
  // or somebody stands so far askew that one side of the coat is all there is of it: two large plain cloths side by side. The coat is the one with sleeves
  if (!open) {
    const n = count(cell),
      sum = n.reduce((a, b) => a + b, 0),
      of = (k) => n.reduce((s, v, q) => s + (same(q, k) ? v : 0), 0),
      one = most(cell),
      two = n.map((v, k) => (same(k, one) ? 0 : v)).reduce((a, v, k, l) => (v > l[a] ? k : a), 0),
      arms1 = most(sleeves.flatMap((l) => [...l])),
      from = Math.max(8, deep),
      rows2 = [...Array(Math.max(0, Math.min(end, 40) - from))].map((_, j) => {
        const r = row(j + from),
          on = [...r].map((v) => v >= 0 && same(v, two)),
          runs = on.filter((v, i) => v && !on[i - 1]).length,
          wide = on.filter(Boolean).length,
          all = r.filter((v) => v >= 0).length;
        return all < 12 ? null : runs && runs < 3 && wide > all * 0.18 && wide < all * 0.8;
      }),
      looked2 = rows2.filter((v) => v !== null),
      // stripes are not a coat: which of the two there is more of may change once or twice on the way down
      flips = [...Array(Math.max(0, Math.min(end, 40) - from))].map((_, j) => most(row(j + from))).filter((v) => v >= 0).map((v) => same(v, two)).filter((v, j, l) => j && v !== l[j - 1]).length;
    if (one >= 0 && !same(two, one) && flips < 3 && of(one) + of(two) > sum * (coated > 0.6 ? 0.7 : 0.82) && of(two) > sum * 0.15 && looked2.length > 11 && looked2.filter(Boolean).length > looked2.length * (coated > 0.6 ? 0.45 : 0.75)) {
      const [coat, shirt] = arms1 >= 0 && same(arms1, two) ? [two, one] : [one, two];
      open = [3, 5, 6, 6.5, 7];
      flat = coat;
      cell.forEach((_, k) => (cell[k] = Math.abs((k % W) + 0.5 - MID) < open[Math.min(4, Math.round(k / W / 10))] ? shirt : coat));
    }
  }
  const opened = (j) => {
      if (!open) return 0;
      const k = Math.min(3.999, j / 10),
        i = Math.floor(k);
      return open[i] + (open[i + 1] - open[i]) * (k - i);
    },
    inside = (i, j) => Math.abs(i + 0.5 - MID) < opened(j);

  // ---- light and shade of one cloth are one colour
  const ground = flat >= 0 ? flat : open && isOpen ? outer : open ? most([...Array(30)].flatMap((_, j) => coatOf(j + 4))) : most(cell),
    within = open ? [...cell].filter((v, k) => v >= 0 && inside(k % W, Math.floor(k / W))) : [],
    unlike = within.filter((v) => !same(v, ground)),
    under = open ? most(unlike.length > within.length * 0.25 ? unlike : within) : ground;
  if (ground < 0) return null;
  if (open && !isOpen && flat < 0 && same(ground, under)) return garb(seen, tone, coated, 0, 0, true);
  const real = (v, base) => (v < 0 || same(v, base) ? base : v),
    kept = new Uint8Array(W * H);
  // first what nobody can see: like the other side, or like the rest of its row
  const known = Int8Array.from(cell);
  for (let j = 0; j < H; j++) {
    const r = row(j),
      n = r.filter((v) => v >= 0).length,
      m = most(r);
    for (let i = 0; i < W; i++) {
      if (r[i] >= 0) continue;
      const o = r[W - 1 - i];
      known[j * W + i] = !open && n > 14 && count(r)[m] > n * 0.75 ? m : o >= 0 && (open || Math.abs(i - MID) < 12) ? o : -1;
    }
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) kept[j * W + i] = real(known[j * W + i], inside(i, j) ? (under < 0 ? ground : under) : ground);

  // white, grey and black stay that, whatever the light does to a face
  const hexOf = (c) => {
    const pale = hyp(c.l[1], c.l[2]);
    // lamps and evening sun make white yellowish, nothing makes it pink
    if (pale > (c.l[0] > 72 && c.l[2] > Math.max(0, c.l[1]) ? 15 : 7)) return tone(c.rgb);
    const v = Math.min(248, (c.rgb[0] * 0.3 + c.rgb[1] * 0.59 + c.rgb[2] * 0.11) * 1.08 + 4);
    return '#' + [v, v * 0.985, v * 0.955].map((q) => Math.round(q).toString(16).padStart(2, '0')).join('');
  };
  // stripes go all the way across
  if (!open)
    for (let j = 0; j < end; j++) {
      const r = kept.subarray(j * W, j * W + W),
        seen1 = [...r].filter((_, i) => cell[j * W + i] >= 0),
        m = most(seen1);
      if (m !== ground && m >= 0 && seen1.length > 9 && count(seen1)[m] > seen1.length * 0.62) r.fill(m);
    }

  // ---- a zip, or the edge a shirt is buttoned at: a straight line
  let line = null;
  const base = open && under >= 0 ? under : ground; // sometimes there is nothing to see under an open coat
  for (const c of C.keys()) {
    if (same(c, base < 0 ? ground : base)) continue;
    const on = [...Array(H).keys()].filter((j) => {
      const r = kept.subarray(j * W + MID - 4, j * W + MID + 4),
        n = r.filter((v) => v === c).length;
      return n && n < 3;
    });
    if (on.length < 9 || on.length < (on.at(-1) - on[0]) * 0.55) continue;
    line = { c, a: on[0], b: on.at(-1) + 1 };
    for (const j of on) for (let i = MID - 4; i < MID + 4; i++) if (kept[j * W + i] === c) kept[j * W + i] = base;
  }

  // ---- crumbs away, and what only touches the edge: a strap, hair, the wall behind
  const gone = new Set(),
    tidy = (least) => {
    const seenBy = new Uint8Array(W * H);
    for (let s = 0; s < kept.length; s++) {
      if (seenBy[s]) continue;
      const c = kept[s],
        l = [s],
        home = inside(s % W, Math.floor(s / W)) ? base : ground;
      seenBy[s] = 1;
      let bare = 0,
        x0 = W,
        x1 = 0,
        y0 = H,
        y1 = 0,
        edge = 0;
      for (let k = 0; k < l.length; k++) {
        const q = l[k],
          i = q % W,
          j = (q - i) / W;
        (x0 = Math.min(x0, i)), (x1 = Math.max(x1, i)), (y0 = Math.min(y0, j)), (y1 = Math.max(y1, j));
        for (const [o, ok] of [[q - 1, i > 0], [q + 1, i < W - 1], [q - W, j > 0], [q + W, j < H - 1]]) { // prettier-ignore
          if (!ok || cell[o] === -1) edge++;
          // a watch, a bag's strap, the shadow of an arm
          else if (cell[o] === -2 && (j > deep + 1 || Math.abs(i - MID) > 12)) edge++, bare++;
          if (ok && !seenBy[o] && kept[o] === c) (seenBy[o] = 1), l.push(o);
        }
      }
      if (c === home) continue;
      const wide = x1 - x0 + 1,
        thin = Math.min(wide, y1 - y0 + 1) < 2;
      // a fold in something white or grey
      if (c !== home && home >= 0 && l.length < 130 && [c, home].every((k) => hyp(C[k].l[1], C[k].l[2]) < 14) && Math.abs(C[c].l[0] - C[home].l[0]) < 45) for (const q of l) kept[q] = home;
      // half of something, at one side: whatever it is, they do not wear half of it
      if (!open && c !== home && l.length > 90 && wide < 20 && edge > l.length * 0.08 && edge > 12) {
        for (const q of l) kept[q] = home;
        gone.add(c);
      }
      // a shine or a shadow at the rim of it
      if (edge > 2 && c !== home && shade(C[c].l, C[home < 0 ? ground : home].l, 0)) for (const q of l) kept[q] = home;
      if (l.length < least || (thin && l.length < least * 2) || (edge > l.length * 0.45 && wide < 14 && l.length < 70) || (bare > 2 && l.length < 45) || (y1 >= end - 2 && edge > 8 && wide < 14 && l.length < 90)) for (const q of l) kept[q] = home;
    }
  };
  // how much of what there is to see can be told in cells this large. A small check cannot
  const turns = [1, 1],
    told = [0, 0, 0, 0],
    other = [{}, {}];
  for (let j = 1; j < FH - 1; j++)
    for (let i = 1; i < FW - 1; i++) {
      const v = fine[j * FW + i],
        x = Math.floor(i / FINE),
        y = Math.floor(j / FINE);
      if (v < 0 || y >= end) continue;
      const q = inside(x, y) ? 2 : 0,
        b = q ? (under < 0 ? ground : under) : ground,
        r = real(v, b);
      told[q + 1]++;
      if (r === kept[y * W + x] || (line && r === line.c)) told[q]++;
      // how often it changes across, and down
      if (fine[j * FW + i + 1] >= 0 && !same(v, fine[j * FW + i + 1])) turns[0]++;
      if (fine[j * FW + i + FW] >= 0 && !same(v, fine[j * FW + i + FW])) turns[1]++;
      if (r !== b) other[q / 2][r] = (other[q / 2][r] || 0) + 1;
    }
  const part = (q) => Object.values(other[q]).reduce((a, b) => a + b, 0) / Math.max(1, told[q * 2 + 1]),
    mixed = [part(0), part(1)],
    faith = [told[0] / Math.max(1, told[1]), told[2] / Math.max(1, told[3])];
  // a shirt with something large on it is not open
  if (open && flat < 0 && ((mixed[1] > 0.4 && mixed[0] > 0.3) || (!isOpen && faith[0] > 0.88))) return garb(seen, tone, coated, 0, 0, true);
  const before = kept.filter((v, k) => v !== (inside(k % W, Math.floor(k / W)) ? base : ground)).length;
  // the two colours of a pattern: the liveliest there is, and what is furthest from it in brightness. The lighter one is the ground
  const pairOf = (q) => {
    const base = q ? under : ground,
      all = Object.entries(other[q]).map(([k, n]) => [+k, n]),
      sum = Math.max(1, told[q * 2 + 1]),
      l = [...all.filter(([, n]) => n > sum * 0.04).map(([k]) => k), base].filter((k) => k >= 0),
      live = (k) => hyp(C[k].l[1], C[k].l[2]),
      a = l.reduce((x, k) => (live(k) > live(x) ? k : x), l[0]);
    if (l.length < 2) return null;
    const from = live(a) > 25 ? a : l.reduce((x, k) => (C[k].l[0] < C[x].l[0] ? k : x), l[0]),
      to = l.reduce((x, k) => (Math.abs(C[k].l[0] - C[from].l[0]) > Math.abs(C[x].l[0] - C[from].l[0]) ? k : x), from);
    return to === from ? null : [from, to].sort((x, y) => C[y].l[0] - C[x].l[0]).map((k) => hexOf(C[k]));
  };
  tidy(5);

  // ---- the sleeves, both as the one that is seen better
  const seenOf = sleeves.map((l) => l.filter((v) => v >= 0).length),
    arm = [];
  for (let j = 0; j < S; j++) {
    const l = [...sleeves[0].subarray(j * N, j * N + N), ...sleeves[1].subarray(j * N, j * N + N)].filter((v) => v >= 0),
      m = most(l);
    arm.push(m < 0 || count(l)[m] < 3 ? -1 : gone.has(m) ? ground : real(m, ground));
  }
  const main = most(arm.filter((v) => v >= 0)),
    // one other colour for all of it, or stripes. A single one is a mistake as often as not
    runs = arm.map((v, j) => (v < 0 || (v !== main && arm[j - 1] !== v && arm[j + 1] !== v) ? main : v)),
    sleeve = main < 0 || Math.max(...seenOf) < 16 ? new Array(S).fill(ground) : runs;

  // ---- how far down the arm it goes, 0 to 1, or -1 when nobody can see it
  const reach = Math.max(
    ...sleeves.map((l) => {
      let last = -1,
        to = -1;
      for (let j = 1; j < S; j++) {
        const r = [...l.subarray(j * N + 1, j * N + 4)],
          c = r.filter((v) => v >= 0).length,
          s = r.filter((v) => v === -2).length;
        if (c + s < 2) continue;
        to = j;
        if (c > s) last = j;
        // skin for a while, and then cloth again: that is something behind the arm
        else if (r.length === 3 && s > 1 && j > 6) break;
      }
      return to < 4 ? -1 : last < 0 ? 0 : last >= to - 1 && to < S * 0.7 ? -1 : (last + 1) / S;
    }),
  );
  const used = () => [...new Set([...kept, ...sleeve, ...(line ? [line.c] : []), base])].filter((v) => v !== ground).sort((a, b) => C[b].part - C[a].part);
  // no more colours than there is room for, and no longer than an id may be
  const pairs = [pairOf(0), pairOf(1)];
  let text = '',
    cropped = '',
    shapes = 0;
  for (let least = 5; least < 400; least = Math.ceil(least * 1.4)) {
    tidy(least);
    let u = used();
    for (const v of u.slice(5)) {
      const to = [ground, ...u.slice(0, 5)].reduce((a, b) => (apart(C[b].l, C[v].l, 0.8) < apart(C[a].l, C[v].l, 0.8) ? b : a));
      kept.forEach((q, i) => q === v && (kept[i] = to));
      sleeve.forEach((q, i) => q === v && (sleeve[i] = to));
      if (line?.c === v) line.c = to;
    }
    u = u.slice(0, 5);
    const no = (v) => (v === ground ? 0 : u.indexOf(v) + 1);
    shapes = kept.filter((v, k) => v !== (inside(k % W, Math.floor(k / W)) ? base : ground)).length;
    const g = { cols: u.map((v) => hexOf(C[v])), body: kept.map(no), arm: sleeve.map(no), open, inner: Math.max(0, no(base)), line: line && { ...line, c: no(line.c) }, neck: { deep, wide: neckWide }, crop: 0 };
    text = pack(g);
    cropped = crop ? pack({ ...g, crop: end }) : text;
    if (text.length <= MOST) break;
  }
  if (text.length > MOST) return null;
  const plain = !shapes && !line && sleeve.every((v) => v === ground);
  return { text, cropped, ground: hexOf(C[ground]), inner: open && hexOf(C[base]), sleeve: sleeve[4] !== ground ? hexOf(C[sleeve[4]]) : null, open: !!open, reach, end, crop, deep, neckWide, body, shapes, plain, line: !!line, bareArms: arms2 > 60, sure: body > 0.35, faith, mixed, stripes: turns[0] / turns[1], lost: before > 30 ? 1 - shapes / before : 0, dark: C[ground].l[0], pairs, cell, C };

  /** the few colours a lot of dots have */
  function groups(l, k) {
    const step = Math.max(1, Math.floor(l.length / 5000)),
      d = l.filter((_, i) => i % step === 0),
      c = [d.reduce((s, q) => s.map((v, i) => v + q[i] / d.length), [0, 0, 0])];
    // the next one is where many are far from all the others
    const near = new Float32Array(d.length).fill(1e9);
    while (c.length < k) {
      d.forEach((q, i) => (near[i] = Math.min(near[i], apart(q, c[c.length - 1]))));
      const o = [...near.keys()].sort((a, b) => near[b] - near[a]);
      c.push(d[o[Math.floor(o.length * 0.015)]].slice());
    }
    let own;
    for (let r = 0; r < 14; r++) {
      const s = c.map(() => [0, 0, 0, 0]);
      own = d.map((q) => {
        let b = 0,
          m = 1e9;
        c.forEach((v, i) => {
          const e = apart(q, v);
          if (e < m) (m = e), (b = i);
        });
        for (let j = 0; j < 3; j++) s[b][j] += q[j];
        s[b][3]++;
        return b;
      });
      s.forEach((v, i) => v[3] && (c[i] = [v[0] / v[3], v[1] / v[3], v[2] / v[3]]));
    }
    let g = c.map((q, i) => ({ l: q, part: own.filter((v) => v === i).length / d.length })).filter((q) => q.part > 0);
    // the same cloth in light and in shade is one colour
    for (;;) {
      let m = 1e9,
        x = null;
      for (let i = 0; i < g.length; i++)
        for (let j = 0; j < i; j++) {
          const a = g[i],
            b = g[j],
            e = hyp((a.l[0] - b.l[0]) * 0.36, a.l[1] - b.l[1], a.l[2] - b.l[2]) * (Math.min(a.part, b.part) < 0.03 ? 0.7 : 1);
          if (e < m) (m = e), (x = [i, j]);
        }
      if (!x || (m > 8.5 && g.length <= 6)) break;
      const [a, b] = x.map((i) => g[i]),
        s = a.part + b.part;
      g = g.filter((q) => q !== a && q !== b);
      g.push({ l: a.l.map((v, i) => (v * a.part + b.l[i] * b.part) / s), part: s });
    }
    g = g.filter((q) => q.part > 0.008).sort((a, b) => b.part - a.part);
    // the colour people would say it has: not the shade in it
    for (const q of g) {
      const mine = some.filter((_, i) => i % step === 0).filter((v) => g.every((o) => apart(v.l, q.l) <= apart(v.l, o.l))).sort((a, b) => a.l[0] - b.l[0]),
        m = mine.slice(Math.floor(mine.length * 0.45), Math.floor(mine.length * 0.85) + 1);
      q.rgb = m.length ? [0, 1, 2].map((j) => m.reduce((s, v) => s + v.c[j], 0) / m.length) : [128, 128, 128];
    }
    return g;
  }
}
