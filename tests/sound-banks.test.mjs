// The sounds of the places: every one the code names is in its bank, every bank has its file, nothing lies there unused, and what a Sounds
// does with them before they are loaded, while they play and when a place is left.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { treadAt } from '../game/js/rip/roam/floors.js';
import { BANKS } from '../game/js/rip/fx/banks.js';
import { pool, want, drop, only, has, cut } from '../game/js/rip/fx/bank.js';

const root = new URL('../game/', import.meta.url),
  file = (p) => new URL('audio/at-' + p + '.mp3', root),
  used = new Set(),
  named = new RegExp(`['"\`](${Object.keys(BANKS).join('|')})/([\\w-]+)['"\`]`, 'g');
for (const f of readdirSync(new URL('js/rip', root), { recursive: true })) {
  if (!f.endsWith('.js')) continue;
  for (const [, place, id] of readFileSync(new URL('js/rip/' + f.replaceAll('\\', '/'), root), 'utf8').matchAll(named)) {
    // 'cuando/silimba-' + n: all that begin like this
    const q = id.endsWith('-') ? pool(place + '/' + id.slice(0, -1)) : pool(place + '/' + id);
    assert.ok(q.length, `${f}: no sound ${place}/${id}`);
    for (const n of q) used.add(place + '/' + n);
  }
}
// a step is put together from the name of the ground: roam/floors.js and tread() in the map.js of a place
{
  const text = ['roam/floors.js', ...'cuando malibu leshan timp seattle marseille'.split(' ').map((c) => `cities/${c}/map.js`)]
      .map((f) => readFileSync(new URL('js/rip/' + f, root), 'utf8').match(/TREAD = .*|\btread: .*/)[0])
      .join(' '),
    names = new Set(text.match(/'[a-z-]{4,}'/g).map((s) => s.slice(1, -1)));
  for (const n of names) if (!['sand', 'reed', 'earth', 'snow'].includes(n)) assert.equal(pool('steps/' + n).length, 4, n);
  for (const n of names) for (const q of pool('steps/' + n)) used.add('steps/' + q);
}
// Surface names are selected dynamically, including the solid wood boards inside the house.
{
  const phys = { surf: {}, near: () => ({ s: 'here', d: 0 }) };
  for (const name of ['tile', 'slate', 'carpet', 'wood', 'tin', 'stone']) {
    phys.surf.here = { floor: name, mat: 'stone' };
    const tread = treadAt(phys, null, 0, 0, 0);
    assert.equal(tread, name === 'tile' || name === 'slate' ? 'stone' : name);
    const takes = pool('steps/' + tread);
    assert.equal(takes.length, 4);
    for (const id of takes) used.add('steps/' + id);
  }
  const { furnish, SURF } = await import('../game/js/rip/home/rooms.js');
  const { EDGE } = await import('../game/js/rip/home/plan.js');
  const { Physics } = await import('../game/js/physics.js');
  const { col, more } = furnish();
  const home = { name: 'home', surf: SURF, col, more, dyn: [], edge: EDGE, low: -2 };
  const house = new Physics(home, []);
  // Both the front porch and the entry are slate, unlike the washroom tiles.
  for (const [x, z] of [[-4.2, 11.8], [-0.5, 10.6], [4.5, 16]]) {
    assert.equal(treadAt(house, home, x, 0, z), 'stone');
  }
  phys.surf.here = { mat: 'tiles' };
  assert.equal(treadAt(phys, null, 0, 0, 0), 'stone');
  phys.surf.here = { mat: 'wood' };
  assert.equal(treadAt(phys, { tread: () => null }, 0, 0, 0), 'hollow-wood');
  assert.equal(treadAt(phys, { tread: () => 'shallow-water' }, 0, 0, 0), 'shallow-water');
  assert.equal(pool('steps/snow').length, 4);
  for (const layer of ['push', 'jog', 'plant', 'grip', 'skid', 'tumble']) {
    assert.equal(pool('steps/' + layer).length, 4);
  }
}
for (const [place, bank] of Object.entries(BANKS)) {
  assert.ok(existsSync(file(place)), 'no file for ' + place);
  assert.ok(statSync(file(place)).size < 1.1e6, place + ' is large');
  let end = 0;
  for (const [n, [from, long, lift, loop]] of Object.entries(bank)) {
    assert.ok(from >= end + 0.07 && long > 0.05 && lift >= 1 && lift < 2.5, place + '/' + n);
    assert.ok(!loop || long > 10, place + '/' + n + ' is short for a loop');
    end = from + long;
  }
}
const idle = Object.keys(BANKS).map((p) => [p, Object.keys(BANKS[p]).filter((n) => !used.has(p + '/' + n))]).filter((q) => q[1].length); // prettier-ignore
for (const [p, l] of idle) console.log('not used yet:', p, l.length, l.length < 12 ? l.join(' ') : '');

// loading, and not loading
const A = { decodeAudioData: async (b) => ({ size: b.byteLength }) },
  fetched = [];
globalThis.fetch = async (u) => (fetched.push(String(u)), { ok: !String(u).includes('leshan'), status: 404, arrayBuffer: async () => new ArrayBuffer(8) }); // prettier-ignore
assert.ok(!has('cuando/paddle') && !cut('cuando/paddle'));
want(A, 'cuando');
await want(A, 'cuando');
assert.equal(fetched.length, 1);
let before;
for (let i = 0; i < 40; i++) {
  const { from } = cut('cuando/paddle');
  assert.notEqual(from, before);
  before = from;
}
assert.equal(cut('cuando/silimba-3').from, BANKS.cuando['silimba-3'][0]);
only('cuando');
assert.ok(has('cuando/paddle'));
only('alley');
assert.ok(!has('cuando/paddle'));
const warn = console.warn;
console.warn = () => {};
await want(A, 'leshan');
console.warn = warn;
assert.ok(!has('leshan/river'));
want(A, 'met');
drop('leshan');
