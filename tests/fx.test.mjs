// The parts of the effects that can be right or wrong without looking: whose colour, how often it may flash, and that nothing is told
// twice, taken back or lost when the news comes over the net.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import fs from 'node:fs';
// three.js comes from the net in a browser. Nothing here draws, so a hollow one will do: every name anybody asks for, doing nothing
const names = new Set(['Vector3']);
for (const f of fs.readdirSync(new URL('../game/js/', import.meta.url), { recursive: true }))
  if (f.endsWith('.js'))
    for (const [, n] of fs
      .readFileSync(new URL('../game/js/' + f.replaceAll('\\', '/'), import.meta.url), 'utf8')
      .matchAll(/THREE\.([A-Z]\w*)/g))
      names.add(n);
const hollow = `const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='prototype'?t.prototype:any(),apply:()=>any(),construct:()=>any(),set:()=>true});
${[...names].map((n) => `export const ${n}=${/^[A-Z][A-Z0-9_]+$/.test(n) || /(Filter|Type|Format|Wrapping|Side|Usage|Blending|ColorSpace|Factor|Equation|Depth)$/.test(n) ? 0 : 'class{constructor(){return any()}}'};`).join('\n')}`;
registerHooks({
  resolve: (s, c, next) =>
    s === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(hollow), shortCircuit: true } : next(s, c),
});
const nothing = () => {};
Object.assign(globalThis, { addEventListener: nothing, innerWidth: 1280, innerHeight: 720, location: new URL('http://localhost/'), localStorage: { getItem: () => null, setItem: nothing }, matchMedia: () => ({ matches: false, addEventListener: nothing }) }); // prettier-ignore
const canvas = () => new Proxy({}, { get: (t, k) => (k === 'getContext' ? () => canvas() : k === 'getImageData' || k === 'createImageData' ? (a, b, w, h) => ({ data: new Uint8ClampedArray((w || a) * (h || b) * 4) }) : (t[k] ?? (() => canvas()))), set: (t, k, v) => ((t[k] = v), true) }); // prettier-ignore
globalThis.document = {
  createElement: canvas,
  addEventListener: nothing,
  querySelector: () => null,
  documentElement: { style: {} },
};
const { BattleFX, keyOf } = await import('../game/js/rip/fx/index.js'),
  { seatColours } = await import('../game/js/rip/fx/colours.js'),
  { Screen } = await import('../game/js/rip/fx/screen.js'),
  { hex } = await import('../game/js/util.js');

// ---- two seats never look the same, whatever they painted
const INKS = [
  '#f2552c',
  '#fff1d6',
  '#3f4bd1',
  '#1fae86',
  '#ffd56b',
  '#4a2747',
  '#e8447a',
  '#1e1b45',
  '#8fe3cf',
  '#888888',
];
const far = (a, b) => Math.hypot(...hex(a).map((v, i) => v - hex(b)[i]));
for (const a of INKS)
  for (const b of INKS)
    for (const c of ['#fff1d6', '#f2552c']) {
      const q = seatColours([{ ripper: { paint: { a, b: c, c } } }, { ripper: { paint: { a: b, b: c, c } } }]);
      assert(far(q[0].main, q[1].main) > 60, `${a} ${b}: ${q[0].main} ${q[1].main}`);
    }
assert.equal(seatColours([], ['#f2552c', '#3f4bd1'])[1].main, '#3f4bd1');

// ---- at most three flashes in any second, however much happens
const s = { times: [-9, -9], may: Screen.prototype.may },
  when = [];
for (let t = 0; t < 20; t += 1 / 60) if (s.may(t)) when.push(t);
for (const t of when) assert(when.filter((q) => q >= t && q < t + 1).length <= 3, 'too many flashes at ' + t);
assert(when.length > 30, 'and still some');

// ---- every event is told once
const make = () => {
  const told = [],
    gone = [],
    drop = (k) => gone.push(k),
    fx = Object.create(BattleFX.prototype);
  Object.assign(fx, { t: 0, seen: new Map(), queue: [], lost: [], tell: (e, k) => told.push(k) });
  for (const k of ['air', 'floor', 'over', 'letters', 'numbers', 'cuts', 'faces', 'moves', 'finish', 'sound'])
    fx[k] = { drop: k === 'air' ? drop : nothing };
  return { fx, told, gone };
};
{
  const { fx, told, gone } = make(),
    hit = (tick) => ({ type: 'hit', seat: 0, tick, key: `0:hit:${tick}` });
  fx.on(hit(10));
  fx.on(hit(10));
  fx.take();
  fx.on(hit(10));
  fx.take();
  assert.deepEqual(told, ['0:hit:10'], 'the same one twice');
  // it was three ticks later in truth: the one on the screen becomes that one
  fx.on({ type: 'undo', key: '0:hit:10' });
  fx.on(hit(13));
  fx.take();
  assert.equal(told.length, 1, 'moved, not told again');
  assert.equal(gone.length, 0);
  // and now it never was. What was drawn for it is found under the key it began with
  fx.on({ type: 'undo', key: '0:hit:13' });
  fx.take();
  assert.deepEqual(gone, ['0:hit:10']);
  // a new one, much later, is new
  fx.on(hit(80));
  fx.take();
  assert.equal(told.length, 2);
  // taken back and told again in one breath
  fx.on({ type: 'undo', key: '0:hit:80' });
  fx.on(hit(80));
  fx.take();
  assert.equal(told.length, 2);
  assert.equal(gone.length, 1);
  // taking back something nobody heard of
  fx.on({ type: 'undo', key: 'what' });
  fx.take();
  assert.equal(gone.length, 1);
}
{
  // two of a kind close together are two
  const { fx, told } = make();
  fx.on({ type: 'dash', seat: 0, tick: 5 });
  fx.on({ type: 'dash', seat: 1, tick: 5 });
  fx.on({ type: 'dash', seat: 0, tick: 9 });
  fx.take();
  assert.equal(told.length, 3);
  assert.equal(keyOf({ type: 'dash', seat: 1, tick: 5 }), '1:dash:5');
}
// ---- faces stay rare: one at a time, well apart, a few in a round, and only for something strong
{
  const { Faces } = await import('../game/js/rip/fx/faces.js'),
    seen = [],
    f = Object.create(Faces.prototype),
    fx = { t: 0, stop: 0, held: 0, stopBy: 0, cuts: { a: null }, moves: { intro: [null, null] }, battle: { phase: 2 }, T: { faces: true }, axes: {}, now: [0, 1].map(() => ({ alive: true, spin: 0.8 })) }; // prettier-ignore
  Object.assign(f, { fx, m: [], list: [], next: null, a: null, duel: null, last: -9, who: -1, n: 0, told: [false, false], over: { update: nothing }, booth: { step: nothing } }); // prettier-ignore
  f.begin = (q) => (seen.push({ ...q, t: fx.t }), (f.last = fx.t), f.n++, (f.who = q.seat));
  for (let round = 0; round < 40; round++) {
    f.round();
    const from = seen.length;
    for (let i = 0; i < 600; i++) {
      fx.t += 1 / 60;
      if (i % 9 === 0) f.hit(i & 1, 0.3 + ((i * 0.137 + round * 0.31) % 0.7), 1, 'h' + i);
      f.update(1 / 60);
    }
    assert(seen.length - from <= 3, 'too many faces in a round');
  }
  for (let i = 1; i < seen.length; i++) assert(seen[i].t - seen[i - 1].t >= 2.49, 'too close together');
  assert(seen.length > 40 && seen.length < 121, 'faces: ' + seen.length);
  assert(new Set(seen.map((q) => q.seat)).size === 2, 'both of them are seen');
}
// ---- every creature has all of it: a drawing, a way through the paper, a word, a voice made of sounds there are, and a shape for each moment
{
  const { IDS } = await import('../game/js/rip/words.js'),
    { SHAPES } = await import('../game/js/rip/fx/shapes.js'),
    { STRIKE, CUT } = await import('../game/js/rip/fx/strike.js'),
    { ENTER } = await import('../game/js/rip/fx/letters.js'),
    { voices } = await import('../game/js/rip/fx/voices.js'),
    { slices, detail } = await import('../game/js/rip/fx/samples.js'),
    { SIGNATURE } = await import('../game/js/rip/sim/moves.js'),
    wild = await import('../game/js/rip/fx/wild.js'),
    known = new Set([...Object.keys(slices), ...Object.keys(detail), 'contact', 'punch', 'smashHit', 'launcher', 'foot', 'pass', 'button']);
  for (const id of IDS.core) {
    if (!SIGNATURE[id]) continue;
    assert(CUT[id] !== undefined && STRIKE[id], id + ' has no way through the paper');
    assert(ENTER[SIGNATURE[id].id], id + ': its word just stands there');
    const heard = [];
    voices({ sample: (n) => heard.push(n) }, id, true);
    assert.equal(heard.length, 3, id + ' has no voice');
    for (const n of heard) assert(known.has(n), `${id}: no sound ${n}`);
    if (wild.FIRST[id]) assert(SHAPES.includes(id), id + ' has no drawing');
  }
  const src = fs.readFileSync(new URL('../game/js/rip/sim/wild.js', import.meta.url), 'utf8');
  for (const [, n] of src.matchAll(/\.(?:act|mark)\('(\w+)'/g)) assert(wild.ACT[n] || n === 'dark' || n === 'light', 'nothing is drawn for ' + n); // prettier-ignore
  for (const n in wild.ACT)
    for (const w of wild.ACT[n].with?.slice(0, 1) || []) assert(SHAPES.includes(w), n + ': ' + w);
}
console.log('effects: colours, flashes and events are right');
