// The faces of all fourteen, very close, while they really cheer, and beside the card at the end. From where the battle's camera stands, only through a
// longer lens. Nobody ever looks evil: look at the brows.
//   node tools/look.mjs tools/scenes/stage-peaks.mjs   -> previews/stage/peaks-1.jpg peaks-2.jpg
//   WHO=p01,p02 (or n1 to n8: the neighbours)   HOW=joy|sorry   CELL=280   NAME=peaks   AT=alley
import fs from 'node:fs';
import path from 'node:path';
const E = process.env;
export default async ({ page, log, size: [W, H] }) => {
  const who = E.WHO ? E.WHO.split(',') : Array.from({ length: 14 }, (_, i) => 'p' + String(i + 1).padStart(2, '0')),
    c = +(E.CELL || 280),
    how = E.HOW || 'joy',
    name = E.NAME || (how === 'joy' ? 'peaks' : 'peaks-sorry');
  await page.play('title');
  for (let part = 0; part * 7 < who.length; part++) {
    const rows = who.slice(part * 7, part * 7 + 7);
    await page.eval(
      ([w, h]) => {
        const c = (window.sheet = document.createElement('canvas'));
        c.width = w;
        c.height = h;
        window.pen = c.getContext('2d');
        pen.font = 'bold 14px sans-serif';
      },
      [c * 6, c * rows.length],
    );
    for (let y = 0; y < rows.length; y++) {
      await page.eval(
        async ([id, at]) => {
          const { neighbour } = await import('/js/rip/folk/neighbours.js');
          await rip.go('battle', { seats: [{ person: neighbour(id) || id }, { person: id === 'p13' ? 'p01' : 'p13' }], me: 0, seed: 5, ...(at && { at, spot: 'yard' }), onEnd() {} }); // prettier-ignore
          const s = (window.s = rip.screen?.now);
          if (!s) throw new Error('the battle did not open: ' + (rip.err?.stack || rip.err));
          for (let i = 0; i < 20; i++) rip.step(1 / 60);
          s.hud.show(false);
          s.session.speed = 0; // the battle waits
          const p = s.people[0],
            head = p.a.B.head,
            v = rip.cam.position.clone(),
            update = s.cam.update.bind(s.cam);
          // the same place to look from, straight at the head
          s.cam.update = (...a) => {
            update(...a);
            head.getWorldPosition(v);
            const q = s.cam.pos,
              high = 0.3 * p.a.body.size * (p.a.body.look.head || 1),
              d = Math.hypot(q.x - v.x, q.y - v.y, q.z - v.z);
            s.cam.roll = 0;
            Object.assign(s.cam.at, { x: v.x, y: v.y + high * 0.33, z: v.z });
            s.cam.fov = (Math.atan((high * 0.66) / d) * 360) / Math.PI;
          };
          window.facing = () => {
            const e = head.matrixWorld.elements,
              q = rip.cam.position,
              l = Math.hypot(q.x - e[12], q.z - e[14]);
            return (e[8] * (q.x - e[12]) + e[10] * (q.z - e[14])) / l / Math.hypot(e[8], e[9], e[10]);
          };
        },
        [rows[y], E.AT],
      );
      for (let x = 0; x < 6; x++) {
        const said = await page.eval(
          ([x, how]) => {
            const p = s.people[0],
              shot = { seat: 0, tall: p.tall, step: p.step };
            if (x === 0 || x === 4) s.cam.shot(x ? 'end' : 'joy', shot, true);
            if (x === 0) p[how](), p.turn(s.eye, true), (window.T = 0);
            // whoever turns round once is waited for
            let n = 0;
            do p.turn(s.eye, true), rip.step(1 / 60), T++;
            while (++n < (x ? 21 : 15) || (facing() < 0.5 && n < 90));
            return (T / 60).toFixed(1) + ' ' + p.mood + (x > 3 ? ' card' : '');
          },
          [x, how],
        );
        const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x: (W - H) / 2, y: 0, width: H, height: H, scale: c / H } }); // prettier-ignore
        await page.eval(
          async ([data, x, y, c, t]) => {
            const m = new Image();
            m.src = 'data:image/jpeg;base64,' + data;
            await m.decode();
            pen.drawImage(m, x, y, c, c);
            pen.fillStyle = '#1e1b45';
            pen.fillText(t, x + 5, y + 15);
          },
          [r.data, x * c, y * c, c, (x ? '' : rows[y] + ' ') + said],
        );
      }
    }
    const f = path.resolve('previews/stage', `${name}-${part + 1}.jpg`);
    fs.writeFileSync(f, Buffer.from(await page.eval(() => sheet.toDataURL('image/jpeg', 0.9).split(',')[1]), 'base64'));
    log('saved ' + f);
  }
};
