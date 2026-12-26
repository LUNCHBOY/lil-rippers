// The six secrets of the café quarter and Xóchitl's corner.
//   node tools/look.mjs tools/scenes/mexico-secrets.mjs --out previews/mexico        a sheet of stills: sheet-1.jpg, sheet-2.jpg
//   PLAY=1                                                                          each secret found with real keys. Every line says ok or NOT
import fs from 'node:fs';
import path from 'node:path';
// name, from x y z, to x y z, lens
const VIEWS = [
  ['her corner', 1.6, 1.9, 13.4, -2.3, 0.7, 11.2, 44],
  ['her corner, near', -0.2, 1.5, 12.4, -2.4, 0.75, 11.1, 48],
  ['cart', -0.9, 1.4, 13.9, -2.95, 0.7, 12.4, 46],
  ['garden', -8.6, 9.2, -10.6, -11.2, 7.3, -8.2, 58],
  ['garden from the square', 0.5, 1.6, -4.5, -9.6, 7, -8.6, 46],
  ['step', -10.4, 5.4, -3.2, -13.4, 4.6, -6.4, 56],
  ['yard', 3.6, 3.2, -25.9, -1.4, 0.8, -28.2, 62],
  ['kiln', 0.4, 1.5, -26.5, -2.3, 1.1, -27.9, 50],
  ['wheel', 1.2, 1.6, -26.6, 1.7, 1.1, -29.2, 58],
  ['tiles', -12.3, 1.45, 1.0, -12.3, 1.36, -0.95, 44],
  ['shard', -6.0, 1.7, -23.6, -6.25, 0.7, -24.4, 40],
  ['bread', 7.6, 1.2, 9.0, 8.7, 0.45, 7.3, 44],
  ['start', 1.6, 2.1, 17.6, -1.6, 1.2, 14.2, 56],
  ['gates over the south', 1.5, 6.4, 15.5, -5.6, 3.6, 10.5, 50],
  ['gates of the roofs', -9.6, 6.2, 6.2, -11.8, 4.2, -2.6, 56],
  ['hopscotch', -0.75, 2.25, 13.8, 1.72, 0.25, 11.85, 44],
];
export default async ({ page, shot, log }) => {
  const dir = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'previews/mexico';
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'mexico' });
  });
  await page.run(1.2);
  if (process.env.PLAY) return plays({ page, shot, log });
  const pick = process.env.ONLY ? VIEWS.filter((v) => v[0].includes(process.env.ONLY)) : VIEWS;
  for (let i = 0; i < pick.length; i += 8) {
    const jpg = await page.eval(
      async (V) => {
        const C = document.createElement('canvas'), W = 960, H = 540, g = C.getContext('2d'), src = rip.R.r.domElement; // prettier-ignore
        C.width = W * 2;
        C.height = H * Math.ceil(V.length / 2);
        for (const [n, [name, x, y, z, a, b, c, f]] of V.entries()) {
          // the things of a place go by who is near: the player stands under the picture
          const D = Math.hypot(x - a, z - c) || 1;
          rip.screen.body.put(x + ((x - a) / D) * 1.6, 0, z + ((z - c) / D) * 1.6, 0);
          rip.screen.view.snap();
          for (let k = 0; k < 24; k++) rip.step(1 / 60);
          rip.R.setLens(f, 0);
          rip.cam.position.set(x, y, z);
          rip.cam.lookAt(a, b, c);
          rip.cam.updateMatrixWorld();
          rip.focus.position.set(a, b, c);
          rip.R.render(0.0001, rip.focus);
          g.drawImage(src, 0, 0, src.width, src.height, (n % 2) * W, ((n / 2) | 0) * H, W - 3, H - 3);
          g.font = '20px sans-serif';
          g.fillStyle = '#fff';
          g.fillText(name, (n % 2) * W + 12, ((n / 2) | 0) * H + 26);
          await new Promise((r) => setTimeout(r));
        }
        return C.toDataURL('image/jpeg', 0.88).split(',')[1];
      },
      pick.slice(i, i + 8),
    );
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `sheet-${i / 8 + 1}.jpg`), Buffer.from(jpg, 'base64'));
    log('sheet', i / 8 + 1);
  }
};
async function plays({ page, shot, log }) {
  const ok = (what, yes, more = '') => log(yes ? 'ok ' : 'NOT', what, more),
    has = (id) => page.eval((id) => rip.place.secrets.store.has(id), id),
    at = (x, z, yaw, y = 0) => page.eval((x, z, yaw, y) => (rip.screen.body.put(x, y, z, yaw), (rip.screen.view.yaw = yaw), rip.screen.view.snap()), x, z, yaw, y), // prettier-ignore
    tap = async (k) => (await page.key(k), await page.run(0.1), await page.key(k, false), await page.run(0.05));
  const plan = await page.eval(async () => {
    const { G, KILN, SHARDS } = await import('/js/rip/cities/mexico/plan.js');
    return {
      roof: G.at('verde', 0.35, -2.2, 7),
      bread: G.at('pan', 0.44, 1.05, 0),
      yaw: (G.pan.rot * Math.PI) / 180,
      KILN,
      SHARDS,
    };
  });
  if (process.env.PLAY !== 'hop') {
    await at(plan.roof[0], plan.roof[2], 0.6, 7);
    await page.run(0.6);
    ok('roof', await has('mexico.roof'), await page.eval(() => rip.screen.me.y));
    await shot('play-roof');
    await at(plan.bread[0], plan.bread[2], plan.yaw + Math.PI);
    await page.run(0.4);
    await tap('KeyE');
    await page.run(0.9);
    ok('bread', await has('mexico.bread'));
    await shot('play-bread');
    await at(-0.6, -26.1, -2.5);
    await page.run(0.4);
    await tap('KeyE');
    await page.run(1.4);
    ok('kiln', await has('mexico.kiln'));
    await shot('play-kiln');
    for (const [x, y, z] of plan.SHARDS) await at(x + 0.3, z, 1, y), await page.run(0.7);
    ok('tiles', await has('mexico.tiles'));
    await at(-12.3, 0.9, Math.PI);
    await page.run(0.8);
    await shot('play-tiles');
    // the round: E begins it, then somebody runs who knows the way
    await at(0.9, 15.7, -1.834);
    await page.run(0.4);
    await tap('KeyE');
    await page.run(0.4);
    await page.eval(async () => {
      const { Runner } = await import('/js/rip/cities/kit/line.js'), { ROUND } = await import('/js/rip/cities/mexico/lines.js'), s = rip.screen, r = (window.RUN = new Runner(ROUND)); // prettier-ignore
      s.steer = (dt) => {
        if (r.done) return { b: 0, mx: 0, mz: 0 };
        const o = r.next(s.body.p, dt), d = Math.atan2(Math.sin(o.yaw - s.view.yaw), Math.cos(o.yaw - s.view.yaw)); // prettier-ignore
        s.view.yaw += d * (1 - Math.exp(-dt * 7));
        const e = s.view.yaw - o.yaw;
        return { b: o.b, mx: Math.sin(e), mz: Math.cos(e) };
      };
    });
    await page.run(5.2);
    await shot('play-run-1');
    await page.run(6.6);
    await shot('play-run-2');
    await page.run(2.4);
    await shot('play-run-3');
    await page.eval(() => (rip.screen.steer = null));
    ok('round', await has('mexico.run'), await page.eval(() => rip.place.secrets.store.best('mexico.run')));
    await page.run(8);
    ok('the round lets go', await page.eval(() => !rip.screen.parts.hold));
  }
  // hopscotch, by somebody who looks at it
  await at(1.6, 13.55, Math.PI);
  await page.run(0.4);
  await tap('KeyE');
  await page.run(1.2);
  await shot('play-hop-1');
  const r = await page.eval(async () => {
    const S = rip.screen, k = S.parts.hold, H = rip.place.secrets, out = { n: 0 }; // prettier-ignore
    const key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true }));
    let down = false;
    for (let i = 0; i < 60 * 44; i++) {
      const h = window.HOP;
      if (!h || h.over) break;
      const want = !h.good || Math.abs(h.foot - (h.next === 6 ? 6.196 : h.next)) > 0.045;
      if (want !== down && !h.fly) key('Space', (down = want));
      rip.step(1 / 60);
      out.n = i;
      if (h.fly && h.up > 0.4 && h.right === 4 && !window.STOP) return { ...out, stop: 1 };
      if (i % 20 === 19) await new Promise((r) => setTimeout(r));
    }
    return { ...out, right: window.HOP?.right, miss: window.HOP?.miss, over: window.HOP?.over };
  });
  await shot('play-hop-2');
  log('hop', JSON.stringify(r));
  const q = await page.eval(async () => {
    window.STOP = 1;
    const key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true }));
    key('Space', false);
    let down = false, i = 0; // prettier-ignore
    for (; i < 60 * 44; i++) {
      const h = window.HOP;
      if (!h || h.over) break;
      const want = !h.good || Math.abs(h.foot - (h.next === 6 ? 6.196 : h.next)) > 0.045;
      if (want !== down && !h.fly) key('Space', (down = want));
      rip.step(1 / 60);
      if (i % 20 === 19) await new Promise((r) => setTimeout(r));
    }
    key('Space', false);
    return { secs: i / 60, right: window.HOP?.right, miss: window.HOP?.miss, over: window.HOP?.over };
  });
  await page.run(0.5);
  await shot('play-hop-3');
  ok('hopscotch', await has('mexico.hop'), JSON.stringify(q));
  await page.run(2.5);
  ok('lets go', await page.eval(() => !rip.screen.parts.hold), await page.eval(() => JSON.stringify([rip.screen.me.x, rip.screen.me.y, rip.screen.me.z]))); // prettier-ignore
}
