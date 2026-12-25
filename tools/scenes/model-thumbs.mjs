// The small pictures: whole ones at 240, 120 and 60 px, every part, the dark ones nobody owns yet, and how long they take
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  const ms = await page.eval(() => {
    const { M, W } = L,
      R = rip.R,
      box = document.createElement('div'),
      row = () => box.appendChild(Object.assign(document.createElement('div'), { style: 'display:flex;gap:10px;align-items:center;margin:6px' })), // prettier-ignore
      add = (to, c, px) => ((c.style.cssText = `width:${px}px;height:${px}px`), to.append(c)),
      who = [
        ...W.SAMPLES,
        { ...W.blank(), core: 'octopus', crown: 'hook', weight: 'halo', tip: 'wheel', paint: { a: '#8fe3cf', b: '#e8447a', c: '#ffd56b', pattern: 'plain', sticker: 'none' } }, // prettier-ignore
        { ...W.blank(), core: 'gull', crown: 'wing', weight: 'feather', tip: 'needle', paint: { a: '#fff1d6', b: '#3f4bd1', c: '#ff7a59', pattern: 'plain', sticker: 'none' } }, // prettier-ignore
        { ...W.blank(), core: 'bulldog', crown: 'hammer', weight: 'brick', tip: 'rubber', paint: { a: '#1e1b45', b: '#4a2747', c: '#ffd56b', pattern: 'plain', sticker: 'none' } }, // prettier-ignore
      ].slice(0, 6);
    box.style.cssText = 'position:fixed;inset:0;background:#fff1d6;z-index:99';
    const t0 = performance.now();
    for (const px of [240, 120, 60]) {
      const r = row();
      for (const w of who) add(r, M.thumb(R, w, px), px);
    }
    const t1 = performance.now();
    for (const dark of [false, true])
      for (const slots of [
        ['crown', 'core'],
        ['weight', 'tip', 'cord'],
      ]) {
        const r = row();
        for (const slot of slots) for (const id of W.IDS[slot]) add(r, M.partThumb(R, slot, id, 80, { dark }), 80);
      }
    const t2 = performance.now();
    rip.ui.replaceChildren(box);
    return [t1 - t0, t2 - t1].map(Math.round);
  });
  console.log('18 whole ones and 66 parts took', ms.join(' and '), 'ms, shapes included');
  await shot('thumbs');
};
