// Before and after on one sheet, out of the strips of folk-film.mjs (previews/folk/film/before-*.jpg and now-*.jpg, the newest of each act):
//   ACTS=sweep,cane   NAME=alley   node tools/look.mjs tools/scenes/folk-sheet.mjs
import fs from 'node:fs';
import path from 'node:path';
const DIR = 'previews/folk/film',
  W = 150,
  H = 210,
  PICK = [1, 3, 5, 7, 9]; // which of the ten moments
export default async ({ page, log }) => {
  const acts = (process.env.ACTS || 'sweep,cane,mend,water,fry,tidy,sitdown,getup,cheer,practise').split(','),
    files = fs
      .readdirSync(DIR)
      .map((f) => ({ f, at: fs.statSync(path.join(DIR, f)).mtimeMs }))
      .sort((a, b) => b.at - a.at),
    find = (tag, act) => {
      for (const { f } of files) {
        const l = f.replace('.jpg', '').split('-');
        if (l[0] === tag && l.indexOf(act) > 0)
          return {
            row: l.indexOf(act) - 1,
            src: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(DIR, f), 'base64'),
          };
      }
      return null;
    },
    jobs = acts.map((a) => ({ a, l: [find('before', a), find('now', a)] }));
  await page.play('title');
  const data = await page.eval(
    async (jobs, { W, H, PICK }) => {
      const across = 2,
        cw = PICK.length * 2 * W + 60,
        ch = 2 * H + 14,
        c = document.createElement('canvas');
      c.width = across * cw;
      c.height = Math.ceil(jobs.length / across) * ch + 26;
      const g = c.getContext('2d');
      g.fillStyle = '#fff6e8';
      g.fillRect(0, 0, c.width, c.height);
      g.font = 'bold 17px sans-serif';
      for (let j = 0; j < jobs.length; j++) {
        const x0 = (j % across) * cw + 24,
          y0 = Math.floor(j / across) * ch + 26;
        for (let k = 0; k < 2; k++) {
          const q = jobs[j].l[k],
            x = x0 + k * (PICK.length * W + 12);
          g.fillStyle = '#3b3040';
          if (j < across) g.fillText(k ? 'after' : 'before', x, 19);
          if (!q) continue;
          const im = new Image();
          im.src = q.src;
          await im.decode();
          PICK.forEach((p, i) => g.drawImage(im, p * W, q.row * 2 * H, W, 2 * H, x + i * W, y0, W, 2 * H));
        }
        g.save();
        g.translate(x0 - 7, y0 + ch - 20);
        g.rotate(-Math.PI / 2);
        g.fillText(jobs[j].a, 0, 0);
        g.restore();
      }
      return c.toDataURL('image/jpeg', 0.85).split(',')[1];
    },
    jobs,
    { W, H, PICK },
  );
  const out = `previews/folk/before-after-${process.env.NAME || 'alley'}.jpg`;
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  log('saved ' + out);
};
