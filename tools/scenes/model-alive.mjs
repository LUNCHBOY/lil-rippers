// Does the paint stand up in a real battle? Two Lil Rippers with looks fight for 11 s of real time, a third with another finish lies in the bowl.
//   QUICK=1: only the time of the first picture. After any change to skin.js: "lost false" must be there, and no line about a program. LOOKS=0: plain looks, to compare the time
export default async ({ page, shot, wait, log }) => {
  await page.play('none');
  const plain = process.env.LOOKS === '0';
  log(
    await page.eval(async (plain) => {
      const { SAMPLES } = await import('/js/rip/words.js'),
        { RipperMesh } = await import('/js/rip/model/ripper.js'),
        looks = [{ pattern: 'kilim', sticker: 'umbrella', finish: 'jade' }, { pattern: 'waves', sticker: 'boat', finish: 'brass' }, { pattern: 'scales', sticker: 'comet', finish: 'glass' }]; // prettier-ignore
      const it = (i) => ({ ...SAMPLES[i], bond: 60, paint: { ...SAMPLES[i].paint, ...(plain ? {} : looks[i]) } });
      const t0 = performance.now(),
        one = new RipperMesh(rip.R, it(0));
      const t = performance.now();
      one.dispose?.();
      await rip.go('battle', { seats: [{ person: 'p04', ripper: it(0) }, { person: 'p07', ripper: it(1) }], me: -1, seed: 11, skill: 0.6, onEnd() {} }); // prettier-ignore
      const third = new RipperMesh(rip.R, it(2));
      rip.scene.add(third.root);
      third.root.position.set(0.5, 0.05, 0.3);
      rip.step(1 / 60);
      const gl = rip.R.r.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      rip.hold = false;
      return `one made in ${Math.round(t - t0)} ms, first picture after ${Math.round(performance.now() - t)} ms, lost ${gl.isContextLost()}`;
    }, plain),
  );
  for (let i = 0; i < (process.env.QUICK ? 0 : 4); i++) {
    await wait(2800);
    log(await page.eval(() => `lost ${rip.R.r.getContext().isContextLost()} on ${rip.name}, ${rip.R.r.info.programs.length} programs`)); // prettier-ignore
    if (i === 1 || i === 3) await shot((plain ? 'alive-plain-' : 'alive-') + i);
  }
  // who says something, and about which line: ours are called rip-skin, rip-worn, rip-sweep
  const said = await page.eval(() => {
    const gl = rip.R.r.getContext(),
      ext = gl.getExtension('WEBGL_debug_shaders');
    return rip.R.r.info.programs
      .map((p) => {
        const s = gl.getProgramInfoLog(p.program)?.trim(),
          n = s && +s.match(/\((\d+),/)?.[1];
        return s && `${p.name} ${p.cacheKey.match(/[a-z]+-[\w-]+/g)?.slice(0, 4).join(' ')}: ${s.slice(0, 130)}\n    ${ext?.getTranslatedShaderSource(p.fragmentShader).split('\n')[n - 1]?.trim().slice(0, 200)}`; // prettier-ignore
      })
      .filter(Boolean);
  });
  log(said.length ? 'SAID ' + said.join('\n') : 'nothing said about a program');
  const bad = [...page.logs, ...page.errors].filter((l) => /shader error|context/i.test(l));
  if (bad.length) log('BAD ' + bad.slice(0, 3).join('\n').slice(0, 900));
};
