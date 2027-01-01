// What can be done before somebody waits for it.
//
//   await begin(app)              while the loading picture is still up: walking about, its people, the shop, and the alley as a place, unseen.
//                                 The Lil Ripper that turns, too. Afterwards, while the title is looked at, the paints of the alley, one now and then
//   await warm(app, [roots])      under the wipe: every paint in there is ready when this is over. The graphics card works at all of them at once,
//                                 where the first picture would have made them one after the other
//   keep(R)                       a shader stays when the last thing that used it goes. Bodies come and go with every door, and each time
//                                 their shaders were thrown away and made again. Not those of effects (ShaderMaterial): they get a new number each time
//                                 they are made, so an old one is never found again, and seventeen more would be held after every battle
// Hide the roots meanwhile, or the next picture asks for all of them after all.
import { Turning } from './mine.js';
import { save } from '../ui/deps.js';
import { DESTINATIONS } from '../screens.js';
const LONGEST = 9000,
  CITY_KEY = new RegExp(`\\b(?:${DESTINATIONS.join('|')})\\b`);
/** the shaders of one thing alone, not of what hangs below it. It only asks for them: nobody waits here */
const ask = (R, o) => {
  const one = { traverse: (f) => f(o), traverseVisible() {} },
    was = R.r.getRenderTarget();
  R.r.setRenderTarget(R.rt);
  try {
    R.r.compile(one, R.cam, R.scene);
  } finally {
    R.r.setRenderTarget(was);
  }
};
/** one thing for each paint and each way of using it */
function paints(root) {
  const l = new Map();
  root.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return;
    for (const m of [o.material].flat())
      l.set(`${m.uuid} ${!!o.isSkinnedMesh} ${!!o.isInstancedMesh} ${!!o.instanceColor} ${!!o.morphTargetInfluences} ${o.receiveShadow}`, o); // prettier-ignore
  });
  return [...l.values()];
}
const held = new WeakSet();
let keeping = 0;
export function keep(R, app) {
  const hold = () => {
    if (document.hidden) return;
    if (DESTINATIONS.includes((app || globalThis.rip)?.place?.name)) return;
    for (const p of R.r.info.programs)
      if (!held.has(p) && !/Shader/.test(p.type) && !CITY_KEY.test(p.cacheKey || '')) held.add(p), p.usedTimes++;
  };
  hold();
  keeping ||= setInterval(hold, 400);
}
/** a house makes a room when somebody first looks into it: in the middle of a step. So all of them before */
export const rooms = (place) => {
  while (place?.house?.more?.());
};
export async function warm({ R }, roots, longest = LONGEST) {
  const all = { traverse: (f) => roots.forEach((q) => q?.traverse(f)), traverseVisible() {} },
    was = R.r.getRenderTarget();
  R.r.setRenderTarget(R.rt);
  const made = R.r.compileAsync(all, R.cam, R.scene).catch((e) => console.warn('paints:', e.message));
  R.r.setRenderTarget(was);
  await Promise.race([made, new Promise((ok) => setTimeout(ok, longest))]);
}
/** a phone gets 30 or 60 pictures a second, whatever its screen can show (paint/ease.js) */
function steady(app) {
  const { pace } = app.R,
    step = app.step;
  if (!pace) return;
  app.step = (dt) => {
    const t = app.hold ? dt : pace.due(dt);
    if (t) step(t);
  };
}
/** step Turning frames incrementally across RAFs instead of blocking startup */
export function turnAhead(turning) {
  if (!turning || turning.done) return;
  if (typeof requestAnimationFrame !== 'function') {
    for (let guard = 0; guard < 64 && !turning.done && turning.more(); guard++);
    return;
  }
  const step = () => {
    if (turning.done) return;
    if (!globalThis.document?.hidden) {
      for (let k = 0; k < 2 && turning.more(); k++);
    }
    if (!turning.done) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
let begun = null;
export const begin = (app) =>
  (begun ||= (async () => {
    keep(app.R, app);
    steady(app);
    // Load the battle code with this tab's parts and save modules, before a
    // later deploy can change what the first battle imports. Never delay Play.
    import('../stage/battle.js').catch((e) => console.warn('battle preload:', e.message));
    try {
      await Promise.all([import('./roam.js'), import('../folk/folk.js'), import('../shop/shop.js')]);
      const place = await app.prepare('alley'),
        mine = save().active?.(),
        turning = mine && Turning.of(app, mine);
      turnAhead(turning);
      rooms(app.place);
      little(app, place);
    } catch (e) {
      console.warn('nothing ahead:', e.message);
    }
  })());
/** one small thing in every third picture, for as long as the title is there */
function little(app, place) {
  const todo = paints(place.group).map((o) => () => ask(app.R, o));
  if (!todo.length) return;
  let n = 0;
  const go = () => {
    if (!todo.length || (app.ready && (app.name !== 'title' || app.place === place))) return;
    if (app.ready && !document.hidden && ++n >= 40 && n % 3 === 0) todo.shift()?.();
    if (todo.length) requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
}
