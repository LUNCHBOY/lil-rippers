import { clamp } from '../../util.js';
import { action, actionFallback } from './action.js';
import { Score } from './music.js';
import { slices, detail } from './samples.js';
import { cut, only } from './bank.js';

let live,
  vol = 1,
  quiet = false,
  blurred = false;
const settings = () => globalThis.rip?.save?.data?.settings;
// Keep only the cut samples, shared across live playback and offline cue checks.
let bankReady;
async function loadSamples(A, name, cuts) {
  const response = await fetch(new URL('../../../audio/' + name + '.mp3', import.meta.url));
  if (!response.ok) throw Error(name + ': ' + response.status);
  const bank = await A.decodeAudioData(await response.arrayBuffer());
  const samples = {};
  for (const [name, [start, duration]] of Object.entries(cuts)) {
    // A cached action bank may predate the last cues. Leave those to the fallbacks below.
    if (cuts === action && start + duration > bank.duration) continue;
    const buf = A.createBuffer(1, Math.round(duration * bank.sampleRate), bank.sampleRate);
    bank.copyFromChannel(buf.getChannelData(0), 0, Math.round(start * bank.sampleRate));
    samples[name] = buf;
  }
  return samples;
}
export function build(A) {
  const out = A.createGain(),
    effects = A.createGain(),
    limiter = A.createDynamicsCompressor();
  limiter.threshold.value = -9;
  limiter.knee.value = 8;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.003;
  effects.connect(out).connect(limiter).connect(A.destination);
  const a = { A, out, effects, limiter, previous: new Map(), samples: {}, music: new Score(A, out) };
  // Load banks in parallel. An older cached build or a failed detail request
  // must still give every input, creature and continuous sound a voice.
  bankReady ||= Promise.all([
    loadSamples(A, 'effects', slices),
    loadSamples(A, 'action', action).catch((error) => console.warn(error)),
    loadSamples(A, 'detail', detail).catch((error) => console.warn(error)),
  ]).then(([base, replacements, extra]) => {
    const fallback = {
      goat: 'whinny', tiger: 'raptor', hawk: 'bird', trumpet: 'whinny',
      shellTap0: 'clack', shellTap1: 'clack2', shellTap2: 'clack3',
      bowl: 'thud', teeth: 'rattle', cap: 'bip2', halo: 'bip', block: 'parry',
      pour: 'water', sink: 'splash', skim1: 'drip', skim2: 'water', skim3: 'drip', skim4: 'water', skim5: 'drip',
      bearing: 'spin', airBed: 'wind', scuffBed: 'rub',
    };
    for (const [name, source] of Object.entries(fallback)) base[name] = extra?.[name] ?? base[source];
    Object.assign(base, replacements);
    for (const [name, backup] of Object.entries(actionFallback)) base[name] ??= base[backup];
    return base;
  });
  a.ready = bankReady.then((samples) => {
    a.samples = samples;
  });
  a.ready.catch((error) => {
    bankReady = null;
    console.warn(error);
  });
  return a;
}
export function mix(a = live) {
  if (!a) return;
  const s = settings();
  const loud = s?.sound ?? 1;
  if (a.loud !== loud) {
    a.loud = loud;
    a.effects.gain.setTargetAtTime(+loud, a.A.currentTime, 0.025);
  }
  if (a === live) {
    only(globalThis.rip?.place?.name);
    if (s?.master !== undefined) vol = clamp(s.master);
    level();
  }
  a.music.mix(globalThis.rip?.place?.name, a.battle, s?.music ?? 1);
}
const level = () => {
  const off = quiet || (blurred && settings()?.muteBlur !== false);
  live?.out.gain.setTargetAtTime(off ? 0 : vol, live.A.currentTime, 0.04);
};
export function open() {
  if (!live) {
    const C = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!C) return null;
    live = build(new C());
    vol = clamp(settings()?.master ?? vol);
    mix();
    level();
  }
  if (live.A.state === 'suspended') live.A.resume().catch(console.warn);
  return live;
}
export const unlockAudio = open;
export const parts = () => (live?.A.state === 'running' ? live : null);
export const volume = (v) => {
  vol = clamp(v);
  level();
};
export const mute = (on) => {
  quiet = !!on;
  level();
};
if (globalThis.addEventListener) {
  for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, open, { passive: true });
  addEventListener('blur', () => {
    blurred = true;
    level();
  });
  addEventListener('focus', () => {
    blurred = false;
    level();
  });
}
globalThis.document?.addEventListener('visibilitychange', () => {
  if (!live) return;
  if (document.hidden) live.A.suspend();
  else {
    live.A.resume();
    level();
  }
});

// Variations are local to the speaker. Keep the same random choices out of the simulation.
const pools = {
  tap: ['shellTap0', 'shellTap1', 'shellTap2'],
  glance: ['glance0', 'glance1', 'glance2'],
  contact: ['clack', 'clack2', 'clack3'],
  punch: ['crack', 'crack2', 'crack3'],
  smashHit: ['smash', 'smash2', 'smash3'],
  launcher: ['zip0', 'zip1', 'zip2', 'zip3'],
  foot: ['sole0', 'sole1', 'sole2', 'sole3', 'sole4', 'sole5'],
  pass: ['swipe', 'swipe2'],
  button: ['bip', 'bip2'],
};
function choose(a, name) {
  const pool = pools[name];
  if (!pool) return name;
  const last = a.previous.get(name);
  const index =
    last === undefined
      ? Math.floor(Math.random() * pool.length)
      : (last + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
  a.previous.set(name, index);
  return pool[index];
}

// Project onto camera right. A soft centre prevents hard swaps when walking across a source.
export function worldPan(at, eye, camera = globalThis.rip?.cam) {
  const right = camera?.matrixWorld?.elements;
  if (!right || !eye || !at) return 0;
  const x = at[0] - eye.x, z = at[2] - eye.z;
  return 0.72 * (x * right[0] + z * right[2]) / Math.hypot(x, z, 2.5);
}

// All layers of a predicted event share one cancellable gain for online rollback.
export class Take {
  constructor(a, vol = 1, pan = 0) {
    this.a = a;
    this.t = a.A.currentTime;
    this.bus = a.A.createGain();
    this.bus.gain.value = vol;
    this.pan = a.A.createStereoPanner();
    this.pan.pan.value = clamp(pan, -1, 1);
    this.bus.connect(this.pan).connect(a.effects);
    this.src = [];
    this.live = 0;
    this.done = false;
  }
  /** skip: so many seconds of it are left out in front */
  sample(name, gain = 1, rate = 1, delay = 0, length = Infinity, skip = 0) {
    const { A, samples } = this.a;
    let q;
    // 'cuando/paddle' lies in the file of its place, see bank.js
    if (name.includes('/')) q = cut(name);
    else if ((q = samples[choose(this.a, name)])) q = { buffer: q, from: 0, long: q.duration, k: 1 };
    if (!q || this.stopped || skip >= q.long || rate <= 0 || length <= 0) return this;
    gain *= q.k;
    const n = A.createBufferSource(),
      g = A.createGain();
    n.buffer = q.buffer;
    n.playbackRate.value = rate;
    const at = this.t + delay,
      end = at + Math.min(length, (q.long - skip) / rate);
    // A slice entered partway through a waveform needs a short attack.
    if (skip) {
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(gain, Math.min(at + 0.003, (at + end) / 2));
    } else g.gain.setValueAtTime(gain, at);
    g.gain.setValueAtTime(gain, Math.max(at, end - Math.min(0.035, (end - at) * 0.28)));
    g.gain.linearRampToValueAtTime(0, end);
    n.connect(g).connect(this.bus);
    this.live++;
    this.done = false;
    n.onended = () => {
      try {
        n.disconnect();
      } catch {}
      try {
        g.disconnect();
      } catch {}
      if (--this.live <= 0) {
        this.done = true;
        this.src.length = 0;
        try {
          this.bus.disconnect();
        } catch {}
        try {
          this.pan.disconnect();
        } catch {}
      }
    };
    n.start(at, q.from + skip);
    n.stop(end);
    this.src.push(n);
    return this;
  }
  /** soft: how gently it goes */
  stop(soft = 0.008) {
    this.stopped = true;
    const t = this.a.A.currentTime;
    this.bus.gain.setTargetAtTime(0, t, soft);
    for (const n of this.src) {
      try {
        n.stop(t + 6 * soft);
      } catch {}
    }
    if (this.live <= 0) {
      this.done = true;
      try {
        this.bus.disconnect();
      } catch {}
      try {
        this.pan.disconnect();
      } catch {}
    }
  }
}
