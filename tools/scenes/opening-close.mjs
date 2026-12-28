export default async ({ page, shot, log }) => { await page.play('title');
  const ids = (await page.eval(async () => { const m = await import('/js/rip/parts/catalogue.js'); return (Array.isArray(m.PARTS.core) ? m.PARTS.core.map((c) => c.id) : Object.keys(m.PARTS.core)); }));
  const [a, b] = process.env.PART.split('/').map(Number), mine = (process.env.ONLY ? process.env.ONLY.split(',') : ids).filter((_, i) => i % b === a - 1); log('cores', ids.length, mine.join());
  for (const core of mine) {
    await page.eval(async (core) => { const { blank } = await import('/js/rip/words.js'); rip.save.first('p04', { ...blank(), core, name: 'P' }); const r = rip.save.active(); if (r.core !== core) r.core = core; await rip.go('opening', { hold: true }); for (let i = 0; i < 400 && !rip.screen.now.vid; i++) await new Promise((r) => setTimeout(r, 50)); }, core);
    for (const [k, u] of [['eyes', .75], ['nose', .5], ['sig', .35], ['sig', .65], ['sig', .97]]) {
      const f = await page.eval(async (k, u) => { const N = rip.screen.now, v = N.vid, s = N.tracks.shots.find((s) => s.k === k), f = s.at + Math.floor(u * (s.n - 1)); for (let i = Math.max(s.at, f - 10); i <= f; i++) rip.screen.show(i); await new Promise((r) => { v.addEventListener('seeked', r, { once: true }); setTimeout(r, 1500); v.currentTime = (f + .5) / 60; }); await new Promise((r) => setTimeout(r, 40)); rip.screen.show(f); rip.step(1e-4); return f; }, k, u);
      await shot(`${core}-${f}`); } } };
