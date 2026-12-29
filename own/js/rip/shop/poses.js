// How Pom moves. Every pose is a few numbers, every act a short list of poses with a time: anticipation, snap, settle.
// Metres and degrees, she stands at 0 and faces +z, so her LEFT is +x (on the right of the picture). The counter's edge is at z .23, its top at y .94.
//
//   at      where the whole body goes            turn    which way it faces, degrees about y
//   spine chest neck head   [nod, turn, tip]: + nods forward, turns to her left, tips to her right
//   L R     hand: [x, y, z] of the wrist         Lf Rf   where the fingers point       Lp Rp   where the palm looks
//   Le Re   which way the elbow goes             Lc Rc   fingers shut: [index, others, thumb], 0 open to 90
//   up      shoulders: metres higher
const out = (s) => ({ e: [s * 1, -0.35, -0.5] });
export const REST = {
  at: [0, 0, 0],
  turn: [0],
  spine: [5, 0, 0],
  chest: [3, 0, 0],
  neck: [-2, 0, 0],
  head: [-3, 0, 3],
  up: [0, 0],
  L: [0.27, 0.985, 0.3],
  Lf: [-0.55, -0.12, 0.8],
  Lp: [0, -1, 0],
  Le: out(1).e,
  Lc: [12, 16, 6],
  R: [-0.27, 0.985, 0.3],
  Rf: [0.55, -0.12, 0.8],
  Rp: [0, -1, 0],
  Re: out(-1).e,
  Rc: [12, 16, 6],
};
const P = (o) => ({ ...REST, ...o });
export const POSES = {
  rest: REST,
  // weight on the other arm: so that standing still is not one picture
  rest2: P({
    at: [0.035, -0.01, 0],
    spine: [6, -4, -4],
    head: [-2, 5, -5],
    R: [-0.24, 0.985, 0.31],
    L: [0.24, 1.0, 0.26],
    Lf: [-0.9, 0.0, 0.35],
  }),
  // ---- hello
  low: P({ at: [0, -0.09, 0], spine: [16, 0, 0], chest: [9, 0, 0], head: [6, 0, 0], up: [0.02, 0.02] }),
  wide: P({
    at: [0, 0.055, 0.03],
    spine: [-5, 0, 0],
    chest: [-7, 0, 0],
    head: [-7, 0, -6],
    up: [0.03, 0.03],
    L: [0.4, 1.5, 0.12],
    Lf: [0.45, 0.85, 0.1],
    Lp: [-0.2, 0.1, 1],
    Lc: [3, 4, 0],
    Le: [0.6, -0.8, -0.2],
    R: [-0.4, 1.5, 0.12],
    Rf: [-0.45, 0.85, 0.1],
    Rp: [0.2, 0.1, 1],
    Rc: [3, 4, 0],
    Re: [-0.6, -0.8, -0.2],
  }),
  wave: P({
    at: [-0.02, 0.01, 0.02],
    spine: [3, 0, 5],
    chest: [0, 4, 4],
    head: [-3, 0, -9],
    up: [0.025, 0],
    L: [0.33, 1.49, 0.14],
    Lf: [0.15, 1, 0.05],
    Lp: [0, 0, 1],
    Lc: [3, 5, 0],
    Le: [0.7, -0.8, 0],
  }),
  // ---- look at this
  lean: P({
    at: [-0.07, -0.02, 0.05],
    turn: [-10],
    spine: [13, -8, 9],
    chest: [6, -8, 5],
    neck: [-3, 0, -3],
    head: [-5, 0, -6],
    R: [-0.42, 1.12, 0.36],
    Rf: [-0.75, 0.1, 0.65],
    Rp: [0.1, 1, 0.25],
    Rc: [4, 12, 0],
    Re: [-0.5, -0.9, -0.1],
    L: [0.2, 0.985, 0.32],
    Lf: [-0.75, -0.1, 0.6],
  }),
  // chin on a hand: she has all day
  chin: P({
    at: [-0.02, -0.05, 0.05],
    spine: [15, 0, 2],
    chest: [9, -3, 2],
    neck: [-6, 0, 0],
    head: [-9, 0, 8],
    L: [0.09, 1.25, 0.27],
    Lf: [-0.25, 1, -0.05],
    Lp: [-0.5, 0.1, -0.9],
    Lc: [55, 60, 20],
    Le: [0.6, -0.9, 0.3],
    R: [-0.16, 0.985, 0.33],
    Rf: [0.95, -0.05, 0.3],
  }),
  // ---- oh!
  gather: P({ at: [0, -0.05, 0], spine: [12, 0, 0], chest: [8, 0, 0], head: [9, 0, 0], L: [0.16, 1.15, 0.3], R: [-0.16, 1.15, 0.3], Lf: [-0.3, 0.6, 0.6], Rf: [0.3, 0.6, 0.6] }), // prettier-ignore
  gasp: P({
    at: [0, 0.045, -0.05],
    spine: [-7, 0, 0],
    chest: [-6, 0, 0],
    neck: [-3, 0, 0],
    head: [0, 0, -4],
    up: [0.045, 0.045],
    L: [0.165, 1.325, 0.17],
    Lf: [-0.28, 1, -0.2],
    Lp: [-0.8, 0.1, -0.6],
    Lc: [8, 14, 0],
    Le: [1, -0.45, 0.1],
    R: [-0.165, 1.325, 0.17],
    Rf: [0.28, 1, -0.2],
    Rp: [0.8, 0.1, -0.6],
    Rc: [8, 14, 0],
    Re: [-1, -0.45, 0.1],
  }),
  // ---- sold!
  clap: P({
    at: [0, 0.03, 0.02],
    spine: [0, 0, 0],
    chest: [-3, 0, 0],
    head: [-4, 0, 7],
    up: [0.025, 0.025],
    L: [0.075, 1.2, 0.33],
    Lf: [-0.12, 0.85, 0.5],
    Lp: [-1, 0, 0],
    Lc: [3, 4, 0],
    Le: [1, -0.5, 0],
    R: [-0.075, 1.2, 0.33],
    Rf: [0.12, 0.85, 0.5],
    Rp: [1, 0, 0],
    Rc: [3, 4, 0],
    Re: [-1, -0.5, 0],
  }),
  // both hands over her head with something in them
  raise: P({
    at: [0, 0.06, 0.02],
    spine: [-5, 0, 0],
    chest: [-7, 0, 0],
    neck: [-5, 0, 0],
    head: [-9, 0, -3],
    up: [0.05, 0.05],
    L: [0.235, 1.6, 0.2],
    Lf: [-0.3, 0.85, 0.15],
    Lp: [-0.85, 0.4, 0],
    Lc: [14, 18, 0],
    Le: [1, -0.2, 0.1],
    R: [-0.235, 1.6, 0.2],
    Rf: [0.3, 0.85, 0.15],
    Rp: [0.85, 0.4, 0],
    Rc: [14, 18, 0],
    Re: [-1, -0.2, 0.1],
  }),
  // held out over the counter: take it
  give: P({
    at: [0, 0, 0.05],
    spine: [9, 0, 0],
    chest: [4, 0, 0],
    head: [-5, 0, 6],
    L: [0.09, 1.15, 0.38],
    Lf: [-0.35, 0.15, 0.9],
    Lp: [-0.3, 1, 0],
    Lc: [16, 20, 0],
    R: [-0.09, 1.15, 0.38],
    Rf: [0.35, 0.15, 0.9],
    Rp: [0.3, 1, 0],
    Rc: [16, 20, 0],
  }),
  // ---- never mind
  heart: P({
    at: [0.02, -0.015, 0.02],
    spine: [9, 0, -3],
    chest: [5, 0, -3],
    head: [2, 0, 11],
    L: [0.03, 1.17, 0.24],
    Lf: [-0.95, 0.3, 0.05],
    Lp: [0, -0.1, -1],
    Lc: [12, 16, 6],
    Le: [1, -0.6, 0.2],
    R: [-0.3, 1.08, 0.38],
    Rf: [-0.3, 0.05, 0.95],
    Rp: [0.1, 0.35, 1],
    Rc: [8, 14, 0],
  }),
  // finger on her lips
  hush: P({
    at: [-0.03, -0.02, 0.07],
    spine: [14, 0, 3],
    chest: [7, -4, 2],
    head: [-6, 0, 7],
    L: [0.075, 1.245, 0.3],
    Lf: [-0.22, 1, -0.05],
    Lp: [-0.75, 0, -0.6],
    Lc: [2, 88, 45],
    Le: [1, -0.6, 0.1],
  }),
  // ---- behind and under the counter
  pushL: P({
    turn: [58],
    at: [0.05, -0.02, -0.12],
    spine: [15, 0, 0],
    chest: [7, 0, 0],
    head: [-6, -28, 0],
    L: [0.13, 1.28, 0.42],
    Lf: [0, 0.9, 0.35],
    Lp: [0, 0, 1],
    Lc: [3, 4, 0],
    R: [-0.13, 1.28, 0.42],
    Rf: [0, 0.9, 0.35],
    Rp: [0, 0, 1],
    Rc: [3, 4, 0],
  }),
  under: P({ at: [0.02, -0.82, -0.04], spine: [32, 0, 0], chest: [14, 0, 0], head: [6, 0, 0] }),
};
// the slow half of a reaction: nobody stands still once the first moment is over
POSES.gasp2 = {
  ...POSES.gasp,
  at: [-0.05, 0.005, 0.05],
  spine: [8, -7, 6],
  chest: [3, -5, 3],
  head: [-5, 0, -9],
  up: [0.03, 0.03],
};
POSES.heart2 = { ...POSES.heart, at: [-0.02, -0.02, 0.04], spine: [11, 0, 3], head: [0, 0, -9], R: [-0.33, 1.02, 0.4] };
/** the same pose in a mirror */
const flip = (p) => {
  const o = {};
  for (const k in p) {
    const v = p[k];
    if (k === 'up') o.up = [v[1], v[0]];
    else if (k === 'at') o.at = [-v[0], v[1], v[2]];
    else if (k === 'turn') o.turn = [-v[0]];
    else if (/^(spine|chest|neck|head)$/.test(k)) o[k] = [v[0], -v[1], -v[2]];
    else o[(k[0] === 'L' ? 'R' : 'L') + k.slice(1)] = k[1] === 'c' ? v : [-v[0], v[1], v[2]];
  }
  return o;
};
POSES.pushR = flip(POSES.pushL);

// [seconds, pose, { f: quickness (cycles a second), z: 1 stops dead, lower swings on, mood, say, beat }]
// beat: something small that repeats: 'wave' 'clap' 'bounce' 'wipe'
export const ACTS = {
  hello: [
    [0, 'low', { f: 3.4, z: 0.9, mood: { wow: 0.6, happy: 0.3 } }],
    [0.2, 'wide', { f: 3.1, z: 0.52, mood: { grin: 1, wow: 0.15 }, say: 0 }],
    [0.95, 'wave', { f: 2.6, z: 0.62, mood: { grin: 0.9 }, beat: 'wave' }],
    [2.35, 'rest', { f: 1.9, z: 0.75, mood: { happy: 0.8 } }],
  ],
  lean: [
    [0, 'rest', { f: 3, z: 0.8 }],
    [0.05, 'lean', { f: 2.5, z: 0.66, mood: { happy: 0.8 } }],
  ],
  gasp: [
    [0, 'gather', { f: 4, z: 0.9, mood: { focus: 0.4 } }],
    [0.17, 'gasp', { f: 4, z: 0.45, mood: { wow: 1 }, say: 0 }],
    [0.5, 'gasp2', { f: 1.3, z: 0.8, mood: { wow: 0.75, happy: 0.35 } }],
    [1.25, 'lean', { f: 2.2, z: 0.66, mood: { grin: 0.7, wow: 0.25 } }],
  ],
  clap: [
    [0, 'gather', { f: 4.2, z: 0.9, mood: { grin: 0.6 } }],
    [0.13, 'clap', { f: 4, z: 0.6, mood: { grin: 1 }, beat: 'clap', say: 0 }],
    [1.75, 'rest', { f: 2, z: 0.7, mood: { happy: 0.9 } }],
  ],
  raise: [
    [0, 'low', { f: 4, z: 0.9, mood: { grin: 0.6 } }],
    [0.18, 'raise', { f: 3.4, z: 0.5, mood: { grin: 1, wow: 0.2 }, beat: 'bounce', say: 0 }],
    [1.7, 'give', { f: 2.2, z: 0.7, mood: { happy: 1 } }],
  ],
  comfort: [
    [0, 'heart', { f: 2.1, z: 0.8, mood: { sad: 0.45, happy: 0.15 }, say: 0 }],
    [0.75, 'heart2', { f: 1.1, z: 0.85, mood: { sad: 0.2, happy: 0.5 } }],
    [1.7, 'chin', { f: 1.8, z: 0.8, mood: { happy: 0.7 } }],
  ],
  hush: [
    [0, 'hush', { f: 2.6, z: 0.7, mood: { smug: 0.3, happy: 0.55 }, say: 0 }],
    [1.6, 'lean', { f: 2, z: 0.7, mood: { happy: 0.6 } }],
  ],
  // the thing she kept: down, a little rummage, up with it
  fetch: [
    [0, 'hush', { f: 3, z: 0.75, mood: { grin: 0.8 } }],
    [0.55, 'low', { f: 4, z: 0.9, mood: { grin: 1 } }],
    [0.68, 'under', { f: 2.7, z: 1 }],
    [1.5, 'raise', { f: 2.9, z: 0.5, mood: { grin: 1, wow: 0.3 }, beat: 'bounce', say: 0 }],
    [3.0, 'give', { f: 2.1, z: 0.7, mood: { happy: 1 } }],
  ],
  pushL: [
    [0, 'pushL', { f: 3.6, z: 0.8, mood: { focus: 0.6, happy: 0.3 } }],
    [0.5, 'rest', { f: 2.1, z: 0.68, mood: { happy: 0.8 } }],
  ],
  pushR: [
    [0, 'pushR', { f: 3.6, z: 0.8, mood: { focus: 0.6, happy: 0.3 } }],
    [0.5, 'rest', { f: 2.1, z: 0.68, mood: { happy: 0.8 } }],
  ],
  bye: [
    [0, 'low', { f: 3.6, z: 0.9, mood: { happy: 1 } }],
    [0.14, 'wave', { f: 3, z: 0.55, mood: { grin: 1 }, beat: 'wave', say: 0 }],
    [3, 'rest', { f: 2, z: 0.7, mood: { happy: 0.8 } }],
  ],
  // while nothing happens
  idle: [[0, 'rest2', { f: 1, z: 0.9, mood: { happy: 0.65 } }], [3.2, 'rest', { f: 1, z: 0.9 }]], // prettier-ignore
  wipe: [
    [0, 'lean', { f: 1.6, z: 0.8, mood: { happy: 0.6 } }],
    [0.4, 'rest', { f: 1.6, z: 0.8, beat: 'wipe' }],
    [3.6, 'rest', { f: 1.6, z: 0.8 }],
  ],
  wait: [
    [0, 'chin', { f: 1.3, z: 0.85, mood: { happy: 0.7 } }],
    [6, 'rest', { f: 1.3, z: 0.85 }],
  ],
};
