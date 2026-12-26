// The six secrets of the river camp, the hidden hippo, a boat over and back, and Inonge, each done once with real keys (W, Shift, Space, Q, E, D, A).
// Rigged: where the player stands before each, and in `lord` the journal and how the battle ends.
// Every line says ok or NOT.   ONLY=tree,reeds,photo,grass,hippo,goal,boat,hide,current,over,line,lord   Pictures: s-<what>.jpg
import { arrive } from './cuando-look.mjs';
export default async ({ page, shot, wait, log }) => {
  const only = (process.env.ONLY || 'tree,reeds,photo,grass,hippo,goal,boat,hide,current,over,line,lord').split(','),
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
      await page.eval(() => void rip.go('roam', { at: 'cuando' }));
      await till('the port', `rip.name === 'roam' && !!rip.screen?.me && !!rip.place.secrets`, 30);
      await page.run(1);
      await wait(500);
    };
  await arrive(page, log);
  await page.eval(async () => {
    const { Runner } = await import('/js/rip/cities/kit/line.js'),
      P = await import('/js/rip/cities/cuando/plan.js'),
      Y = await import('/js/rip/cities/cuando/lines.js');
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
all: () => { let g; rip.scene.traverse((o) => o.name === 'the herd' && (g = o.userData.all)); return g; },
      ride: (id = 'slowly') => rip.place.secrets.rides.get('cuando.' + id),
      /** steers with W, A and D to a place, as somebody would who looks at it. Gives the seconds */
      async steer(id, x, z, r, most = 30, stop) {
        const s = M.ride(id).s;
        const t = await M.run(most, () => {
          if (Math.hypot(s.x - x, s.z - z) < r || stop?.()) return true;
          const d = Math.atan2(x - s.x, z - s.z) - s.yaw, a = Math.atan2(Math.sin(d), Math.cos(d)); // prettier-ignore
          key('KeyD', a < -0.12), key('KeyA', a > 0.12), key('KeyW', Math.abs(a) < 0.9);
        });
        up();
        return `${t.toFixed(1)} s, ${Math.hypot(s.x - x, s.z - z).toFixed(1)} m off`;
      },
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
    async tree() {
      const r = await page.eval(async () => { const { from: [x, y, z], go } = M.P.HIDDEN['cuando.tree'].way; M.put(x, y, z, Math.atan2(go[0][0] - x, go[0][1] - z)); await M.run(0.4); return M.go([x, z, y], go); }); // prettier-ignore
      await page.run(0.4);
      await shot('s-tree');
      ok('tree', await has('cuando.tree'), r);
    },
    async reeds() {
      const r = await page.eval(async () => {
        const Q = M.P.HIDDEN['cuando.reeds'], out = []; // prettier-ignore
        (M.put(-1.2, 0, 8.6, -1.4), await M.run(0.5));
        (out.push('near ' + rip.screen.near?.words), await M.tap('KeyE'), await M.run(1.2));
        window.RD = [...rip.place.secrets.rides.values()].find((q) => q.on)?.id?.replace('cuando.', '');
        out.push('in ' + RD);
        if (RD) for (const [x, , z] of Q.gates.slice(0, 3)) out.push(await M.steer(RD, x, z, 1.25, 14));
        return out.join(' · ');
      });
      await shot('s-reeds');
      const q = await page.eval(async () => {
        const out = [];
        if (RD) for (const [x, , z] of M.P.HIDDEN['cuando.reeds'].gates.slice(3)) out.push(await M.steer(RD, x, z, 1.25, 14, () => rip.place.secrets.store.has('cuando.reeds')));
        M.key('KeyW', true), await M.run(3, () => rip.place.secrets.store.has('cuando.reeds')), M.up();
        return out.join(' · ');
      }); // prettier-ignore
      await page.run(0.3);
      await shot('s-reeds-2');
      ok('reeds', await has('cuando.reeds'), r + ' | ' + q);
      await page.eval(async () => { if (RD) await M.steer(RD, -56, 0.2, 0.5, 9, () => M.ride(RD).can); });
      await page.eval(async () => { const on = [...rip.place.secrets.rides.values()].find((q) => q.on); if (on) await M.tap('KeyE'), await M.run(0.6); }); // prettier-ignore
    },
    async photo() {
      const r = await page.eval(async () => { const [x, , z] = M.P.HIDDEN['cuando.photo'].at; M.put(x, 0, z, -Math.PI / 2); await M.run(0.5); const w = rip.screen.near?.words; await M.tap('KeyE'); await M.run(1.4); return w; }); // prettier-ignore
      await shot('s-photo');
      const q = await page.eval(async () => {
        const { HOLD, aim, sight, species } = await import('/js/rip/cities/cuando/focus.js'), [ex, ey, ez] = HOLD.eye, got = [], A = M.all(); // prettier-ignore
        const height = { hippo: 1, egret: 0.35, eagle: 0.3, croc: 0.15, zebra: 0.9, elephant: 1.5, giraffe: 2.6, ram: 0.75, lechwe: 0.75 };
        const V = rip.cam.position.clone(),
          look = () => (rip.cam.getWorldDirection(V), [Math.atan2(V.x, V.z), Math.asin(V.y)]),
          wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
          t0 = performance.now();
        for (let n = 0; n < 9 && !rip.place.secrets.store.has('cuando.photo'); n++) {
          const kind = species;
          // whom an eye would take next: visible, not yet taken, the nearest to where it looks
          const [yaw] = look();
          const can = A.filter((a) => kind(a) && !got.includes(kind(a)) && a.show !== 0).map((a) => [a, Math.atan2(a.x - ex, a.z - ez)]).filter(([a, w]) => w > HOLD.yaw[0] && w < HOLD.yaw[1] && sight(HOLD.eye, a.x, a.y + height[a.kind] * a.k, a.z)).sort((p, q) => Math.abs(wrap(p[1] - yaw)) - Math.abs(wrap(q[1] - yaw))); // prettier-ignore
          if (!can.length) { got.push('nobody else'); break; } // prettier-ignore
          let done = false;
          for (const [a] of can) {
            let settled = 0, frame = 0, subject = null;
            await M.run(2.9, () => {
              const [y, p] = look(), dy = wrap(Math.atan2(a.x - ex, a.z - ez) - y), dp = Math.atan2(a.y + height[a.kind] * a.k - ey, Math.hypot(a.x - ex, a.z - ez)) - p; // prettier-ignore
              const soft = ++frame % 3 === 0;
              (M.key('KeyA', dy > 0.018 && (dy > 0.1 || soft)),
                M.key('KeyD', dy < -0.018 && (dy < -0.1 || soft)),
                M.key('KeyW', dp > 0.016 && (dp > 0.08 || soft)),
                M.key('KeyS', dp < -0.016 && (dp < -0.08 || soft)));
              const b = aim(A, HOLD.eye, y, p, HOLD.fov);
              settled = b && subject === b && !got.includes(kind(b)) && Math.abs(dy) < 0.019 && Math.abs(dp) < 0.017 ? settled + 1 : 0;
              subject = b;
              return settled > 33;
            });
            M.up();
            if (settled > 33) { await M.tap('KeyE'), await M.run(0.65), got.push(kind(subject)), (done = true); break; } // prettier-ignore
          }
          if (!done) break;
        }
        return got.join(', ');
      });
      await shot('s-photo-2');
      ok('photo', await has('cuando.photo'), r + ' · ' + q);
      await page.run(3);
      if (!(await has('cuando.photo'))) await page.run(60);
    },
    async grass() {
      const r = await page.eval(async () => {
        const out = [];
        for (const [x, y, z] of M.P.HIDDEN['cuando.grass'].at) {
          M.put(x + 0.8, y + 0.1, z, -Math.PI / 2), await M.run(0.4), out.push(rip.screen.near?.words), await M.tap('KeyE'), await M.run(0.7), out.push(rip.place.secrets.store.bits('cuando.grass'));
        }
        return out.join(' ');
      }); // prettier-ignore
      await shot('s-grass');
      ok('grass', await has('cuando.grass'), r);
    },
    async hippo() {
      const r = await page.eval(async () => {
        const out = [], s = M.ride('slowly').s; // prettier-ignore
        const q = M.P;
        M.put(s.x, q.JETTY.y, 0.95, Math.PI), await M.run(0.5), out.push(rip.screen.near?.words);
        await M.tap('KeyE'), await M.run(1);
        const id = [...rip.place.secrets.rides.values()].find((q) => q.on)?.id?.replace('cuando.', '');
        out.push(id);
        if (id) out.push(await M.steer(id, q.STONE[0] + 2.7, q.STONE[2] + 1.1, 1.2, 26)), await M.run(6, () => rip.place.secrets.store.has('cuando.hippo'));
        return out.join(' · ');
      }); // prettier-ignore
      await shot('s-hippo');
      ok('hippo', await has('cuando.hippo'), r);
    },

    async current() {
      for (const dir of [-1, 1]) {
        const depth = await page.eval(async (dir) => {
          const { shoreE, shoreW, landAt } = await import('/js/rip/cities/cuando/ground.js');
          const z = -19, x = dir < 0 ? shoreE(z) + 1 : shoreW(z) - 1;
          M.put(x, landAt(x, z), z, dir * Math.PI / 2);
          M.key('KeyW', true), M.key('ShiftLeft', true);
          let far = 0;
          await M.run(18, () => {
            const p = rip.screen.body.p;
            far = Math.max(far, dir < 0 ? shoreE(p.z) - p.x : p.x - shoreW(p.z));
          });
          M.up();
          return far;
        }, dir);
        ok(dir < 0 ? 'Zambia shallows' : 'Angola shallows', depth > 1 && depth < 8.41, depth.toFixed(1) + ' m out');
      }
    },
    async over() {
      await page.eval(async () => {
        M.boarded = () => [...rip.place.secrets.rides.values()].find((q) => q.on)?.id?.replace('cuando.', '');
        if (!M.boarded()) {
          const s = M.ride('slowly').s;
          M.put(s.x, M.P.JETTY.y, 0.95, Math.PI);
          await M.run(0.5), await M.tap('KeyE'), await M.run(1);
        }
        const { FLOATS } = await import('/js/rip/cities/cuando/ground.js');
        M.flags = async (east, start, end) => {
          const id = M.boarded(), s = M.ride(id).s, sign = east ? 1 : -1;
          let n = 0;
          for (const [x, z] of (east ? FLOATS.slice().reverse() : FLOATS).slice(start, end)) {
            await M.steer(id, x + sign * 0.5, z, 0.25, 10, () => (s.x - x) * sign > 0.05);
            if (s.boost > 3.2) n++;
          }
          return n;
        };
        M.land = async (east) => {
          const id = M.boarded();
          await M.steer(id, east ? -6 : -55.5, east ? 1.5 : -2, 0.5, 13, () => M.ride(id).can);
          await M.run(0.6), await M.tap('KeyE'), await M.run(1.2);
          const { x, z } = rip.screen.me;
          return { id, x, z, ashore: !M.boarded() && (east ? x > -9 : x < -54) };
        };
        M.n = await M.flags(false, 0, 2);
      });
      await shot('s-boost');
      const west = await page.eval(async () => {
        const n = M.n + await M.flags(false, 2, 4);
        return { n, ...await M.land(false) };
      });
      await shot('s-over');
      ok('over', west.ashore && west.n === 4, JSON.stringify(west));
      if (!west.ashore) return;
      const east = await page.eval(async ({ id, x, z }) => {
        const { s } = M.ride(id);
        // Turn back towards the bow. No teleport to get back aboard.
        rip.screen.view.yaw = Math.atan2(s.x - x, s.z - z);
        M.key('KeyW', true), await M.run(1, () => /Paddle/.test(rip.screen.near?.words)), M.up();
        await M.tap('KeyE'), await M.run(1);
        if (!M.boarded()) return { prompt: rip.screen.near?.words, x, z, boat: [s.x, s.z] };
        const n = await M.flags(true, 0, 4);
        return { n, ...await M.land(true) };
      }, west);
      await shot('s-back');
      ok('back', east.ashore && east.n === 4, JSON.stringify(east));
    },
    async goal() {
      const first = await page.eval(async () => {
        const [x, , z] = M.P.BALL;
        M.put(x + 1, 0, z, -Math.PI / 2);
        await M.run(0.55), await M.tap('KeyE'), await M.run(0.85);
        return rip.screen.parts.hold?.id;
      });
      ok('practice starts', first === 'cuando.penalties', first);
      if (first !== 'cuando.penalties') return;
      await shot('s-goal');
      const retry = await page.eval(async () => {
        const game = rip.screen.parts.hold, previous = game.api;
        M.key('KeyE', true);
        await M.run(16, () => previous.over);
        M.up(), await M.run(0.5);
        await M.tap('KeyE'), await M.run(0.55);
        return previous.over && !previous.won && game.api !== previous && game.api?.root.userData.shots.n === 0;
      });
      ok('held button loses, fresh press retries', retry);
      const r = await page.eval(async () => {
        const g = rip.screen.parts.hold.api.root.userData.shots;
        await M.run(28, () => {
          if (g.over || !rip.screen.parts.hold) return true;
          const dx = g.tx - g.x;
          M.key('KeyD', dx > 0.06 && !g.flight), M.key('KeyA', dx < -0.06 && !g.flight);
          M.key('KeyE', !g.flight && g.age > 0.58 && g.y < g.ty);
        });
        M.up();
        return [g.goals, g.n];
      });
      await shot('s-goal-result');
      await page.run(1.2);
      ok('practice', r[0] === 4 && await page.eval(() => !rip.screen.parts.hold), r.join(' in '));
    },
    async boat() {
      const r = await page.eval(async () => { const [x, , z] = M.P.HIDDEN['cuando.boat'].at; M.put(x - 0.7, 0, z - 0.5, 0.9); await M.run(0.6); const w = rip.screen.near?.words; await M.tap('KeyE'); await M.run(1.6); return w; }); // prettier-ignore
      await shot('s-boat');
      ok('boat', await has('cuando.boat'), r);
    },
    async hide() {
      const r = await page.eval(async () => { const h = M.P.HIDE; M.put(h.x + 1.2, 0.2, h.z - 0.9, Math.atan2(-1.2, 0.9)); await M.run(0.6); const n = rip.screen.near; await M.tap('KeyE'); await M.run(1.2); return JSON.stringify(n && [n.id, n.words]); }); // prettier-ignore
      await shot('s-hide');
      ok('hide', /jetty/i.test(r), r + ' save ' + (await page.eval(() => JSON.stringify(rip.save.data.tour?.cities?.cuando || {}).slice(0, 200)))); // prettier-ignore
      await page.run(3);
      await page.eval(() => rip.name === 'roam' || rip.go('roam', { at: 'cuando' }));
      await page.run(1);
    },
    // Inonge from her word to the crest. Only how the battle ends is set here
    async lord() {
      await page.eval(async () => {
        const { at } = await import('/js/rip/secrets/index.js'), I = await import('/js/rip/tour/index.js'), d = rip.save.data, c = d.tour.cities.cuando, q = await I.load('cuando'); // prettier-ignore
        at('cuando').forEach((s) => (d.finds[s.id] = 1)), q.locals.forEach((l) => (c.beat[l.id] = 1)), (c.beat[q.hero.id] = 1), (c.found = 1), (c.done = 1766500000000), (d.stats.wins = 9), ((d.settings.learned ||= {}).lesson = 1);
      }); // prettier-ignore
      await come();
      log('state', await page.eval(() => rip.place.riplord?.state));
      await page.eval(() => M.put(16.6, 0, 5.0, -2.0));
      await page.run(5);
      await shot('s-inonge-bowl');
      await page.eval(() => {
        const s = rip.screen,
          p = s.folk.of('cuando-riplord').s,
          a = p.yaw || 0;
        (s.body.put(p.x + Math.sin(a) * 1.2, p.y || 0, p.z + Math.cos(a) * 1.2, a + Math.PI),
          (s.view.yaw = a + Math.PI),
          s.view.snap());
      });
      await page.run(0.5);
      await page.eval(() => M.tap('KeyE'));
      await page.run(0.8);
      await shot('s-inonge-ready');
      log('hint', await page.eval(() => document.querySelector('.hint')?.textContent));
      await page.eval(() => M.tap('KeyE'));
      if (!(await till('the battle', `rip.name === 'battle' && !!rip.screen?.now`, 25))) return;
      await page.eval(`import('/js/rip/words.js').then((m) => (window.PH = m.PHASE))`);
      await page.run(1.5);
      await shot('s-inonge-entrance');
      if (!(await till('the fight', `rip.screen.now.session.battle.phase === PH.FIGHT`, 30))) return;
      await page.run(1.5);
      await shot('s-inonge-fight');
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
      await shot('s-inonge-crest');
      const T = await page.eval(() => import('/js/rip/tour/index.js').then((m) => JSON.stringify([m.tour(rip).page('cuando').riplord, rip.save.data.tour.cities.cuando.beat['cuando-riplord']]))); // prettier-ignore
      ok('Inonge', T.includes('beaten'), T);
      await come();
      ok('afterwards', (await page.eval(() => rip.place.riplord?.state)) === 'beaten');
    },
    async line() {
      for (const n of await page.eval(() => Object.keys(M.Y.LINES))) {
        const r = await page.eval(async (n) => { const l = M.Y.LINES[n], [x, z, y = 0] = l.from; M.put(x, y, z, Math.atan2(l.go[0][0] - x, l.go[0][1] - z)); await M.run(0.3); return M.go(l.from, l.go, 14); }, n); // prettier-ignore
        ok(n, r.startsWith('there'), r);
      }
    },
  };
  for (const k of only)
    try {
      if (k !== only[0]) (await page.eval(() => rip.go('tour')), await page.run(0.5), await come());
      await does[k]();
    } catch (e) {
      log('NOT', k, String(e).slice(0, 300));
    }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
