// The sounds of a place, measured, since nobody has to listen for this: how loud every kind is at its own spot (K-weighted, loudest 0.1 s; a loop: all
// of it) with the old sound and with the finished one, whether the loops run where one stands, close without a jump, and end when one leaves.
//   PLACE=cuando node tools/look.mjs tools/scenes/place-sound.mjs --url none --out previews/next/sound
export default async ({ page, log, wait }) => {
  const id = process.env.PLACE || 'cuando';
  await page.goto('/');
  await page.play();
  await page.eval(async (id) => {
    const { Sounds } = await import('/js/rip/cities/kit/sound.js'),
      P = await import('/js/rip/fx/speaker.js'),
      was = Sounds.prototype.update;
    Sounds.prototype.update = function (...a) {
      if (this.place) window.SND = this;
      return was.apply(this, a);
    };
    const a = P.open();
    await a.A.resume();
    await a.ready;
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    rip.save.data.tour = { v: 1, at: id, cities: { [id]: { been: 1, found: 0, done: 0, beat: {} } } };
    void rip.go('roam', { at: id });
  }, id);
  for (let i = 0; i < 400 && !(await page.eval(() => !!rip.screen?.me && !!window.SND)); i++) (await page.run(0.05), await wait(60));
  log(await page.eval(() => [rip.name, rip.place?.name, !!rip.screen?.me, document.querySelector('.notyet')?.textContent].join(' ')));
  await page.run(3);
  await page.until(`(async () => (await import('/js/rip/fx/bank.js')).want(null, '${id}').then(() => true))()`);
  const rows = await page.eval(async (id) => {
    const P = await import('/js/rip/fx/speaker.js'),
      B = await import('/js/rip/fx/bank.js'),
      { BANKS } = await import('/js/rip/fx/banks.js'),
      R = 48000,
      out = [];
    const loud = (x, all) => {
      const f = (x, b, a) => { const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }, // prettier-ignore
        y = f(f(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]), [1, -2, 1], [-1.99004745483398, 0.99007225036621]), // prettier-ignore
        w = all ? y.length : R / 10;
      let s = 0, m = 0; // prettier-ignore
      for (let i = 0; i < y.length; i++) (s += y[i] ** 2), i >= w && (s -= y[i - w] ** 2), (m = Math.max(m, s));
      return Math.round(100 * Math.log10(m / w + 1e-12)) / 10;
    };
    const render = async (kind, q) => {
      const A = new OfflineAudioContext(2, R * 5, R),
        a = P.build(A);
      await a.ready;
      if (q.loop && B.has(q.loop)) {
        const c = B.cut(q.loop),
          n = A.createBufferSource(),
          g = A.createGain();
        n.buffer = c.buffer;
        n.loop = true;
        n.loopStart = c.from;
        n.loopEnd = c.from + c.long;
        g.gain.value = c.k * q.gain;
        n.connect(g).connect(a.effects);
        n.start(0, c.from + c.long - 2.5); // over the seam in the middle
        const b = await A.startRendering(),
          x = b.getChannelData(0);
        let top = 0,
          at = 0;
        for (let i = 1; i < x.length; i++) if (Math.abs(x[i] - x[i - 1]) > top) (top = Math.abs(x[i] - x[i - 1])), (at = i);
        return [loud(x, 1), Math.abs(at - 2.5 * R) < 20 ? 'A CLICK' : 'closes'];
      }
      // not at once: the limiter swallows the first moment of a recording
      void A.suspend(0.256).then(() => (q.play(new P.Take(a, 1, 0)), A.resume()));
      return [loud((await A.startRendering()).getChannelData(0))];
    };
    const kinds = Object.entries(SND.make).filter(([, q]) => /\b(has|loop)\b/.test(q.loop ? 'loop' : String(q.play))),
      fresh = {};
    for (const [k, q] of kinds) fresh[k] = await render(k, q);
    B.drop(id);
    for (const [k, q] of kinds) out.push([k, 'old', (await render(k, q))[0], 'now', ...fresh[k]].join(' '));
    await B.want(P.parts().A, id);
    return out;
  }, id);
  rows.forEach((r) => log(r));
  // stand at every steady one
  const there = await page.eval(async () => {
    const said = [];
    for (const kind of new Set(SND.list.filter((q) => SND.make[q.kind].loop).map((q) => q.kind))) {
      const q = SND.list.find((q) => q.kind === kind),
        eye = { x: q.at[0] + 1, y: q.at[1] + 1, z: q.at[2] };
      SND.flow((await import('/js/rip/fx/speaker.js')).parts(), eye);
      said.push(kind + (SND.voices.has(kind) ? ' runs' : ' IS SILENT'));
    }
    return said;
  });
  log(there.join(', '));
  await page.run(4);
  // what a step sounds like at the places where the people of the city stand
  log('steps:', await page.eval(async () => {
    const F = await import('/js/rip/roam/floors.js'),
      n = {},
      all = rip.screen.folk?.day?.places || {};
    for (const q of Object.values(all)) {
      const k = F.treadAt(rip.place.phys, rip.place, q.x, q.y || 0, q.z) || 'as before';
      n[k] = (n[k] || 0) + 1;
    }
    await (await import('/js/rip/fx/bank.js')).want(null, 'steps');
    rip.screen.body.a.onstep(0, 1);
    return JSON.stringify(n) + ((await import('/js/rip/fx/bank.js')).has('steps/stone') ? '' : ' NOT LOADED');
  }));
  log('here:', await page.eval(() => [...SND.voices.keys()].join(' ')));
  await page.eval(() => void rip.go('roam', { at: 'alley' }));
  for (let i = 0; i < 300 && (await page.eval(() => rip.place?.name !== 'alley')); i++) await page.run(0.05);
  await page.run(2);
  log('left:', await page.eval(async (id) => `file ${(await import('/js/rip/fx/bank.js')).has(id + '/' + Object.keys((await import('/js/rip/fx/banks.js')).BANKS[id])[0]) ? 'KEPT' : 'dropped'}`, id)); // prettier-ignore
};
