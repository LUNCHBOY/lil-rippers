// What of ours is drawn for the first time in the middle of a battle, and what that costs: every first draw of a toy or a creature, with its
// picture number, the phase and the milliseconds. Pictures with new programs too
export default async ({ page }) => {
  await page.play('title');
  await page.eval(() => rip.save.first('p01', { core: 'cat', name: 'Pickle' }));
  await page.play('battle', { seats: [{ person: 'p04' }, { person: 'p07' }], me: -1, seed: 11, skill: 0.8 });
  const got = await page.eval(async () => {
    const s = rip.screen.now,
      b = s.session.battle,
      r = rip.R.r,
      gl = r.getContext(),
      px = new Uint8Array(4),
      draw = r.renderBufferDirect,
      ours = new Map(),
      done = new Set(),
      out = [];
    let i = 0;
    const phase = () => `${i} (phase ${b.phase}${s.done ? ', over' : ''})`;
    s.rippers.forEach((m, k) => m.root.traverse((o) => o.isMesh && ours.set(o, `toy ${k} ${o.name}`)));
    s.pets.forEach((c, k) => c.root.traverse((o) => o.isMesh && ours.set(o, `creature ${k}`)));
    r.renderBufferDirect = function (c, sc, g, m, o, gr) {
      const a = performance.now();
      draw.call(r, c, sc, g, m, o, gr);
      const t = performance.now() - a,
        who = ours.get(o);
      if (who && !done.has(o.uuid + m.uuid)) {
        done.add(o.uuid + m.uuid);
        if (i > 3 || t > 5) out.push(`${phase()}: first ${who} ${m.type.slice(4, 9)}, ${t.toFixed(1)} ms`);
      }
    };
    const end = () => s.ended && s.done?.joy > 3;
    for (; i < 60 * 120 && !end(); i++) {
      const n = r.info.programs.length,
        a = performance.now();
      rip.step(1 / 60);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const t = performance.now() - a;
      if (r.info.programs.length > n || (t > 60 && i > 3)) out.push(`${phase()}: ${t.toFixed(0)} ms, ${r.info.programs.length - n} new programs ${r.info.programs.slice(n).map((p) => p.cacheKey.slice(0, 14))}`); // prettier-ignore
      if (i % 30 === 29) await new Promise((q) => setTimeout(q));
    }
    r.renderBufferDirect = draw;
    return out;
  });
  console.log(got.join('\n'));
};
