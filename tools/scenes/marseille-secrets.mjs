// The six secrets of the old port, the cicada, the ferry and one of the ways, each done once with real keys (W, Shift, Space, Q, E, D, A).
// Every line says ok or NOT.   ONLY=bell,sardine,mast,nets,run,boules,cicada,ferry,line,lord   Pictures: s-<what>.jpg
import { arrive } from './marseille-look.mjs';
export default async ({ page, shot, wait, log }) => {
  const only = (process.env.ONLY || 'bell,sardine,mast,nets,run,boules,cicada,ferry,line,lord').split(','),
    ok = (what, yes, more = '') => log(yes ? 'ok ' : 'NOT', what, more),
    has = (id) => page.eval((id) => rip.place.secrets.store.has(id), id);
  const till = async (what, code, secs = 12) => {
      for (let t = 0; t < secs; t += 0.1) {
        if (await page.eval(code)) return true;
        await page.run(0.1);
        await wait(25);
      }
      log('NOT', what, '· screen', await page.eval('rip.name'), '· buttons', await page.eval(`[...rip.ui.querySelectorAll('button')].map((b) => b.textContent.trim()).join(' | ')`)); // prettier-ignore
      await shot('stuck');
      return false;
    },
    come = async () => {
      await page.eval(() => void rip.go('roam', { at: 'marseille' }));
      await till('the port', `rip.name === 'roam' && !!rip.screen?.me && !!rip.place.secrets`, 30);
      await page.run(1);
      await wait(500);
    };
  await arrive(page, log);
  await page.eval(async () => {
    const { Runner } = await import('/js/rip/cities/kit/line.js'),
      P = await import('/js/rip/cities/marseille/plan.js'),
      H = await import('/js/rip/cities/marseille/hidden.js'),
      Y = await import('/js/rip/cities/marseille/lines.js');
    const down = {},
      key = (c, on) => {
        if (!!down[c] === !!on) return;
        down[c] = on;
        dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, bubbles: true }));
      },
      up = () => Object.keys(down).forEach((c) => key(c, false)),
      rest = () => new Promise((r) => setTimeout(r));
    window.M = {
      P, H, Y, key, up,
      game: () => { let g; rip.scene.traverse((o) => o.name === 'game marseille.boules' && (g = o.userData.game)); return g; },
      put(x, y, z, yaw = 0) { rip.screen.body.put(x, y, z, yaw), (rip.screen.view.yaw = yaw), (rip.screen.view.pitch = 0), rip.screen.view.snap(); },
      async run(secs, each) { for (let i = 0; i < secs * 60; i++) { if (each?.(i / 60)) return i / 60; rip.step(1 / 60); if (i % 20 === 19) await rest(); } return secs; },
      async tap(c) { key(c, true), await M.run(0.1), key(c, false), await M.run(0.05); },
      /** along points as cities/kit/line.js reads them */
      async go(from, go, most = 25, stop) {
        const r = new Runner({ from, by: [], go }), s = rip.screen;
        const t = await M.run(most, () => {
          if (r.done || stop?.()) return true;
          const o = r.next(s.body.p, 1 / 60);
          s.view.yaw = o.yaw;
          key('KeyW', true), key('ShiftLeft', true), key('Space', !!(o.b & 1)), key('KeyQ', !!(o.b & 2));
        });
        up();
        return (r.done ? 'there after ' : `stopped before ${r.i} after `) + t.toFixed(1) + ' s at ' + [s.me.x, s.me.y, s.me.z].map((v) => v.toFixed(1));
      },
    };
  }); // prettier-ignore
  const does = {
    async bell() {
      await page.eval(async () => { const [x, , z] = M.H.BELL.at; M.put(x, 0, z + 0.9, Math.PI); await M.run(0.6); await M.tap('KeyE'); await M.run(0.25); }); // prettier-ignore
      await shot('s-bell');
      ok('bell', await has('marseille.bell'));
    },
    async sardine() {
      await page.eval(async () => { const [x, y, z] = M.H.SARDINE.at; M.put(x + 1.2, M.P.UP, z - 0.3, -Math.PI / 2); await M.run(0.6); await M.tap('KeyE'); await M.run(3.4); }); // prettier-ignore
      await shot('s-sardine');
      ok('sardine', await has('marseille.sardine'));
    },
    async mast() {
      const r = await page.eval(async () => { const { from: [x, y, z], go } = M.Y.SECRETS['marseille.mast'].way; M.put(x, y, z, Math.PI); await M.run(0.4); return M.go([x, z, y], go); }); // prettier-ignore
      await page.run(0.4);
      await shot('s-mast');
      ok('mast', await has('marseille.mast'), r);
    },
    async nets() {
      const r = await page.eval(async () => {
        const out = [];
        const {
          from: [x, y, z],
          go,
        } = M.Y.SECRETS['marseille.nets'].ways[0];
        M.put(x, y, z, Math.PI), out.push(await M.go([x, z, y], go));
        for (const [a, b, c] of M.H.FLOATS.slice(1)) M.put(a + 1.4, b, c, -Math.PI / 2), await M.run(0.2), await M.go([a + 1.4, c, b], [[a, c, b]], 3), out.push(rip.place.secrets.store.bits('marseille.nets')); // prettier-ignore
        return JSON.stringify(out);
      });
      await page.run(0.3);
      await shot('s-nets');
      ok('nets', await has('marseille.nets'), r);
    },
    async run() {
      const r = await page.eval(async () => {
        const [x, y, z, yaw] = M.H.RUN.from, l = M.Y.SECRETS['marseille.run'].line; // prettier-ignore
        M.put(x, y, z + 0.5, yaw), await M.run(0.5), await M.tap('KeyE'), await M.run(0.6);
        return M.go([x, z, y], l.go.slice(0, 5), 9);
      });
      await shot('s-run');
      const q = await page.eval(async () => { const { me } = rip.screen, l = M.Y.SECRETS['marseille.run'].line; return M.go([me.x, me.z, me.y], l.go.slice(5), 14, () => rip.place.secrets.store.has('marseille.run')); }); // prettier-ignore
      await page.run(0.4);
      await shot('s-run-2');
      ok('run', await has('marseille.run'), r + ' · ' + q);
      await page.run(6); // for five seconds E means: again
    },
    async boules() {
      await page.eval(async () => { const [x, , z] = M.H.PLAY.at; M.put(x, M.P.UP, z, Math.PI); await M.run(0.5); await M.tap('KeyE'); await M.run(1.2); }); // prettier-ignore
      await shot('s-boules');
      await page.eval(async () => {
        const old = M.game().field;
        for (let i = 0; i < 4; i++) await M.tap('KeyE');
        await M.run(3, () => old.over);
        await M.run(0.45);
        await M.tap('KeyE');
        const { field: f, sight, balls } = M.game(), { BASE } = await import('/js/rip/cities/marseille/field.js');
        if (f === old || f.mine.length) throw Error('Boules retry');
        M.roll = async i => {
          const b = f.his[i], k = 1 + 1.33 / Math.hypot(b.x, b.z - BASE),
            x = b.x * k, z = BASE + (b.z - BASE) * k;
          await M.run(3, () => {
            const a = x - f.x, d = z - f.z;
            M.key('KeyD', a > 0.017);
            M.key('KeyA', a < -0.017);
            M.key('KeyW', d < -0.017);
            M.key('KeyS', d > 0.017);
            return Math.abs(a) <= 0.017 && Math.abs(d) <= 0.017;
          });
          M.up();
          const n = f.mine.length;
          M.key('KeyE', true);
          rip.step(1 / 60);
          if (f.mine.length !== n + 1 || f.mine[n].z >= BASE ||
              Math.abs(balls.at(-1).position.z - (M.H.PLAY.z - 4.65 + f.mine[n].z)) > 0.00001) throw Error('Late red');
          M.up();
          await M.run(2, () => !f.moving);
          return [f.points(), f.out, sight.visible];
        };
      });
      for (const n of [2, 0, 1]) {
        log('Roll after retry', await page.eval(i => M.roll(i), n));
        if (n === 2) await shot('s-boules-fly');
      }
      await shot('s-boules-end');
      ok('boules', await has('marseille.boules'));
      await page.run(2);
      ok('boules lets go', await page.eval(() => !rip.screen.parts.hold));
    },
    async cicada() {
      const r = await page.eval(async () => { const h = M.P.HIDE; M.put(h.x + 0.7, M.P.UP, h.z + 0.55, Math.atan2(-0.7, -0.55)); await M.run(0.6); const n = rip.screen.near; await M.tap('KeyE'); await M.run(0.5); return JSON.stringify(n && [n.id, n.words]); }); // prettier-ignore
      await shot('s-cicada');
      ok('cicada', /bark|hide/i.test(r), r + ' save ' + (await page.eval(() => JSON.stringify(rip.save.data.tour?.cities?.marseille || rip.save.data.tour || {}).slice(0, 200)))); // prettier-ignore
      await page.run(2.5);
      await page.eval(() => rip.name === 'roam' || rip.go('roam', { at: 'marseille' }));
      await page.run(1);
    },
    async ferry() {
      const r = await page.eval(async () => {
        const F = M.P.FERRY, out = []; // prettier-ignore
        M.put(F.x + 0.5, 0, -9.4, 0);
        const ferry = rip.place.secrets.rides?.get?.('marseille.ferry');
        out.push('waits ' + (await M.run(40, () => Math.abs(ferry.s.z - F.z0) < 0.1)).toFixed(1));
        await M.run(0.3), await M.tap('KeyE'), await M.run(1.0);
        out.push('on ' + ferry.on);
        window.FERRY = ferry;
        await M.run(5.5);
        return out.join(' · ');
      });
      await shot('s-ferry');
      const q = await page.eval(async () => { const F = M.P.FERRY; await M.run(20, () => Math.abs(FERRY.s.z - F.z1) < 0.03); await M.run(0.4); await M.tap('KeyE'); await M.run(0.5); return JSON.stringify([FERRY.on, rip.screen.me.x, rip.screen.me.y, rip.screen.me.z]); }); // prettier-ignore
      await shot('s-ferry-south');
      const [on, , y, z] = JSON.parse(q);
      ok('ferry', /on true/.test(r) && !on && z > 13 && Math.abs(y) < 0.1, r + ' · ' + q);
    },
    // Zohra from her word to the crest. Only how the battle ends is set here
    async lord() {
      await page.eval(async () => {
        const { at } = await import('/js/rip/secrets/index.js'), I = await import('/js/rip/tour/index.js'), d = rip.save.data, c = d.tour.cities.marseille, q = await I.load('marseille'); // prettier-ignore
        at('marseille').forEach((s) => (d.finds[s.id] = 1)), q.locals.forEach((l) => (c.beat[l.id] = 1)), (c.beat[q.hero.id] = 1), (c.found = 1), (c.done = 1766500000000), (d.stats.wins = 9), ((d.settings.learned ||= {}).lesson = 1);
      }); // prettier-ignore
      await come();
      log('state', await page.eval(() => rip.place.riplord?.state));
      await page.eval(() => M.put(16.6, 0, 5.0, -2.0));
      await page.run(5);
      await shot('s-zohra-bowl');
      await page.eval(() => {
        const s = rip.screen,
          p = s.folk.of('marseille-riplord').s,
          a = p.yaw || 0;
        s.body.put(p.x + Math.sin(a) * 1.2, p.y || 0, p.z + Math.cos(a) * 1.2, a + Math.PI),
          (s.view.yaw = a + Math.PI),
          s.view.snap();
      });
      await page.run(0.5);
      await page.eval(() => M.tap('KeyE'));
      await page.run(0.8);
      await shot('s-zohra-ready');
      log('hint', await page.eval(() => document.querySelector('.hint')?.textContent));
      await page.eval(() => M.tap('KeyE'));
      if (!(await till('the battle', `rip.name === 'battle' && !!rip.screen?.now`, 25))) return;
      await page.eval(`import('/js/rip/words.js').then((m) => (window.PH = m.PHASE))`);
      await page.run(1.5);
      await shot('s-zohra-entrance');
      if (!(await till('the fight', `rip.screen.now.session.battle.phase === PH.FIGHT`, 30))) return;
      await page.run(1.5);
      await shot('s-zohra-fight');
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
      await shot('s-zohra-crest');
      const T = await page.eval(() => import('/js/rip/tour/index.js').then((m) => JSON.stringify([m.tour(rip).page('marseille').riplord, rip.save.data.tour.cities.marseille.beat['marseille-riplord']]))); // prettier-ignore
      ok('Zohra', T.includes('beaten'), T);
      await come();
      ok('afterwards', (await page.eval(() => rip.place.riplord?.state)) === 'beaten');
    },
    async line() {
      for (const n of ['boat to boat', 'over the bridge']) {
        const r = await page.eval(async (n) => { const l = M.Y.LINES[n], [x, z, y = 0] = l.from; M.put(x, y, z, Math.atan2(l.go[0][0] - x, l.go[0][1] - z)); await M.run(0.3); return M.go(l.from, l.go, 14); }, n); // prettier-ignore
        ok(n, r.startsWith('there'), r);
      }
    },
  };
  for (const k of only)
    try {
      await does[k]();
    } catch (e) {
      log('NOT', k, String(e).slice(0, 300));
    }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
