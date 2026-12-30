// What somebody in a photo wears, as numbers that can be compared with words (cast/garments.js). TinyCLIP by Microsoft, only the half that
// looks at pictures, run by ONNX Runtime Web (both MIT, game/vision). Here on this device, like everything else in see.js.
//   await ready()                    fetches it
//   await wear(canvas, lm, mask, low)     512 numbers each: { cloth, whole } of the clothes alone and of the person down to the hips, and
//                                          { head, legs, feet } of what else is there. low: { c, pose } of the wider picture the legs are in.
//                                          at: { cloth, whole, legs }: the same three once more, by layers that learned about clothes: 256 numbers of the whole
//                                          picture, then of each of 4 x 4 places in it, row by row (see() in cast/garment-ask.js).
//                                          cloth0, whole0: the places as the reader saw them before that
import * as ort from '../../../vision/run.js';
import { see, saw } from '../../cast/garment-ask.js';
const AT = new URL('../../../vision/', import.meta.url).href,
  N = 224,
  MEAN = [0.48145466, 0.4578275, 0.40821073],
  DEV = [0.26862954, 0.26130258, 0.27577711],
  CLOTH = 4;
let on = null;
async function load() {
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = { mjs: AT + 'run-engine.js', wasm: AT + 'run-engine.wasm' };
  const open = async (name) => {
    const r = await fetch(AT + name);
    if (!r.ok) throw Error(name + ' ' + r.status);
    return ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ['wasm'] });
  };
  const look = await open('look.bin');
  return { look, clothes: await open('look-clothes.bin') };
}
export const ready = () =>
  (on ||= load().catch((e) => {
    on = null;
    throw e;
  }));
/** gives the memory of both halves back; ready() fetches them again */
export async function closeWear() {
  const p = on;
  on = null;
  if (!p) return;
  try {
    for (const s of Object.values(await p)) await s?.release?.();
  } catch {}
}
/** a square of the picture. What lies outside of it is grey */
function square(c, x, y, s) {
  const k = document.createElement('canvas'),
    g = k.getContext('2d', { willReadFrequently: true });
  k.width = k.height = N;
  g.fillStyle = '#7d766f';
  g.fillRect(0, 0, N, N);
  g.imageSmoothingQuality = 'high';
  g.drawImage(c, x, y, s, s, 0, 0, N, N);
  return k;
}
/** the last thing it knows of each piece of a picture, before it makes one answer of all of them. look.bin gives it out, too */
const PIECES = '/vision_model/encoder/layers.9/Add_1_output_0';
async function numbers(k, at, name) {
  const px = k.getContext('2d').getImageData(0, 0, N, N).data,
    f = new Float32Array(3 * N * N);
  for (let i = 0; i < N * N; i++) for (let j = 0; j < 3; j++) f[j * N * N + i] = (px[4 * i + j] / 255 - MEAN[j]) / DEV[j];
  const { look, clothes } = await ready(),
    r = await look.run({ pixel_values: new ort.Tensor('float32', f, [1, 3, N, N]) }),
    a = r.image_embeds.data,
    n = Math.hypot(...a),
    // what it knows half way is where the other last layers go on. look.bin gives it out, too
    half = clothes.inputNames[0];
  if (at && r[half]) at[name] = see((await clothes.run({ [half]: r[half] }))[clothes.outputNames[0]].data);
  if (at && r[PIECES] && name !== 'legs') at[name + '0'] = saw(r[PIECES].data);
  return Array.from(a, (v) => v / n);
}
export async function wear(c, lm, mask, low) {
  const w = c.width,
    h = c.height,
    S = Math.hypot((lm[454][0] - lm[234][0]) * w, (lm[454][1] - lm[234][1]) * h),
    X = ((lm[454][0] + lm[234][0]) / 2) * w,
    chin = lm[152][1] * h,
    b = [w, h, 0, 0];
  let n = 0;
  for (let y = Math.max(0, Math.round(chin - S * 0.1)); y < Math.min(h, chin + 3.2 * S); y += 3)
    for (let x = Math.max(0, Math.round(X - 1.8 * S)); x < Math.min(w, X + 1.8 * S); x += 3)
      if (mask[y * w + x] === CLOTH) n++, (b[0] = Math.min(b[0], x)), (b[1] = Math.min(b[1], y)), (b[2] = Math.max(b[2], x)), (b[3] = Math.max(b[3], y));
  const s = Math.max(b[2] - b[0], b[3] - b[1], S),
    top = Math.max(0, chin - 1.7 * S),
    all = Math.max(s, b[3] - top),
    into = (v, s, m) => (s >= m ? (m - s) / 2 : Math.min(m - s, Math.max(0, v))),
    x = (b[0] + b[2]) / 2,
    /** a square round some joints of the body, when they are all in the picture */
    round = (joints, wide, sure = 0.6, low1 = 1) => {
      const p = joints.map((i) => low.pose?.[i]),
        w = low.c.width,
        h = low.c.height;
      if (!p.every((q) => q?.[2] > sure && q[1] < low1 && q[0] > 0 && q[0] < 1)) return null;
      const X = p.map((q) => q[0] * w),
        Y = p.map((q) => q[1] * h),
        [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
        s = Math.max(x1 - x0, y1 - y0) * (1 + wide);
      return square(low.c, into((x0 + x1) / 2 - s / 2, s, w), into((y0 + y1) / 2 - s / 2, s, h), s);
    },
    /** the knees are outside: from the hips to the end of the picture, when that is more than a belt */
    partly = () => {
      const [a, b] = [23, 24].map((i) => low.pose?.[i]),
        w = low.c.width,
        h = low.c.height;
      if (!(a?.[2] > 0.6 && b?.[2] > 0.6)) return null;
      const y = Math.min(a[1], b[1]) * h,
        wide = Math.max(Math.abs(a[0] - b[0]) * w, S * 0.5);
      if (h - y < wide * 0.45) return null;
      const s = Math.max(h - y, wide * 1.7);
      return square(low.c, into(((a[0] + b[0]) / 2) * w - s / 2, s, w), into(y - s * 0.04, s, h), s);
    },
    legs = round([23, 24, 27, 28], 0.2) || round([23, 24, 25, 26], 0.2, 0.35, 1.06) || partly(),
    feet = round([27, 28, 31, 32], 0.6),
    at = {},
    out = { at, head: await numbers(square(c, into(X - 1.15 * S, 2.3 * S, w), into(chin - 2.1 * S, 2.3 * S, h), 2.3 * S)) };
  // sometimes there is hardly anything to see of it
  if ((n * 9) / S / S > 0.25) {
    out.cloth = await numbers(square(c, into(x - s / 2, s, w), into((b[1] + b[3]) / 2 - s / 2, s, h), s), at, 'cloth');
    out.whole = await numbers(square(c, into(x - all / 2, all, w), into(top, all, h), all), at, 'whole');
  }
  if (legs) out.legs = await numbers(legs, at, 'legs');
  if (feet) out.feet = await numbers(feet);
  return out;
}
