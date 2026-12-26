// Exercise the real wardrobe, including the shared tops used by people outside the Tour.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { assemble } from '../game/js/body/assemble.js';
import { fabricOf } from '../game/js/body/fabrics.js';
import { open, unzip } from '../game/js/body/store.js';
import { RIPLORDS } from '../game/js/rip/words.js';
import { LOOKS } from '../game/js/rip/parts/looks.js';

const store = open(await unzip(fs.readFileSync(new URL('../game/data/body/people.bin', import.meta.url))));
const fabrics = new Set();
for (const [place, { crest }] of Object.entries(RIPLORDS)) {
  const path = place === 'alley' ? 'folk/neighbours' : 'cities/' + place + '/people';
  const { RIPLORD: p } = await import('../game/js/rip/' + path + '.js');
  const { top } = p.look.wear;
  assert(fabricOf(top.fabric), p.name);
  assert(!fabrics.has(top.fabric), top.fabric);
  fabrics.add(top.fabric);
  const gift = LOOKS.sticker.find((item) => item.id === crest);
  assert(
    p.name.split(' ').some((name) => gift.line.includes('From ' + name + '.')),
    gift.line,
  );
  if (place === 'alley') assert(p.look.body.age < 13);
  const plain = structuredClone(p.look);
  delete plain.wear.top.fabric;
  const before = assemble(store, plain).cloth;
  const { cloth } = assemble(store, p.look);
  assert.deepEqual(assemble(store, plain).cloth, before, p.name + ' changed a shared garment');
  assert(cloth.P.every(Number.isFinite), p.name);
  assert(
    cloth.F.every((i) => 3 * i < cloth.P.length),
    p.name,
  );
  assert(
    cloth.UV.every((v) => v >= 0 && v <= 1),
    p.name,
  );
  assert(
    cloth.UV.some((v) => v > 0.1),
    p.name,
  );
  for (let i = 0; i < cloth.K.length; i += 4) {
    const w = cloth.K[i] + cloth.K[i + 1] + cloth.K[i + 2] + cloth.K[i + 3];
    assert(Math.abs(1 - w) < 1e-5, p.name + ' has loose cloth');
  }
  console.log(place, p.name, p.look.body.age, top.fabric);
}
