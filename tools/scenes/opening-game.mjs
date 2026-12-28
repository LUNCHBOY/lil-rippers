// the opening in the game itself: SHOTS=orca:4,... WHO=p04 CORE=crab
export default async ({ page, shot, log }) => { await page.play('title');
  await page.eval(async (who, core) => { const { blank } = await import('/js/rip/words.js'); rip.save.first(who, { ...blank(), core, name: 'P' }); await rip.go('opening', { hold: true }); }, process.env.WHO, process.env.CORE);
  await page.eval(async () => { for (let i = 0; i < 400 && !rip.screen.now.vid; i++) await new Promise((r) => setTimeout(r, 50)); });
  const L = await page.eval((a) => { const S = rip.screen.now.tracks.shots, o = []; for (const q of a.split(',')) { const [k, m] = q.split(':'), s = S.find((s) => s.k === k); if (!s) { o.push([k, -1]); continue; } for (let i = 0; i < +m; i++) o.push([k, s.at + Math.floor((i + .5) * s.n / m), s.at]); } return o; }, process.env.SHOTS);
  for (const [k, f, at] of L) { if (f < 0) { log('no shot', k); continue; }
    await page.eval(async (f, at) => { const N = rip.screen.now, v = N.vid; for (let i = Math.max(0, f - 14); i <= f; i++) rip.screen.show(i); v.pause?.(); await new Promise((r) => { const d = () => r(); v.addEventListener('seeked', d, { once: true }); setTimeout(d, 2500); v.currentTime = (f + .5) / 60; }); await new Promise((r) => setTimeout(r, 60)); rip.screen.show(f); rip.step?.(1e-4); }, f, at);
    await shot(`${k}-${String(f).padStart(4, '0')}`); } };
