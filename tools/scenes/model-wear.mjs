// The looks. ONLY=thumbs,gear,heads,finish,pattern,sticker
//   thumbs    every one as a small picture, 64 px and 128 px
//   gear      every crown, weight and tip at 64 points, larger, and as a dark shape
//   heads     every head there is with TOPPER=party,sunhat (up to four), from the front and from above, as on a seat
//   finish    every finish on three toys: near, at the size of a battle standing, and at full speed
//   pattern   every pattern on a crown with three arms and on one with a closed rim.    sticker   the same for the stickers
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  const t0 = Date.now(),
    say = (w) => {
      console.log(((Date.now() - t0) / 1000).toFixed(1), w, page.errors.length ? page.errors.slice(0, 4) : '');
      if (page.errors.some((e) => !/404/.test(e))) throw new Error('stopped at an error in the page');
    };
  await page.play('none');
  say('up');
  await setup(page);
  say('laid out');
  const only = (process.env.ONLY || 'thumbs,heads,finish,pattern,sticker').split(',');
  await page.eval(() => {
    L.sheet = () => {
      const cv = document.createElement('canvas'),
        x = cv.getContext('2d');
      cv.width = 1920;
      cv.height = 1080;
      cv.style.cssText = 'position:fixed;left:0;top:0;';
      x.fillStyle = '#f3e6d2';
      x.fillRect(0, 0, 1920, 1080);
      x.font = '11px sans-serif';
      return {
        cv,
        x,
        /** the middle of what the camera sees, `high` points of it, into a box */
        put(u, v, w, h, high, text) {
          const d = rip.R.r.domElement,
            W = (high * w) / h;
          x.drawImage(d, (d.width - W) / 2, (d.height - high) / 2, W, high, u, v, w - 2, h - 2);
          if (text) (x.fillStyle = '#fff'), x.fillText(text, u + 4, v + 12);
        },
      };
    };
    L.LOOKS = { pattern: L.W.PATTERNS, sticker: L.W.STICKERS, finish: L.W.FINISHES, topper: L.W.TOPPERS };
  });
  if (only.includes('thumbs')) {
    await page.eval(() => ((L.g = L.sheet()), (L.v = 4), 0));
    for (const one of ['pattern', 'sticker', 'finish', 'topper']) {
      await page.eval(async (slot) => {
        const g = L.g;
        let v = L.v;
        const ids = L.LOOKS[slot].filter((i) => i !== 'none');
        for (const [px, n] of [
          [64, 28],
          [96, 20],
        ].slice(0, slot === 'pattern' ? 2 : 1)) {
          // prettier-ignore
          ids.forEach((id, i) => {
            const u = 4 + (i % n) * (px + 4),
              w = v + Math.floor(i / n) * (px + 14);
            g.x.drawImage(L.M.partThumb(rip.R, slot, id, px), u, w);
            g.x.fillStyle = '#333';
            g.x.fillText(id, u, w + px + 9);
          });
          v += Math.ceil(ids.length / n) * (px + 14);
        }
        L.v = v;
        rip.ui.replaceChildren(g.cv);
      }, one);
      say(one);
    }
    await shot('wear-thumbs');
    say('thumbs');
  }
  if (only.includes('gear')) {
    // every crown, weight and tip: 64 points, 128 points, and as a dark shape
    await page.eval(async () => {
      const g = L.sheet(),
        { GEAR } = await import('/js/rip/model/gear.js');
      let v = 2;
      for (const slot of ['crown', 'weight', 'tip'])
        for (const [i, id] of Object.keys(GEAR[slot]).entries()) {
          const n = 9,
            u = 2 + (i % n) * 212,
            w = v + Math.floor(i / n) * 114;
          for (const [px, x, o] of [[64, 0, {}], [100, 64, {}], [44, 164, { dark: true }]]) g.x.drawImage(L.M.partThumb(rip.R, slot, id, px, o), u + x, w); // prettier-ignore
          g.x.fillStyle = '#333';
          g.x.fillText(id, u, w + 76);
          if (i === Object.keys(GEAR[slot]).length - 1) v = w + 116;
        }
      // and worn: the new weights and crowns on a whole one
      const worn = [...['pretzel', 'buoy', 'balloon', 'boulder', 'teacup', 'mug'].map((weight) => ({ weight })), ...['thorn', 'anchor', 'umbrella', 'lotus'].map((crown) => ({ crown }))]; // prettier-ignore
      worn.forEach((q, i) => g.x.drawImage(L.M.thumb(rip.R, { ...L.W.SAMPLES[0], ...q }, 188), 2 + i * 191, 880));
      rip.ui.replaceChildren(g.cv);
    });
    await shot('wear-gear');
    say('gear');
  }
  if (only.includes('heads')) {
    const tops = (process.env.TOPPER || 'party,sunhat').split(',');
    await page.eval(
      async (tops, who) => {
        const g = L.sheet(),
          ids = who || L.CORES,
          n = 12,
          w = 160,
          per = tops.length * 2,
          h = 1080 / (Math.ceil(ids.length / n) * per);
        for (const [i, core] of ids.entries())
          for (const [t, topper] of tops.entries()) {
            L.clear();
            const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.SAMPLES[i % 3], core, paint: { ...L.W.SAMPLES[i % 3].paint, topper } }), 0, 0, 0); // prettier-ignore
            m.facing = 0.25;
            for (let k = 0; k < 20; k++) m.pose({ angle: k, spin: 0.8 }), rip.step(1 / 60);
            for (const [q, p] of [
              [0, [0, 0.22, 0.62]],
              [1, [0, 0.62, 0.45]],
            ]) {
              // prettier-ignore
              L.cam(p, [0, 0.155, 0], 26);
              rip.R.render();
              g.put((i % n) * w, (Math.floor(i / n) * per + t * 2 + q) * h, w, h, 900, q ? '' : core);
            }
            await new Promise((ok) => setTimeout(ok));
          }
        rip.ui.replaceChildren(g.cv);
      },
      tops,
      process.env.WHO?.split(','),
    );
    await shot('wear-heads-' + tops.join('-'));
    say('heads');
  }
  if (only.includes('finish')) {
    await page.eval(async () => {
      const g = L.sheet(),
        F = L.LOOKS.finish,
        w = 1920 / F.length;
      for (const [c, finish] of F.entries())
        for (const [r, [n, spin, high, h, side]] of [
          [0, 0, 460, 200],
          [1, 0, 460, 200],
          [0, 0.9, 460, 200],
          [0, 0, 900, 120, 1],
          [0, 0.9, 900, 120, 1],
          [1, 0.9, 900, 120, 1],
          [2, 0.9, 900, 120, 1], // prettier-ignore
        ].entries()) {
          L.clear();
          const s = L.W.SAMPLES[n],
            m = L.put(new L.M.RipperMesh(rip.R, { ...s, paint: { ...s.paint, sticker: 'none', finish } }), 0, 0, 0);
          for (let k = 0; k < 20; k++) m.pose({ angle: spin ? k : 0.4, spin }), rip.step(1 / 60);
          if (side) L.cam([0, 0.98, 1.3], [0, 0.08, 0], 36);
          else L.cam([0, 0.55, 0.62], [0, 0.07, 0], 34);
          rip.R.render();
          const y = r < 3 ? r * 200 : 600 + (r - 3) * 120;
          // the lower rows are as many points as in a battle
          g.put(c * w, y, w, h, side ? h : 680, r ? '' : finish);
        }
      rip.ui.replaceChildren(g.cv);
    });
    await shot('wear-finish');
    say('finish');
  }
  for (const slot of ['pattern', 'sticker'])
    if (only.includes(slot)) {
      await page.eval(async (slot) => {
        const g = L.sheet(),
          F = L.LOOKS[slot].filter((i) => i !== 'none' && i !== 'plain'),
          n = slot === 'pattern' ? 9 : 15,
          crowns = ['trio', 'ring'],
          w = 1920 / n,
          h = 1080 / (Math.ceil(F.length / n) * 2);
        for (const [i, id] of F.entries())
          for (const [r, crown] of crowns.entries()) {
            L.clear();
            const s = L.W.SAMPLES[i % 2 ? 0 : 1],
              m = L.put(new L.M.RipperMesh(rip.R, { ...s, crown, paint: { ...s.paint, pattern: 'plain', sticker: 'none', [slot]: id } }), 0, 0, 0); // prettier-ignore
            for (let k = 0; k < 6; k++) m.pose({ angle: 0, spin: 0 }), rip.step(1 / 60);
            L.cam([0, 0.8, 0.5], [0, 0.07, 0], 24);
            rip.R.render();
            g.put((i % n) * w, (Math.floor(i / n) * 2 + r) * h, w, h, 1000, r ? '' : id);
          }
        rip.ui.replaceChildren(g.cv);
      }, slot);
      await shot('wear-' + slot);
      say(slot);
    }
};
