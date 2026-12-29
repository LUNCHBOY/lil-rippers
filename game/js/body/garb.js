// A top out of a photo. cast/garb.js looks at the photo and says what is where; here that becomes a short text, which travels in the id of
// whoever wears it (cast/made.js), and the text becomes clean painted shapes on the cutting board of fabrics.js.
//
//   pack(g)   the text, never longer than MOST        unpack(text)   and back, or null
//   garb(ground, text, skin, under)   something fabrics.js can paint
// g = { cols: ['#rrggbb'..5]   the colours beside that of the garment itself. A cell is 0 for the garment, or 1 and up for one of these
//       body: Uint8Array(W * H)    from their right to their left, from the shoulders down
//       arm: [S]                   from the shoulder to the hand, both alike
//       open: [5] or null          how far a coat stands open, half of it, in cells: at the shoulders, and every ten rows
//       line: { c, a, b } or null  a zip or a row of buttons down the middle, from row to row
//       neck: { deep, wide }       bare skin below the neck: rows and cells. 0: as the piece has it
//       crop: 0, or the row it ends at with bare skin under it
//       inner: 0..5 }              what the shirt under an open coat is made of
export const W = 36,
  H = 50, // the body: a centimetre each
  S = 20,
  N = 5, // an arm: along it, and across while it is measured
  MOST = 330;
export const bodyAt = (i, j) => [(i - W / 2) / 100, 1.3 - j / 100],
  armAt = (j, i) => [(j * 0.46) / S, (i - N / 2) * 0.026];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
  A = (n) => ABC[Math.max(0, Math.min(63, Math.round(n)))],
  VERSION = 'A',
  COLS = 5;

// The cells: a letter says how many are like the ones above (1 to 32, or 128), or is a colour and how many of it (1 to 5), or fills the row
const ROW = 62,
  MANY = 63;
function cells(b) {
  let t = '',
    k = 0;
  const up = (q) => (q < W ? 0 : b[q - W]);
  while (k < b.length) {
    let n = 0;
    while (k + n < b.length && b[k + n] === up(k + n)) n++;
    if (k + n === b.length) break; // the rest is like the last row
    const v = b[k + n];
    if (n) {
      k += n;
      for (; n >= 128; n -= 128) t += ABC[MANY];
      for (; n > 0; n -= 32) t += ABC[Math.min(32, n) - 1];
      continue;
    }
    const left = W - (k % W);
    while (n < left && b[k + n] === v) n++;
    if (n === left && n > 5) (t += ABC[ROW] + ABC[v]), (k += n);
    else (n = Math.min(5, n)), (t += ABC[32 + v * 5 + n - 1]), (k += n);
  }
  return t;
}
function uncells(t) {
  const b = new Uint8Array(W * H);
  let k = 0;
  const copy = (n) => {
    for (; n > 0 && k < b.length; n--, k++) b[k] = k < W ? 0 : b[k - W];
  };
  for (let i = 0; i < t.length && k < b.length; i++) {
    const c = ABC.indexOf(t[i]);
    if (c < 32) copy(c + 1);
    else if (c === MANY) copy(128);
    else if (c === ROW) {
      const v = Math.min(COLS, ABC.indexOf(t[++i] ?? 'A'));
      do b[k++] = v;
      while (k % W && k < b.length);
    } else for (let n = ((c - 32) % 5) + 1, v = Math.floor((c - 32) / 5); n > 0 && k < b.length; n--) b[k++] = v;
  }
  copy(b.length);
  return b;
}
export function pack(g) {
  let t = VERSION + A(g.cols.length);
  for (const c of g.cols) for (let v = parseInt(c.slice(1), 16), i = 18; i >= 0; i -= 6) t += ABC[(v >> i) & 63];
  t += g.open ? g.open.map((v) => A(1 + v * 2)).join('') : 'A';
  t += A(g.crop || 0) + A(g.inner || 0) + (g.line ? A(g.line.c) + A(g.line.a) + A(g.line.b) : 'A') + A(g.neck.deep) + A(g.neck.wide * 2);
  // an arm in two and two
  for (let j = 0; j < S; j += 2) t += A(g.arm[j] * 6 + g.arm[j + 1]);
  return t + cells(g.body);
}
export function unpack(t) {
  if (typeof t !== 'string' || t.length > MOST || t[0] !== VERSION || !/^[\w-]{16,}$/.test(t)) return null;
  let i = 1;
  const next = () => Math.max(0, ABC.indexOf(t[i++] ?? 'A')),
    n = Math.min(COLS, next()),
    cols = Array.from({ length: n }, () => '#' + [0, 0, 0, 0].reduce((v) => v * 64 + next(), 0).toString(16).padStart(6, '0')),
    ok = (v) => (v <= n ? v : 0),
    first = next(),
    open = first ? [first, next(), next(), next(), next()].map((v) => Math.max(0, v - 1) / 2) : null,
    crop = next(),
    inner = ok(next()),
    c = ok(next()),
    line = c ? { c, a: next(), b: next() } : null;
  if (!c && t[i - 1] !== 'A') return null;
  const neck = { deep: next(), wide: next() / 2 },
    arm = [];
  for (let j = 0; j < S; j += 2) {
    const v = next();
    arm.push(ok(Math.floor(v / 6)), ok(v % 6));
  }
  return { cols, open, crop, inner, line, neck, arm, body: uncells(t.slice(i)).map(ok) };
}

// ---------- painted ----------
const PAD = 5;
/** the outlines of everything that is in(v), rounded: loops of [x, y..] in millimetres on the board */
function outlines(b, inside) {
  const w = W + PAD * 2,
    h = H + PAD * 2,
    at = (i, j) => (inside(b[Math.max(0, Math.min(H - 1, j - PAD)) * W + Math.max(0, Math.min(W - 1, i - PAD))]) ? 1 : 0),
    raw = new Float32Array(w * h),
    f = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) raw[j * w + i] = at(i, j);
  const get = (i, j) => raw[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))];
  // soft corners, but a line one cell wide stays
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let s = 0;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) s += get(i + p, j + q) * (p ? 1 : 4) * (q ? 1 : 4);
      f[j * w + i] = !i || !j || i === w - 1 || j === h - 1 ? 0 : s / 36;
    }
  // walk round it: every crossing of an edge between two cells knows the next one
  const T = 0.47,
    next = new Map(),
    key = (i, j, d) => (j * w + i) * 2 + d,
    where = (k) => {
      const d = k & 1,
        q = k >> 1,
        i = q % w,
        j = (q - i) / w,
        a = f[q],
        c = f[d ? q + w : q + 1],
        t = (T - a) / (c - a);
      return d ? [i, j + t] : [i + t, j];
    };
  for (let j = 0; j < h - 1; j++)
    for (let i = 0; i < w - 1; i++) {
      const q = [f[j * w + i], f[j * w + i + 1], f[(j + 1) * w + i + 1], f[(j + 1) * w + i]].map((v) => v > T),
        e = [key(i, j, 0), key(i + 1, j, 1), key(i, j + 1, 0), key(i, j, 1)], // top, right, bottom, left
        ins = [],
        outs = [];
      for (let k = 0; k < 4; k++) if (q[k] !== q[(k + 1) % 4]) (q[k] ? outs : ins).push(k);
      // the inside is always on the same hand
      for (const o of outs) next.set(e[o], e[ins.length > 1 ? ins.find((v) => (v + 1) % 4 === o) ?? ins[0] : ins[0]]);
    }
  const loops = [];
  while (next.size) {
    const [start] = next.keys(),
      l = [];
    for (let k = start; next.has(k); ) {
      const n = next.get(k);
      next.delete(k);
      l.push(where(k));
      k = n;
    }
    if (l.length < 4) continue;
    let p = l;
    for (let r = 0; r < 2; r++)
      p = p.flatMap((a, k) => {
        const c = p[(k + 1) % p.length];
        return [[a[0] * 0.75 + c[0] * 0.25, a[1] * 0.75 + c[1] * 0.25], [a[0] * 0.25 + c[0] * 0.75, a[1] * 0.25 + c[1] * 0.75]]; // prettier-ignore
      });
    loops.push(p.flatMap(([i, j]) => [(i - PAD + 0.5 - W / 2) * 10, 1300 - (j - PAD + 0.5) * 10]));
  }
  return loops;
}
const made = new Map(),
  D = Math.SQRT1_2;
export function garb(ground, text, skin, under) {
  const name = ground + text + skin + under;
  if (made.has(name)) return made.get(name);
  const g = unpack(text);
  if (!g) return null;
  const { body, cols, open, arm, line, neck } = g,
    col = (c) => (open && c === g.inner ? under : c ? cols[c - 1] : ground),
    /** how far it is open in a row */
    wide = (j) => {
      const k = Math.min(3.999, j / 10),
        i = Math.floor(k);
      return open[i] + (open[i + 1] - open[i]) * (k - i);
    },
    mode = (l) => {
      const n = {};
      for (const v of l) n[v] = (n[v] || 0) + 1;
      return +Object.keys(n).reduce((a, b) => (n[b] > n[a] ? b : a));
    },
    /** one side of it: every colour on the ones that there is more of, so that nothing shows between them */
    paint = (pen, b, base) => {
      const n = [0, 0, 0, 0, 0, 0];
      for (const v of b) n[v]++;
      const order = [0, 1, 2, 3, 4, 5].filter((v) => n[v] && v !== base).sort((x, y) => n[y] - n[x]);
      pen.base(col(base));
      order.forEach((c, k) => {
        const rest = new Set(order.slice(k));
        pen.loops(col(c), outlines(b, (v) => rest.has(v)));
      });
    },
    edge = '#' + [1, 3, 5].map((i) => Math.round(parseInt(ground.slice(i, i + 2), 16) * 0.8).toString(16).padStart(2, '0')).join(''), // prettier-ignore
    bare = (pen) => {
      if (g.crop) pen.band(skin, 700, 600 - g.crop * 10), pen.band(edge, 1296 - g.crop * 10, 5);
      if (neck.deep < 8) return;
      const p = [],
        y = 1300 - neck.deep * 10,
        x = neck.wide * 10;
      for (let k = -10; k <= 10; k++) p.push((k / 10) * x, y + (1310 - y) * Math.abs(k / 10) ** 1.5);
      pen.path(skin, p);
      pen.path(edge, p, 7);
    },
    row = (j) => body.subarray(j * W, j * W + W);
  // what is behind: only what goes all the way round
  const rows = new Uint8Array(W * H),
    coat = body.slice(),
    shirt = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    const r = row(j),
      n = [0, 0, 0, 0, 0, 0],
      o = open ? wide(j) : 0;
    r.forEach((v, i) => Math.abs(i + 0.5 - W / 2) >= o && n[v]++);
    const all = n.reduce((a, b) => a + b, 0),
      m = n.indexOf(Math.max(...n));
    rows.fill(n[m] > all * 0.7 ? m : 0, j * W, j * W + W);
    if (!open) continue;
    const a = Math.max(0, Math.round(W / 2 - o)),
      in1 = o >= 1.5 ? r.slice(a, W - a) : [g.inner],
      most = mode(in1);
    for (let i = 0; i < W; i++) {
      const on = Math.abs(i + 0.5 - W / 2) < o;
      shirt[j * W + i] = on ? r[i] : most;
      if (on) coat[j * W + i] = r[i < W / 2 ? Math.max(0, a - 1) : Math.min(W - 1, W - a)];
    }
  }
  const f = {
    height: open ? 2000 : 1360,
    back: true,
    // a deeper neck than the piece has goes through its collar
    covers: (area) => COVER.has(area) || (!open && neck.deep > 7 && area === 'trim'),
    top: (pen, back) => {
      paint(pen, back ? rows : coat, 0);
      // the sleeves lie across everything
      const from = 0.055;
      for (const s of [-1, 1]) {
        const at = (m, n) => [s * (104 + (m * D + n * D) * 1000), 1230 + (n * D - m * D) * 1000];
        for (let j = 0; j < S; j++) {
          const a = Math.max(from, (j * 0.46) / S),
            b = j === S - 1 ? 0.6 : ((j + 1) * 0.46) / S + 0.002;
          if (b > from) pen.path(col(arm[j]), [...at(a, -0.12), ...at(b, -0.12), ...at(b, 0.12), ...at(a, 0.12)]);
        }
      }
      if (back && g.crop) pen.band(skin, 700, 600 - g.crop * 10);
      if (back) return;
      if (line && !open) pen.band(col(line.c), 1300 - line.b * 10, (line.b - line.a) * 10, -4.5, 9);
      if (!open) bare(pen);
    },
    ...(open && {
      shirt: (pen) => {
        paint(pen, shirt, g.inner);
        if (line) pen.band(col(line.c), 1300 - line.b * 10, (line.b - line.a) * 10, -3.5, 7);
        bare(pen);
      },
    }),
  };
  if (made.size > 80) made.clear();
  made.set(name, f);
  return f;
}
/** collars, cuffs, zips and buttons keep their own colour */
const COVER = new Set(['main', 'pocket', 'placket', 'stripe', 'sheen', 'soft', 'belly', 'panel', 'seam', 'front', 'back', 'low', 'yoke', 'dark', 'light', 'heart', 'under', 'line']); // prettier-ignore
