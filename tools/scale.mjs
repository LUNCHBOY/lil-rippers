// Compare place sizes separately from the backdrop. Area is the level boundary,
// including buildings and water. Floor is a conservative walking estimate in m²
// on a 40 cm grid from spawn and any boat landings. It excludes jumps and ladders.
// Route is the longest shortest path along connected walking links. Seconds
// use straight 6.2 m/s running, without turns, obstacles or loading time.
import { Physics } from '../game/js/physics.js';
import { make, placeOf } from '../game/js/map/core.js';
import { solid } from '../game/js/rip/cities/kit/check.js';
import { inside } from '../game/js/rip/roam/near.js';

async function load(id) {
  if (id === 'home') {
    const { furnish, SPAWN, PATHS } = await import('../game/js/rip/home/rooms.js'),
      { EDGE } = await import('../game/js/rip/home/plan.js'),
      { garden } = await import('../game/js/rip/home/garden.js'),
      { col, more } = furnish(), yard = garden();
    const place = { col: [...col, ...yard.col], more: [...more, ...yard.more], dyn: [], edge: EDGE, spawn: SPAWN };
    return { place, phys: new Physics(place, []), paths: PATHS };
  }
  if (id === 'alley') {
    const { DOC } = await import('../game/js/rip/alley/map.js'),
      { EDGE, SPAWN, PATHS } = await import('../game/js/rip/alley/plan.js'),
      place = Object.assign(placeOf(DOC, DOC.items.map(make)), { edge: EDGE, spawn: SPAWN });
    return { place, phys: new Physics(place, []), paths: PATHS };
  }
  const { CITY } = await import('../game/js/rip/cities/' + id + '/map.js');
  return { ...solid(CITY), paths: CITY.paths, water: CITY.water };
}
function reach({ place, phys, paths, water }) {
  const step = 0.4, q = [], seen = new Set();
  function visit(i, j, h) {
    const x = i * step, z = j * step;
    if (!inside(place.edge, { x, z }) || water?.(x, z)) return;
    const y = phys.ground(x, h + 0.45, z, 0, 'crew'), key = i + ',' + j + ',' + Math.round(y);
    if (!(Math.abs(h - y) < 0.42) || seen.has(key)) return;
    if ([0.7, 1.4].some((a) => phys.near(x, y + a, z, 0, 'crew').d < 0.24)) return;
    seen.add(key);
    q.push([i, j, y]);
  }
  const { x, y = 0, z } = place.spawn;
  for (const [a, b, c] of [[x, y, z], ...(paths.landings || []).map(k => paths.points[k])])
    visit(Math.round(a / step), Math.round(c / step), b);
  for (let n = 0; n < q.length; n++) {
    const [i, j, h] = q[n];
    visit(i + 1, j, h);
    visit(i - 1, j, h);
    visit(i, j + 1, h);
    visit(i, j - 1, h);
  }
  return Math.round(seen.size * step ** 2);
}
function diameter({ points, links }) {
  const d = points.map((_, i) => points.map((_, j) => i === j ? 0 : Infinity));
  for (const [i, j] of links) d[i][j] = d[j][i] = Math.hypot(...points[i].map((v, k) => v - points[j][k]));
  for (const [k, via] of d.entries()) for (const row of d) {
    const step = row[k];
    if (Number.isFinite(step)) for (let i = 0; i < row.length; i++) row[i] = Math.min(row[i], step + via[i]);
  }
  return Math.max(...d.flat().filter(Number.isFinite));
}
const list = process.argv.slice(2);
console.log('Place       Area  Floor  Rise  Route  Run');
for (const id of list.length ? list : 'home alley mexico orem malibu anatolia cuando timp leshan marseille seattle met'.split(' ')) {
  const w = await load(id), e = w.place.edge, ys = w.paths.points.map(p => p[1]),
    area = Math.abs(e.reduce((s, [x, z], i) => {
      const [u, v] = e[(i + 1) % e.length];
      return s + x * v - u * z;
    }, 0)) / 2, route = diameter(w.paths);
  const stats = [Math.round(area), reach(w), (Math.max(...ys) - Math.min(...ys)).toFixed(1), Math.round(route), (route / 6.2).toFixed(1)];
  console.log(id.padEnd(10), stats.map(n => String(n).padStart(5)).join(' '));
}
