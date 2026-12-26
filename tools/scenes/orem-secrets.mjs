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
  if (part.includes('secrets') || part.includes('dig')) {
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
    if (part.includes('secrets')) {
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
    }
    await at(P.dig[0], P.dig[2] - 0.1, 0, 0.1);
    await page.run(0.5);
    await tap('KeyE');
    await page.run(0.6);
    if (!await page.eval(() => rip.screen.parts.hold?.id === 'orem.dig')) {
      await tap('KeyE');
      await page.run(0.6);
    }
    await shot('dig-0');
    // Scrape one spot and run out the clock. Retry from the round, then sweep the actual outline.
    await tap('KeyE');
    await page.run((await page.eval(() => rip.scene.getObjectByName('the dig').userData.now()[0].limit)) + 0.35);
    await shot('dig-lost');
    ok('single scrape loses', await page.eval(() => !!document.querySelector('.round') && !!rip.screen.parts.hold?.bye));
    await tap('KeyE');
    await page.run(0.6);
    await shot('dig-1');
    const r = await page.eval(async () => {
      const now = rip.scene.getObjectByName('the dig').userData.now, down = {};
      const key = (code, on) => {
        if (!!down[code] === on) return;
        down[code] = on;
        dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true }));
      };
      const strokes = [
        { rake: [[-0.49,0.06],[0,0],[0.46,-0.11],[0.46,0.12],[0.1,0]],
          brush: [[0.48,-0.2],[0.16,-0.02],[0.46,0],[0.14,0],[0.44,0.2],[0.12,0],[0.02,-0.04],[-0.5,0.02],[-0.47,0.11],[0.13,0.04]] },
        { rake: [[-0.38,0.15],[-0.1,0.12],[0.12,0.02],[0.43,-0.26]],
          brush: [[0.1,-0.02],[-0.18,0.09],[-0.41,0.12],[-0.4,0.21],[-0.14,0.16],[0.11,0.08],[0.32,-0.12]] },
        { rake: [[-0.45,0.04],[0,-0.09],[0.47,0.04],[0.44,-0.11],[0,-0.19],[-0.36,-0.12]],
          brush: [[-0.4,0.1],[-0.33,-0.14],[-0.16,-0.2],[-0.19,0.04],[0.02,0],[0.09,-0.24],[0.3,-0.2],[0.23,0.04],[0.44,0.1],[0.51,-0.14],[0.44,0.11],[0,0],[-0.43,0.1]] },
      ];
      const [D] = now();
      // Fit the three silhouettes to the dark pixels in the top layer.
      const { Dust } = await import('/js/rip/cities/orem/dust.js');
      let shape, side;
      for (let k = 0; k < 3; k++) for (const t of [-1, 1]) {
        const surface = new Dust(k, t).sand;
        if (D.sand.every((v, i) => (v < 1) === (surface[i] < 1))) shape = k, side = t;
      }
      window.traceTool = async (tool) => {
        let frames = 0;
        key('KeyE', tool === 'rake');
        for (const [u, v] of strokes[shape][tool]) {
          while (!D.won && !D.lost && frames++ < 14 * 60) {
            const [, x, z] = now(), a = u * side - x, b = v - z;
            key('KeyD', a > 0.015); key('KeyA', a < -0.015); key('KeyS', b > 0.015); key('KeyW', b < -0.015);
            if (Math.max(Math.abs(a), Math.abs(b)) <= 0.015) break;
            rip.step(1 / 60);
            if (frames % 24 === 0) await new Promise((r) => setTimeout(r));
          }
        }
        for (const k in down) key(k, false);
        return { shape, side, frames, free: D.free, scratches: D.marks.length };
      };
      return traceTool('rake');
    });
    await shot('dig-raked');
    const q = await page.eval(() => traceTool('brush'));
    await shot('dig-won');
    ok('dig after retry', await has('orem.dig'), JSON.stringify([r, q]));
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
