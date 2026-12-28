// The bar: people and rippers on one sheet, in the same light, as large as each other on the picture. A ripper has to hold up next to a person.
//   WHO=cat,crab  rippers (cat:bramble in the toy: with that crown)   FOLK=p04,p01  people   VIEW=face,figure,toy   ACT=idle   TURN=.35   COLS=5   NAME=sheet   Use --size 1920x1080
import { setup } from './model-lib.mjs';
export default async ({ page, shot, log }) => {
  const E = process.env,
    who = (E.WHO || 'cat,crab,gull,puffer,bulldog').split(',').filter(Boolean),
    folk = (E.FOLK ?? 'p04,p01').split(',').filter(Boolean),
    cols = +E.COLS || 5;
  await page.play('none');
  await setup(page);
  for (const view of (E.VIEW || 'face').split(',')) {
    const said = await page.eval(
      async (who, folk, view, act, turn, cols) => {
        const { Person } = await import('/js/rip/folk/person.js'),
          { CAST } = await import('/js/cast/index.js'),
          all = [...folk.map((id) => ['folk', id]), ...who.map((id) => ['rip', id])],
          rows = Math.ceil(all.length / cols),
          w = Math.floor(1920 / cols),
          h = Math.floor(1080 / rows),
          cv = document.createElement('canvas'),
          x = cv.getContext('2d'),
          out = [];
        cv.width = 1920;
        cv.height = 1080;
        cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%';
        for (const [i, [kind, id]] of all.entries()) {
          L.clear();
          let mid, tall, step, gone = () => {};
          if (kind === 'folk') {
            const n = CAST.find((c) => c.id === id);
            if (!n) { out.push('nobody: ' + id); continue; } // prettier-ignore
            const p = new Person(rip.R, n);
            rip.scene.add(p.root);
            p.go(L.S.x, L.S.y, L.S.z, turn, 0, 0);
            step = () => p.draw(1 / 60, rip.cam, { left: 9, made: 0 });
            gone = () => p.dispose();
            const f = view === 'figure' ? 1 : 0.3;
            tall = p.tall * f * 1.12;
            mid = view === 'figure' ? p.tall * 0.5 : p.tall * 0.86;
          } else if (view === 'toy') {
            const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.blank(), core: id.split(':')[0], ...(id.includes(':') && { crown: id.split(':')[1] }) }), 0, 0, 0);
            m.root.rotation.y = turn * 0.5;
            step = () => m.pose({ angle: 0, spin: 0 });
            (tall = Math.max(0.24, (0.3 * h) / w)), (mid = 0.11);
          } else {
            const c = L.put(L.M.creature(rip.R, id), 0, 0, 0);
            c.root.rotation.y = turn;
            c.act(act);
            c.settle();
            c.root.updateWorldMatrix(true, true);
            step = () => {};
            const b = new L.THREE.Box3().setFromObject(view === 'face' ? c.head : c.root);
            tall = Math.max(b.max.y - b.min.y, ((b.max.x - b.min.x) * h) / w) * 1.1;
            mid = (b.max.y + b.min.y) / 2 - L.S.y;
          }
          const fov = 20,
            // the cell is cut out of the middle of the picture: so much of its height
            H = rip.R.r.domElement.height,
            W = rip.R.r.domElement.width,
            far = ((tall / 2 / Math.tan((fov * Math.PI) / 360)) * 1080) / h,
            up = view === 'toy' ? 0.75 : 0.1;
          L.cam([0, mid + far * up * (view === 'toy' ? 0.7 : 1), far * (view === 'toy' ? 0.72 : 1)], [0, mid, 0], fov);
          // the walls of the room between the camera and them are cut away
          rip.cam.near = Math.max(0.02, far - 1.1);
          rip.cam.updateProjectionMatrix();
          for (let k = 0; k < (kind === 'folk' ? 30 : 8); k++) step(), rip.step(1 / 60);
          const sh = (H * h) / 1080,
            sw = (H * w) / 1080;
          x.drawImage(rip.R.r.domElement, (W - sw) / 2, (H - sh) / 2, sw, sh, (i % cols) * w, Math.floor(i / cols) * h, w - 3, h - 3);
          x.font = '20px sans-serif';
          x.fillStyle = '#1e1b45';
          x.fillText(id, (i % cols) * w + 10, Math.floor(i / cols) * h + 26);
          gone();
          await new Promise((ok) => setTimeout(ok));
        }
        L.clear();
        rip.ui.replaceChildren(cv);
        return out;
      },
      who, folk, view, E.ACT || 'idle', +(E.TURN || 0.35), cols,
    );
    if (said.length) log(said.join(' '));
    await shot(`${E.NAME || 'bar'}-${view}`);
  }
};
