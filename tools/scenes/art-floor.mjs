// Does anybody dance through the floor? The lowest point of every creature under its own feet's height, standing and over the 4 s of its dance, in
// thousandths of its height. WHO=pelican,raptor   Prints whoever goes deeper than DEEP (30)
import { setup } from './model-lib.mjs';
export default async ({ page, log }) => {
  await page.play('none');
  await setup(page);
  const all = process.env.WHO ? process.env.WHO.split(',') : await page.eval(() => L.CORES),
    out = [];
  for (let i = 0; i < all.length; i += 5)
    out.push(
      ...(await page.eval(async (ids) => {
        const said = [],
          b = new L.THREE.Box3();
        for (const id of ids) {
          L.clear();
          const c = L.put(L.M.creature(rip.R, id), 0, 0, 0),
            low = () => (c.root.updateWorldMatrix(true, true), b.setFromObject(c.root, true), b.min.y - c.root.position.y);
          c.act('idle');
          c.settle();
          const still = low(),
            tall = b.max.y - b.min.y;
          c.act('happy');
          let worst = 9, at = 0;
          for (let k = 0; k < 270; k++) {
            rip.step(1 / 60);
            if (k % 6) continue;
            const y = low();
            if (y < worst) (worst = y), (at = k / 60);
          }
          said.push([id, Math.round((still / tall) * 1000), Math.round((worst / tall) * 1000), at.toFixed(1)]);
          await new Promise((ok) => setTimeout(ok));
        }
        return said;
      }, all.slice(i, i + 5))),
    );
  const deep = +(process.env.DEEP || 30);
  log('standing: ' + out.map((o) => o[0] + ' ' + o[1]).join(', '));
  log('too deep in the dance: ' + (out.filter((o) => -o[2] > deep).map((o) => `${o[0]} ${o[2]} at ${o[3]} s`).join(', ') || 'nobody'));
};
