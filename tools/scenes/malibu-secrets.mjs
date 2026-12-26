// The six secrets of the beach, the sealion and Marisol, each done once with real keys (W, S, Shift, Space, Q, E).
// Every line says ok or NOT.   ONLY=early,tower,run,wave,button,nothing,east,scales,shell,cave,hide,lord   Pictures: s-<what>.jpg
// Set here, not played: where one stands before each, and in `lord` the journal and how the battle ends.
export default async ({ page, shot, wait, log }) => {
  const only = (process.env.ONLY || 'early,tower,run,wave,button,nothing,scales,shell,cave,hide,lord').split(','),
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
      await page.eval(() => void rip.go('roam', { at: 'malibu' }));
      await till('the beach', `rip.name === 'roam' && !!rip.screen?.me && !!rip.place.secrets`, 30);
      await page.run(1);
      await wait(500);
    };
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    rip.save.data.tour = {
      v: 1,
      at: 'malibu',
      cities: { malibu: { been: 1, found: 0, done: 0, beat: {} } },
    };
  });
  await come();
  await page.eval(async () => {
    const { Runner } = await import('/js/rip/cities/kit/line.js'),
      P = await import('/js/rip/cities/malibu/plan.js'),
      H = await import('/js/rip/cities/malibu/hidden.js'),
      Y = await import('/js/rip/cities/malibu/lines.js');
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
      game: () => rip.scene.getObjectByName('the wave')?.userData.game,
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
    async tower() {
      await page.run(2.5);
      const r = await page.eval(async () => { const { from: [x, y, z], go } = M.Y.SECRETS['malibu.tower'].way; M.put(x, y, z, Math.PI); await M.run(0.4); return M.go([x, z, y], go); }); // prettier-ignore
      await page.run(0.5);
      await shot('s-tower');
      ok('tower', await has('malibu.tower'), r);
    },
    async run() {
      const r = await page.eval(async () => {
        const [x, y, z, yaw] = M.H.RUN.from, l = M.Y.SECRETS['malibu.run'].line; // prettier-ignore
        (M.put(x - 0.4, y, z, yaw), await M.run(0.5), await M.tap('KeyE'), await M.run(0.6));
        return M.go([x, z, y], l.go.slice(0, 2), 9);
      });
      await shot('s-run');
      const q = await page.eval(async () => { const { me } = rip.screen, l = M.Y.SECRETS['malibu.run'].line; return M.go([me.x, me.z, me.y], l.go.slice(2), 14, () => rip.place.secrets.store.has('malibu.run')); }); // prettier-ignore
      await page.run(0.4);
      await shot('s-run-2');
      ok('run', await has('malibu.run'), r + ' · ' + q);
      await page.run(6); // for five seconds E means: again
    },
    /** moves only with W and S, as an eye would: what comes low is passed high up, what comes high low down */
    async wave() {
      await page.eval(async () => { const [x, , z] = M.H.BOARD.at; M.put(x + 0.5, 0, z + 0.6, -2.5); await M.run(0.6); }); // prettier-ignore
      await shot('s-wave-board');
      await page.eval(async () => { await M.tap('KeyE'), await M.run(0.9); }); // prettier-ignore
      await shot('s-wave-0');
      const ride = (secs) => page.eval(async (secs) => {
        const s = M.game();
        await M.run(secs, () => {
          const q = s.list.find((q) => !q.done && s.t > q.t && s.where(q) - s.u < 7), want = !q ? 0.48 : q.high ? 0.23 : 0.74, d = want - s.h - 0.08 * s.vh; // prettier-ignore
          M.key('KeyW', d > 0.05), M.key('KeyS', d < -0.05);
          return rip.place.secrets.store.has('malibu.wave');
        });
        M.up();
        return `${s.t.toFixed(1)} s, past ${s.past}, ${s.u.toFixed(1)} m ahead${s.fell ? ', fell' : ''}`;
      }, secs); // prettier-ignore
      for (const n of [1, 2, 3]) (log('   ', await ride(n === 1 ? 2.6 : 2.5)), await shot('s-wave-' + n));
      const r = await ride(20);
      await page.run(0.3);
      await shot('s-wave-won');
      ok('wave', await has('malibu.wave'), r);
      await page.run(2);
      ok('wave lets go', await page.eval(() => !rip.screen.parts.hold && !rip.screen.me.pose), await page.eval(() => [rip.screen.me.x, rip.screen.me.y, rip.screen.me.z].map((v) => v.toFixed(1)).join())); // prettier-ignore
      await shot('s-wave-after');
    },
    /** only E, held and let go */
    async button() {
      const r = await page.eval(async () => {
        const [x, , z] = M.H.BOARD.at;
        M.put(x + 0.5, 0, z + 0.6, -2.5), await M.run(0.6), await M.tap('KeyE'), await M.run(0.5);
        const s = M.game();
        await M.run(24, () => { const q = s.list.find((q) => !q.done && s.t > q.t && s.where(q) - s.u < 7); M.key('KeyE', s.h + 0.08 * s.vh < (!q ? 0.48 : q.high ? 0.23 : 0.74)); return s.fell || s.t >= 21.9; });
        M.up(), await M.run(3);
        return [s.t.toFixed(1), s.fell, s.past, !!rip.screen.parts.hold];
      }); // prettier-ignore
      ok('wave with one button', !r[1] && !r[3], JSON.stringify(r));
    },
    /** Marisol up on her tower while there is still something to do: a wave of the hand, one line */
    async early() {
      await page.eval(async () => { M.put(-1.0, 0, -13.4, -0.95); await M.run(4); }); // prettier-ignore
      await shot('s-early-far');
      const r = await page.eval(async () => {
        const p = rip.screen.folk.of('malibu-riplord').s;
        M.put(p.x + 0.9, p.y, p.z + 0.35, -1.9), await M.run(0.7), await M.tap('KeyE'), await M.run(0.7);
        return JSON.stringify([rip.place.riplord?.state, p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1)]);
      }); // prettier-ignore
      await shot('s-early-talk');
      await page.run(2.4);
      ok(
        'early',
        /early/.test(r) && (await page.eval('rip.name')) !== 'battle',
        r + ' then ' + (await page.eval('rip.name')),
      );
      await shot('s-early-page');
      await come();
    },
    /** nobody touches a key: one falls in, and it begins again by itself. Then Stop */
    async nothing() {
      const r = await page.eval(async () => {
        const [x, , z] = M.H.BOARD.at;
        (M.put(x + 0.5, 0, z + 0.6, -2.5), await M.run(0.6), await M.tap('KeyE'));
        const s = M.game(), fell = await M.run(22, () => s.fell); // prettier-ignore
        await M.run(0.4);
        window.FELL = [fell, s];
        return fell;
      });
      await shot('s-wave-fell');
      const q = await page.eval(async () => { await M.run(2); const again = !FELL[1].fell; await M.tap('Escape'), await M.run(0.6); return [again, !rip.screen?.me?.pose]; }); // prettier-ignore
      ok('fell in and again', r < 21 && q[0] && q[1], r.toFixed(1) + ' s ' + JSON.stringify(q));
    },
    async east() {
      await page.eval(async () => {
        const [x, z, y] = M.Y.LINES['East Point, over and under'].from;
        M.put(x, y, z, Math.PI / 2);
        await M.run(0.4);
      });
      await shot('east-bridge');
      const ascent = await page.eval(async () => {
        const l = M.Y.LINES['East Point, over and under'];
        return M.go(l.from, l.go.slice(0, 4), 10);
      });
      await page.run(0.21);
      await shot('east-crest');
      const descent = await page.eval(async () => {
        const { me } = rip.screen, l = M.Y.LINES['East Point, over and under'];
        return M.go([me.x, me.z, me.y], l.go.slice(4), 12);
      });
      await page.run(0.3);
      await shot('east-shell');
      await page.eval(async () => { await M.tap('KeyE'); await M.run(0.4); });
      const glass = await page.eval(() => rip.place.secrets.store.bits('malibu.scales'));
      ok('east', ascent.startsWith('there') && descent.startsWith('there') && (glass & 4) && await has('malibu.shell'), [ascent, descent, glass].join(' · '));
    },
    async scales() {
      const r = await page.eval(async () => {
        const out = [];
        for (const [a, b, c] of M.H.GLASS) M.put(a + 1.3, Math.max(b, 0), c + 0.2, -Math.PI / 2), await M.run(0.2), await M.go([a + 1.3, c + 0.2, b], [[a, c, b]], 3), out.push(rip.place.secrets.store.bits('malibu.scales')); // prettier-ignore
        return JSON.stringify(out);
      });
      await page.run(0.3);
      await shot('s-scales');
      ok('scales', await has('malibu.scales'), r);
    },
    async shell() {
      await page.eval(async () => { const [x, , z] = M.H.SHELL.at; M.put(x + 1.2, 0, z + 4.4, Math.PI + 0.3); await M.run(12); }); // prettier-ignore
      await shot('s-shell-gulls');
      await page.eval(async () => { const [x, , z] = M.H.SHELL.at; M.put(x - 0.3, 0, z + 1.0, Math.PI - 0.3); await M.run(0.6); await M.tap('KeyE'); await M.run(2.2); }); // prettier-ignore
      await shot('s-shell');
      ok('shell', await has('malibu.shell'));
    },
    async cave() {
      const r = await page.eval(async () => {
        const [x, , z] = M.H.CAVE.at, t = () => rip.place.touch.find((q) => q.id === 'malibu.cave'); // prettier-ignore
        M.put(x + 1.0, 0, z, -Math.PI / 2);
        const shut = await M.run(16, () => t().r < 0.1);
        await M.tap('KeyE');
        const early = rip.place.secrets.store.has('malibu.cave'), open = await M.run(8, () => t().r > 0.1); // prettier-ignore
        await M.run(0.7);
        return [shut.toFixed(1), early, open.toFixed(1)];
      });
      await shot('s-cave-open');
      await page.eval(async () => { await M.tap('KeyE'), await M.run(0.5); }); // prettier-ignore
      await shot('s-cave');
      ok('cave', !r[1] && (await has('malibu.cave')), 'shut, tried, open: ' + JSON.stringify(r));
    },
    async hide() {
      const r = await page.eval(async () => { const h = M.P.HIDE; M.put(h.x + 1.1, 0.43, h.z + 0.3, -1.85); await M.run(0.6); await M.tap('KeyE'); await M.run(0.6); return JSON.stringify(rip.save.data.tour?.cities?.malibu || {}); }); // prettier-ignore
      await shot('s-hide');
      ok('hide', /"found":1/.test(r), r);
      await page.run(2.5);
      await page.eval(() => rip.name === 'roam' || rip.go('roam', { at: 'malibu' }));
      await page.run(1);
    },
    // Marisol from her word to the crest. Only how the battle ends is set here
    async lord() {
      await page.eval(async () => {
        const { at } = await import('/js/rip/secrets/index.js'), I = await import('/js/rip/tour/index.js'), d = rip.save.data, c = d.tour.cities.malibu, q = await I.load('malibu'); // prettier-ignore
        at('malibu').forEach((s) => (d.finds[s.id] = 1)), q.locals.forEach((l) => (c.beat[l.id] = 1)), (c.beat[q.hero.id] = 1), (c.found = 1), (c.done = 1766500000000), (d.stats.wins = 9), ((d.settings.learned ||= {}).lesson = 1);
      }); // prettier-ignore
      await come();
      log('state', await page.eval(() => rip.place.riplord?.state));
      await page.eval(() => M.put(4.4, 0, 3.4, -2.3));
      await page.run(5);
      await shot('s-marisol-bowl');
      await page.eval(() => {
        const s = rip.screen,
          p = s.folk.of('malibu-riplord').s,
          a = p.yaw || 0;
        (s.body.put(p.x + Math.sin(a) * 1.2, p.y || 0, p.z + Math.cos(a) * 1.2, a + Math.PI),
          (s.view.yaw = a + Math.PI),
          s.view.snap());
      });
      await page.run(0.5);
      await page.eval(() => M.tap('KeyE'));
      await page.run(0.8);
      await shot('s-marisol-ready');
      log('hint', await page.eval(() => document.querySelector('.hint')?.textContent));
      await page.eval(() => M.tap('KeyE'));
      if (!(await till('the battle', `rip.name === 'battle' && !!rip.screen?.now`, 25))) return;
      await page.eval(`import('/js/rip/words.js').then((m) => (window.PH = m.PHASE))`);
      await page.run(1.5);
      await shot('s-marisol-entrance');
      if (!(await till('the fight', `rip.screen.now.session.battle.phase === PH.FIGHT`, 30))) return;
      await page.run(1.5);
      await shot('s-marisol-fight');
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
      for (let k = 0; k < 6; k++) (await wait(350), await page.run(0.3));
      await shot('s-marisol-crest');
      const T = await page.eval(() => import('/js/rip/tour/index.js').then((m) => JSON.stringify([m.tour(rip).page('malibu').riplord, rip.save.data.tour.cities.malibu.beat['malibu-riplord']]))); // prettier-ignore
      ok('Marisol', T.includes('beaten'), T);
      await come();
      ok('afterwards', (await page.eval(() => rip.place.riplord?.state)) === 'beaten');
    },
  };
  await page.run(2.5); // the hands are free once the picture has opened
  for (const k of only)
    try {
      await does[k]();
    } catch (e) {
      log('NOT', k, String(e).slice(0, 300));
    }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
