// People at what they do, as strips: ten moments of one loop, from the front and from the side, one act under the other.
//   SET=stand|sit|bench|work|small|move|all   ONLY=sweep,doze   TAG=before    node tools/look.mjs tools/scenes/folk-film.mjs --out previews/folk/film
// SET=move: how they get into and out of things. Every step is [seconds, act] and 'walk' walks them two metres to or from the place.
import fs from 'node:fs';
import path from 'node:path';
// act: [who, how long the loop is, how high they sit]
const ACTS = {
  stand: { idle: ['p10', 11], lean: ['p03', 11], nodlean: ['p12', 5], peer: ['p04', 7.5], read: ['p13', 9], watch: ['p09', 11], cheer: ['n7', 8], hide: ['p11', 6], practise: ['p02', 4.7], stretch: ['p05', 13], groove: ['p02', 1.2], coach: ['p06', 6.8], trick: ['p13', 6], chat: ['p01', 14], eat: ['p04', 9], warm: ['p03', 9], wave: ['p08', 2.4], joy: ['p11', 3.6], bravo: ['p09', 4.6] }, // prettier-ignore
  sit: { sit: ['p06', 13, 0.42], doze: ['p08', 11, 0.42], nod: ['p12', 8, 0.42], draw: ['p01', 10, 0.42], eatsit: ['p04', 9, 0.42], slurp: ['p12', 5.5, 0.6], mind: ['p10', 9, 0.42], play: ['p03', 8, 0.5], floor: ['p07', 7, 0.03], cane: ['n2', 12, 0.4] }, // prettier-ignore
  work: { sweep: ['n4', 10], water: ['n5', 8], fry: ['n3', 8], cook: ['n5', 8], tidy: ['n1', 7.5], mend: ['n6', 8, 0.3], keep: ['n1', 12] }, // prettier-ignore
  bench: { sit7: ['p07', 9, 0.42, 'sit'], sit11: ['p11', 9, 0.42, 'sit'], sit8: ['n8', 9, 0.42, 'sit'], sit5: ['n5', 9, 0.42, 'sit'], sit1: ['n1', 9, 0.42, 'sit'] }, // prettier-ignore
  small: { cat: ['p07', 5.4], stroke: ['p05', 2.9], plop: ['p14', 6, 0.02], babble: ['p14', 5], reach: ['p14', 5] },
};
const MOVES = {
  sitdown: { id: 'p06', seat: 0.42, steps: [[0, 'walk'], [2, 'sit']], from: 1.5, to: 3.3 }, // prettier-ignore
  getup: { id: 'p06', seat: 0.42, steps: [[0, 'sit'], [2, 'away']], from: 1, to: 2.8 }, // prettier-ignore
  intofloor: { id: 'p07', seat: 0.03, steps: [[0, 'walk'], [2, 'floor']], from: 1.7, to: 3.3 }, // prettier-ignore
  upfromfloor: { id: 'p07', seat: 0.03, steps: [[0, 'floor'], [2, 'away']], from: 1, to: 2.8 }, // prettier-ignore
  leanon: { id: 'p03', steps: [[0, 'walk'], [2, 'lean']], from: 1.6, to: 3.2 }, // prettier-ignore
  tobroom: { id: 'n4', steps: [[0, 'walk'], [2, 'sweep']], from: 1.6, to: 3.2 }, // prettier-ignore
  broomoff: { id: 'n4', steps: [[0, 'sweep'], [2, 'away']], from: 1.85, to: 3.2 }, // prettier-ignore
  tocat: { id: 'p07', steps: [[0, 'walk'], [2, 'cat']], from: 1.6, to: 3.2 }, // prettier-ignore
  talk: { id: 'p10', steps: [[0, 'peer'], [2, 'idle', 1]], from: 1.85, to: 3.2 }, // prettier-ignore
  talksit: { id: 'p08', seat: 0.42, steps: [[0, 'doze'], [6, 'sit', 1]], from: 5.85, to: 7.2 }, // prettier-ignore
  cheerup: { id: 'p02', steps: [[0, 'watch'], [2, 'watch', 0, 1]], from: 1.85, to: 4.6 }, // prettier-ignore
  towave: { id: 'p08', steps: [[0, 'lean'], [2, 'wave', 1], [3.9, 'lean']], from: 1.85, to: 5 }, // prettier-ignore
  tojoy: { id: 'p04', steps: [[0, 'idle'], [2, 'joy', 1], [5, 'idle']], from: 1.9, to: 5.6 }, // prettier-ignore
};
const COLS = 10,
  W = 150,
  H = 210;
export default async ({ page, log }) => {
  await page.play('title');
  await page.eval(async () => {
    const { Person } = await import('/js/rip/folk/person.js'),
      { NEIGHBOURS } = await import('/js/rip/folk/neighbours.js'),
      { CAST } = await import('/js/cast/index.js'),
      { Build } = await import('/js/rip/shop/kit.js'),
      all = [...CAST, ...NEIGHBOURS];
    await rip.go('nothing').catch(() => {});
    rip.ui.replaceChildren();
    rip.place.group.visible = false;
    rip.bowl.visible = false;
    rip.scene.add(
      new Build().box([14, 0.1, 14], '#c9805c', [0, -0.05, 0]).mesh(), // prettier-ignore
    );
    const wall = new Build().box([3, 3, 0.06], '#efc592', [0, 1.5, -0.27]).mesh(); // at arm's length behind who leans
    rip.scene.add(wall);
    const { sin, cos, PI, exp, min, max } = Math;
    /** one strip: pictures of one person at n moments, two rows. steps as in MOVES */
    window.strip = async (g, y, label, { id, seat = 0, steps, from, to }, { COLS, W, H }) => {
      const p = new Person(rip.R, all.find((q) => q.id === id), rip.phys), // prettier-ignore
        box = seat > 0.1 ? new Build().box([0.5, 0.05, 0.4], '#8fa7b8', [0, seat - 0.03, -0.02]).mesh() : null;
      rip.scene.add(p.root);
      if (box) rip.scene.add(box);
      wall.visible = /lean/.test(steps.map((s) => s[1]).join());
      const front = seat > 0.1 ? 0.45 : seat > 0.025 ? 0.27 * p.tall : 0,
        eye = { x: 0.5, y: 1.35, z: 1.6 },
        tall = max(1.15, p.tall),
        look = (yaw) => {
          const d = 7.5;
          rip.R.setLens(((tall + 0.32) / d) * 57, 0);
          rip.focus.position.set(p.s.x, tall * 0.53, p.s.z);
          rip.cam.position.set(p.s.x * 0 + sin(yaw) * d, tall * 0.62, cos(yaw) * d + (front ? 0.15 : 0));
          rip.cam.lookAt(0, tall * 0.5, front ? 0.15 : 0);
          rip.R.render(0.0001, rip.focus);
        };
      let lz = 0,
        k = 0;
      const n = Math.round(to * 60),
        c = rip.R.r.domElement,
        cw = (c.height * W) / H;
      for (let i = 0; i <= n; i++) {
        const t = i / 60,
          s = steps.filter((q) => q[0] <= t + 1e-6).pop(),
          u = t - s[0];
        let z = front,
          yaw = 0,
          act = s[1];
        if (act === 'walk') {
          const left = max(0, steps[1][0] - t), soft = left < 0.45 ? (left * left) / 0.9 : left - 0.225; // prettier-ignore
          z = front + soft * 1.15;
          const q = max(0, 1 - left / 0.55);
          yaw = PI * (1 - q * q * (3 - 2 * q));
          act = null;
        } else if (act === 'away') {
          z = front + (u < 0.45 ? (u * u) / 0.9 : u - 0.225) * 1.15;
          act = null;
        }
        // as in folk.js: whoever sits has their feet in front of the seat, and only the hips go back to it
        const vz = i ? (z - lz) * 60 : 0;
        lz = z;
        p.go(0, 0, lz, yaw, 0, vz);
        p.look = s[2] ? eye : null;
        p.stir = s[3] ? (u < 2.2 ? min(1, u / 0.12) * min(1, (2.2 - u) / 0.7) : 0) : 0;
        const next = steps[steps.indexOf(s) + 1];
        p.act(act, { t: act ? u : 0, seat: act ? seat : 0, back: front, left: next ? next[0] - t : 9, goes: next?.[1] === 'away', first: true }); // prettier-ignore
        p.t = act ? u : 0;
        p.wall = wall.visible ? 0.24 : 0;
        p.stirAt = s[3] ? u : 9;
        p.draw(1 / 60, null);
        while (k < COLS && t >= from + ((to - from) * k) / (COLS - 1) - 0.009) {
          for (const [r, yaw_] of [
            [0, 0.3],
            [1, PI / 2],
          ]) {
            // prettier-ignore
            look(yaw_);
            g.drawImage(c, (c.width - cw) / 2, 0, cw, c.height, k * W, y + r * H, W - 1, H - 1);
          }
          g.fillStyle = '#fff';
          g.fillText(t.toFixed(2), k * W + 5, y + 2 * H - 7);
          k++;
        }
        if (i % 40 === 39) await new Promise((r) => setTimeout(r));
      }
      g.fillStyle = '#fff';
      g.fillRect(0, y, 108, 20);
      g.fillStyle = '#222';
      g.fillText(label, 5, y + 14);
      p.dispose();
      box?.removeFromParent();
      wall.visible = false;
    };
  });
  const only = process.env.ONLY?.split(','),
    want = process.env.SET || 'all',
    jobs = [];
  for (const s in ACTS)
    for (const a in ACTS[s])
      if (only ? only.includes(a) : want === s || want === 'all') {
        const [id, secs, seat, as] = ACTS[s][a];
        jobs.push([`${a} ${id}`, { id, seat, steps: [[0, as || a]], from: secs * 0.1 + 0.7, to: secs + 0.7 }]);
      }
  for (const m in MOVES)
    if (only ? only.includes(m) : want === 'move' || want === 'all') jobs.push([`${m} ${MOVES[m].id}`, MOVES[m]]);
  const out = path.resolve(process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : process.env.OUT || 'previews/folk/film'), // prettier-ignore
    tag = process.env.TAG || 'now',
    PER = 3;
  fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < jobs.length; i += PER) {
    const l = jobs.slice(i, i + PER),
      name = `${tag}-${l.map((j) => j[0].split(' ')[0]).join('-')}`,
      data = await page.eval(
        async (l, o) => {
          const c = document.createElement('canvas');
          c.width = o.COLS * o.W;
          c.height = l.length * 2 * o.H;
          const g = c.getContext('2d');
          g.font = '13px sans-serif';
          for (let i = 0; i < l.length; i++) await strip(g, i * 2 * o.H, l[i][0], l[i][1], o);
          return c.toDataURL('image/jpeg', 0.86).split(',')[1];
        },
        l,
        { COLS, W, H },
      );
    fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(data, 'base64'));
    log('saved ' + name);
  }
};
