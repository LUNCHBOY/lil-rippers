// Is a face still friendly when it is seen from above? Faces of people whose rest is REST (grin), level and from 25, 45 degrees up, at rest and in moods.
//
//   NAME=x node tools/look.mjs tools/scenes/face-angles.mjs --out previews/faces      WHO=p06,mexico-tito  MOODS=rest,happy,grin
import fs from 'node:fs';
import path from 'node:path';
const env = process.env;
export default async ({ page, log }) => {
  await page.play('title');
  const data = await page.eval(
    async ({ WHO, MOODS }) => {
      const { Person } = await import('/js/rip/folk/person.js'),
        { NEIGHBOURS } = await import('/js/rip/folk/neighbours.js'),
        { CAST } = await import('/js/cast/index.js'),
        { more } = await import('/js/rip/cities/mexico/more.js'),
        all = [...CAST, ...NEIGHBOURS, ...more(new Proxy({}, { get: () => '#b9805a' })).people],
        W = 220,
        UP = [0, 25, 45],
        c = document.createElement('canvas'),
        g = c.getContext('2d');
      rip.ui.replaceChildren();
      rip.place.group.visible = false;
      if (rip.bowl) rip.bowl.visible = false;
      c.width = W * UP.length * MOODS.length;
      c.height = W * WHO.length;
      g.font = '13px sans-serif';
      for (let r = 0; r < WHO.length; r++) {
        const who = all.find((q) => q.id === WHO[r]),
          p = new Person(rip.R, who, rip.phys);
        rip.scene.add(p.root);
        for (let m = 0; m < MOODS.length; m++) {
          UP.forEach((u, k) => {
            const a = (u * Math.PI) / 180,
              y = p.tall * 0.9,
              d = 5,
              e = rip.R.r.domElement;
            rip.R.setLens(4.2, 0);
            rip.focus.position.set(0, y, 0);
            rip.cam.position.set(Math.sin(0.35) * Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(0.35) * Math.cos(a) * d);
            rip.cam.lookAt(0, y, 0);
            rip.cam.updateMatrixWorld(true);
            for (let i = 0; i < 40; i++) {
              p.sharp = true; // as folk.js has it for whoever is near
              p.go(0, 0, 0, 0);
              p.act(null, { t: 0 });
              p.draw(1 / 60, rip.cam);
              p.actor.body.face.set(MOODS[m] === 'rest' ? 'neutral' : MOODS[m]);
              p.actor.body.face.blink(0);
              p.actor.body.face.update?.(1 / 60);
            }
            rip.R.render(0.0001, rip.focus);
            g.drawImage(e, (e.width - e.height) / 2, 0, e.height, e.height, (m * UP.length + k) * W, r * W, W - 1, W - 1);
          });
          g.fillStyle = '#222';
          g.fillText(WHO[r] + ' ' + MOODS[m], m * UP.length * W + 5, r * W + 14);
          await new Promise((q) => setTimeout(q));
        }
        p.dispose();
      }
      return c.toDataURL('image/jpeg', 0.9).split(',')[1];
    },
    { WHO: (env.WHO || 'mexico-tito,p06,jason,p09').split(','), MOODS: (env.MOODS || 'rest,happy,grin').split(',') },
  );
  const at = process.argv.indexOf('--out'),
    out = path.resolve(at > 0 ? process.argv[at + 1] : 'previews/faces');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, (env.NAME || 'angles') + '.jpg'), Buffer.from(data, 'base64'));
  log('saved');
};
