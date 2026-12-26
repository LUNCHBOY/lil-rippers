import assert from 'node:assert/strict';
import { open, tidy, merge } from '../game/js/rip/progress/save.js';
import { rules } from '../game/js/rip/tour/rules.js';
import { NEIGHBOURS, RIPLORD } from '../game/js/rip/folk/neighbours.js';
import { at } from '../game/js/rip/secrets/index.js';

const save = open(null);
save.first('p01', { core: 'cat' });
const tour = rules(save, id => id === 'alley' ? { locals: NEIGHBOURS, riplord: RIPLORD } : null);
const page = () => tour.page('alley');
const entry = id => page().entries.find(e => e.id === id);
for (const p of NEIGHBOURS) {
  tour.meet('alley', p.id);
  if (p.rival) tour.beat('alley', p.id);
}
save.data.finds = Object.fromEntries(at('alley').map(s => [s.id, 1]));
assert.equal(page().left, 5);
assert.equal(tour.help('top'), null);
assert.equal(tour.help('n7'), null);
const original = structuredClone(save.data.tour.cities.alley.beat);
const jobs = ['n1', 'n2', 'n3', 'n4', 'n5'];
for (const id of jobs) {
  assert.ok(tour.help(id).changed);
  assert.equal(tour.help(id).changed, false);
  assert.ok(entry(id).job.started && !entry(id).done);
}
assert.equal(tour.help('n6'), null);
assert.equal(tour.help('fernNorth'), null);
assert.ok(tour.help('n8').lines);
assert.equal(tour.help('n8'), null);
assert.equal(entry('n1').hint, 'Give sweets to Sota');
assert.ok(tour.help('leavesTree').changed);
assert.ok(tour.help('order').changed);
assert.ok(tour.help('fill').changed);
assert.ok(tour.help('fernSouth').changed);
const reload = tidy(JSON.parse(JSON.stringify(save.data)));
assert.deepEqual(reload.tour, save.data.tour);
save.data.tour = reload.tour;
assert.equal(entry('n5').job.tasks[0].key, 'fernNorth');
assert.equal(entry('n4').job.tasks.length, 2);
for (const action of ['n6', 'n7', 'top', 'leavesHall', 'leavesBath', 'fernNorth']) {
  assert.ok(tour.help(action).changed);
  assert.equal(tour.help(action), null);
}
assert.equal(page().left, 5);
for (const id of jobs) {
  assert.equal(page().riplord, 'early');
  assert.ok(entry(id).job.ready);
  assert.ok(tour.help(id).finished);
  assert.equal(tour.help(id), null);
  assert.ok(entry(id).done);
}
assert.deepEqual(save.data.tour.cities.alley.beat, original);
assert.equal(page().riplord, 'ready');
assert.equal(page().left, 0);
assert.deepEqual(tidy(save.data).tour, save.data.tour);
const a = { quests: ['n1', 'sota'] }, b = { quests: ['n1', 'mio'] };
assert.deepEqual(merge({ quests: ['n1'] }, a, b).quests.sort(), ['mio', 'n1', 'sota']);
