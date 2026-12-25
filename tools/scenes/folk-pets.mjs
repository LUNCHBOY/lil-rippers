// The cat and the two dogs from the side, moment after moment: a strip for each thing they do.
//   ONLY=cat,along,stroll,luna,pet   TAG=now   node tools/look.mjs tools/scenes/folk-pets.mjs --out previews/folk/pets
import fs from 'node:fs';
import path from 'node:path';
const ALL = {
  cat: { at: 'alley', step: 0.07, eye: [1.5, 0.5] },
  catsits: { at: 'alley', step: 0.16, eye: [1.3, 0.45], late: true },
  hello: { at: 'home', dog: 'ichi', do: 'hello', from: [1.2, 2.9], you: [-1.6, 2.9], step: 0.22 },
  along: { at: 'home', dog: 'ichi', do: 'along', from: [2.2, 2.9], you: [-2.4, 2.9], step: 0.1 },
  stroll: { at: 'home', dog: 'ichi', do: 'stroll', from: [0, 3.4], you: [3.4, 3.4], step: 0.5 },
  rest: { at: 'home', dog: 'ichi', do: 'rest', from: [0, 3.4], you: [3.4, 3.4], step: 0.45 },
  pet: { at: 'home', dog: 'ichi', do: 'along', from: [-0.6, 2.9], you: [0.2, 2.9], step: 0.24, stroke: true },
  luna: { at: 'home', dog: 'luna', do: 'stretch', you: [3, 3], step: 0.85 },
};
export default async ({ page, log }) => {
  const only = (process.env.ONLY || Object.keys(ALL).join(',')).split(','),
    tag = process.env.TAG || 'now',
    dir = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'previews/folk/pets';
  await page.play('title');
  fs.mkdirSync(dir, { recursive: true });
  let was = null;
  for (const name of only) {
    const q = ALL[name];
    if (q.at !== was)
      await page.eval(async (at) => {
        const { default: Folk } = await import('/js/rip/folk/folk.js');
        await rip.visit(at);
        await rip.go('nothing').catch(() => {});
        rip.ui.replaceChildren();
        rip.save.data.settings.folk = {};
        window.you = { x: 0, y: 0, z: 60, yaw: 0, vx: 0, vz: 0 };
        window.folk = new Folk(rip, rip.place, { me: 'p01', now: 100 });
        for (let i = 0; i < 400 && (i < 60 || (at === 'home' && folk.dogs?.list.length !== 2)); i++)
          folk.update(1 / 60, you), await new Promise((r) => setTimeout(r));
      }, q.at);
    was = q.at;
    const { data, note } = await page.eval(async (q) => {
      const W = 220,
        H = 200,
        c = document.createElement('canvas'),
        g = c.getContext('2d'),
        src = rip.R.r.domElement,
        cam = rip.cam;
      c.width = W * 6;
      c.height = H * 2;
      let who;
      if (q.dog) {
        const d = folk.dogs.of(q.dog);
        Object.assign(you, { x: q.you[0], z: q.you[1] });
        if (q.from) (d.s.x = q.from[0]), (d.s.z = q.from[1]), (d.s.yaw = -1.57), (d.gone = true);
        folk.dogs.next(d, q.do, 30);
        if (q.do === 'stretch') d.long = 2.4;
        who = () => d.s;
      } else {
        // just before it goes, or just before it arrives
        const l = folk.catday.stops,
          k = l.findIndex((s, i) => i && s[1] !== l[i - 1][1]),
          o = {};
        let t = l[k][0] - 30;
        while (!folk.catday.where(t, o).run && t < l[k][0]) t += 0.02;
        folk.now = q.late ? l[k][0] - 0.9 : t - 0.1;
        who = () => folk.catday.where(folk.now, o);
      }
      const see = () => {
        const s = who(),
          [far, up] = q.eye || [1.75, 0.7];
        // from the side with more room
        window.side ??= [1.57, -1.57].map((a) => [rip.phys.ray(s.x, s.y + 0.6, s.z, Math.sin(s.yaw + a), 0, Math.cos(s.yaw + a), 4, 0, 0, 'sight'), s.yaw + a]).sort((a, b) => b[0] - a[0])[0][1]; // prettier-ignore
        const yaw = window.side;
        rip.R.setLens(34, 0);
        cam.position.set(s.x + Math.sin(yaw) * far, s.y + up, s.z + Math.cos(yaw) * far);
        cam.lookAt(s.x, s.y + 0.2, s.z);
        cam.updateMatrixWorld();
        rip.focus.position.set(s.x, s.y + 0.3, s.z);
      };
      window.side = undefined;
      const go = (sec) => {
        for (let n = Math.max(1, Math.round(sec * 60)); n--; ) see(), folk.update(1 / 60, you);
      };
      go(q.dog ? 0.1 : 0.02);
      if (q.stroke) folk.dogs.stroke(q.dog);
      const ys = [];
      for (let k = 0; k < 12; k++) {
        go(q.step);
        if (!q.dog) window.side = who().yaw + 1.57;
        see();
        rip.R.render(0.0001, rip.focus);
        const cw = (src.height * W) / H;
        g.drawImage(src, (src.width - cw) / 2, 0, cw, src.height, (k % 6) * W, Math.floor(k / 6) * H, W - 2, H - 2);
        ys.push(who().x.toFixed(2) + ',' + who().z.toFixed(2));
        await new Promise((r) => setTimeout(r));
      }
      return { data: c.toDataURL('image/jpeg', 0.88).split(',')[1], note: ys.join(' ') };
    }, q);
    fs.writeFileSync(path.join(dir, `${tag}-${name}.jpg`), Buffer.from(data, 'base64'));
    log(name, note);
  }
};
