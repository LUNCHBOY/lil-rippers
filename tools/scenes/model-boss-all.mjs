// The ten of the Riplords and six everybody knows, side by side: the toy, then the whole toy and the creature alone at 64 px in colour and in
// black. Hard to look at, that is what it is for. Use --size 1440x960. WHO=fox,xolo shows only those
import { bosses } from './model-boss-lib.mjs';
export default async ({ page, shot }) => {
  await bosses(page);
  const who = process.env.WHO?.split(',') || [];
  for (const part of who.length ? [0] : [0, 1]) {
    await page.eval(
      async (part, who) => {
        const [cv, x] = L.sheet(1440, 960),
          old = { cat: 'trio', bulldog: 'hammer', colibri: 'petal', horse: 'saw', pelican: 'wing', puffer: 'ring' },
          paint = { a: '#f2552c', b: '#fff1d6', c: '#3f4bd1', pattern: 'halves', sticker: 'none' },
          list = who.length ? who : [...L.BOSSES, ...Object.keys(old)].slice(part * 8, part * 8 + 8);
        for (const [i, id] of list.entries()) {
          const X = (i % 4) * 360,
            Y = Math.floor(i / 4) * 480,
            r = old[id] ? { ...L.W.blank(), core: id, crown: old[id], paint } : L.boss(id);
          L.clear();
          const m = L.put(new L.M.RipperMesh(rip.R, r), 0, 0, 0);
          m.root.rotation.y = 0.12;
          L.cam([0, 0.4, 0.62], [0, 0.125, 0], 37);
          for (let k = 0; k < 20; k++) await new Promise((ok) => setTimeout(ok)), m.pose({ angle: 0, spin: 0 }), rip.step(1 / 30); // prettier-ignore
          const d = rip.R.r.domElement,
            sh = d.height,
            sw = (sh * 358) / 380;
          x.drawImage(d, (d.width - sw) / 2, 0, sw, sh, X, Y, 358, 380);
          const black = document.createElement('canvas').getContext('2d');
          black.canvas.width = black.canvas.height = 64;
          black.drawImage(L.M.thumb(rip.R, r, 64), 0, 0, 64, 64);
          black.globalCompositeOperation = 'source-in';
          black.fillStyle = '#1b1530';
          black.fillRect(0, 0, 64, 64);
          for (const [j, c] of [L.M.thumb(rip.R, r, 64), black.canvas, L.M.partThumb(rip.R, 'core', id, 64), L.M.partThumb(rip.R, 'core', id, 64, { dark: true })].entries()) x.drawImage(c, X + 20 + j * 82, Y + 398, 64, 64); // prettier-ignore
        }
        rip.ui.replaceChildren(cv);
      },
      part,
      who,
    );
    await shot(`all-${part + 1}`);
  }
};
