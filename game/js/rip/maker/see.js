// Looks at a photo, here on this device. The picture never leaves it: no server, nothing is kept, and once it is read only numbers are left.
//
//   const s = await see(file, (word) => {})     word: 'open', 'load', 'look'
//   s.recipe   for cast/made.js       s.small   a canvas of the face, to compare       s.many   how many faces there were
//   s.missed   when the clothes could not be read, why. The face still is
//   throws Unseen: .why 'file' (not a picture we can open), 'face' (nobody in it), 'load' (the reader did not arrive), 'room' (it did, but this
//   device cannot run it). .cause says more
// The reader is MediaPipe by Google (game/vision, its licence is there), fetched only when somebody wants it: about 27 MB on the way here. What they wear is read by wear.js, 11 MB more.
import { likeness } from '../../cast/likeness.js';
import { wear } from './wear.js';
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
    pose: ['PoseLandmarker', { numPoses: 1 }],
  },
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
  if (S < 190) {
    // closer, so that hair is more than a few dots. Whoever stands beside them stays outside, too
    const s = S / k,
      mx = area[0] + (((all[at][234].x + all[at][454].x) / 2) * c.width) / k,
      my = area[1] + (all[at][168].y * c.height) / k,
      x0 = Math.max(0, mx - 2.1 * s),
      y0 = Math.max(0, my - 1.9 * s),
      close = [x0, y0, Math.min(W, mx + 2.1 * s) - x0, Math.min(H, my + 4.6 * s) - y0],
      [d] = cut(pic, close),
      q = face.detect(d);
    if (q.faceLandmarks.length) {
      const i = nearest(q.faceLandmarks);
      // still the same one: about in the middle
      if (Math.abs(q.faceLandmarks[i][168].x - 0.5) < 0.3) (c = d), (r = q), (all = q.faceLandmarks), (at = i), (S = size(all[i], d)), (near = [s, mx, my, close]);
    }
    await breathe();
  }
  await away('face');
  // without it, it is a little less sure of arms and legs
  const pose = await reader('pose').catch((e) => {
      console.warn(e);
      return { detect: () => ({ landmarks: [] }) };
    }),
    body = pose.detect(c),
    lm = all[at].map((p) => [p.x, p.y, p.z]),
    // the body that belongs to this face
    own = body.landmarks.find((p) => Math.hypot((p[0].x - lm[1][0]) * c.width, (p[0].y - lm[1][1]) * c.height) < S);
  await breathe();
  const lay = (p) => p?.map((q) => [q.x, q.y, q.visibility]);
  let low = { c, pose: lay(own) };
  if (near && near[3][1] + near[3][3] < H - near[0]) {
    // the picture goes on below: once more, wide enough for legs and shoes
    const [s, mx, my] = near,
      x0 = Math.max(0, mx - 5 * s),
      y0 = Math.max(0, my - 2 * s),
      q = [x0, y0, Math.min(W, mx + 5 * s) - x0, Math.min(H, my + 13 * s) - y0],
      [d] = cut(pic, q),
      k = d.width / q[2],
      p = pose.detect(d).landmarks.find((p) => Math.hypot(p[0].x * d.width - (mx - x0) * k, p[0].y * d.height - (my - y0) * k) < 1.2 * s * k);
    if (p) low = { c: d, pose: lay(p), w: d.width, h: d.height, n: 4, px: d.getContext('2d').getImageData(0, 0, d.width, d.height).data };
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
      pose: lay(own),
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
export async function see(file, say) {
  const { seen, ...more } = await look(file, say);
  return { ...likeness(seen), ...more };
}
