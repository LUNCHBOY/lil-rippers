// What the effects cost in a real fight between two computer players: milliseconds a frame, draw calls, memory. And that nothing breaks
// in a whole battle.  TRAIL=stars: both wear that trail. trails: what the trails alone take of it
export default async ({ page, log }) => {
  await page.play();
  const r = await page.eval(async (trail) => {
    const { blank } = await import('/js/rip/words.js');
    await rip.go('battle', { seats: [{ person: 'p04', ripper: { ...blank(), id: 'a', core: 'octopus', bond: 145 } }, { person: 'p07', ripper: { ...blank(), id: 'b', core: 'chili', bond: 20 } }], me: -1, seed: 11, skill: 0.8 }); // prettier-ignore
    const s = rip.screen.now,
      fx = s.fx,
      own = fx.update.bind(fx),
      t = [],
      tt = [],
      seen = {},
      b = s.session.battle;
    fx.update = (dt, x) => {
      const a = performance.now();
      own(dt, x);
      t.push(performance.now() - a);
    };
    const trails = fx.trails.battle.bind(fx.trails);
    fx.trails.battle = (x, dt) => {
      const a = performance.now();
      trails(x, dt);
      tt.push(performance.now() - a);
    };
    for (const q of fx.seats) if (trail) q.ripper.paint.trail = trail;
    s.session.on((e) => (seen[e.type] = (seen[e.type] || 0) + 1));
    let calls = 0,
      most = 0,
      frames = 0;
    const long = [],
      info = rip.R.r.info,
      told = [];
    s.session.on((e) => told.push(e.type));
    // who is drawn for the first time, and slowly
    const r = rip.R.r,
      draw = r.renderBufferDirect,
      slow = [];
    r.renderBufferDirect = function (c, sc, g, m, o, gr) {
      const a = performance.now();
      draw.call(r, c, sc, g, m, o, gr);
      const t = performance.now() - a;
      if (t > 15)
        slow.push(
          `${Math.round(t)} ms ${o.name || o.type} in ${o.parent?.name || o.parent?.type}, ${m.name || m.type}, ${(m.fragmentShader || '').slice(-120)}`,
        );
    };
    for (let i = 0; i < 60 * 150 && b.phase !== 4; i++) {
      const p = info.programs.length,
        x = info.memory.textures,
        g = info.memory.geometries,
        a = performance.now();
      told.length = 0;
      rip.step(1 / 60);
      const c = performance.now() - a;
      if (c > 24)
        long.push(
          `${i}: ${Math.round(c)} ms, phase ${b.phase}, ${told.join(' ')}, new programs ${info.programs.length - p} textures ${info.memory.textures - x} shapes ${info.memory.geometries - g} ${info.programs.slice(p).map((q) => q.name)}`,
        );
      calls = Math.max(calls, rip.R.r.info.render.calls);
      most = Math.max(most, fx.air.n + fx.floor.n);
      frames++;
      if (i % 30 === 29) await new Promise((q) => setTimeout(q));
    }
    t.sort((x, y) => x - y);
    tt.sort((x, y) => x - y);
    return {
      frames,
      phase: b.phase,
      half: t[t.length >> 1].toFixed(3),
      p99: t[Math.floor(t.length * 0.99)].toFixed(2),
      worst: t.at(-1).toFixed(1),
      trails: {
        mean: (tt.reduce((x, y) => x + y, 0) / tt.length).toFixed(4),
        p99: tt[Math.floor(tt.length * 0.99)].toFixed(2),
      },
      calls,
      most,
      long: long.slice(0, 12),
      seen,
      slow: slow.slice(-12),
      err: rip.err,
    };
  }, process.env.TRAIL || '');
  log(JSON.stringify(r, null, 1));
};
