// Every call that battle.js makes on the people round the bowl, made on real ones. In a match a wrong one stops everything dead: a field that
// has the name of a method hides it, and nobody notices before that event comes. The calls are read out of battle.js, so that a new one cannot
// be left out.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
// three.js comes from the net in a browser. Nothing here draws: every name anybody asks for is there and does nothing
const js = new URL('../game/js/', import.meta.url),
  names = new Set(['Vector3']);
for (const f of fs.readdirSync(js, { recursive: true }))
  if (f.endsWith('.js'))
    for (const [, n] of fs.readFileSync(new URL(f.replaceAll('\\', '/'), js), 'utf8').matchAll(/THREE\.([A-Z]\w*)/g))
      names.add(n);
const hollow = `const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?function*(){}:k==='then'?undefined:k==='prototype'?t.prototype:any(),apply:()=>any(),construct:()=>any(),set:()=>true});
${[...names].map((n) => `export const ${n}=${/^[A-Z][A-Z0-9_]+$/.test(n) || /(Filter|Type|Format|Wrapping|Side|Usage|Blending|ColorSpace|Factor|Equation|Depth)$/.test(n) ? 0 : 'class{constructor(){return any()}}'};`).join('\n')}`;
// Leave the catalogue as it was in an open tab before regional upgrades.
// Import the entire battle screen, including the result card, with that API.
// Only the battle screen is new in that tab. The menus have been open since it started and bring half the game along: here they are only their names.
const catalogue = new URL('rip/parts/catalogue.js', js).href,
  screen = new URL('rip/stage/', js).href,
  menus = new URL('rip/ui/', js).href;
registerHooks({
  load(url, context, next) {
    if (url.startsWith(menus) && url.endsWith('?names')) {
      const text = fs.readFileSync(new URL(url.slice(0, -6)), 'utf8'),
        said = [...text.matchAll(/^export (?:async )?(?:const|let|function\*?|class) (\w+)/gm)].map((m) => m[1]);
      return { format: 'module', source: said.map((n) => `export const ${n} = () => {};`).join('\n'), shortCircuit: true };
    }
    if (url !== catalogue + '?old') return next(url, context);
    const source = fs.readFileSync(new URL(catalogue), 'utf8').replace('export const strengthOf', 'const strengthOf');
    return { format: 'module', source, shortCircuit: true };
  },
  resolve(s, c, next) {
    if (s === 'three') return { url: 'data:text/javascript,' + encodeURIComponent(hollow), shortCircuit: true };
    const to = next(s, c);
    if (!c.parentURL?.startsWith(screen)) return to;
    return to.url === catalogue ? { ...to, url: catalogue + '?old' } : to.url.startsWith(menus) ? { ...to, url: to.url + '?names' } : to;
  },
});
// render.js wants a sheet to paint its dots on
const canvas = () => new Proxy({}, { get: (t, k) => t[k] ?? (() => canvas()), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: canvas, addEventListener() {} };
const { THREE } = await import('../game/js/render.js'),
  { BigRipper, Watcher } = await import('../game/js/rip/stage/people.js'),
  { CAST } = await import('../game/js/cast/index.js');
const code = fs.readFileSync(new URL('rip/stage/battle.js', js), 'utf8'),
  all = (...re) => new Set(re.flatMap((r) => [...code.matchAll(r)].map((m) => m[1]))),
  // how battle.js names the two at the bowl, and the four who watch
  bodies = all(
    /s\.people\[[^\]]+\]\.([\w.]+)\(/g,
    /\b[PQ]\.(?!start\(|leave\()(\w+)\(/g, // P is also the pause panel, which starts and leaves
    /of s\.people\) p\.([\w.]+)\(/g,
    /s\.people\.forEach\(\(p\) => p\.([\w.]+)\(/g,
    /of \[\.\.\.s\.people, \.\.\.s\.crowd\]\) p\.(\w+)\(/g,
    /\bp = s\.people\[[^\]]+\];\s+p\.(\w+)\(/g,
    /\b[wl]\.((?:joy|sorry))\(/g,
  ),
  watchers = all(/\bw\.(\w+)\(/g, /^\s+f\.(\w+)\(/gm, /of \[\.\.\.s\.people, \.\.\.s\.crowd\]\) p\.(\w+)\(/g);
// what each of them is called with. A new call in battle.js has to be written in here
const at = { x: 0.1, y: 0, z: 0.2, vx: 0, vz: 0, k: 1 },
  to = { x: -0.1, y: 0, z: -0.2, vx: 0, vz: 0, k: 1 },
  eye = new THREE.Vector3(),
  frame = [1 / 60, at, to],
  BODY = { ready: [[]], pull: [[0.5], [1]], rip: [[]], hit: [[0.8]], hurt: [[1]], near: [[]], brace: [[0.5]], lock: [[true], [false]], joy: [[], [0.1]], sorry: [[], [0.05]], turn: [[eye, true], [eye, false], [null, true]], update: [frame], hand: [[eye]], 'shade.on': [[true], [false]], dispose: [[]] }, // prettier-ignore
  WATCH = { lock: [[true], [false]], wild: [[true], [false]], flinch: [[1.3]], grab: [[1.4]], happy: [[1.8]], leap: [[], [3]], last: [[]], gasp: [[0.9]], joy: [[0, 0.1], [1, 0.1]], hug: [[-1, 0.05], [1, 0.05]], put: [[1, 0.4, 0.5]], update: [frame], dispose: [[]] }; // prettier-ignore
for (const [who, found, known] of [['BigRipper', bodies, BODY], ['Watcher', watchers, WATCH]]) // prettier-ignore
  assert.deepEqual(
    [...found].sort(),
    Object.keys(known).sort(),
    `what battle.js calls on a ${who}, and what is tried here`,
  );
let made = 0;
/** every call, each with a few pictures after it. Then all of them again: a field can also be set later */
function through(one, calls, who) {
  const last = 'dispose';
  for (let again = 0; again < 2; again++)
    for (const [name, list] of Object.entries(calls)) {
      if (name === last) continue;
      for (const a of list) {
        const [on, f] = name.includes('.') ? [one[name.split('.')[0]], name.split('.')[1]] : [one, name];
        assert.equal(typeof on[f], 'function', `${who}.${name} is not a function but ${on[f]}`);
        on[f](...a);
        for (let i = 0; i < 4; i++) one.update(...frame);
        made++;
      }
      // out of a cheer or a sulk again, as for a new round
      one.ready();
    }
  one[last]();
}
const skin = new THREE.MeshBasicMaterial();
CAST.forEach((p, i) => {
  const o = { person: p.id, colour: '#f0b23e', eye, light: skin },
    one = new BigRipper({ ...o, seat: i % 2, launcher: new THREE.Group(), cord: skin }),
    row = [0, 1, 2].map((crouch) => new Watcher({ ...o, x: 1, z: 0.4 * crouch, crouch, odd: crouch % 2 }));
  // read from outside as well
  assert.ok(one.tall > 0 && one.step >= 0 && one.root && [0, 1].includes(row[0].likes) && row[0].a.pos);
  row.forEach((w, k) => (w.next = row[(k + 1) % 3]));
  through(one, BODY, 'BigRipper');
  for (const w of row) through(w, WATCH, 'Watcher');
});
console.log(`${CAST.length} people, ${made} calls`);

assert.equal((await import(catalogue + '?old')).strengthOf, undefined);
assert.equal(typeof (await import('../game/js/rip/stage/battle.js')).default, 'function');
