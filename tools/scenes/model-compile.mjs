// Does the paint of a Lil Ripper compile here? Every kind of it once, on one toy. Stops with the reason if not. A few seconds
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  const bad = await page.eval(async () => {
    const r = rip.R.r,
      out = [],
      W = L.W.SAMPLES[0],
      m = L.put(new L.M.RipperMesh(rip.R, W), 0, 0, 0);
    L.cam([0, 0.55, 0.62], [0, 0.07, 0], 34);
    for (const [spin, finish, pattern, sticker, topper] of [
      [0, 'clay', 'halves', 'star', 'none'],
      [1, 'clay', 'halves', 'star', 'none'],
      [0, 'wood', 'tiles', 'boat', 'party'],
      [1, 'pearl', 'plain', 'none', 'none'],
      [0, 'jade', 'kilim', 'crest_alley', 'crown'], // prettier-ignore
    ]) {
      m.set({ ...W, paint: { ...W.paint, finish, pattern, sticker, topper } });
      for (let k = 0; k < 20; k++) m.pose({ angle: k, spin }), rip.step(1 / 60);
      rip.R.render();
      r.getContext().finish();
      if (r.getContext().isContextLost()) out.push('context lost at ' + finish);
    }
    for (const p of r.info.programs) if (p.diagnostics && !p.diagnostics.runnable) out.push(p.name + ' ' + p.diagnostics.programLog); // prettier-ignore
    return out;
  });
  const e = [...bad, ...page.errors.filter((x) => !/404/.test(x))];
  if (e.length) throw new Error(e.join('\n').slice(0, 3000));
  await shot('compile');
  console.log('it compiles');
};
