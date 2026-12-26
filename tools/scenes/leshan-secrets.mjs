// The six secrets of Leshan, the macaque and the Riplord, each done once with real keys (W, Shift, Space, Q, E).
// Every line says ok or NOT.   ONLY=bells,lotus,stone,path,run,tea,macaque,lord   Pictures: s-<what>.jpg
import { arrive } from './leshan-look.mjs';
export default async ({ page, shot, wait, log }) => {
  const only = (process.env.ONLY || 'bells,lotus,stone,path,run,tea,macaque,lord').split(','),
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
      await page.eval(() => void rip.go('roam', { at: 'leshan' }));
      await till('the place', `rip.name === 'roam' && !!rip.screen?.me && !!rip.place.secrets`, 30);
      await page.run(1);
      await wait(500);
    };
  await arrive(page, log);
  await page.eval(async () => {
    const { Runner } = await import('/js/rip/cities/kit/line.js'),
      P = await import('/js/rip/cities/leshan/plan.js'),
      Y = await import('/js/rip/cities/leshan/lines.js');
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
      game: () => { let g; rip.scene.traverse((o) => o.name === 'game leshan.tea' && (g = o.userData.game)); return g; },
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
    async bells() {
      const r = await page.eval(async () => {
        const out = [];
        for (const [x, y, z] of M.P.BELLS) {
          M.put(x, y - 1.1, z + 0.7, Math.PI), await M.run(0.5), await M.tap('KeyE'), await M.run(0.35), out.push(rip.place.secrets.store.bits('leshan.clouds'));
        }
        return JSON.stringify(out);
      });
      await shot('s-bells');
      ok('bells', await has('leshan.clouds'), r);
    },
    async lotus() {
      await page.eval(async () => { const [x, , z] = M.P.LOTUS.at; M.put(x - 1.75, M.P.Y.c, z + 0.9, 2.05); await M.run(1.2); }); // prettier-ignore
      await shot('s-lotus');
      const early = await page.eval(async () => { await M.tap('KeyE'); return rip.place.secrets.store.has('leshan.lotus'); });
      await page.eval(async () => { await M.run(6); await M.tap('KeyE'); await M.run(0.3); }); // prettier-ignore
      await shot('s-lotus-2');
      ok('lotus', !early && (await has('leshan.lotus')), 'too early gives ' + early);
    },
    async stone() {
      await page.eval(async () => { const [x, y, z] = M.P.JADE.at; M.put(x + 0.3, y, z - 0.95, 0); M.key('KeyE', false); await M.run(0.5); await M.tap('KeyE'); await M.run(1.2); }); // prettier-ignore
      await shot('s-stone');
      ok('stone', await has('leshan.stone'));
    },
    async path() {
      const r = await page.eval(async () => { const l = M.Y.LINES['the old plank road'], [x, z, y] = l.from; M.put(x, y, z, Math.atan2(l.go[0][0] - x, l.go[0][1] - z)); await M.run(0.4); return M.go(l.from, l.go, 30, () => rip.place.secrets.store.has('leshan.path')); }); // prettier-ignore
      await page.run(0.4);
      await shot('s-path');
      ok('path', await has('leshan.path'), r);
    },
    async run() {
      const r = await page.eval(async () => {
        const [x, y, z, yaw] = M.P.RUN.from, l = M.Y.LINES['nine turns down'], [a, c, b] = l.from; // prettier-ignore
        M.put(x, y, z - 0.4, yaw), await M.run(0.5), await M.tap('KeyE'), await M.run(0.6);
        return `line from ${[a, c, b]} · ` + (await M.go([x, z, y], l.go, 5));
      });
      await shot('s-run');
      const q = await page.eval(() => M.go(null, null, 20, () => rip.place.secrets.store.has('leshan.run')));
      await page.run(0.4);
      await shot('s-run-2');
      ok('run', await has('leshan.run'), r + ' · ' + q);
      await page.run(6); // for five seconds E means: again
      ok('run lets go', await page.eval(() => !rip.screen.parts.hold));
    },
    // Exercise the actual fixed view with no yaw input. Hold down to each landing, then across to the other end.
    async turns() {
      for (const touch of [false, true]) {
        await page.eval(async (touch) => {
          const { TURN, laneZ, RUN } = M.P;
          M.put(...RUN.from);
          await M.run(0.5);
          await M.tap('KeyE');
          await M.run(0.5);
          const finger = (type, x = 0, z = 0) => dispatchEvent(new PointerEvent(type, {
            pointerType: 'touch', pointerId: 4, bubbles: true, clientX: 115 + x * 80, clientY: 220 + z * 80,
          }));
          if (touch) finger('pointerdown');
          const move = async (x, z, stop) => {
            if (touch) finger('pointermove', x, z);
            else {
              M.key('ShiftLeft', true);
              M.key('KeyS', z > 0);
              M.key('KeyW', z < 0);
              M.key('KeyA', x < 0);
              M.key('KeyD', x > 0);
            }
            await M.run(2.5, () => stop(rip.screen.body.p));
          };
          M.flight = async (k) => {
            await move(0, 1, (p) => p.z >= laneZ(k) - 0.27);
            await move(k % 2 ? -1 : 1, 0, (p) => k % 2 ? p.x <= TURN.xb + 1 : p.x >= TURN.xa - 1);
          };
          M.finish = async () => {
            await move(0, 1, (p) => p.z >= 11.2);
            for (const [z, stop] of [[1, -12.6], [-1, -8], [1, -4.1], [-1, -1.1]]) await move(1, z, (p) => p.x >= stop);
            if (touch) finger('pointerup');
            M.up();
            return document.querySelector('.round.won')?.textContent;
          };
        }, touch);
        await shot('s-turn-' + (touch ? 'touch' : 'keys'));
        for (let k = 8; k >= 0; k--) {
          await page.eval((k) => M.flight(k), k);
          if (!touch && [8, 5, 2, 0].includes(k)) await shot('s-turn-' + k);
        }
        const r = await page.eval(() => M.finish());
        ok('turns ' + (touch ? 'touch' : 'keys'), !!r, r);
        await page.run(5.2);
      }
    },
    async tea() {
      await page.eval(async () => { const [x, y, z] = M.P.POUR.at; M.put(x, y, z, Math.PI / 2); await M.run(0.8); await M.tap('KeyE'); await M.run(1.4); }); // prettier-ignore
      await shot('s-tea');
      // one cup a third full: the tea has to be seen in it
      const half = await page.eval(async () => {
        const F = M.game()?.pour;
        if (!F) return 'no game';
        await M.run(8, () => (M.key('KeyE', F.lands + F.w * 0.3 < F.cup), F.fill > 0.3));
        return JSON.stringify({ i: F.i, fill: +F.fill.toFixed(2), hit: F.hit });
      });
      console.log('pouring', half);
      await shot('s-tea-half');
      // holds and lets go as a hand would that watches where the tea lands
      const r = await page.eval(async () => {
        const F = M.game()?.pour, out = []; // prettier-ignore
        if (!F) return 'no game';
        let seen = [];
        for (let n = 0; n < 5 && !F.over; n++) {
          const i = F.i;
          await M.run(12, () => {
            seen.push(F.lands - F.cup);
            // Correct for the motion of both tea and cup, using the view from 150 ms ago.
            const k = Math.max(0, seen.length - 10), off = seen[k];
            M.key('KeyE', off + (off - (seen[k - 1] ?? off)) * 60 * 0.38 < 0);
            return F.i !== i || F.over;
          });
          out.push(F.full);
          if (n === 1) window.SNAP = 1;
        }
        M.up();
        return JSON.stringify(out) + ' left ' + Math.round(rip.screen.parts.hold?.api?.left ?? -1);
      });
      await shot('s-tea-end');
      await page.run(2);
      ok('tea', await has('leshan.tea'), r);
      ok('tea lets go', await page.eval(() => !rip.screen.parts.hold));
    },
    async macaque() {
      const r = await page.eval(async () => { const h = M.P.HIDE; M.put(h.x - 0.75, M.P.Y.t, h.z + 0.7, Math.atan2(0.75, -0.7)); await M.run(0.9); const n = rip.screen.near; return JSON.stringify(n && { id: n.id, kind: n.kind, words: n.words }); }); // prettier-ignore
      await shot('s-macaque');
      await page.eval(async () => { await M.tap('KeyE'), await M.run(0.7); }); // prettier-ignore
      await shot('s-macaque-2');
      ok('macaque', (await page.eval(() => !!rip.save.data.tour.cities.leshan?.found)), r); // prettier-ignore
      await page.run(3);
      await page.eval(() => rip.name === 'roam' || rip.go('roam', { at: 'leshan' }));
      await page.run(1);
    },
    // Shen Yulan from the word to the crest. Only how the battle ends is set here
    async lord() {
      await page.eval(async () => {
        const { at, READY } = await import('/js/rip/secrets/index.js'), I = await import('/js/rip/tour/index.js'), d = rip.save.data, c = d.tour.cities.leshan, q = await I.load('leshan'); // prettier-ignore
        READY.add('leshan'); // as it will be, also before it is
        at('leshan').forEach((s) => (d.finds[s.id] = 1)), q.locals.forEach((l) => (c.beat[l.id] = 1)), (c.beat[q.hero.id] = 1), (c.found = 1), (c.done = 1766500000000), (d.stats.wins = 9), ((d.settings.learned ||= {}).lesson = 1);
      }); // prettier-ignore
      await come();
      log('state', await page.eval(() => rip.place.riplord?.state));
      await page.eval(() => M.put(45.2, 1.5, 7.2, 2.6));
      await page.run(5);
      await shot('s-yulan-bowl');
      await page.eval(() => {
        const s = rip.screen,
          p = s.folk.of('leshan-riplord').s,
          a = p.yaw || 0;
        s.body.put(p.x + Math.sin(a) * 1.2, p.y || 0, p.z + Math.cos(a) * 1.2, a + Math.PI),
          (s.view.yaw = a + Math.PI),
          s.view.snap();
      });
      await page.run(0.5);
      await page.eval(() => M.tap('KeyE'));
      await page.run(0.8);
      await shot('s-yulan-ready');
      log('hint', await page.eval(() => document.querySelector('.hint')?.textContent));
      await page.eval(() => M.tap('KeyE'));
      if (!(await till('the battle', `rip.name === 'battle' && !!rip.screen?.now`, 25))) return;
      await page.eval(`import('/js/rip/words.js').then((m) => (window.PH = m.PHASE))`);
      await page.run(1.5);
      await shot('s-yulan-entrance');
      if (!(await till('the fight', `rip.screen.now.session.battle.phase === PH.FIGHT`, 30))) return;
      await page.run(1.5);
      await shot('s-yulan-fight');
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
      await shot('s-yulan-crest');
      const T = await page.eval(() => import('/js/rip/tour/index.js').then((m) => JSON.stringify([m.tour(rip).page('leshan').riplord, rip.save.data.tour.cities.leshan.beat['leshan-riplord']]))); // prettier-ignore
      ok('Shen Yulan', T.includes('beaten'), T);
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
