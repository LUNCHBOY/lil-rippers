// The six secrets of the cave hotels, the tortoise and the Riplord, each done once with real keys (W, Shift, Space, Q, E).
// Every line says ok or NOT.   ONLY=ridge,wool,dove,peak,tulip,run,fly,tortoise,lord   Pictures: s-<what>.jpg
import { arrive } from './anatolia-look.mjs';
export default async ({ page, shot, wait, log }) => {
  const only = (process.env.ONLY || 'wool,dove,peak,tulip,run,fly,tortoise,lord').split(','),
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
      await page.eval(() => void rip.go('roam', { at: 'anatolia' }));
      await till('the place', `rip.name === 'roam' && !!rip.screen?.me && !!rip.place.secrets`, 30);
      await page.run(1);
      await wait(500);
    };
  await arrive(page, log);
  await page.eval(async () => {
    const { Runner } = await import('/js/rip/cities/kit/line.js'),
      P = { ...(await import('/js/rip/cities/anatolia/plan.js')), ...(await import('/js/rip/cities/anatolia/hidden.js')), ...(await import('/js/rip/cities/anatolia/flight.js')) },
      Y = await import('/js/rip/cities/anatolia/lines.js');
    const down = {},
      key = (c, on) => {
        if (!!down[c] === !!on) return;
        down[c] = on;
        dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, bubbles: true }));
      },
      up = () => Object.keys(down).forEach((c) => key(c, false)),
      rest = () => new Promise((r) => setTimeout(r));
    window.M = {
      P, Y, key, up,
      game: () => { let g; rip.scene.traverse((o) => o.name === 'game anatolia.fly' && (g = o.userData.game)); return g; },
      put(x, y, z, yaw = 0) { rip.screen.body.put(x, y, z, yaw), (rip.screen.view.yaw = yaw), (rip.screen.view.pitch = 0), rip.screen.view.snap(); },
      async run(secs, each) { for (let i = 0; i < secs * 60; i++) { if (each?.(i / 60)) return i / 60; rip.step(1 / 60); if (i % 20 === 19) await rest(); } return secs; },
      async tap(c) { key(c, true), await M.run(0.1), key(c, false), await M.run(0.05); },
      /** along points as cities/kit/line.js reads them */
      async go(from, go, most = 25, stop) {
        const r = from ? (M.r = new Runner({ from, by: [], go })) : M.r, s = rip.screen; // without a start: on from where it was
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
    async ridge() {
      const p = await page.eval(async (cut) => {
        const { from, go } = cut ? M.Y.SCRAMBLE : M.Y.DYE;
        M.put(from[0], from[2], from[1], Math.PI / 2);
        await M.run(0.4);
        return M.go(from, go, 1.5);
      }, !!process.env.CUT);
      await shot('a-bridge');
      await page.eval(() => M.go(null, null, 2.6));
      await shot('a-dyes');
      const q = await page.eval(() => M.go(null, null, 14));
      await shot('a-ridge');
      ok('ridge', await page.eval(() => M.r.done && (rip.place.secrets.store.bits('anatolia.kilim') & 4)), p + ' · ' + q);
    },
    async wool() {
      const r = await page.eval(async () => {
        const out = [];
        for (const [x, y, z] of M.P.WOOLS) {
          // walks up to it with the key, from a metre and a half away, on whichever side is free
          for (const a of [0, 1.57, 3.14, -1.57]) {
            M.put(x - Math.sin(a) * 1.5, y, z - Math.cos(a) * 1.5, a), await M.run(0.3), M.key('KeyW', true), await M.run(0.5), M.up(), await M.run(0.15);
            const b = rip.place.secrets.store.bits('anatolia.kilim');
            if (b !== (out.at(-1) || 0)) { out.push(b); break; }
          }
          await M.run(0.5);
        }
        return JSON.stringify(out);
      }); // prettier-ignore
      await page.eval(async () => { M.put(-10.0, M.P.Y.c, 11.0, 0); await M.run(0.6); }); // prettier-ignore
      await shot('a-loom');
      ok('wool', await has('anatolia.kilim'), r);
    },
    async dove() {
      await page.eval(async () => { const [x, , z] = M.P.DOVE.at; M.put(x - 1.0, M.P.Y.g, z + 0.5, 1.9); await M.run(0.8); }); // prettier-ignore
      await shot('a-dove');
      await page.eval(async () => { await M.tap('KeyE'); await M.run(1); }); // prettier-ignore
      await shot('a-dove-2');
      ok('dove', await has('anatolia.dove'));
    },
    async peak() {
      const r = await page.eval(async () => { const l = M.Y.SECRETS['anatolia.peak'].way, [x, y, z] = l.from; M.put(x, y, z, 0); await M.run(0.4); return M.go([x, z, y], l.go, 30, () => rip.place.secrets.store.has('anatolia.peak')); }); // prettier-ignore
      await page.run(0.6);
      await shot('a-peak');
      ok('peak', await has('anatolia.peak'), r);
      for (const [n, yaw] of [['e', 1.57], ['s', 0.3], ['w', -1.57]]) await page.eval(async (yaw) => { rip.screen.view.yaw = yaw; await M.run(0.5); }, yaw), await shot('a-peak-' + n); // prettier-ignore
    },
    async tulip() {
      const r = await page.eval(async () => { const l = M.Y.SECRETS['anatolia.tulip'].way, [x, y, z] = l.from; M.put(x, y, z, 0); await M.run(0.4); return M.go([x, z, y], l.go, 30); }); // prettier-ignore
      await page.run(0.5);
      await shot('a-tulip');
      await page.eval(async () => { await M.tap('KeyE'); await M.run(0.5); }); // prettier-ignore
      ok('tulip', await has('anatolia.tulip'), r);
    },
    async run() {
      // CUT=1 takes the direct drop through the turquoise tiles instead of walking down the garden stairs.
      const r = await page.eval(async (cut) => {
        const [x, y, z, yaw] = M.P.RUN.from, l = cut ? M.Y.CUT : M.Y.SECRETS['anatolia.run'].line; // prettier-ignore
        (M.put(x, y, z + 0.4, yaw), await M.run(0.5), await M.tap('KeyE'), await M.run(0.6));
        return M.go([x, z, y], l.go, 1.2);
      }, !!process.env.CUT);
      await shot('a-run');
      for (const gate of [6, 8]) {
        await page.eval((gate) => M.go(null, null, 6, () => rip.screen.parts.hold?.i >= gate), gate);
        await shot('a-run-' + gate);
      }
      const q = await page.eval(() => M.go(null, null, 20, () => rip.place.secrets.store.has('anatolia.run')));
      await page.run(0.4);
      await shot('a-run-2');
      ok('run', await has('anatolia.run'), r + ' · ' + q);
      await page.run(6); // for five seconds E means: again
      ok('run lets go', await page.eval(() => !rip.screen.parts.hold));
    },
    async fly() {
      await page.eval(async () => { const [x, , z] = M.P.BOARD.at; M.put(x, M.P.Y.d, z, 0); await M.run(0.8); }); // prettier-ignore
      await shot('a-fly-0');
        await page.eval(async () => { await M.tap('KeyE'); await M.run(0.6); }); // prettier-ignore
      await shot('a-fly-1');
      // reads the wind as the test does, a tenth of a second late, with the real key
      const part = (secs) => page.eval(async (secs) => {
          const F = M.game()?.flight, G = F?.route; // prettier-ignore
        if (!F) return 'no game';
        await M.run(secs, () => {
          if (F.over) return true;
            const [t, x, y] = G[F.i], d = x - F.x - F.vx * 1.45, want = F.y + F.vy * 0.7 < (t - F.t > 1.7 && Math.abs(d) > 0.72 ? (d > 0 ? 8.9 : 2.1) : y); // prettier-ignore
          if (want === M.on) M.late = 0;
          else if (++M.late > 6) (M.on = want), (M.late = 0), M.key('KeyE', want);
        });
        return JSON.stringify(F.got) + ' x ' + F.x.toFixed(1) + ' y ' + F.y.toFixed(1);
      }, secs); // prettier-ignore
      await page.eval(() => ((M.on = false), (M.late = 0)));
      let r = '';
      for (const [k, s] of [3.6, 5, 8, 9, 20].entries()) ((r = await part(s)), await shot('a-fly-' + (k + 2)));
      await page.eval(async () => { M.up(); await M.run(3); }); // prettier-ignore
      ok('fly', await has('anatolia.fly'), r);
      await shot('a-fly-end');
      ok('fly lets go', await page.eval(() => !rip.screen.parts.hold), await page.eval(() => [rip.screen.me.x, rip.screen.me.y, rip.screen.me.z].map((v) => v.toFixed(1)).join())); // prettier-ignore
    },
    async tortoise() {
      await page.eval(async () => { const h = M.P.HIDE; M.put(h.x - 0.9, M.P.Y.g, h.z + 0.9, 2.4); await M.run(0.8); await M.tap('KeyE'); await M.run(1.5); }); // prettier-ignore
      await shot('a-tortoise');
      ok('tortoise', await page.eval(() => !!rip.save.data.tour.cities.anatolia?.found));
      await page.run(3);
      await page.eval(() => rip.name === 'roam' || rip.go('roam', { at: 'anatolia' }));
      await page.run(1);
    },
    // Nermin Usta from the word to the crest. Only how the battle ends is set here
    async lord() {
      await page.eval(async () => {
        const { at, READY } = await import('/js/rip/secrets/index.js'), I = await import('/js/rip/tour/index.js'), d = rip.save.data, c = d.tour.cities.anatolia, q = await I.load('anatolia'); // prettier-ignore
        READY.add('anatolia'); // as it will be, also before it is
        at('anatolia').forEach((s) => (d.finds[s.id] = 1)), q.locals.forEach((l) => (c.beat[l.id] = 1)), (c.beat[q.hero.id] = 1), (c.found = 1), (c.done = 1766500000000), (d.stats.wins = 9), ((d.settings.learned ||= {}).lesson = 1);
      }); // prettier-ignore
      await come();
      log('state', await page.eval(() => rip.place.riplord?.state));
      await page.eval(() => M.put(4.2, 0, 4.4, -2.4));
      await page.run(5);
      await shot('a-usta-bowl');
      await page.eval(() => {
        const s = rip.screen,
          p = s.folk.of('anatolia-riplord').s,
          a = p.yaw || 0;
        (s.body.put(p.x + Math.sin(a) * 1.2, p.y || 0, p.z + Math.cos(a) * 1.2, a + Math.PI),
          (s.view.yaw = a + Math.PI),
          s.view.snap());
      });
      await page.run(0.5);
      await page.eval(() => M.tap('KeyE'));
      await page.run(0.8);
      await shot('a-usta-ready');
      log('hint', await page.eval(() => document.querySelector('.hint')?.textContent));
      await page.eval(() => M.tap('KeyE'));
      if (!(await till('the battle', `rip.name === 'battle' && !!rip.screen?.now`, 25))) return;
      await page.eval(`import('/js/rip/words.js').then((m) => (window.PH = m.PHASE))`);
      await page.run(1.5);
      await shot('a-usta-entrance');
      if (!(await till('the fight', `rip.screen.now.session.battle.phase === PH.FIGHT`, 30))) return;
      await page.run(1.5);
      await shot('a-usta-fight');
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
      await shot('a-usta-crest');
      const T = await page.eval(() => import('/js/rip/tour/index.js').then((m) => JSON.stringify([m.tour(rip).page('anatolia').riplord, rip.save.data.tour.cities.anatolia.beat['anatolia-riplord']]))); // prettier-ignore
      ok('Nermin Usta', T.includes('beaten'), T);
      await come();
      ok('afterwards', (await page.eval(() => rip.place.riplord?.state)) === 'beaten');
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
