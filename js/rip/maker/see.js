// Looks at a photo, here on this device. The picture never leaves it: no server, nothing is kept, and once it is read only numbers are left.
//
//   const s = await see(file, (word) => {})     word: 'open', 'load', 'look'
//   s.recipe   for cast/made.js       s.small   a canvas of the face, to compare       s.many   how many faces there were
//   s.missed   when the clothes could not be read, why. The face still is
//   throws Unseen: .why 'file' (not a picture we can open), 'face' (nobody in it), 'load' (the reader did not arrive), 'room' (it did, but this
//   device cannot run it). .cause says more
// The reader is MediaPipe by Google (game/vision, its licence is there), fetched only when somebody wants it: about 27 MB on the way here. What they wear is read by wear.js, 14 MB more.
import { likeness } from '../../cast/likeness.js';
import { wear, closeWear } from './wear.js';
const AT = new URL('../../../vision/', import.meta.url).href,
  LONG = 1280; // no picture is looked at larger than this
export class Unseen extends Error {
  constructor(why, cause) {
    super(why, { cause });
    this.why = why;
  }
}
const breathe = () => new Promise((r) => setTimeout(r, 30)); // a picture of the game in between
// each of them takes a lot of memory, and a phone has little: there one is put away before the next one comes
const SMALL = matchMedia('(pointer: coarse)').matches,
  READERS = {
    face: ['FaceLandmarker', { numFaces: 5, outputFaceBlendshapes: true }],
    parts: ['ImageSegmenter', { outputCategoryMask: true, outputConfidenceMasks: false }],
    pose: ['PoseLandmarker', { numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5 }],
  },
  // when nobody is found that way: more people, and surer of nobody
  HARDER = { numPoses: 3, minPoseDetectionConfidence: 0.25, minPosePresenceConfidence: 0.25 },
  out = {};
async function make(name) {
  const [kind, o] = READERS[name],
    V = await import(AT + 'vision.js');
  return V[kind].createFromOptions({ wasmLoaderPath: AT + 'engine.js', wasmBinaryPath: AT + 'engine.wasm' }, { baseOptions: { modelAssetPath: AT + name + '.bin', delegate: 'CPU' }, runningMode: 'IMAGE', ...o }); // prettier-ignore
}
const reader = (name) =>
  (out[name] ||= make(name).catch(async (e) => {
    delete out[name];
    // is it the connection, or this device?
    const there = await fetch(AT + 'LICENSE.txt', { cache: 'no-store' }).then((r) => r.ok, () => false); // prettier-ignore
    throw new Unseen(there ? 'room' : 'load', Error(`${name}: ${e?.message || e}`));
  }));
async function away(name) {
  const r = SMALL && (await out[name]);
  if (!r) return;
  delete out[name];
  r.close();
  await breathe();
}
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
async function open(file) {
  // all of a phone's photo at once is up to 200 MB. There the browser may keep it packed
  if (!SMALL)
    try {
      return await createImageBitmap(file);
    } catch {}
  const url = URL.createObjectURL(file);
  try {
    const i = new Image();
    i.src = url;
    await i.decode();
    return i;
  } catch (e) {
    throw new Unseen('file', e);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
/** a part of the picture, x y w h, as a canvas that is at most `most` long */
function cut(pic, [x, y, w, h], most = LONG) {
  const k = Math.min(most / Math.max(w, h), 3),
    c = sheet(w * k, h * k),
    g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(pic, x, y, w, h, 0, 0, c.width, c.height);
  return [c, k];
}
const size = (l, c) => Math.hypot((l[454].x - l[234].x) * c.width, (l[454].y - l[234].y) * c.height);
/** everything there is to see, before anybody says what it means: { seen, small, many } */
export async function look(file, say = () => {}) {
  say('open');
  const pic = await open(file),
    W = pic.width,
    H = pic.height;
  if (!W || !H) throw new Unseen('file');
  say('load');
  const face = await reader('face');
  say('look');
  await breathe();
  let area = [0, 0, W, H],
    [c, k] = cut(pic, area),
    r = face.detect(c),
    all = r.faceLandmarks;
  const many = all.length;
  if (!many) {
    // small in a large picture: piece by piece, and closer still if that finds nobody
    let best = 0;
    for (const part of [0.55, 0.3]) {
      const step = part * 0.72,
        n = Math.ceil((1 - part) / step);
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const q = [((1 - part) * i * W) / n, ((1 - part) * j * H) / n, part * W, part * H],
            [d, z] = cut(pic, q, 900),
            f = face.detect(d);
          for (const l of f.faceLandmarks)
            if (size(l, d) / z > best) (best = size(l, d) / z), (area = q), (c = d), (k = z), (r = f), (all = f.faceLandmarks);
          await breathe();
        }
      if (best) break;
    }
    if (!best) throw new Unseen('face');
  }
  // whoever is nearest
  const nearest = (l) => l.reduce((b, q, i) => (size(q, c) > size(l[b], c) ? i : b), 0);
  let at = nearest(all),
    S = size(all[at], c);
  await breathe();
  let near = null;
  if (S < 190 || area[2] < W) {
    // closer, so that hair is more than a few dots. Whoever stands beside them stays outside, too
    const s = S / k,
      mx = area[0] + (((all[at][234].x + all[at][454].x) / 2) * c.width) / k,
      my = area[1] + (all[at][168].y * c.height) / k,
      x0 = Math.max(0, mx - 2.1 * s),
      y0 = Math.max(0, my - 1.9 * s),
      close = [x0, y0, Math.min(W, mx + 2.1 * s) - x0, Math.min(H, my + 4.6 * s) - y0],
      [d] = cut(pic, close),
      q = face.detect(d);
    const i = q.faceLandmarks.length ? nearest(q.faceLandmarks) : -1;
    // still the same one: about in the middle
    if (i >= 0 && Math.abs(q.faceLandmarks[i][168].x - 0.5) < 0.3) (r = q), (all = q.faceLandmarks), (at = i);
    else {
      // half of the face is covered, and this time it was not found: it is where it was
      const w = c.width / k,
        h = c.height / k;
      all = [...all];
      all[at] = all[at].map((p) => ({ x: (area[0] + p.x * w - x0) / close[2], y: (area[1] + p.y * h - y0) / close[3], z: (p.z * w) / close[2] }));
    }
    (c = d), (S = size(all[at], d)), (near = [s, mx, my, close]);
    await breathe();
  }
  await away('face');
  // without it, it is a little less sure of arms and legs
  const pose = await reader('pose').catch((e) => {
      console.warn(e);
      return { detect: () => ({ landmarks: [] }), setOptions() {} };
    }),
    lm = all[at].map((p) => [p.x, p.y, p.z]),
    // from the nose to the chin and from the top of the forehead to the chin, in widths of the face
    toChin = (a) => [((lm[152][0] - lm[a][0]) * c.width) / S, ((lm[152][1] - lm[a][1]) * c.height) / S],
    chin = toChin(1),
    tall = toChin(10),
    /** the body that belongs to this face, x y s in pic. Nobody found, or somebody else: again with less around them, and again.
     *  areas: how far to the sides and down, in faces. Joints come back as parts of w and h */
    body = async (pic, [x, y, s], [w, h], areas) => {
      for (const [n, [wide, long]] of areas.entries()) {
        if (n < 2) await pose.setOptions(n ? HARDER : READERS.pose[1]);
        const x0 = wide ? Math.max(0, x - wide * s) : 0,
          y0 = wide ? Math.max(0, y - 1.8 * s) : 0,
          // the first time as it is: a smaller copy has its joints a little elsewhere
          [d, z] = wide ? cut(pic, [x0, y0, Math.min(w, x + wide * s) - x0, Math.min(h, y + long * s) - y0], 900) : [pic, 1],
          off = (p) => Math.hypot(x0 + (p[0].x * d.width) / z - x, y0 + (p[0].y * d.height) / z - y),
          [p] = pose.detect(d).landmarks.sort((a, b) => off(a) - off(b));
        await breathe();
        if (!p || off(p) > 0.75 * s) continue;
        // the shoulders are below the chin, seen from this face. Otherwise it is a small body dreamt into a big face
        const [u, v] = ['x', 'y'].map((k, q) => ((q ? y0 : x0) + (((p[11][k] + p[12][k]) / 2) * (q ? d.height : d.width)) / z - (q ? y : x)) / s - chin[q]);
        if ((u * tall[0] + v * tall[1]) / (tall[0] ** 2 + tall[1] ** 2) > -0.25) return p.map((v) => [(x0 + (v.x * d.width) / z) / w, (y0 + (v.y * d.height) / z) / h, v.visibility]);
      }
    },
    own = await body(c, [lm[1][0] * c.width, lm[1][1] * c.height, S], [c.width, c.height], [[0, 0], [0, 0], [2.6, 6], [1.8, 3.6], [4, 9]]); // prettier-ignore
  let low = { c, pose: own };
  if (near && near[3][1] + near[3][3] < H - near[0]) {
    // the picture goes on below: once more, wide enough for legs and shoes
    const [s, mx, my] = near,
      x0 = Math.max(0, mx - 5 * s),
      y0 = Math.max(0, my - 2 * s),
      q = [x0, y0, Math.min(W, mx + 5 * s) - x0, Math.min(H, my + 13 * s) - y0],
      [d] = cut(pic, q),
      k = d.width / q[2],
      p = await body(d, [(mx - x0) * k, (my + 0.12 * s - y0) * k, s * k], [d.width, d.height], [[0, 0], [0, 0], [3, 11], [2, 8]]), // prettier-ignore
      [u, v, uw, vh] = near[3],
      // not found in there: where the closer look expected them. Whether anybody is there, the mask says (below)
      by = p || own?.map(([a, b]) => [((u + a * uw - x0) * k) / d.width, ((v + b * vh - y0) * k) / d.height, 0.65]);
    if (by) low = { c: d, guess: !p, pose: by, w: d.width, h: d.height, n: 4, px: d.getContext('2d').getImageData(0, 0, d.width, d.height).data };
    await breathe();
  }
  await away('pose');
  const parts = await reader('parts'),
    split = (c) => {
      const s = parts.segment(c),
        m = Uint8Array.from(s.categoryMask.getAsUint8Array());
      s.close();
      return m;
    },
    mask = split(c);
  await breathe();
  if (low.px) low.mask = split(low.c);
  if (low.guess)
    for (const q of low.pose)
      if (
        !(q[0] > 0 && q[0] < 1 && q[1] > 0 && q[1] < 1) ||
        !low.mask[Math.floor(q[1] * low.h) * low.w + Math.floor(q[0] * low.w)]
      )
        q[2] = 0;
  await breathe();
  await away('parts');
  let missed = '';
  const worn = await wear(c, lm, mask, low).catch((e) => {
    console.warn(e);
    missed = 'clothes: ' + (e?.message || e);
    return null;
  });
  const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
    seen = {
      w: c.width,
      h: c.height,
      px,
      n: 4,
      mask,
      lm,
      bs: Object.fromEntries((r.faceBlendshapes[at]?.categories || []).map((q) => [q.categoryName, q.score])),
      pose: own,
      low: low.px && low,
      worn,
    };
  const X = ((lm[234][0] + lm[454][0]) / 2) * c.width,
    Y = lm[168][1] * c.height + S * 0.12,
    h = Math.min(S * 1.15, c.width / 2, c.height / 2),
    x = Math.min(c.width - h, Math.max(h, X)),
    y = Math.min(c.height - h, Math.max(h, Y)),
    small = sheet(220, 220);
  small.getContext('2d').drawImage(c, x - h, y - h, 2 * h, 2 * h, 0, 0, 220, 220);
  pic.close?.();
  return { seen, small, many, missed };
}
const IDLE_MS = 90_000;
let idleTimer = null;
function refreshIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    idleTimer = null;
    closeVision().catch(() => {});
  }, IDLE_MS);
  idleTimer.unref?.();
}
/** closes every loaded MediaPipe reader and the ONNX wear session to free WASM memory */
export async function closeVision() {
  clearTimeout(idleTimer);
  idleTimer = null;
  for (const name of Object.keys(out)) {
    const p = out[name];
    delete out[name];
    try {
      const r = await p;
      await r?.close?.();
    } catch {}
  }
  await closeWear();
}
export async function see(file, say) {
  clearTimeout(idleTimer);
  idleTimer = null;
  try {
    const { seen, ...more } = await look(file, say);
    return { ...likeness(seen), ...more };
  } finally {
    refreshIdle();
  }
}
