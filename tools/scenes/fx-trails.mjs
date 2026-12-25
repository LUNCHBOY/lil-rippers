// The twelve trails: in the bowl behind a fast top, as still pictures, and the same hit with and without one.
//   IDS=petals,rain node tools/look.mjs tools/scenes/fx-trails.mjs --out previews/fx/trails
// HIT=1: instead a run at the other one and the hit, once with the trail and once without: N pictures each, the same ones
import path from 'node:path';
import { again } from './fx-again.mjs';
export default again(async ({ page, shot, log }, done) => {
  const all = 'sparks,stars,petals,paint,snow,bubbles,ribbon,leaves,mist,fireflies,spray,rain',
    ids = (process.env.IDS || all).split(','),
    hit = !!process.env.HIT;
  await page.play();
  const begin = () =>
    page.eval(async (arena) => {
      const { blank } = await import('/js/rip/words.js'),
        mk = (id, core, a, b, c) => ({ ...blank(), id, core, name: id, paint: { ...blank().paint, a, b, c } });
      await rip.go('battle', { seats: [{ person: 'p01', ripper: mk('One', 'cat', '#f2552c', '#fff1d6', '#3f4bd1') }, { person: 'p13', ripper: mk('Two', 'crab', '#1fae86', '#ffd56b', '#4a2747') }], me: 0, seed: 5, skill: 0, arena }); // prettier-ignore
      const S = (window.S = rip.screen.now),
        b = S.session.battle;
      S.session.bots = {};
      for (let i = 0; i < 1200 && b.phase !== 2; i++) rip.step(1 / 60);
      for (let i = 0; i < 160; i++) rip.step(1 / 60);
      window.put = (i, x, z, vx, vz) => Object.assign(b.rippers[i], { x, z, y: b.land.y(x, z), vx, vz, vy: 0, stun: 0, spin: 0.9, whole: 1, heat: 0, alive: 1, ground: 1, guardT: 0, open: 0 }); // prettier-ignore
      /** both of them on one circle, opposite each other */
      window.round = (n, id) => {
        for (const s of S.fx.seats) s.ripper.paint.trail = id;
        for (let i = 0; i < n; i++) {
          const a = (window.way = (window.way || 0) + 3 / 0.68 / 60);
          for (const k of [0, 1]) {
            const q = a + k * Math.PI;
            put(k, Math.cos(q) * 0.68, Math.sin(q) * 0.68, -Math.sin(q) * 3, Math.cos(q) * 3);
          }
          rip.step(1 / 60);
        }
      };
    }, process.env.ARENA || 'round');
  if (!hit) await begin();
  if (hit) {
    for (const id of ids)
      for (const on of [1, 0]) {
        await begin(); // a battle of its own, so that nothing but the trail is different
        await page.eval((id) => {
          S.fx.clear();
          const b = S.session.battle;
          b.freeze = b.bag.clash = 0; // clash: no hit so soon after the last touch
          for (const s of S.fx.seats) s.ripper.paint.trail = id;
          put(0, -0.85, -0.25, 3.6, 1);
          put(1, 0.5, 0.12, -1.6, -0.3);
          S.fx.seed = 1;
        }, on ? id : 'none'); // prettier-ignore
        for (let i = 0; i < (+process.env.N || 12); i++) {
          await page.run(2 / 60);
          log(on ? 'with' : 'without', i, await page.eval(() => JSON.stringify({ at: S.fx.now.map((q) => [+q.x.toFixed(3), +q.z.toFixed(3)]), pieces: S.fx.trails.marks.n, whole: S.session.battle.rippers.map((r) => +r.whole.toFixed(3)) }))); // prettier-ignore
          await shot(`.${id}-${on ? 'with' : 'without'}-${String(i).padStart(2, '0')}`);
        }
      }
  } else {
    for (const id of ids) {
      if (done.has(id)) continue;
      const n = await page.eval((id) => (S.fx.clear(), round(50, id), { n: S.fx.trails.marks.n, v: S.fx.now[0].v, calls: rip.R.r.info.render.calls, err: rip.err }), id); // prettier-ignore
      log(id, JSON.stringify(n));
      await shot('.' + id);
      done.add(id);
    }
    // the still pictures, large and 64 px
    await page.eval(async (ids) => {
      const { drawTrail } = await import('/js/rip/fx/trails.js'),
        box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#efe2c8;display:flex;flex-wrap:wrap;gap:12px;padding:20px;align-content:flex-start'; // prettier-ignore
      for (const [bg, px] of [['#fff8e8', 150], ['#2a2553', 150], ['#fff8e8', 64], ['#2a2553', 64]]) // prettier-ignore
        for (const id of ids) {
          const c = document.createElement('canvas');
          c.width = c.height = px;
          c.style.cssText = `width:${px * (px > 64 ? 0.62 : 1)}px;background:${bg}`;
          drawTrail(c.getContext('2d'), id, px, { a: '#f2552c', b: '#3f4bd1' });
          box.append(c);
        }
      document.body.append(box);
    }, ids);
    await shot('stills');
  }
  void path;
});
