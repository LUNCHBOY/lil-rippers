// The people of the cup, cut out, in every way they move
import { CAST } from '../../game/js/cast/index.js';
export default async ({ page, shot }) => {
  await page.play();
  const show = async (name, who, acts, o = {}) => {
    await page.eval(
      async (who, acts, o) => {
        const { reel, who: find } = await import('/js/rip/cup/people.js');
        const d = document.createElement('div');
        d.style.cssText =
          'position:fixed;inset:0;background:#5b3b6b;display:flex;flex-wrap:wrap;align-content:flex-start;gap:4px;z-index:9';
        for (const a of acts)
          for (const w of who) {
            const f = reel(rip.R, find(w), { act: a, w: 300, h: 340, n: 1, ...o });
            await f.ready;
            f.canvas.style.cssText = 'height:176px;background:#7a4d86';
            d.append(f.canvas);
          }
        rip.ui.replaceChildren(d);
      },
      who,
      acts,
      o,
    );
    await shot('people-' + name);
  };
  // every face as it is on the Versus card, three moments of its movement, and as the winner: nobody may look sly or cross
  const all = process.env.WHO ? process.env.WHO.split(',') : CAST.map((p) => p.id); // at most 14 fit into one picture of pairs
  for (let k = 0; k < all.length; k += 7) {
    const n = 'abcdefgh'[k / 7],
      part = all.slice(k, k + 7);
    await page.eval(async (ids) => {
      const { reel, who } = await import('/js/rip/cup/people.js'),
        { poses } = await import('/js/rip/cup/versus.js'),
        { rival } = await import('/js/rip/cup/rivals.js'),
        d = document.createElement('div');
      d.style.cssText =
        'position:fixed;inset:0;background:#3a2c5e;display:grid;grid-template-columns:repeat(7,1fr);z-index:9';
      const put = (f, i) => {
        const c = Object.assign(document.createElement('canvas'), { width: f.w, height: f.w });
        c.getContext('2d').drawImage(f.canvas, i * f.w, 0, f.w, f.w, 0, 0, f.w, f.w);
        c.style.cssText = 'width:100%';
        d.append(c);
      };
      const F = ids.map((id, i) => poses(rip, { ...rival(id, 'alley') }, i % 2)),
        W = ids.map((id) =>
          reel(rip.R, who(id), {
            act: 'big',
            n: 2,
            fps: 3,
            w: 500,
            h: 560,
            mid: 0.8,
            tall: 0.7,
            start: 0.5,
            mood: 'cupJoy',
          }),
        );
      await Promise.all([...F, ...W].map((f) => f.ready));
      for (const i of [0, 3]) F.forEach((f) => put(f, i));
      W.forEach((f) => put(f, 1));
      rip.ui.replaceChildren(d);
    }, part);
    await shot('faces-' + n);
  }
  // everybody with their Lil Ripper: does its paint go with what they wear?
  await page.eval(async (ids) => {
    const { reel, who } = await import('/js/rip/cup/people.js'),
      { ground } = await import('/js/rip/cup/versus.js'),
      { rival } = await import('/js/rip/cup/rivals.js'),
      { thumb } = await import('/js/rip/ui/deps.js'),
      { copy } = await import('/js/rip/cup/board.js'),
      d = document.createElement('div');
    d.style.cssText =
      'position:fixed;inset:0;display:grid;grid-template-columns:repeat(7,1fr);grid-template-rows:1fr 1fr;z-index:9';
    for (const id of ids) {
      const f = reel(rip.R, who(id), { act: 'wave', n: 1, w: 420, h: 560, mid: 0.62, tall: 0.86 }),
        c = document.createElement('div'),
        t = copy(thumb(rip.R, rival(id, 'alley').ripper, 256));
      await f.ready;
      c.style.cssText = `position:relative;overflow:hidden;background:${ground(who(id))}`;
      f.canvas.style.cssText = 'position:absolute;left:50%;top:0;height:100%;transform:translateX(-50%)';
      t.style.cssText = 'position:absolute;left:14%;bottom:0;width:72%';
      c.append(f.canvas, t);
      d.append(c);
    }
    rip.ui.replaceChildren(d);
  }, all);
  await shot('pairs');
  if (process.env.FACES) return;
  await show(
    'all',
    all,
    ['', 'clap'],
    {},
  );
  await show('act', ['p01', 'p07', 'p09', 'p14'], ['clap', 'big', 'pump', 'comeon', 'wave', 'groove'], {});
  await show('strip', ['p02', 'p07', 'p14'], ['clap'], { n: 7, fps: 14, w: 240, h: 280 });
};
