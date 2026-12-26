// The six secrets of the mountain, the marmot, the ways down and Ruth, each done once with real keys (W, Shift, Space, Q, E, D, A). The player is
// only put down beside each of them. Every line says ok or NOT.   ONLY=summit,slide,camp,meadow,tent,hut,marmot,line,lord   Pictures: s-<what>.jpg
import { arrive } from './timp-look.mjs';
export default async ({ page, shot, wait, log }) => {
  const only = (process.env.ONLY || 'summit,slide,camp,meadow,tent,hut,marmot,line,lord').split(','),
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
      await page.eval(() => void rip.go('roam', { at: 'timp' }));
      await till('the mountain', `rip.name === 'roam' && !!rip.screen?.me && !!rip.place.secrets`, 30);
      await page.run(1);
      await wait(500);
    };
  await arrive(page, log);
  await page.eval(async () => {
    const { Runner } = await import('/js/rip/cities/kit/line.js'),
      P = await import('/js/rip/cities/timp/plan.js'),
      H = await import('/js/rip/cities/timp/hidden.js'),
      Y = await import('/js/rip/cities/timp/lines.js'),
      G = await import('/js/rip/cities/timp/beds.js');
    const down = {},
      key = (c, on) => {
        if (!!down[c] === !!on) return;
        down[c] = on;
        dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, bubbles: true }));
      },
      up = () => Object.keys(down).forEach((c) => key(c, false)),
      rest = () => new Promise((r) => setTimeout(r));
    window.M = {
      P, H, Y, G, key, up,
      game: () => { let g; rip.scene.traverse((o) => o.userData.game && (g = o.userData.game)); return g; },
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
    async summit() {
      const r = await page.eval(async () => { const a = M.P.before('shelter', 0, 2.6), [x, y, z] = M.H.HIDDEN['timp.summit'].at; M.put(a.x, a.y, a.z, Math.atan2(x - a.x, z - a.z)); await M.run(0.5); return M.go([a.x, a.z, a.y], [[x, z, y]], 5); }); // prettier-ignore
      await page.run(0.4);
      await shot('s-summit');
      ok('summit', await has('timp.summit'), r);
    },
    async slide() {
      await page.eval(async () => {
        M.put(...M.H.HIDDEN['timp.slide'].from);
        await M.run(0.6);
        await M.tap('KeyE');
        await M.run(0.7);
      });
      await shot('s-start');
      // Ignore all gates. A retry should be offered, right back at the top.
      await page.eval(async () => { await M.tap('KeyE'); await M.run(4.8); });
      ok('slide missed', !(await has('timp.slide')) && (await page.eval(() => rip.screen.parts.hold?.state === 'over')));
      await shot('s-missed');
      await page.eval(async () => { await M.tap('KeyE'); await M.run(0.5); });
      // Pick a new direction only every 200 ms. Anticipate the slide and tuck on straights.
      await page.eval(() => {
        M.carve = () => {
          const g = rip.screen.parts.hold?.race;
          if (!g || g.done) return null;
          const gap = (g.flags[g.i]?.side ?? 0) - g.side - 0.16 * g.turn;
          return Math.abs(gap) < 0.224 ? 0 : Math.sign(gap);
        };
      });
      for (const n of [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]) {
        const done = await page.eval(async () => {
          for (let i = 0; i < 5; i++) {
            const turn = M.carve();
            if (turn === null) return true;
            M.key(turn ? (turn > 0 ? 'KeyD' : 'KeyA') : 'KeyW', true);
            await M.run(0.2);
            M.up();
          }
        });
        if (done) break;
        if ([5, 15, 25, 35].includes(n)) await shot('s-slide-' + n);
      }
      await shot('s-slide-end');
      ok('slide', await has('timp.slide'), await page.eval(() => document.querySelector('.round')?.textContent));
      // INPUTS=1 repeats the same run with the left thumb and with the left stick, using the retry prompt each time.
      if (process.env.INPUTS) for (const device of ['touch', 'pad']) {
        const result = await page.eval(async (device) => {
          const real = rip.pads, pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
          const touch = (type, x, node = window, y = 280) => node.dispatchEvent(new PointerEvent(type, {
            bubbles: true, pointerType: 'touch', pointerId: 4, clientX: x, clientY: y,
          }));
          try {
            if (device === 'touch') {
              touch('pointerdown', innerWidth / 2, document.querySelector('.hint'));
              touch('pointerup', innerWidth / 2);
              touch('pointerdown', 120);
            } else {
              rip.pads = () => [pad];
              pad.buttons[2].pressed = true;
              await M.run(0.1);
              pad.buttons[2].pressed = false;
            }
            await M.run(0.5);
            for (let i = 0; i < 50; i++) {
              const turn = M.carve();
              if (turn === null) break;
              if (device === 'touch') touch('pointermove', 120 + turn * 60, window, turn ? 280 : 220);
              else { pad.axes[0] = turn; pad.axes[1] = turn ? 0 : -1; }
              await M.run(0.2);
            }
            return document.querySelector('.round.won')?.textContent;
          } finally {
            if (device === 'touch') touch('pointerup', 120);
            rip.pads = real;
          }
        }, device);
        ok('slide ' + device, !!result, result);
      }
      const released = await page.eval(async () => {
        await M.tap('KeyE');
        await M.tap('KeyW');
        await M.run(1);
        await M.tap('Escape');
        const { hold, ride, hands } = rip.screen.parts;
        return !hold && !ride && !hands.game && !rip.screen.me.pose;
      });
      ok('slide lets go', released);
      await page.run(0.4);
    },
    async camp() {
      await page.eval(async () => { M.put(...M.H.SIT, M.H.YAW); await M.run(0.5); await M.tap('KeyE'); await M.run(1.2); });
      await shot('s-camp');
      // each of its colours once, as it is drawn while it is held
      for (const [k, name] of [[0.6, 'white'], [1.05, 'golden'], [1.29, 'brown'], [1.42, 'burnt']]) {
        await page.eval((k) => M.run(9, () => (M.key('KeyE', true), M.game().g.k >= k)), k);
        await shot('s-camp-' + name);
      }
      // from the start again, and now with an eye on the colour
      await page.eval(async () => { M.up(); await M.run(50, () => !rip.screen.parts.hold); M.put(...M.H.SIT, M.H.YAW); await M.run(6); await M.tap('KeyE'); await M.run(1.2); }); // prettier-ignore
      // Turn as the left pin reaches the band. Release when the right pin joins it.
      const r = await page.eval(async () => {
        const { g } = M.game();
        const t = await M.run(36, () => {
          M.key('KeyD', g.wait <= 0 && g.sides[0] >= 1.03);
          M.key('KeyE', g.wait <= 0 && g.sides[1] < 1.03);
          return rip.place.secrets.store.has('timp.camp');
        });
        M.up();
        return t.toFixed(1) + ' s';
      });
      await page.run(0.3);
      await shot('s-camp-2');
      await page.run(9);
      ok('camp', await has('timp.camp'), r);
      await page.eval(() => M.run(30, () => !rip.screen.parts.hold));
      ok('camp lets go', await page.eval(() => !rip.screen.parts.hold));
    },
    async meadow() {
      const r = await page.eval(async () => {
        const out = [];
        for (const [x, y, z] of M.H.HIDDEN['timp.meadow'].at) {
          // from the side where the ground is as high
          const a = [...Array(16)].map((_, i) => (i / 16) * 2 * Math.PI).map((a) => [Math.abs(M.G.ground(x + 1.6 * Math.sin(a), z + 1.6 * Math.cos(a)) - y), a]).sort((p, q) => p[0] - q[0])[0][1]; // prettier-ignore
          const X = x + 1.6 * Math.sin(a), Z = z + 1.6 * Math.cos(a); // prettier-ignore
          M.put(X, M.G.ground(X, Z), Z, a + Math.PI), await M.run(0.3), await M.go([X, Z, y], [[x, z, y]], 3), out.push(rip.place.secrets.store.bits('timp.meadow')); // prettier-ignore
        }
        return JSON.stringify(out);
      });
      await page.run(0.3);
      await shot('s-meadow');
      ok('meadow', await has('timp.meadow'), r);
    },
    async tent() {
      await page.eval(async () => { const a = M.P.before('lost', 0, 1.7), b = M.P.AT.lost.at; M.put(a.x, a.y, a.z, Math.atan2(b[0] - a.x, b[2] - a.z)); await M.run(0.5); await M.tap('KeyE'); await M.run(0.4); }); // prettier-ignore
      await shot('s-tent');
      ok('tent', await has('timp.tent'));
    },
    async hut() {
      await page.eval(async () => { const a = M.P.before('hut', 0, 1.2), b = M.P.AT.hut.at; M.put(a.x, a.y, a.z, Math.atan2(b[0] - a.x, b[2] - a.z)); await M.run(0.5); await M.tap('KeyE'); await M.run(0.4); }); // prettier-ignore
      await shot('s-hut');
      ok('hut', await has('timp.hut'));
    },
    async marmot() {
      const r = await page.eval(async () => { const h = M.P.HIDE, X = h.x - 0.6, Z = h.z + 1.0; M.put(X, M.G.ground(X, Z), Z, Math.atan2(h.x - X, h.z - Z)); await M.run(0.6); const n = rip.screen.near; await M.tap('KeyE'); await M.run(0.7); return JSON.stringify(n && [n.id, n.words]); }); // prettier-ignore
      await shot('s-marmot');
      ok('marmot', /rocks|hide/i.test(r), r + ' save ' + (await page.eval(() => JSON.stringify(rip.save.data.tour?.cities?.timp || {}).slice(0, 200)))); // prettier-ignore
      await page.run(2.5);
      await page.eval(() => rip.name === 'roam' || rip.go('roam', { at: 'timp' }));
      await page.run(1);
    },
    // Ruth from the first word to the crest. Only how the battle ends is set here
    async lord() {
      await page.eval(async () => {
        const { at } = await import('/js/rip/secrets/index.js'), I = await import('/js/rip/tour/index.js'), d = rip.save.data, c = d.tour.cities.timp, q = await I.load('timp'); // prettier-ignore
        at('timp').forEach((s) => (d.finds[s.id] = 1)), q.locals.forEach((l) => (c.beat[l.id] = 1)), (c.beat[q.hero.id] = 1), (c.found = 1), (c.done = 1766500000000), (d.stats.wins = 9), ((d.settings.learned ||= {}).lesson = 1);
      }); // prettier-ignore
      await come();
      log('state', await page.eval(() => rip.place.riplord?.state));
      await page.eval(() => M.put(-0.2, M.P.BOWL_AT.y, 10.6, -2.4));
      await page.run(5);
      await shot('s-ruth-bowl');
      await page.eval(() => {
        const s = rip.screen,
          p = s.folk.of('timp-riplord').s,
          a = p.yaw || 0;
        s.body.put(p.x + Math.sin(a) * 1.2, p.y || 0, p.z + Math.cos(a) * 1.2, a + Math.PI),
          (s.view.yaw = a + Math.PI),
          s.view.snap();
      });
      await page.run(0.5);
      await page.eval(() => M.tap('KeyE'));
      await page.run(0.8);
      await shot('s-ruth-ready');
      log('hint', await page.eval(() => document.querySelector('.hint')?.textContent));
      await page.eval(() => M.tap('KeyE'));
      if (!(await till('the battle', `rip.name === 'battle' && !!rip.screen?.now`, 25))) return;
      await page.eval(`import('/js/rip/words.js').then((m) => (window.PH = m.PHASE))`);
      await page.run(1.5);
      await shot('s-ruth-entrance');
      if (!(await till('the fight', `rip.screen.now.session.battle.phase === PH.FIGHT`, 30))) return;
      await page.run(1.5);
      await shot('s-ruth-fight');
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
      await shot('s-ruth-crest');
      const T = await page.eval(() => import('/js/rip/tour/index.js').then((m) => JSON.stringify([m.tour(rip).page('timp').riplord, rip.save.data.tour.cities.timp.beat['timp-riplord']]))); // prettier-ignore
      ok('Ruth', T.includes('beaten'), T);
      await come();
      ok('afterwards', (await page.eval(() => rip.place.riplord?.state)) === 'beaten');
    },
    async line() {
      for (const n of ['down the letter', 'down in one go']) {
        const r = await page.eval(async (n) => { const l = M.Y.LINES[n], [x, z, y = 0] = l.from; M.put(x, y, z, Math.atan2(l.go[0][0] - x, l.go[0][1] - z)); await M.run(0.3); return M.go(l.from, l.go, 16); }, n); // prettier-ignore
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
