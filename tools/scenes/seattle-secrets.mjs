// The six secrets of the trail, the otter, the first view and the ways, each done once with real keys (W, Shift, Space, E, D, A).
// Every line says ok or NOT.   ONLY=view,tree,run,stones,ferns,ferry,glass,otter,swing,line,lord   Pictures: s-<what>.jpg
export default async ({ page, shot, wait, log }) => {
  const only = (process.env.ONLY || 'view,tree,run,stones,ferns,ferry,glass,otter,line,lord').split(','),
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
      await page.eval(() => void rip.go('roam', { at: 'seattle' }));
      await till('the trail', `rip.name === 'roam' && !!rip.screen?.me && !!rip.place.secrets`, 30);
      // the coloured page goes away first
      for (let i = 0; i < 200 && (await page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on)); i++)
        await page.run(0.1), await wait(60);
      await page.run(1);
      await wait(500);
    };
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    rip.save.data.tour = { v: 1, at: 'seattle', cities: { seattle: { been: 1, found: 0, done: 0, beat: {} } } };
    // until it is on the map: it is opened for this run only
    (await import('/js/rip/tour/cities.js')).STANDS?.add?.('seattle');
    (await import('/js/rip/secrets/index.js')).READY?.add?.('seattle');
    window.T0 = performance.now();
  }); // prettier-ignore
  await come();
  log('there after', Math.round(await page.eval(() => performance.now() - T0)), 'ms');
  await page.eval(async () => {
    const { Runner } = await import('/js/rip/cities/kit/line.js'),
      P = await import('/js/rip/cities/seattle/plan.js'),
      Y = await import('/js/rip/cities/seattle/lines.js');
    const down = {},
      key = (c, on) => {
        if (!!down[c] === !!on) return;
        down[c] = on;
        dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, bubbles: true }));
      },
      up = () => Object.keys(down).forEach((c) => key(c, false)),
      rest = () => new Promise((r) => setTimeout(r));
    window.M = {
      P, H: P.HIDDEN, Y, key, up,
      game: () => { let g; rip.scene.traverse((o) => o.userData.stone && (g = o.userData.stone)); return g?.(); },
      put(x, y, z, yaw = 0) { rip.screen.body.put(x, y, z, yaw), (rip.screen.view.yaw = yaw), (rip.screen.view.pitch = 0), rip.screen.view.snap(); },
      async run(secs, each) { for (let i = 0; i < secs * 60; i++) { if (each?.(i / 60)) return i / 60; rip.step(1 / 60); if (i % 20 === 19) await rest(); } return secs; },
      async tap(c) { key(c, true), await M.run(0.1), key(c, false), await M.run(0.05); },
      /** along points as cities/kit/line.js reads them */
      async go(from, go, most = 25, stop, slow) {
        const r = new Runner({ from, by: [], go }), s = rip.screen;
        const t = await M.run(most, () => {
          if (r.done || stop?.()) return true;
          const o = r.next(s.body.p, 1 / 60);
          s.view.yaw = o.yaw;
          key('KeyW', true), key('ShiftLeft', !slow), key('Space', !!(o.b & 1)), key('KeyQ', !!(o.b & 2));
        });
        up();
        return (r.done ? 'there after ' : `stopped before ${r.i} after `) + t.toFixed(1) + ' s at ' + [s.me.x, s.me.y, s.me.z].map((v) => v.toFixed(1));
      },
    };
  }); // prettier-ignore
  const E = async (x, y, z, yaw, secs = 0.4) => page.eval(async (x, y, z, yaw, secs) => { M.put(x, y, z, yaw); await M.run(0.6); const n = rip.screen.near; await M.tap('KeyE'); await M.run(secs); return JSON.stringify(n && [n.id, n.words]); }, x, y, z, yaw, secs), // prettier-ignore
    line = (l, most, stop) => page.eval(async (l, most, stop) => { const [x, z, y = 0] = l.from; M.put(x, y, z, Math.atan2(l.go[0][0] - x, l.go[0][1] - z)); await M.run(0.3); return M.go(l.from, l.go, most, stop ? new Function('return ' + stop) : undefined); }, l, most, stop), // prettier-ignore
    of = (n) => page.eval((n) => JSON.parse(JSON.stringify(M.Y.LINES[n])), n);
  const does = {
    // out of the wood between the two trunks: the city, the horn, gulls, and backs in the water
    async view() {
      const l = await of('to the first view');
      log('way', await line(l, 14, 'rip.screen.me.z < 8.6 && rip.screen.me.x < -10'));
      await shot('s-view-0');
      await page.eval(async () => { M.key('KeyW', true); await M.run(0.7); M.up(); await M.run(0.9); }); // prettier-ignore
      await shot('s-view-1');
      await page.run(2.2), await shot('s-view-2');
      await page.run(3.0), await shot('s-view-3');
    },
    async tree() {
      const r = await page.eval(async () => { const [[x, z, y], go] = M.Y.SECRETS['seattle.tree'].way; M.put(x, y, z, Math.PI); await M.run(0.4); return M.go([x, z, y], go, 30, null, true); }); // prettier-ignore
      await page.run(0.4);
      await shot('s-tree');
      ok('tree', await has('seattle.tree'), r);
    },
    async run() {
      log(await E(-3.4, 0, -1.2, -2.2, 0.6));
      const r = await page.eval(async () => { const { me } = rip.screen; return M.go([me.x, me.z, me.y], M.Y.SECRETS['seattle.run'].line.go.slice(0, 7), 12); }); // prettier-ignore
      await shot('s-run');
      const q = await page.eval(async () => { const { me } = rip.screen; return M.go([me.x, me.z, me.y], M.Y.SECRETS['seattle.run'].line.go.slice(7), 30, () => rip.place.secrets.store.has('seattle.run')); }); // prettier-ignore
      await page.run(0.4);
      await shot('s-run-2');
      ok('run', await has('seattle.run'), r + ' · ' + q);
      await page.run(6);
    },
    async stones() {
      log(await E(9.2, -14, -21.6, Math.PI, 1.2));
      await shot('s-stones');
      const play = await page.eval(async () => {
        const first = M.game();
        await M.tap('KeyE');
        for (let i = 0; i < 10; i++) await M.tap('KeyE');
        await M.run(0.45);
        await M.tap('KeyE');
        const g = M.game();
        if (first === g || !g || g.started) throw Error('Stone retry');
        M.key('KeyE', true);
        rip.step(1 / 60);
        if (!g.started) throw Error('Launch did not register this frame');
        M.up();
        const path = g.rings.filter(r => r.value === 2 || !g.rings.some(b => b.d === r.d && b.value === 2));
        let i = 0;
        M.skip = async (n) => {
          await M.run(10, () => {
            if (g.over || i === n) return true;
            const ring = path[i], off = ring.x - g.x, tap = ring.d - g.d < 0.08;
            M.key('KeyA', off < -0.06);
            M.key('KeyD', off > 0.06);
            M.key('KeyE', tap);
            if (tap) i++;
          });
          M.up();
          return g.score;
        };
        return M.skip(2);
      });
      log('First two', play);
      await shot('s-stones-fly');
      log('Score after retry', await page.eval(() => M.skip(8)));
      await shot('s-stones-end');
      ok('stones', await has('seattle.stones'));
      await page.run(2.5);
      ok('stones lets go', await page.eval(() => !rip.screen.parts.hold));
    },
    async ferns() {
      const n = await page.eval(() => M.H['seattle.ferns'].at.length);
      for (let i = 0; i < n; i++) {
        const r = await page.eval(async (i) => { const [x, y, z] = M.H['seattle.ferns'].at[i]; M.put(x + 0.55, y + 0.05, z + 0.3, Math.atan2(-0.55, -0.3)); await M.run(0.5); const q = rip.screen.near; await M.tap('KeyE'); await M.run(0.6); return JSON.stringify([q && q.words, rip.place.secrets.store.bits('seattle.ferns')]); }, i); // prettier-ignore
        log('   ', i, r);
        if (i === 1 || i === 4) await shot('s-ferns-' + i);
      }
      ok('ferns', await has('seattle.ferns'));
    },
    async ferry() {
      const [x, , z] = await page.eval(() => M.H['seattle.ferry'].at);
      log(await E(x - 0.2, 0, z + 0.9, Math.PI, 3.5));
      await shot('s-ferry');
      ok('ferry', await has('seattle.ferry'));
    },
    async glass() {
      const r = await page.eval(async () => { const [[x, z, y], go] = M.Y.SECRETS['seattle.glass'].way; M.put(x, y, z, 0); await M.run(0.4); const r = await M.go([x, z, y], go, 20); await M.run(0.3); await M.tap('KeyE'); await M.run(0.7); return r; }); // prettier-ignore
      await shot('s-glass');
      ok('glass', await has('seattle.glass'), r);
    },
    async otter() {
      const { x, z } = await page.eval(() => M.P.HIDE);
      const r = await E(x, -14, z + 1.7, Math.PI, 0.5);
      await shot('s-otter');
      ok(
        'otter',
        /kelp|hide/i.test(r),
        r + ' save ' + (await page.eval(() => JSON.stringify(rip.save.data.tour.cities.seattle))),
      );
      await page.run(2.5);
      if (!(await page.eval(() => rip.name === 'roam'))) await come();
    },
    async swing() {
      const s = await page.eval(async () => { const { SWING: s } = await import('/js/rip/cities/seattle/things.js'); return [s.x, s.z, M.P.foot(s.x, s.z)]; }); // prettier-ignore
      log(await E(s[0], s[2], s[1] + 1, Math.PI, 0.7));
      await shot('s-swing');
    },
    async lord() {
      await page.eval(async () => {
        const { at } = await import('/js/rip/secrets/index.js'), I = await import('/js/rip/tour/index.js'), d = rip.save.data, c = d.tour.cities.seattle, q = await I.load('seattle'); // prettier-ignore
        at('seattle').forEach((s) => (d.finds[s.id] = 1)), q.locals.forEach((l) => (c.beat[l.id] = 1)), (c.beat[q.hero.id] = 1), (c.found = 1), (c.done = 1766500000000), (d.stats.wins = 9), ((d.settings.learned ||= {}).lesson = 1);
      }); // prettier-ignore
      await come();
      log('state', await page.eval(() => rip.place.riplord?.state));
      await page.eval(() => M.put(-10.6, 2.1, 14.4, -1.05));
      await page.run(5);
      await shot('s-june-bowl');
      await page.eval(() => {
        const s = rip.screen,
          p = s.folk.of('seattle-riplord').s,
          a = p.yaw || 0;
        s.body.put(p.x + Math.sin(a) * 1.2, p.y || 0, p.z + Math.cos(a) * 1.2, a + Math.PI),
          (s.view.yaw = a + Math.PI),
          s.view.snap();
      });
      await page.run(0.5);
      await page.eval(() => M.tap('KeyE'));
      await page.run(0.8);
      await shot('s-june-ready');
      log('hint', await page.eval(() => document.querySelector('.hint')?.textContent));
      await page.eval(() => M.tap('KeyE'));
      if (!(await till('the battle', `rip.name === 'battle' && !!rip.screen?.now`, 25))) return;
      await page.eval(`import('/js/rip/words.js').then((m) => (window.PH = m.PHASE))`);
      await page.run(1.5);
      await shot('s-june-entrance');
      if (!(await till('the fight', `rip.screen.now.session.battle.phase === PH.FIGHT`, 30))) return;
      await page.run(1.5);
      await shot('s-june-fight');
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
      await shot('s-june-crest');
      const T = await page.eval(() => import('/js/rip/tour/index.js').then((m) => JSON.stringify([m.tour(rip).page('seattle').riplord, rip.save.data.tour.cities.seattle.beat['seattle-riplord']]))); // prettier-ignore
      ok('June', T.includes('beaten'), T);
      await come();
      ok('afterwards', (await page.eval(() => rip.place.riplord?.state)) === 'beaten');
    },
    async line() {
      for (const n of ['along the giant', 'down to the water']) {
        const r = await line(await of(n), 14);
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
