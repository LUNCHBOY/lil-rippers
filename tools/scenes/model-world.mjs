// The nine of the five new places under the magnifying glass. SHEET=beside (all nine and six others), dark (the same, dark, and 64 px small),
// close (as model-tour: toy, dealt, battle sizes, figure; WHO=.. four to a sheet), moods (every face; WHO=..), dance (16 moments; WHO=..).
// Use --size 1920x1200
import { setup } from './model-lib.mjs';
export default async ({ page, shot }) => {
  await page.play('none');
  await setup(page);
  await page.eval(async () => {
    document.querySelector('#c')?.addEventListener('webglcontextlost', () => console.log('the graphics card gave up'));
    L.WORLD = (await import('/js/rip/model/world-heads.js')).WORLD;
    /** time goes on for what stands there. Only the last moment is drawn: the rest of the game is slow to draw */
    L.on = (k, each) => {
      for (let i = 1; i < k; i++) each?.(i), L.all.forEach((o) => o.update?.(1 / 60));
      each?.(k);
      rip.step(1 / 60);
    };
    L.sheet = () => {
      const cv = document.createElement('canvas');
      cv.width = 1920;
      cv.height = 1200;
      cv.style.cssText = 'position:fixed;left:0;top:0;';
      const x = cv.getContext('2d');
      x.fillStyle = '#e9d3b4';
      x.fillRect(0, 0, 1920, 1200);
      /** the middle of the picture, sw x sh of it, to a place on the sheet */
      const snap = (sw, sh, X, Y, w = sw, h = sh) => {
        const d = rip.R.r.domElement;
        x.drawImage(d, (d.width - sw) / 2, (d.height - sh) / 2, sw, sh, X, Y, w - 2, h - 2);
      };
      return { cv, x, snap, show: () => rip.ui.replaceChildren(cv) };
    };
    L.toy = (core, r = 0) => {
      L.clear();
      const m = L.put(new L.M.RipperMesh(rip.R, { ...L.W.SAMPLES[r % 3], core }), 0, 0, 0);
      m.root.rotation.y = 0.12;
      return [m, (k, spin) => L.on(k, (i) => m.pose({ angle: spin ? i : 0, spin }))];
    };
  });
  /** one after the other in short steps: one long one is too much for a busy computer. Says where it stopped */
  const each = async (list, fn, ...a) => {
    for (const [i, core] of list.entries())
      await page.eval(fn, i, core, ...a).catch((e) => {
        throw new Error(`at ${core}: ${e.message} (${page.logs.slice(-3).join(' | ')})`);
      });
    await page.eval(() => L.q.show());
  };
  const who = (process.env.WHO || (await page.eval(() => L.WORLD)).join()).split(',');
  for (const sheet of (process.env.SHEET || 'beside').split(',')) {
    // the city behind takes long to draw and is only wanted where they stand beside the others
    if (sheet !== 'beside')
      await page.eval(() => {
        L.clear();
        for (const o of rip.scene.children) {
          let light = o === rip.focus || o === rip.cam;
          o.traverse((q) => (light ||= q.isLight));
          if (!light) o.visible = false;
        }
      });
    if (sheet === 'beside' || sheet === 'dark') {
      const six = (process.env.SIX || 'cat,bulldog,sealion,raccoon,goat,frog').split(',');
      for (const dark of sheet === 'dark' ? [true] : [false]) {
        await page.eval(() => ((L.q = L.sheet()), 0));
        await each(
          [...who, ...six],
          async (i, core, dark) => {
            const q = L.q,
              X = (i % 5) * 384,
              Y = Math.floor(i / 5) * 400;
            if (dark) {
              q.x.drawImage(L.M.partThumb(rip.R, 'core', core, 300, { dark: true }), X, Y + 40, 300, 300);
              q.x.drawImage(L.M.partThumb(rip.R, 'core', core, 64, { dark: true }), X + 306, Y + 60, 64, 64);
              q.x.drawImage(L.M.partThumb(rip.R, 'core', core, 64), X + 306, Y + 200, 64, 64);
            } else {
              const [, run] = L.toy(core);
              L.cam([0, 0.42, 0.62], [0, 0.135, 0], 34);
              run(40, 0);
              q.snap(691, 720, X, Y, 384, 400);
            }
          },
          dark,
        );
        await shot(dark ? 'world-dark' : 'world-toys');
      }
      continue;
    }
    const per = sheet === 'moods' ? 5 : 4;
    for (let n = 0; n < who.length; n += per) {
      await page.eval(() => ((L.q = L.sheet()), 0));
      await each(
        who.slice(n, n + per),
        async (r, core, sheet) => {
          const q = L.q,
            at = new L.THREE.Vector3();
          if (sheet === 'close') {
            const [m, run] = L.toy(core, r);
            L.cam([0, 0.42, 0.62], [0, 0.14, 0], 46);
            run(34, 0);
            q.snap(320, 300, 0, r * 300);
            m.react('dealt', { x: r % 2 ? -1 : 1, z: 0.6 });
            run(11, 0.8);
            q.snap(320, 300, 320, r * 300);
            L.cam([0, 0.98, 1.3], [0, 0.08, 0], 36);
            m.react('');
            run(40, 0.8);
            q.snap(160, 150, 640, r * 300);
            m.react('took', { x: 1, z: 0.4 });
            run(10, 0.8);
            q.snap(160, 150, 800, r * 300);
            m.react('dealt', { x: -1, z: 0.4 });
            run(10, 0.8);
            q.snap(160, 150, 640, r * 300 + 150);
            m.react('');
            run(30, 0);
            q.snap(160, 150, 800, r * 300 + 150);
          }
          L.clear();
          const c = L.put(L.M.creature(rip.R, core), 0, 0, 0);
          c.root.rotation.y = sheet === 'moods' ? 0.12 : sheet === 'dance' ? 0 : 0.3;
          if (sheet === 'close') {
            L.cam([0, 0.34, 1.25], [0, 0.165, 0], 60);
            for (const [i, act] of ['idle', 'attack', 'happy'].entries()) {
              c.act(act);
              L.on(50);
              q.snap(427, 400, 960 + i * 320, r * 300, 320, 300);
            }
          }
          if (sheet === 'moods')
            for (const [i, face] of ['idle', 'smug', 'happy', 'angry', 'attack', 'wide'].entries()) {
              c.act(['happy', 'angry', 'attack'].includes(face) ? face : 'idle').face(face);
              L.on(55);
              for (let k = 0; k < 20 && c.skin.u.uEye2.value.z < 0; k++) c.update(1 / 60);
              c.head.getWorldPosition(at).sub(L.S);
              L.cam([at.x, at.y + 0.16, at.z + 0.92], [at.x, at.y + 0.015, at.z], 42);
              rip.step(0);
              q.snap(427, 320, i * 320, r * 240, 320, 240);
            }
          if (sheet === 'dance') {
            L.cam([0, 0.34, 1.25], [0, 0.2, 0], 60);
            c.act('celebrate');
            L.on(21);
            for (let i = 0; i < 16; i++) {
              L.on(15);
              q.snap(864, 540, (i % 8) * 240, r * 300 + Math.floor(i / 8) * 150, 240, 150);
            }
          }
        },
        sheet,
      );
      await shot(`world-${sheet}-${process.env.NAME || n / per + 1}`);
    }
  }
};
