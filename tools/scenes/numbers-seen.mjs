// Does every loss of health get a number, and is it on the screen long enough to be read?
//   node tools/look.mjs tools/scenes/numbers-seen.mjs        SECS=90 seconds of battle   SEEDS=5,17,99
// Every lost point of health is taken from the simulation and compared with what stood on the screen, frame by frame.
const E = process.env;
export default async ({ page, log }) => {
  await page.play();
  await page.eval(() => rip.save.first('p04', { core: 'cat', name: 'Pickle' }));
  await page.eval(() => ((rip.save.data.settings.learned ||= {}).lesson = 1));
  const all = [];
  for (const seed of (E.SEEDS || '5,17,99').split(',')) {
    await page.play('battle', { me: -1, seed: +seed, skill: 0.6, seats: [{ person: 'p04' }, { person: 'p05' }] });
    await page.until("rip.name === 'battle' && !!rip.screen?.now");
    const r = await page.eval(async (secs) => {
      const s = rip.screen.now, fx = s.fx, N = fx.numbers, rows = [], live = new Map();
      let t = 0, calls = 0, off = 0, most = 0, lap = 0, fromSim = [0, 0], told = [0, 0], was = [1, 1];
      const lost = N.lost, offF = N.off;
      N.off = function (q) {
        const r = live.get(q);
        if (r && q.on) (r.end ||= why || (q.t >= q.life ? 'time' : 'taken')), live.delete(q);
        return offF.call(this, q);
      };
      let why = '';
      N.lost = function (seat, k, key, o = {}) {
        if (!(k > 0)) return;
        calls++;
        const hp = o.hp ?? k * 100, before = new Set(this.all.filter((q) => q.on && q.count && q.seat === seat));
        told[seat] += k;
        why = 'by ' + hp.toFixed(1) + ' ' + (o.cause || '');
        lost.call(this, seat, k, key, o);
        why = '';
        const q = this.all.find((q) => q.on && q.count && q.parts.some((p) => p[0] === key) && q.seat === seat);
        if (q && before.has(q) && live.has(q)) { const r = live.get(q); r.hp += hp; r.n++; }
        else { const r = { seat, hp, n: 1, cause: o.cause, last: o.last, t, f: 0, text: q?.text }; rows.push(r); if (q) live.set(q, r); }
      };
      for (const m of ['drop', 'clear', 'say']) { const f = N[m]; N[m] = function (...a) { why = m; const x = f.apply(this, a); why = ''; return x; }; }
      const t0 = performance.now();
      for (let i = 0; i < secs * 60 && !s.ended && performance.now() - t0 < 16000; i++) {
        t = i / 60;
        rip.screen.update(1 / 60);
        const R = s.session.battle.rippers;
        for (const j of [0, 1]) { if (R[j].whole < was[j]) fromSim[j] += was[j] - R[j].whole; was[j] = R[j].whole; }
        if (fx.screen.left > 0) fx.screen.left--; // no picture is drawn here, so count it down
        const shown = N.all.filter((q) => q.on && q.t > 0.13 && q.root.style.visibility !== 'hidden').map((q) => q.root.getBoundingClientRect());
        if (shown.length > most) most = shown.length;
        for (let a = 0; a < shown.length; a++) for (let c = a + 1; c < shown.length; c++) {
          const p = shown[a], q = shown[c], x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
          if (x > 6 && y > 0.3 * Math.min(p.height, q.height)) lap++;
        }
        for (const [q, r] of live) {
          const b = q.root.getBoundingClientRect(), st = q.root.style, k = +/scale\(([\d.]+)/.exec(st.transform)?.[1];
          const ok = q.on && q.root.isConnected && st.visibility !== 'hidden' && k > 0.5 && b.width > 4 && b.left >= -2 && b.top >= -2 && b.right <= innerWidth + 2 && b.bottom <= innerHeight + 2;
          if (ok) r.f++;
          else if (st.visibility !== 'hidden' && k > 0.5) off++;
        }
        if (i % 60 === 59) await new Promise((r) => setTimeout(r, 0));
      }
      return { rows, calls, off, most, lap, fromSim, told, t, conn: fx.letters.host.isConnected };
    }, +(E.SECS || 60));
    all.push(...r.rows);
    log(`seed ${seed}: ${r.t.toFixed(0)} s, ${r.calls} losses, ${r.rows.length} numbers, off the screen ${r.off} frames, at most ${r.most} at once, on each other ${r.lap} frames, layer there ${r.conn}, lost ${r.fromSim.map((x) => x.toFixed(2))} told ${r.told.map((x) => x.toFixed(2))}`);
  }
  const big = all.filter((r) => r.hp >= 5), bad = (l, f) => l.filter((r) => r.f < f).length;
  log(`all ${all.length}: under 0.1 s ${bad(all, 6)}, under 0.3 s ${bad(all, 18)}   5 points and more ${big.length}: under 0.1 s ${bad(big, 6)}, under 0.3 s ${bad(big, 18)}`);
  const ends = {};
  for (const r of all.filter((r) => r.f < 18)) { const e = (r.end || 'open').replace(/[\d.]+ /, ''); ends[e] = (ends[e] || 0) + 1; }
  log('ends of the short ones ' + JSON.stringify(ends));
  log(big.filter((r) => r.f < 18).slice(0, 14).map((r) => `${r.t.toFixed(1)}s seat ${r.seat} -${r.hp.toFixed(1)} ${r.cause} ${r.f}f ${r.end}`).join('\n'));
  log(page.errors.length ? page.errors : 'no errors');
};
