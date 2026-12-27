// The patterns that are drawn, not calculated: each one once, onto a square whose circle is the crown seen from above. Plain canvas, no three,
// so a menu can show the very same drawing.
//
//   drawPattern(ctx, id, size, { a, b, c, d })   fills size x size at 0,0. a: the ground, b and c on it, d: a darker a (optional)
//   DRAWN      ids of those the skin takes as a picture. The first eight (plain .. splash) are formulas in skin.js, here in their likeness
// The drawings: x to the right, y down, the middle 0,0, the rim at 1. Large shapes: on a crown one sees only its arms, from two metres away.
const { PI, sin, cos, abs, hypot, atan2, floor, max, min } = Math,
  TAU = PI * 2;
/** always the same luck */
const luck = (n) => {
  const v = sin(n * 12.9898 + 4.1) * 43758.5453;
  return v - floor(v);
};
const path = (x, pts, shut = true) => {
  x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
  if (shut) x.closePath();
};
const disc = (x, a, b, r, ry = r, t = 0) => {
  x.beginPath();
  x.ellipse(a, b, r, ry, t, 0, TAU);
};
const star = (x, a, b, R, r, n = 5, t = -PI / 2) =>
  path(x, Array.from({ length: n * 2 }, (_, i) => [a + cos(t + (i * PI) / n) * (i % 2 ? r : R), b + sin(t + (i * PI) / n) * (i % 2 ? r : R)])); // prettier-ignore
const at = (x, a, b, t, k, f) => {
  x.save();
  x.translate(a, b);
  x.rotate(t);
  x.scale(k, k);
  f();
  x.restore();
};
/** f(x, y, i) on a grid whose every second row is moved by half a step */
const grid = (dx, dy, f, off = 0.5) => {
  let i = 0;
  for (let r = -Math.ceil(1.2 / dy); r * dy < 1.2; r++)
    for (let q = -Math.ceil(1.2 / dx) - 1; q * dx < 1.2; q++) f((q + (r & 1 ? off : 0)) * dx, r * dy, i++, r, q);
};
const heart = (x) => {
  x.beginPath();
  x.moveTo(0, 0.95);
  x.bezierCurveTo(-1.5, -0.05, -1.05, -0.95, -0.5, -0.95);
  x.bezierCurveTo(-0.2, -0.95, 0, -0.7, 0, -0.52);
  x.bezierCurveTo(0, -0.7, 0.2, -0.95, 0.5, -0.95);
  x.bezierCurveTo(1.05, -0.95, 1.5, -0.05, 0, 0.95);
};
const ART = {
  // ---- for sale from the start
  stars(x, { b, c }) {
    grid(0.5, 0.43, (u, v, i) => {
      x.fillStyle = i % 3 ? b : c;
      star(x, u, v, i % 3 ? 0.185 : 0.13, i % 3 ? 0.082 : 0.058, 5, -PI / 2 + (luck(i) - 0.5) * 0.6);
      x.fill();
    });
  },
  zigzag(x, { b, c }) {
    x.lineJoin = 'miter';
    for (let r = -4; r < 5; r++) {
      const o = [];
      for (let q = -7; q < 8; q++) o.push([q * 0.2, r * 0.34 + (q & 1 ? 0.13 : -0.13)]);
      x.strokeStyle = r & 1 ? c : b;
      x.lineWidth = r & 1 ? 0.07 : 0.125;
      path(x, o, false);
      x.stroke();
    }
  },
  target(x, { a, b, c }) {
    for (const [r, f] of [[1.1, a], [0.93, b], [0.79, a], [0.66, c], [0.53, b], [0.3, a]]) (x.fillStyle = f), disc(x, 0, 0, r), x.fill(); // prettier-ignore
  },
  // an animal that nobody has seen yet: rings that are not shut
  spots(x, { b, c, d }) {
    grid(0.4, 0.33, (u, v, i) => {
      const k = 0.115 + luck(i) * 0.04,
        t = luck(i + 7) * TAU;
      at(x, u + (luck(i + 3) - 0.5) * 0.08, v + (luck(i + 5) - 0.5) * 0.07, t, k, () => {
        x.fillStyle = c;
        disc(x, 0, 0, 0.8, 0.62);
        x.fill();
        x.strokeStyle = b;
        x.lineCap = 'round';
        x.lineWidth = 0.55;
        for (const [s, e] of [[0.35, 2.2], [2.9, 4.1], [4.85, 5.75]]) x.beginPath(), x.ellipse(0, 0, 1.02, 0.86, 0, s, e), x.stroke(); // prettier-ignore
      });
    });
  },
  // one great flake, its arms out to the rim
  snowflake(x, { b, c }) {
    x.lineCap = 'round';
    for (let i = 0; i < 6; i++)
      at(x, 0, 0, (i * TAU) / 6 + 0.26, 1, () => {
        x.strokeStyle = b;
        x.lineWidth = 0.1;
        path(x, [[0.3, 0], [0.92, 0]], false); // prettier-ignore
        x.stroke();
        for (const [r, l] of [[0.52, 0.2], [0.72, 0.17]]) path(x, [[r + l, l * 1.05], [r, 0], [r + l, -l * 1.05]], false), x.stroke(); // prettier-ignore
        x.rotate(TAU / 12);
        x.fillStyle = c;
        star(x, 0.74, 0, 0.13, 0.055, 4, 0);
        x.fill();
      });
  },
  hearts(x, { b, c }) {
    grid(0.46, 0.4, (u, v, i) =>
      at(x, u, v, (luck(i) - 0.5) * 0.5, i % 4 === 1 ? 0.1 : 0.15, () => {
        x.fillStyle = i % 4 === 1 ? c : b;
        heart(x);
        x.fill();
      }),
    );
  },
  argyle(x, { b, c, d }) {
    const w = 0.33,
      h = 0.46;
    for (let r = -4; r < 5; r++)
      for (let q = -4; q < 5; q++) {
        if ((r + q) & 1) continue;
        x.fillStyle = r & 1 ? d : b;
        path(x, [[q * w, r * h - h], [q * w + w, r * h], [q * w, r * h + h], [q * w - w, r * h]].map(([u, v]) => [u, v * 1])); // prettier-ignore
        if (!(r & 1)) x.fill();
        else if ((q + r) % 4 === 0) x.fill();
      }
    x.strokeStyle = c;
    x.lineWidth = 0.035;
    for (let i = -8; i < 9; i++)
      for (const s of [-1, 1]) {
        path(x, [[i * w * 2 - 2 * w + w, -2 * h * s], [i * w * 2 + 2 * w + w, 2 * h * s]], false); // prettier-ignore
        x.stroke();
      }
  },
  // sewn together from what was left over
  patches(x, { a, b, c, d }) {
    const S = 0.44;
    for (let r = -3; r < 4; r++)
      for (let q = -3; q < 4; q++) {
        const i = (r + 5) * 11 + q,
          k = (q * 2 + r * 3 + 40) % 4,
          u = q * S + 0.06,
          v = r * S - 0.04;
        x.fillStyle = [a, b, c, d][k];
        x.fillRect(u, v, S + 0.01, S + 0.01);
        x.save();
        x.beginPath();
        x.rect(u, v, S, S);
        x.clip();
        x.fillStyle = [b, d, a, c][k];
        if (i % 3 === 0) for (const [m, n] of [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]]) disc(x, u + m * S, v + n * S, 0.055), x.fill(); // prettier-ignore
        if (i % 3 === 1) for (let j = 0; j < 3; j++) x.fillRect(u, v + (0.12 + j * 0.33) * S, S, 0.055);
        x.restore();
      }
    x.setLineDash([0.075, 0.055]);
    x.strokeStyle = b;
    x.lineWidth = 0.028;
    for (let q = -3; q < 5; q++) {
      path(x, [[q * S + 0.06, -1.3], [q * S + 0.06, 1.3]], false), x.stroke(); // prettier-ignore
      path(x, [[-1.3, q * S - 0.04], [1.3, q * S - 0.04]], false), x.stroke(); // prettier-ignore
    }
    x.setLineDash([]);
  },
  // paint that ran in from the rim, down towards the middle
  drops(x, { b, c }) {
    const n = 15;
    x.fillStyle = b;
    x.beginPath();
    x.arc(0, 0, 1.2, 0, TAU);
    for (let i = n * 2; i >= 0; i--) {
      const t = (i / n) * PI,
        r = i & 1 ? 0.9 : 0.42 + luck((i % (n * 2)) + 2) * 0.34,
        w = PI / n;
      if (i === n * 2) x.moveTo(cos(t) * r, sin(t) * r);
      const t1 = t - w,
        r1 = (i - 1) & 1 ? 0.9 : 0.42 + luck(((i - 1 + n * 2) % (n * 2)) + 2) * 0.34;
      if (!i) break;
      // fat round ends, narrow arches between them
      x.bezierCurveTo(cos(t - w * 0.62) * r, sin(t - w * 0.62) * r, cos(t1 + w * 0.42) * r1, sin(t1 + w * 0.42) * r1, cos(t1) * r1, sin(t1) * r1); // prettier-ignore
    }
    x.fill('evenodd');
    x.fillStyle = c;
    for (let i = 0; i < 5; i++) disc(x, cos(i * 1.32 + 0.4) * 0.48, sin(i * 1.32 + 0.4) * 0.48, 0.05), x.fill();
  },
  // ---- opened by a secret
  // the glass ribbon inside a marble: a few turning leaves of colour
  marble(x, { b, c, d }) {
    for (let i = 0; i < 6; i++)
      at(x, 0, 0, (i * TAU) / 6, 1, () => {
        x.fillStyle = [b, d, c][i % 3];
        x.beginPath();
        x.moveTo(0.1, 0);
        x.bezierCurveTo(0.35, -0.5, 0.85, -0.55, 1.12, -0.2);
        x.bezierCurveTo(0.95, -0.05, 0.78, -0.24, 0.6, -0.2);
        x.bezierCurveTo(0.4, -0.16, 0.25, 0.05, 0.1, 0);
        x.fill();
      });
  },
  waves(x, { b, c, d }) {
    const s = 0.52;
    for (let r = -5; r < 6; r++)
      for (let q = -3; q < 4; q++) {
        const u = (q + (r & 1 ? 0.5 : 0)) * s,
          v = r * 0.235;
        for (const [k, f] of [[0.262, b], [0.205, d], [0.14, b], [0.075, c]]) (x.fillStyle = f), disc(x, u, v + 0.1, k), x.fill(); // prettier-ignore
      }
  },
  // four quarter flowers to a tile
  tiles(x, { b, c, d }) {
    const S = 0.5;
    for (let r = -3; r < 3; r++)
      for (let q = -3; q < 3; q++)
        at(x, q * S + S / 2, r * S + S / 2, 0, S / 2, () => {
          x.save();
          x.beginPath();
          x.rect(-1, -1, 2, 2);
          x.clip();
          x.fillStyle = b;
          for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) disc(x, u, v, 0.86), x.fill(); // prettier-ignore
          x.fillStyle = c;
          for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) disc(x, u, v, 0.42), x.fill(); // prettier-ignore
          x.fillStyle = d;
          star(x, 0, 0, 0.6, 0.24, 4, 0);
          x.fill();
          x.restore();
          x.strokeStyle = d;
          x.lineWidth = 0.09;
          x.strokeRect(-1, -1, 2, 2);
        });
  },
  plaid(x, { b, c, d }) {
    const S = 0.62;
    for (let i = -3; i < 3; i++) {
      x.fillStyle = b;
      x.fillRect(i * S - 0.02, -1.2, 0.24, 2.4);
    }
    // where two bands cross the colour is full, elsewhere it is woven: every second thread
    for (let i = -3; i < 3; i++) {
      x.fillStyle = b;
      for (let k = 0; k < 4; k++) x.fillRect(-1.2, i * S + 0.02 + k * 0.066, 2.4, 0.034);
      for (let j = -3; j < 3; j++) (x.fillStyle = d), x.fillRect(j * S - 0.02, i * S, 0.24, 0.25);
    }
    x.fillStyle = c;
    for (let i = -3; i < 3; i++) x.fillRect(i * S + 0.38, -1.2, 0.05, 2.4), x.fillRect(-1.2, i * S + 0.41, 2.4, 0.05);
  },
  // of a fish, each with its light edge, laid from the rim inwards
  scales(x, { a, b, c, d }) {
    for (let r = 5; r >= 0; r--) {
      const R = 0.2 + r * 0.19,
        n = 6 + r * 3;
      for (let i = 0; i < n; i++)
        at(
          x,
          cos(((i + (r & 1) * 0.5) / n) * TAU) * R,
          sin(((i + (r & 1) * 0.5) / n) * TAU) * R,
          ((i + (r & 1) * 0.5) / n) * TAU,
          1,
          () => {
            // prettier-ignore
            for (const [k, f] of [[0.178, b], [0.138, (i * 5 + r) % 7 === 0 ? c : (i + r) % 3 ? a : d]]) (x.fillStyle = f), disc(x, 0.02, 0, k * 1.02, k), x.fill(); // prettier-ignore
          },
        );
    }
  },
  // a woven rug: stepped diamonds with hooks, and a comb along its edge
  kilim(x, { a, b, c, d }) {
    const step = (u, v, k, f) => {
      x.fillStyle = f;
      for (let i = 0; i < 4; i++) x.fillRect(u - (4 - i) * 0.058 * k, v - (i + 1) * 0.05 * k, (4 - i) * 0.116 * k, (i + 1) * 0.1 * k); // prettier-ignore
    };
    for (let r = -2; r < 3; r++) {
      const v = r * 0.62;
      x.fillStyle = r & 1 ? d : b;
      x.fillRect(-1.2, v + 0.25, 2.4, 0.12);
      x.fillStyle = c;
      for (let q = -10; q < 10; q++) x.fillRect(q * 0.12, v + 0.28, 0.06, 0.06);
      for (let q = -3; q < 4; q++) {
        const u = q * 0.52 + (r & 1 ? 0.26 : 0);
        step(u, v, 1.05, q & 1 ? c : b);
        step(u, v, 0.6, a);
        step(u, v, 0.28, q & 1 ? b : c);
        x.fillStyle = d;
        for (const s of [-1, 1]) x.fillRect(u + 0.26 - 0.02, v + s * 0.12 - 0.045, 0.04, 0.09), x.fillRect(u + 0.21, v + s * 0.12 - 0.02, 0.1, 0.04); // prettier-ignore
      }
    }
  },
  // wildflowers of three kinds, with their leaves
  meadow(x, { b, c, d }) {
    grid(0.43, 0.38, (u, v, i) =>
      at(x, u + (luck(i) - 0.5) * 0.1, v + (luck(i + 9) - 0.5) * 0.08, luck(i + 4) * TAU, 1, () => {
        x.fillStyle = d;
        for (const t of [0.5, 2.5, 4.4]) disc(x, cos(t) * 0.17, sin(t) * 0.17, 0.085, 0.034, t), x.fill();
        const k = i % 3;
        x.fillStyle = k === 1 ? c : b;
        if (k === 2)
          for (let j = 0; j < 4; j++) disc(x, cos((j * TAU) / 4) * 0.075, sin((j * TAU) / 4) * 0.075, 0.075), x.fill();
        else for (let j = 0; j < 6; j++) disc(x, cos((j * TAU) / 6) * 0.095, sin((j * TAU) / 6) * 0.095, 0.062, 0.036, (j * TAU) / 6), x.fill(); // prettier-ignore
        x.fillStyle = k === 1 ? b : c;
        disc(x, 0, 0, 0.05);
        x.fill();
      }),
    );
  },
  // curls, as painters draw them on a temple wall
  clouds(x, { b, c, d }) {
    grid(0.86, 0.44, (u, v, i) => {
      at(x, u, v, 0, 1, () => {
        const puff = (f, g) => {
          x.fillStyle = f;
          for (const [p, q, r] of [[-0.2, 0.02, 0.1], [-0.05, -0.05, 0.14], [0.13, 0, 0.115], [0.26, 0.05, 0.07]]) disc(x, p, q, r + g), x.fill(); // prettier-ignore
          x.fillRect(-0.3 - g, 0.02, 0.63 + g * 2, 0.1 + g);
        };
        puff(d, 0.035);
        puff(b, 0);
        x.strokeStyle = c;
        x.lineCap = 'round';
        x.lineWidth = 0.032;
        for (const [p, q, r] of [[-0.05, -0.03, 0.075], [0.14, 0.02, 0.055], [-0.2, 0.04, 0.045]]) x.beginPath(), x.arc(p, q, r, PI * 0.6, PI * 2.2), x.stroke(); // prettier-ignore
      });
    });
  },
  // no two stripes alike: thick, running out to a point, some of them forked
  zebra(x, { b }) {
    x.fillStyle = b;
    const n = 11;
    for (let i = 0; i < n; i++) {
      const y = -1.05 + (i * 2.1) / (n - 1),
        s = i & 1 ? 1 : -1,
        w = 0.062 + luck(i + 1) * 0.022,
        bend = (u) => y + sin(u * 2.3 + i * 0.35) * 0.11 + u * u * 0.1 * Math.sign(y || 1),
        end = -0.2 - luck(i + 11) * 0.5,
        L = [],
        R = [];
      for (let k = 0; k <= 24; k++) {
        const u = s * (1.15 - (k / 24) * (1.15 - end)),
          q = w * min(1, (24 - k) / 9) * (1 + 0.2 * sin(k * 0.8 + i));
        L.push([u, bend(u) - q]);
        R.push([u, bend(u) + q]);
      }
      path(x, [...L, ...R.reverse()]);
      x.fill();
    }
  },
  // the jersey of the boats: even stripes, and one anchor
  mariner(x, { b, c }) {
    x.fillStyle = b;
    for (let i = -4; i < 5; i++) x.fillRect(-1.2, i * 0.27 - 0.06, 2.4, 0.12);
    x.fillStyle = c;
    for (let i = 0; i < 4; i++)
      at(x, cos((i * TAU) / 4 - PI / 2) * 0.72, sin((i * TAU) / 4 - PI / 2) * 0.72, 0, 0.17, () => {
        disc(x, 0, 0, 1.28);
        x.fill();
      });
    x.strokeStyle = b;
    x.lineCap = 'round';
    for (let i = 0; i < 4; i++)
      at(x, cos((i * TAU) / 4 - PI / 2) * 0.72, sin((i * TAU) / 4 - PI / 2) * 0.72, 0, 0.17, () => {
        x.lineWidth = 0.24;
        disc(x, 0, -0.68, 0.2);
        x.stroke();
        path(x, [[0, -0.45], [0, 0.78]], false), x.stroke(); // prettier-ignore
        path(x, [[-0.42, -0.2], [0.42, -0.2]], false), x.stroke(); // prettier-ignore
        x.beginPath();
        x.arc(0, 0.05, 0.74, 0.25, PI - 0.25);
        x.stroke();
      });
  },
  // fronds from the middle to the rim, their leaflets smaller and smaller
  fern(x, { b, c, d }) {
    for (let i = 0; i < 7; i++)
      at(x, 0, 0, (i * TAU) / 7 + 0.2, 1, () => {
        const mid = (t) => [0.12 + t * 0.95, sin(t * 2.4) * 0.16];
        for (let k = 0; k < 11; k++) {
          const t = k / 10.5,
            [u, v] = mid(t),
            l = 0.2 * sin(PI * min(1, 0.2 + t * 0.78)) + 0.02;
          for (const s of [-1, 1]) {
            x.fillStyle = i % 7 === 3 || i === 0 ? c : k & 1 && s > 0 ? b : b;
            disc(x, u + l * 0.34, v + s * l * 0.62, l * 0.62, 0.04, s * 1.02);
            x.fill();
          }
        }
        x.strokeStyle = d;
        x.lineWidth = 0.03;
        path(
          x,
          Array.from({ length: 12 }, (_, k) => mid(k / 11)),
          false,
        );
        x.stroke();
      });
  },
  // a key that turns its corners, once round the rim and once inside
  meander(x, { b, c }) {
    x.lineJoin = x.lineCap = 'butt';
    x.lineJoin = 'miter';
    for (const [r, h, n, col, w] of [[0.62, 0.34, 9, b, 0.068], [0.2, 0.26, 5, c, 0.062]]) {
      // u along the ring, v out: one hook of the key
      const K = [[0, 0], [0, 1], [0.8, 1], [0.8, 0.3], [0.42, 0.3], [0.42, 0.62]]; // prettier-ignore
      x.strokeStyle = col;
      x.lineWidth = w;
      const P = (i, u, v) => {
        const a = ((i + u) / n) * TAU,
          q = r + v * h;
        return [cos(a) * q, sin(a) * q];
      };
      for (let i = 0; i < n; i++) {
        const l = [];
        for (let k = 0; k < K.length; k++) {
          const [u, v] = K[k], [p, q] = K[max(0, k - 1)]; // prettier-ignore
          for (let j = k ? 1 : 0; j < 5; j++) l.push(P(i, p + ((u - p) * j) / 4, q + ((v - q) * j) / 4));
        }
        path(x, l, false), x.stroke();
        path(x, [0, 0.25, 0.5, 0.75, 1].map((u) => P(i, u, 0)), false), x.stroke(); // prettier-ignore
      }
    }
  },
  // wax crayon: round and round without looking, a sun, a house
  rosettes(x, { b, c }) {
    for (let j=0;j<4;j++) for(let i=0;i<8;i++){
      const a=(i+j*.43)*TAU/8,r=.34+j*.21;
      x.save();
      x.translate(cos(a)*r,sin(a)*r);
      x.rotate(a+i*1.4);
      for(const k of [1,.64]){
        x.fillStyle=k===1?b:c;
        path(x,[[.1,0],[.04,.13],[-.09,.11],[-.106,-.04],[-.03,-.12],[.08,-.084]].map(([u,v])=>[u*k,v*k]),true);
        x.fill();
      }
      x.restore();
    }
  },
  scribble(x, { b, c, d }) {
    x.lineCap = x.lineJoin = 'round';
    const curl = (n, r0, r1, turns, col, w, ox = 0, oy = 0, k = 1) => {
      const l = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, a = t * TAU * turns, q = r0 + (r1 - r0) * t + 0.07 * k * sin(a * 2.7 + 1) + 0.05 * k * sin(a * 5.3); // prettier-ignore
        l.push([ox + cos(a) * q, oy + sin(a) * q * 0.94]);
      }
      x.strokeStyle = col;
      x.lineWidth = w;
      path(x, l, false), x.stroke();
    };
    curl(150, 0.88, 0.5, 4.2, b, 0.075);
    curl(60, 0.24, 0.02, 3, c, 0.07, 0.02, 0, 0.4);
    x.strokeStyle = c;
    x.lineWidth = 0.06;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.15 * sin(i * 3), q = 0.42 + 0.05 * sin(i * 5); // prettier-ignore
      path(x, [[cos(a) * 0.31, sin(a) * 0.31], [cos(a + 0.08) * q, sin(a + 0.08) * q]], false), x.stroke(); // prettier-ignore
    }
    x.strokeStyle = d || c;
    x.lineWidth = 0.045;
    for (const a of [0.5, 2.6, 4.7])
      at(x, cos(a) * 0.72, sin(a) * 0.72, a + PI / 2, 0.17, () => {
        x.lineWidth = 0.3;
        path(x, [[-0.7, 0.9], [-0.75, -0.2], [0.05, -1], [0.8, -0.1], [0.7, 0.85], [-0.8, 0.95]], false), x.stroke(); // prettier-ignore
      });
  },
};
export const DRAWN = Object.keys(ART);
/** the formulas of skin.js once more. u v: as there, v up. Below 0: the second colour */
export const FORMULA = {
  halves: (u, v) => u * 0.94 + v * 0.34,
  swirl: (u, v) => sin(3 * atan2(v, u) + 5.2 * hypot(u, v)) - 0.12,
  dots(u, v) {
    u /= 0.36;
    v /= 0.36;
    u += 0.5 * floor(v + 0.5);
    return hypot(u - floor(u + 0.5), v - floor(v + 0.5)) - 0.31;
  },
  stripes: (u, v) => {
    const q = (u * 0.8 + v * 0.6) * 2.1 + 0.25;
    return abs(q - floor(q) - 0.5) - 0.25;
  },
  checks: (u, v) => sin((0.924 * u - 0.383 * v) * 5.6) * sin((0.383 * u + 0.924 * v) * 5.6),
  rays: (u, v) => sin(9 * atan2(v, u) + 0.4),
  splash(u, v) {
    const s = atan2(v + 0.05, u - 0.12);
    return min(hypot(u - 0.12, v + 0.05) - (0.64 + 0.15 * sin(s * 5 + 0.6) + 0.1 * sin(s * 3 + 2) + 0.05 * sin(s * 11)), hypot(u + 0.62, v - 0.62) - 0.1, hypot(u + 0.8, v + 0.3) - 0.13, hypot(u - 0.42, v - 0.85) - 0.08); // prettier-ignore
  },
};
export function drawPattern(x, id, size, { a, b, c, d = a }) {
  x.save();
  x.fillStyle = a;
  x.fillRect(0, 0, size, size);
  const h = size / 2;
  if (ART[id]) {
    x.beginPath();
    x.rect(0, 0, size, size);
    x.clip();
    x.translate(h, h);
    x.scale(h, h);
    ART[id](x, { a, b, c, d });
  } else if (FORMULA[id]) {
    // line by line: whole stretches at once, and the points on an edge one by one, as much of each as is covered
    x.fillStyle = b;
    const f = FORMULA[id],
      at = (i, j) => f((i + 0.5) / h - 1, 1 - (j + 0.5) / h);
    for (let j = 0; j < size; j++) {
      let from = -1;
      for (let i = 0; i <= size; i++) {
        const d = i < size ? at(i, j) : 1,
          k = i < size ? 0.5 - d / (Math.hypot(at(i + 1, j) - d, at(i, j + 1) - d) + 1e-6) : 0;
        if (k >= 1 && from < 0) from = i;
        if (k < 1 && from >= 0) x.fillRect(from, j, i - from, 1), (from = -1);
        if (k > 0.02 && k < 1) (x.globalAlpha = k), x.fillRect(i, j, 1, 1), (x.globalAlpha = 1);
      }
    }
  }
  x.restore();
}
