// Do the damage numbers still show after a lock, and in the rounds after a knockout? Every picture is really drawn.
//   node tools/look.mjs tools/scenes/numbers-after.mjs      ME=0 (you play) or -1 (you watch)   SEEDS=11,5   LOCK=1 forces locks   FRAMES=3600
const E = process.env;
export default async ({ page, log, shot, size: [W, H] }) => {
  // TOUCH=1: a telephone, so the light way of painting (paint/ease.js) and the buttons for thumbs
  if (E.TOUCH) {
    await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true, screenWidth: W, screenHeight: H });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await page.goto('/'); // the way of painting is chosen while the page loads
  }
  await page.play();
  log('a phone: ' + (await page.eval(`JSON.stringify({ light: !!rip.R.pace, page: document.documentElement.className, dpr: devicePixelRatio })`)));
  await page.eval(() => rip.save.first('p04', { core: 'cat', name: 'Pickle' }));
  await page.eval(() => ((rip.save.data.settings.learned ||= {}).lesson = 1));
  for (const seed of (E.SEEDS || '11,5').split(',')) {
    await page.play('battle', { me: +(E.ME ?? 0), seed: +seed, skill: 0.6, lesson: false, seats: [{ person: 'p04' }, { person: 'p05' }], onEnd() {} });
    await page.until("rip.name === 'battle' && !!rip.screen?.now");
    await page.eval((force) => {
      const s = rip.screen.now, b = s.session.battle, N = s.fx.numbers, lost = N.lost;
      const L = (window.L = { f: 0, phase: 'start', rows: [], notes: [], bad: 0, locks: 0, kos: 0, force });
      window.LIVE = new Map();
      // health really lost against health told, by seat. miss: every loss without a number
      L.told = [0, 0], L.sim = [0, 0], L.was = [1, 1], L.miss = [], L.evs = [];
      N.lost = function (seat, k, key, o = {}) {
        if (k > 0) L.told[seat] += k;
        lost.call(this, seat, k, key, o);
        const q = this.all.find((q) => q.on && q.count && q.parts.some((p) => p[0] === key) && q.seat === seat);
        if (q && !LIVE.has(q)) { const r = { f: L.f, round: b.round ?? b.bag.round, phase: L.phase, cause: o.cause, text: q.text, seen: 0, why: {} }; L.rows.push(r); LIVE.set(q, r); }
      };
      const on = s.fx.on;
      s.fx.on = function (e, x) {
        if (['hit', 'hurt', 'lock', 'unlock', 'finish', 'act', 'trait'].includes(e.type)) L.evs.push(`${e.type}${e.why ? '/' + e.why : ''}${e.hurt !== undefined ? ' ' + (+e.hurt).toFixed(3) + '/' + (+e.back).toFixed(3) + ' to ' + e.to : e.k !== undefined ? ' ' + (+e.k).toFixed(3) + ' seat ' + e.seat : ''}`);
        if (['lock', 'unlock', 'finish', 'round', 'sudden'].includes(e.type)) {
          if (L.notes.length < 60) L.notes.push(`${L.f}:${e.type}${e.how ? '/' + e.how : ''}`);
          if (e.type === 'unlock') (L.phase = 'after lock'), L.locks++;
          if (e.type === 'round') L.phase = 'later round';
          if (e.type === 'finish') L.phase = 'finish', L.kos++;
        }
        return on.call(this, e, x);
      };
      b.rippers.forEach((r, i) => (L.was[i] = r.whole));
      const step = b.step;
      b.step = function (i) {
        step.call(this, i);
        this.rippers.forEach((r, i) => { if (r.whole < L.was[i] - 1e-9) L.sim[i] += L.was[i] - r.whole; L.was[i] = r.whole; });
        // one lock in every round, the way two dashes make one
        if (L.force && this.phase === 2 && this.bag.fightT === 90 && !this.bag.lock && !this.bag.freeze && L.round !== this.round) {
          L.round = this.round;
          this.rippers.forEach((r, i) => Object.assign(r, { x: 0, z: i ? 0.14 : -0.14, vx: 0, vz: 0, thrown: 0, stun: 0 }));
          this.bite(0, 1, 0, 0);
        }
      };
    }, +(E.LOCK ?? 1));
    const frames = +(E.FRAMES || 3000);
    const from = Date.now();
    while ((await page.eval('L.f')) < frames && Date.now() - from < 55e3) {
      const over = await page.eval(async ([me, uneven, pics, paint, touch]) => {
        const s = rip.screen.now, N = s.fx.numbers, t0 = performance.now();
        for (let i = 0; i < 300 && !s.ended && performance.now() - t0 < 12000; i++) {
          if (me >= 0) { const b = s.session.battle, r = b.rippers[0], o = b.rippers[1], h = b.phase === 1 && !r.ripped && b.phaseT < b.beat;
            Object.assign(s.hands.extra, { b: h ? 1 : [0, 1, 0, 2, 0, 4, 0, 8, 0, 16][((L.f / 9) | 0) % 10], x: h ? 0 : Math.sin(L.f / 23), y: h ? 0 : Math.cos(L.f / 31) }); }
          if (touch) s.hands.device = 'touch';
          rip.step(uneven ? [1 / 60, 0.0333, 0.0168, 0.05, 0.0152][(L.f * 7) % 5] : 1 / 60);
          L.f++;
          // the health is hidden while a face is up: every such stretch, and what held it
          { const bt = document.querySelector('.bt'), sd = bt?.querySelector('.sd'), gone = !sd || getComputedStyle(sd).visibility === 'hidden', H = (L.hid ||= []), l = H.at(-1);
            if (gone && !(l && !l.to)) H.push({ from: L.f, phase: L.phase, by: (s.fx.cuts.a ? 'cut ' : '') + (s.fx.faces.duel ? 'duel' : '') + (sd ? '' : ' no bars') });
            else if (!gone && l && !l.to) l.to = L.f; }
          for (const i of [0, 1]) {
            const d = L.sim[i] - L.told[i];
            if (Math.abs(d) > 0.004) L.miss.push({ f: L.f, round: L.kos, phase: L.phase, seat: i, k: +d.toFixed(3), ended: s.fx.ended, evs: L.evs.slice(-4) }), (L.told[i] = L.sim[i]);
          }
          if (L.evs.length > 20) L.evs.splice(0, 12);
          // let the browser really paint it, as in play
          if (paint && (LIVE.size || s.fx.screen.left > 0)) await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0)));
          for (const [q, r] of LIVE) {
            if (!q.on) { LIVE.delete(q); continue; }
            const st = q.root.style, c = q.root.getBoundingClientRect();
            let w = '';
            if (!q.root.isConnected) w = 'layer gone';
            else if (!Number.isFinite(q.x + q.y)) w = 'not a number';
            else if (st.opacity === '0') w = 'hidden, left ' + s.fx.screen.left;
            else if (getComputedStyle(q.root).visibility === 'hidden' || !q.root.checkVisibility({ opacityProperty: true })) w = 'css';
            else if (c.width < 4) w = 'small';
            else if (c.right < 0 || c.bottom < 0 || c.left > innerWidth || c.top > innerHeight) w = 'off screen';
            if (w) r.why[w] = (r.why[w] || 0) + 1; else r.seen++;
            if (w === 'not a number' && !L.first) L.first = { f: L.f, disc: N.disc, now: s.fx.now.map((n) => [n.x, n.y, n.z, n.alive]), cam: rip.cam.position.toArray(), word: s.fx.finish.word && { ...s.fx.finish.word, root: 0, run: 0 }, q: { x: q.x, y: q.y, w: q.w, h: q.h, text: q.text } };
          }
          // stop here for a picture: the first good number of every part of the fight, twice
          for (const [q, r] of LIVE) if (pics && !r.pic && r.seen === 12 && (q.sum > 0.05 || q.cause === 'Lock') && ((L.pics ||= {})[r.phase] || 0) < 2) {
            r.pic = 1; L.pics[r.phase] = (L.pics[r.phase] || 0) + 1;
            return { discs: N.disc.map((d) => [d.x | 0, d.y | 0, d.r | 0, d.on]), light: matchMedia('(pointer:coarse)').matches, pic: `${r.phase}-${L.pics[r.phase]}`.replace(/ /g, '-'), text: r.text, x: q.x | 0, y: q.y | 0, tf: q.root.style.transform };
          }
        }
        return { over: s.ended };
      }, [+(E.ME ?? 0), !!E.UNEVEN, !!E.PICS, !!E.PAINT, !!E.TOUCH]);
      if (over.pic) { log(JSON.stringify(over)); await shot(`${seed}-${over.pic}`); }
      if (over.over) break;
    }
    const r = await page.eval('L');
    log(`seed ${seed}: ${r.f} frames, ${r.locks} locks, ${r.kos} round ends: ${r.notes.join(' ')}`);
    for (const p of ['start', 'after lock', 'finish', 'later round']) {
      const l = r.rows.filter((x) => x.phase === p), dark = l.filter((x) => x.seen < 18);
      log(`  ${p}: ${l.length} numbers, ${dark.length} seen under 0.3 s ${JSON.stringify(dark.slice(0, 6))}`);
    }
    log(`  lost without a number: ${r.miss.length} ` + r.miss.slice(0, 12).map((m) => JSON.stringify(m)).join('\n    '));
    log('  health hidden: ' + (r.hid || []).map((h) => `${h.from}-${h.to || 'END'} ${h.phase} ${h.by}`).join(', '));
    if (r.first) log('  first bad one ' + JSON.stringify(r.first));
  }
  log(page.errors.length ? page.errors : 'no errors');
};
