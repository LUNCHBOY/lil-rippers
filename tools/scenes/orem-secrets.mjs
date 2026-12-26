// What is hidden in the mall, played with keys and the game's own legs, then Dale Whitlock from his word to the crest. Every line says ok or NOT.
//   PART=secrets,dale   node tools/look.mjs tools/scenes/orem-secrets.mjs --out previews/orem
import { seed } from './ui-box.mjs';
export default async ({ page, shot, wait, log }) => {
  const part = (process.env.PART || 'secrets,dale').split(','),
    ok = (what, yes, more = '') => log(yes ? 'ok ' : 'NOT', what, more),
    has = (id) => page.eval((id) => rip.place.secrets.store.has(id), id),
    at = (x, z, yaw, y = 0) => page.eval((x, z, yaw, y) => (rip.screen.body.put(x, y, z, yaw), (rip.screen.view.yaw = yaw), rip.screen.view.snap()), x, z, yaw, y), // prettier-ignore
    tap = async (k) => (await page.key(k), await page.run(0.08), await page.key(k, false)),
    till = async (what, code, secs = 12) => {
      for (let t = 0; t < secs; t += 0.1) {
        if (await page.eval(code)) return true;
        await page.run(0.1);
        await wait(25);
      }
      log('NOT', what, '· screen', await page.eval('rip.name'), '· buttons', await page.eval(`[...rip.ui.querySelectorAll('button')].map((b) => b.textContent.trim()).join(' | ')`)); // prettier-ignore
      await shot('stuck');
      return false;
    };
  await page.play('title');
  await page.eval(`(async () => { await ${seed(3)}; const d = rip.save.data; d.stats.wins = 9; (d.settings.learned ||= {}).lesson = 1; d.finds = {}; d.bits = {};
    d.tour = { v: 1, at: 'orem', cities: { mexico: { been: 1, found: 0, done: 1766500000000, beat: {} }, orem: { been: 1, found: 0, done: 0, beat: {} } } }; })()`);
  const come = async () => {
    await page.eval(() => void rip.go('roam', { at: 'orem' }));
    await till('the mall', `rip.name === 'roam' && !!rip.screen?.me && !!rip.place.secrets`, 30);
    await page.run(1);
    await wait(500);
  };
  await come();
  if (part.includes('secrets')) {
    const P = await page.eval(async () => {
      const p = await import('/js/rip/cities/orem/places.js'), { G, BENCHES } = await import('/js/rip/cities/orem/plan.js'); // prettier-ignore
      return {
        MITTEN: p.MITTEN,
        RUN: p.RUN,
        benches: p.SCARVES.map((i) => BENCHES[i]),
        cart: G.closed.at,
        dig: G.at('bones', -1.95, -0.95),
      };
    });
    // ---- the mitten
    await page.run(2);
    await at(P.MITTEN[0] - 0.05, P.MITTEN[2] + 1.0, Math.PI);
    await page.run(0.5);
    await shot('mitten-0');
    await tap('KeyE');
    await page.run(0.7);
    ok('mitten', await has('orem.mitten'));
    await shot('mitten-1');
    await page.run(2);
    // ---- the pretzel
    await at(P.cart[0] + 0.2, 1.5, Math.PI);
    await page.run(0.5);
    await tap('KeyE');
    await page.run(1);
    ok('pretzel', await has('orem.pretzel'));
    // ---- five scarves
    for (const b of P.benches) {
      await at(b.x + Math.sin(b.yaw) * 0.75, b.z + Math.cos(b.yaw) * 0.75, b.yaw + Math.PI);
      await page.run(0.4);
      await tap('KeyE');
      await page.run(0.6);
    }
    ok('scarves', await has('orem.scarves'));
    await page.run(2);
    // ---- a line of lines.js, as city-line.mjs runs it
    const line = async (name, every, keep) => {
      await page.eval(async (name, keep) => {
        const { Runner } = await import('/js/rip/cities/kit/line.js'), { LINES } = await import('/js/rip/cities/orem/lines.js'),
          l = LINES[name], s = rip.screen, r = (window.run = new Runner(l)), [x, z, y = 0] = l.from, yaw = Math.atan2(l.go[0][0] - x, l.go[0][1] - z); // prettier-ignore
        if (!keep) s.body.put(x, y, z, yaw), (s.view.yaw = yaw), s.view.snap();
        s.steer = (dt) => {
          if (r.done) return { b: 0, mx: 0, mz: 0 };
          const o = r.next(s.body.p, dt), d = Math.atan2(Math.sin(o.yaw - s.view.yaw), Math.cos(o.yaw - s.view.yaw));
          s.view.yaw += d * (1 - Math.exp(-dt * 7));
          const e = s.view.yaw - o.yaw;
          return { b: o.b, mx: Math.sin(e), mz: Math.cos(e) };
        };
      }, name, keep); // prettier-ignore
      for (let i = 0; i < 24 && !(await page.eval(() => run.done)); i++) {
        await page.run(every);
        if (i % 3 === 1) await shot(name.split(' ').pop() + '-' + i);
      }
      await page.run(0.7);
      const s = await page.eval(() => `${run.done ? 'all the way' : 'before point ' + run.i} at ${rip.screen.me.x.toFixed(1)}, ${rip.screen.me.y.toFixed(1)}, ${rip.screen.me.z.toFixed(1)}`); // prettier-ignore
      await page.eval(() => (rip.screen.steer = null));
      return s;
    };
    const up = await line('up to the hat', 0.6);
    ok('hat', await has('orem.beam'), up);
    await shot('hat-there');
    await page.run(1.5);
    // ---- the run
    await at(P.RUN.from[0], P.RUN.from[2], P.RUN.from[3]);
    await page.run(0.4);
    await tap('KeyE');
    await page.run(0.4);
    const way = await line('from one end to the other', 0.6, true);
    ok(
      'run',
      await has('orem.run'),
      way + ', best ' + (await page.eval(() => rip.place.secrets.store.best('orem.run'))),
    );
    await shot('run-there');
    await page.run(7);
    // ---- the dig: once with a rough hand, once by somebody who looks
    for (const care of [0, 1]) {
      await at(P.dig[0], P.dig[2] - 0.1, 0, 0.1);
      await page.run(0.6);
      if (!care) await shot('dig-0');
      await tap('KeyE');
      await page.run(0.9);
      if (!care) await shot('dig-1');
      const r = await page.eval(async (care) => {
        const now = rip.scene.getObjectByName('the dig').userData.now, down = {}, t0 = performance.now(); // prettier-ignore
        const key = (c, d) => { if (!!down[c] !== d) (down[c] = d), dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true })); }; // prettier-ignore
        let i = 0;
        for (; i < 60 * 46; i++) {
          const [D, x, z] = now();
          if (D.won || D.lost) break;
          if (care) {
            let q = null, m = 9;
            for (let k = 0; k < D.bone.length; k++) if (D.bone[k] && D.sand[k] >= 0.3) { const [u, v] = D.mid(k % 32, (k / 32) | 0), l = Math.hypot(u - x, v - z); if (l < m) (m = l), (q = [u, v]); } // prettier-ignore
            if (!q) break;
            key('KeyD', q[0] - x > 0.02), key('KeyA', x - q[0] > 0.02), key('KeyS', q[1] - z > 0.02), key('KeyW', z - q[1] > 0.02);
            key('KeyE', m < 0.055 && D.sore < 0.08 && !D.bare(x, z) && D.pressure < 0.85);
          } else key('KeyE', true), key('KeyD', x < 0), key('KeyA', x > 0.05);
          rip.step(1 / 60);
          if (i === 240 && care) window.HALF = rip.R.r.domElement.toDataURL('image/jpeg', 0.8);
          if (i % 30 === 29) await new Promise((r) => setTimeout(r));
        }
        for (const k in down) key(k, false);
        const [D] = now();
        return { secs: +(i / 60).toFixed(1), won: D.won, lost: D.lost, free: +D.free.toFixed(2), marks: D.marks.length, ms: Math.round(performance.now() - t0) };
      }, care); // prettier-ignore
      await page.run(0.2);
      await shot(care ? 'dig-won' : 'dig-lost');
      await page.run(2.2);
      ok(care ? 'dig' : 'dig, too rough', care ? await has('orem.dig') : r.lost, JSON.stringify(r));
    }
    await shot('after');
    log('all six:', await page.eval(() => Object.keys(rip.save.data.finds).join(' ')));
  }
  if (part.includes('dale')) {
    await page.eval(async () => {
      const { at } = await import('/js/rip/secrets/index.js'), I = await import('/js/rip/tour/index.js'), d = rip.save.data, c = d.tour.cities.orem, q = await I.load('orem'); // prettier-ignore
      at('orem').forEach((s) => (d.finds[s.id] = 1)), q.locals.forEach((l) => (c.beat[l.id] = 1)), (c.beat[q.hero.id] = 1), (c.found = 1), (c.done = 1766500000000);
    }); // prettier-ignore
    await come();
    log('state', await page.eval(() => rip.place.riplord?.state));
    await at(0, 7.4, Math.PI);
    await page.run(5);
    await shot('dale-bowl');
    await page.eval(() => {
      const s = rip.screen,
        p = s.folk.of('orem-riplord').s,
        a = p.yaw || 0;
      s.body.put(p.x + Math.sin(a) * 1.2, p.y || 0, p.z + Math.cos(a) * 1.2, a + Math.PI),
        (s.view.yaw = a + Math.PI),
        s.view.snap();
    });
    await page.run(0.5);
    await tap('KeyE');
    await page.run(0.8);
    await shot('dale-ready');
    log('hint', await page.eval(() => document.querySelector('.hint')?.textContent));
    await tap('KeyE');
    if (!(await till('the battle', `rip.name === 'battle' && !!rip.screen?.now`, 25))) return;
    await page.eval(`import('/js/rip/words.js').then((m) => (window.PH = m.PHASE))`);
    await page.run(1.5);
    await shot('dale-entrance');
    if (!(await till('the fight', `rip.screen.now.session.battle.phase === PH.FIGHT`, 30))) return;
    await page.run(1.5);
    await shot('dale-fight');
    log(
      'against',
      await page.eval(() =>
        JSON.stringify(rip.screen.now.session.battle.rippers.map((r) => r.core || r.build?.core || r.name)),
      ),
    );
    // only how it ends is set here
    await page.eval(() => { const b = rip.screen.now.session.battle; (b.bag.p0 = b.toWin - 1), (b.rippers[1].spin = 0.004), (b.rippers[1].whole = 0.01); }); // prettier-ignore
    if (!(await till('the end', `rip.screen.now.session.battle.phase === PH.END`, 20))) return;
    const done = `[...rip.ui.querySelectorAll('button')].find((b) => /done/i.test(b.textContent) && b.getBoundingClientRect().width)`;
    if (!(await till('the card', `!!${done}`, 25))) return;
    await page.eval(`${done}.click()`);
    if (!(await till('the journal', `rip.name === 'tour'`, 25))) return;
    for (let k = 0; k < 6; k++) await wait(350), await page.run(0.3);
    await shot('dale-crest');
    const T = await page.eval(() => import('/js/rip/tour/index.js').then((m) => JSON.stringify([m.tour(rip).page('orem').riplord, rip.save.data.tour.cities.orem.beat['orem-riplord']]))); // prettier-ignore
    ok('Dale', T.includes('beaten'), T);
    await come();
    ok('afterwards', (await page.eval(() => rip.place.riplord?.state)) === 'beaten');
  }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
