// From the description of a city to a place one can visit.
//
//   export default city(CITY, { signs: SIGNS, life(L) { ... } })        in cities/<id>/city.js: (R, app) => place, as WORLD.md wants it
//
// CITY is plain data without a page (cities/<id>/map.js), so that tests/city-<id>.test.mjs can walk about in it with check.js. The fields are
// listed in docs/notes/cities.md.
import { THREE } from '../../../render.js';
import { buildMap } from '../../../map/build.js';
import { docOf } from './doc.js';
import { dress } from './layer.js';
import { Life } from './life.js';
import { L as LIGHT, lampRoom } from '../../../paint/light.js';
const box = (o) => ({ min: new THREE.Vector3(...o.min), max: new THREE.Vector3(...o.max) });
export const city =
  (C, { signs, life, colours } = {}) =>
  async (R, app) => {
    await document.fonts?.load('20px Risky').catch(() => 0);
    const map = buildMap(docOf(C)),
      { place, visual } = map,
      layer = dress(map.outs, { signs, falls: C.falls }),
      hide = C.hide && { ...C.hide, act: () => {} },
      L = new Life(map, app, { ...C, hide, life, colours });
    visual.name = C.id;
    visual.add(layer.group, L.group);
    visual.matrixAutoUpdate = false;
    visual.updateMatrix();
    visual.updateMatrixWorld(true);
    R.scene.add(visual);
    let last = -1,
      clock = 0,
      own = 0;
    // indoors: light from all sides, so that what turns away from the sun keeps its colour. The sun shines through a roof of `glow`
    const I = C.indoor,
      was = LIGHT.uRoomC.value.clone(),
      mine = () => I && LIGHT.uRoomL.value.x === I.at[0] && LIGHT.uRoomL.value.z === I.at[2],
      lamp = () => I && !mine() && (lampRoom(I), LIGHT.uRoomC.value.set(...I.fill));
    lamp();
    const move = (dt, eye) => (layer.tick(dt), L.update(dt, eye));
    // in a battle, or in a menu over the place, nobody calls update: the wind blows all the same
    layer.cloth.onBeforeRender = (r, s, cam) => {
      lamp();
      const n = performance.now();
      if (n - clock > 60 && r.info.render.frame - last > 2) {
        move(Math.min(0.1, (n - Math.max(clock, own)) / 1000), cam.position);
        own = n;
      }
    };
    const main = { ...C.bowl, y: C.bowl.y || 0, room: box(C.room) };
    return {
      name: C.id,
      folk: C.folk,
      group: visual,
      map,
      sky: C.sky,
      room: box(C.box),
      spots: { main, yard: main, ...C.spots },
      surf: place.surf,
      col: place.col,
      more: place.more,
      dyn: [],
      holds: map.outs.flatMap((o) => o.holds || []),
      edge: C.edge,
      low: C.low, // the lowest ground: whoever falls 6 m below it is brought back
      doors: C.doors,
      seats: C.seats || [],
      stands: C.stands || [],
      paths: C.paths || { points: [], links: [] },
      touch: L.touches,
      spawn: C.spawn,
      stand: C.stand,
      hide,
      heroAt: C.heroAt,
      arena: C.arena,
      inside: C.inside,
      riplordAt: C.riplordAt,
      flow: C.flow, // water that carries you back: roam/sim.js
      tread: C.tread || (() => null), // what a step sounds like there, see roam/floors.js
      wade: C.wade, // how well one gets on at x, z, y: 1 on land
      water: C.water, // nobody gets off a boat there: true at x, z
      secrets: L.secrets,
      update(dt, eye) {
        last = R.r?.info.render.frame ?? 0;
        clock = performance.now();
        move(dt, eye || app?.cam?.position);
      },
      /** main.js calls this when you have travelled on */
      drop() {
        if (mine()) lampRoom(), LIGHT.uRoomC.value.copy(was);
        layer.drop();
        L.drop();
        map.dispose?.();
        const done = new Set();
        visual.traverse((m) => {
          if (!m.isMesh) return;
          m.geometry?.dispose();
          if (m.isInstancedMesh) m.dispose();
          // foliage.js shares module-level singleton materials and dabTex for 'leaves' and 'boughs'
          if (m.name === 'leaves' || m.name === 'boughs') return;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            if (!mat || done.has(mat)) continue;
            done.add(mat);
            if (mat.map?.isCanvasTexture) mat.map.dispose();
            mat.dispose();
          }
          m.customDepthMaterial?.dispose?.();
        });
      },
    };
  };
