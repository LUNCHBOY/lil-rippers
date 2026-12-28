// Who takes the time and who makes garbage while somebody runs about: the browser's own profilers, by function.
//   AT=alley node tools/look.mjs tools/scenes/room-profile.mjs --out previews/director
export default async ({ page, log, wait }) => {
  const at = process.env.AT || 'alley';
  await page.play('title');
  await page.eval(() => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
  });
  await page.play('roam', { at });
  for (let i = 0; i < 200 && !(await page.eval('!!rip.screen?.folk?.you')); i++) await page.run(0.1), await wait(50);
  const go = (n) =>
    page.eval(`(() => { for (let i = 0; i < ${n}; i++) { if (i % 40 === 0) { rip.keys.clear(); rip.keys.add('KeyW'); if (i % 120 === 0) rip.keys.add('KeyA'); } rip.step(1 / 60); } })()`); // prettier-ignore
  for (let i = 0; i < 6; i++) await go(30);
  const name = (f) => `${f.functionName || '(anon)'} ${f.url.split('/').slice(-2).join('/')}:${f.lineNumber + 1}`;
  await page.send('HeapProfiler.enable');
  await page.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); // prettier-ignore
  const N = 240;
  for (let i = 0; i < N / 30; i++) await go(30);
  const heap = (await page.send('HeapProfiler.stopSampling')).profile;
  const own = new Map(),
    from = new Map();
  const walk = (n, up) => {
    const k = name(n.callFrame);
    if (n.selfSize) {
      own.set(k, (own.get(k) || 0) + n.selfSize);
      const p = k + '  <  ' + up.slice(-3).reverse().join('  <  ');
      from.set(p, (from.get(p) || 0) + n.selfSize);
    }
    for (const c of n.children) walk(c, [...up, k]);
  };
  walk(heap.head, []);
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n);
  log(`${at}: kB a picture, by function. All: ${(([...own.values()].reduce((a, b) => a + b, 0) / N / 1024) | 0)}`);
  for (const [k, v] of top(own, 14)) log(`  ${(v / N / 1024).toFixed(1).padStart(7)}  ${k}`);
  log('  by the way there');
  for (const [k, v] of top(from, 10)) log(`  ${(v / N / 1024).toFixed(1).padStart(7)}  ${k}`);
  await page.send('Profiler.enable');
  await page.send('Profiler.setSamplingInterval', { interval: 250 });
  await page.send('Profiler.start');
  for (let i = 0; i < N / 30; i++) await go(30);
  const p = (await page.send('Profiler.stop')).profile,
    dt = p.timeDeltas,
    by = new Map(),
    id = new Map(p.nodes.map((n) => [n.id, n]));
  p.samples.forEach((s, i) => {
    const k = name(id.get(s).callFrame);
    by.set(k, (by.get(k) || 0) + dt[i]);
  });
  log(`${at}: ms a picture, by function`);
  for (const [k, v] of top(by, 22)) log(`  ${(v / N / 1000).toFixed(2).padStart(7)}  ${k}`);
  // and with everything a function calls: which part of the game it is. Only our own functions
  const self = new Map(), whole = new Map();
  p.samples.forEach((s, i) => self.set(s, (self.get(s) || 0) + dt[i]));
  const sum = (n, seen) => {
    const k = name(n.callFrame), first = /[.]js:/.test(k) && !/build\/three/.test(k) && !seen.has(k);
    if (first) seen.add(k);
    let ms = self.get(n.id) || 0;
    for (const c of n.children || []) ms += sum(id.get(c), seen);
    if (first) seen.delete(k), whole.set(k, (whole.get(k) || 0) + ms);
    return ms;
  };
  sum(p.nodes[0], new Set());
  log(`${at}: with what they call`);
  for (const [k, v] of top(whole, 40)) log(`  ${(v / N / 1000).toFixed(2).padStart(7)}  ${k}`);
};
