// Somebody right before the lens: they have to turn see-through as a whole. The camera jumps up to one after the other, from far away.
// NEW=1: each of them has only just been made, as when somebody arrives late, and nobody has drawn them yet.
//   WHO=p02,p11 FAR=1.4,1,0.75,0.55 CITY=alley node tools/look.mjs tools/scenes/folk-lens.mjs --out previews/folk/lens
import fs from 'node:fs';
import path from 'node:path';
export default async ({ page, log }) => {
  const dir = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'previews/folk/lens',
    at = process.env.CITY || 'alley',
    FAR = (process.env.FAR || '1.5,1.1,0.9,0.75,0.6,0.45').split(',').map(Number);
  await page.play();
  await page.eval((at) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    S.data.settings.folk = {};
    void rip.go('roam', { at });
  }, at);
  for (
    let i = 0;
    i < 100 && !(await page.eval(() => !!rip.screen?.me && !!rip.screen.folk && rip.place.group.visible));
    i++
  )
    await page.run(0.05);
  await page.run(1);
  const { data, note } = await page.eval(
    async (FAR, who, fresh) => {
      const { view, folk } = rip.screen,
        c = document.createElement('canvas'),
        g = c.getContext('2d'),
        src = rip.R.r.domElement,
        W = 220,
        H = 200,
        note = [],
        follow = view.follow;
      let eye = null;
      view.follow = function (...a) {
        const o = follow.apply(this, a);
        eye?.();
        return o;
      };
      const l = who ? who.map((id) => folk.by[id]) : [...folk.people];
      c.width = W * FAR.length;
      c.height = H * l.length;
      const { Person } = await import('/js/rip/folk/person.js'),
        { paints } = await import('/js/rip/folk/joined.js');
      for (const [y, old] of l.entries()) {
        let p = old;
        if (fresh) {
          p = new Person(rip.R, old.me, rip.phys);
          for (const k of [
            'state',
            'behind',
            'ox',
            'oz',
            'px',
            'pz',
            'turn',
            'spot',
            'react',
            'stirAt',
            'first',
            'leans',
            'phys',
          ])
            p[k] = old[k];
          p.new = true;
          p.cut();
          folk.root.add(p.root);
          paints(rip.R, p.root);
          old.root.removeFromParent();
          folk.people[folk.people.indexOf(old)] = folk.by[p.id] = p;
        }
        for (const [x, far] of FAR.entries()) {
          eye = () => {
            const h = p.s,
              a = h.yaw + 0.5;
            rip.cam.position.set(h.x + Math.sin(a) * far, h.y + p.high - 0.1, h.z + Math.cos(a) * far);
            rip.cam.lookAt(h.x, h.y + p.high - 0.15, h.z);
            rip.cam.updateMatrixWorld();
          };
          for (let i = 0; i < 24; i++) rip.step(1 / 60);
          const solid = [];
          p.root.traverse((o) => {
            if (
              o.isMesh &&
              o.visible &&
              o.geometry.index?.count &&
              !o.userData.veil &&
              ![o.material].flat()[0].transparent
            )
              solid.push(o.name || o.type);
          });
          note.push(`${p.id} ${far} gone ${(p.gone || 0).toFixed(2)} ${p.one?.now} solid: ${solid.join(' ')}`);
          const cw = (src.height * W) / H;
          g.drawImage(src, (src.width - cw) / 2, 0, cw, src.height, x * W, y * H, W - 2, H - 2);
          g.fillStyle = '#fff';
          g.fillText(`${p.id} ${far} m, gone ${(p.gone || 0).toFixed(2)}`, x * W + 6, y * H + 14);
          await new Promise((r) => setTimeout(r));
        }
      }
      view.follow = follow;
      return { data: c.toDataURL('image/jpeg', 0.88).split(',')[1], note };
    },
    FAR,
    process.env.WHO?.split(','),
    !!process.env.NEW,
  );
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `lens-${at}.jpg`), Buffer.from(data, 'base64'));
  for (const n of note) log(n);
};
