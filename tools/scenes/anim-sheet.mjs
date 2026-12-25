// Any movement as a sheet: many moments from the front, three quarters and the side, on a plain floor with a grid of 25 cm.
//
//   DO="stand p06,sit p07 0.42 0.45,wave p04,sit>stand p06 0.42 0.45" NAME=x node tools/look.mjs tools/scenes/anim-sheet.mjs --out previews/anim
//
// DO: movements, a comma between them. Each: what who [seat back]. What: an act of rip/folk/acts.js, one of the engine's emotes, or stand; a>b goes
//     from one to the other after a second. who: p01..p14, n1..n8. seat and back (left out: as in doings.js): for `sat`, a plain way to sit that belongs to this sheet
// FROM, TO: seconds (0.5 .. 4.5)     COLS: moments (10)     SEES: front,side,quarter
import fs from 'node:fs';
import path from 'node:path';
const env = process.env,
  jobs = (env.DO || 'stand p01,stand p07,stand p06').split(',').map((s) => {
    const [what, id, seat, back] = s.trim().split(/\s+/);
    return { what: what.split('>'), id, seat: +(seat || 0), back: +(back || 0), label: s.trim() };
  }),
  from = +(env.FROM || 0.5),
  to = +(env.TO || 4.5),
  cols = +(env.COLS || 10),
  sees = (env.SEES || 'front,quarter,side').split(','),
  W = 150 * +(env.BIG || 1), // BIG=2: twice the size, for a close look at cloth and joints
  H = 215 * +(env.BIG || 1);
export default async ({ page, log }) => {
  await page.play('title');
  await page.eval(async () => {
    const { Person } = await import('/js/rip/folk/person.js'),
      { NEIGHBOURS } = await import('/js/rip/folk/neighbours.js'),
      { CAST } = await import('/js/cast/index.js'),
      { Build } = await import('/js/rip/shop/kit.js'),
      { ACTS } = await import('/js/rip/folk/acts.js'),
      { SEATS } = await import('/js/rip/folk/doings.js'),
      { EMOTES } = await import('/js/anim/poses.js'),
      { C, STAND } = await import('/js/anim/pose.js'),
      all = [...CAST, ...NEIGHBOURS];
    await rip.go('nothing').catch(() => {});
    rip.ui.replaceChildren();
    rip.place.group.visible = false;
    if (rip.bowl) rip.bowl.visible = false;
    const b = new Build().box([12, 0.1, 12], '#8fa3a0', [0, -0.052, 0]);
    for (let i = -12; i <= 12; i++) {
      const w = i % 4 ? 0.004 : 0.01;
      b.box([w, 0.002, 6], '#5d706e', [i * 0.25, 0, 0]).box([6, 0.002, w], '#5d706e', [0, 0, i * 0.25]);
    }
    rip.scene.add(b.mesh({ shadow: false }));
    // a hand on a staff that stands in the floor and does not move, while the body sways
    ACTS.staff ||= (o, t, p) => {
      const s = Math.sin(t * 1.6),
        h = p.tall * 0.66;
      o.set(STAND);
      o[C.hips.left] = 4 * s;
      o[C.chest.turn] = 14 * s;
      o[C.chest.bend] = 6 + 6 * Math.sin(t * 2.3);
      (o[C.R.fwd] = 42), (o[C.R.elbow] = 62), (o[C.R.curl] = 0.8), (o[C.R.point] = 0.8), (o[C.R.thumb] = 0.6);
      const m = p.actor.an.fit.m;
      p.actor.an.ask?.hand('R', 'world', -0.2 * p.tall * m, h, 0.2 * p.tall, 1, 'grip');
      return 'happy';
    };
    // both arms, a second and a half each: ahead, out to the side, up in front, up from the side, up and wide
    ACTS.arms ||= (o, t, p) => {
      const at = [[90, 8], [10, 88], [170, 14], [20, 160], [150, 38]][Math.floor(t / 1.5) % 5]; // prettier-ignore
      o.set(STAND);
      for (const a of [C.L, C.R]) (o[a.fwd] = at[0]), (o[a.out] = at[1]), (o[a.elbow] = 14);
      p.actor.an.ask.key = 'arms' + Math.floor(t / 1.5);
      return 'happy';
    };
    ACTS.claps ||= (o, t, p) => {
      o.set(STAND);
      for (const a of [C.L, C.R]) (o[a.fwd] = 40), (o[a.elbow] = 80), (o[a.twist] = 30);
      p.actor.an.ask.clap?.(t - 0.5, Math.min(1, t * 2));
      return 'happy';
    };
    ACTS.sat ||= (o, t, p) => {
      o.set(STAND);
      const q = p.actor.an.ask;
      if (q) q.sit(p.seat, p.back);
      else {
        // as it was before there was a way to ask for a seat
        o[C.hips.up] = -p.down(p.seat);
        o[C.hips.tilt] = -4;
        for (const f of [C.footL, C.footR]) (o[f.fwd] = 36), (o[f.up] = p.dangle(p.seat)), (o[f.knee] = 5);
      }
      o[C.chest.bend] = 4;
      for (const a of [C.L, C.R]) (o[a.fwd] = 24), (o[a.elbow] = 50), (o[a.twist] = 26), (o[a.out] = 9);
      return 'happy';
    };
    const YAW = { front: 0, quarter: 0.75, side: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };
    window.sheet = async (g, y, { what, id, seat, back, label }, { from, to, cols, sees, W, H }) => {
      if (!seat && SEATS[what[0]]) [seat, back] = SEATS[what[0]];
      const p = new Person(rip.R, all.find((q) => q.id === id), rip.phys), // prettier-ignore
        box = seat > 0.1 ? new Build().box([0.5, 0.05, 0.42], '#c98a5c', [0, seat - 0.025, -back]).mesh() : null,
        staff = what.includes('staff') ? new Build().cyl(0.013, 0.013, p.tall * 0.95, '#c98a5c', [-0.2 * p.tall, p.tall * 0.475, 0.2 * p.tall], { n: 10 }).mesh() : null, // prettier-ignore
        // the rope and the rim that `basket` holds
        ropes = what.includes('basket') ? new Build().cyl(0.014, 0.014, 2.2, '#c98a5c', [-0.24, 1.1, 0.16], { n: 8 }).box([0.5, 0.05, 0.06], '#a8683c', [0.2, 1.02, 0.26]).mesh() : null, // prettier-ignore
        tall = Math.max(0.9, p.tall),
        c = rip.R.r.domElement,
        cw = (c.height * W) / H;
      rip.scene.add(p.root);
      if (box) rip.scene.add(box);
      if (staff) rip.scene.add(staff);
      if (ropes) rip.scene.add(ropes);
      p.back = back;
      let k = 0;
      for (let i = 0; i <= Math.ceil(to * 60) && k < cols; i++) {
        const t = i / 60,
          two = what.length > 1 && t >= 1.0,
          w = what[two ? 1 : 0],
          u = two ? t - 1 : t;
        p.go(0, 0, 0, 0);
        if (ACTS[w]) p.act(w, { t: u, seat, left: two || what.length < 2 ? 9 : 1 - t, first: true });
        else p.act(null, { t: 0 });
        if (EMOTES[w] && !ACTS[w] && p.done !== w) p.actor.an.emote(w, EMOTES[w].clip.end), (p.done = w);
        p.draw(1 / 60, null);
        while (k < cols && t >= from + ((to - from) * k) / (cols - 1) - 0.009) {
          sees.forEach((s, r) => {
            const d = 7,
              a = YAW[s],
              z = -back / 2;
            rip.R.setLens(((tall + 0.34) / d) * 57, 0);
            rip.focus.position.set(0, tall * 0.5, z);
            rip.cam.position.set(Math.sin(a) * d, tall * 0.6, z + Math.cos(a) * d);
            rip.cam.lookAt(0, tall * 0.5, z);
            rip.R.render(0.0001, rip.focus);
            g.drawImage(c, (c.width - cw) / 2, 0, cw, c.height, k * W, y + r * H, W - 1, H - 1);
          });
          g.fillStyle = '#fff';
          g.fillText(t.toFixed(2), k * W + 5, y + sees.length * H - 7);
          k++;
        }
        if (i % 40 === 39) await new Promise((r) => setTimeout(r));
      }
      g.fillStyle = '#fff';
      g.fillRect(0, y, 150, 20);
      g.fillStyle = '#222';
      g.fillText(label, 5, y + 14);
      p.dispose();
      box?.removeFromParent();
      staff?.removeFromParent();
      ropes?.removeFromParent();
    };
  });
  const at = process.argv.indexOf('--out'),
    out = path.resolve(at > 0 ? process.argv[at + 1] : 'previews/anim'),
    PER = Math.max(1, Math.floor(6 / sees.length));
  fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < jobs.length; i += PER) {
    const data = await page.eval(
      async (l, o) => {
        const c = document.createElement('canvas');
        c.width = o.cols * o.W;
        c.height = l.length * o.sees.length * o.H;
        const g = c.getContext('2d');
        g.font = '13px sans-serif';
        for (let i = 0; i < l.length; i++) await sheet(g, i * o.sees.length * o.H, l[i], o);
        return c.toDataURL('image/jpeg', 0.86).split(',')[1];
      },
      jobs.slice(i, i + PER),
      { from, to, cols, sees, W, H },
    );
    const f = `${env.NAME || 'sheet'}-${i / PER + 1}.jpg`;
    fs.writeFileSync(path.join(out, f), Buffer.from(data, 'base64'));
    log('saved ' + f);
  }
};
