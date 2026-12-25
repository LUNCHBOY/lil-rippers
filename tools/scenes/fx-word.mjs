// The word that says how a round ended: does it lie over a head or a Lil Ripper? Whole matches between computer players, every frame it is seen.
//
//   node tools/look.mjs tools/scenes/fx-word.mjs --out previews/fx       SEEDS=1,2,3  AT=alley  ARENA=hill  WHO=p01,p13
//
// Prints one line for each finish, and saves the first twelve, half a second after the word came, on one sheet: previews/fx/word.jpg
const E = process.env;
export default async ({ page, log, shot }) => {
  await page.play('title');
  const all = [];
  for (const seed of (E.SEEDS || '1,2,3').split(',').map(Number)) {
    const r = await page.eval(run, {
      seed,
      who: (E.WHO || 'p01,p13').split(','),
      arena: E.ARENA || '',
      at: E.AT ? { at: E.AT, spot: E.SPOT || 'yard' } : {},
    });
    for (const q of r) {
      log(
        `seed ${seed} ${q.word.padEnd(9)} at ${q.x} seen ${q.n} frames, over a head ${q.head}, over a Lil Ripper ${q.rip}, over a name or bar ${q.hud}`,
      );
      all.push(q);
    }
  }
  const sum = (k) => all.reduce((a, q) => a + q[k], 0);
  log(
    `${all.length} words, ${sum('n')} frames: ${sum('head')} over a head, ${sum('rip')} over a Lil Ripper, ${sum('hud')} over a name or bar`,
  );
  await page.eval(
    (pics) => {
      const d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:grid;grid-template-columns:repeat(4,1fr);gap:2px;align-content:start'; // prettier-ignore
      d.innerHTML = pics.map((p) => `<img style="width:100%;display:block" src="${p}">`).join('');
      document.body.append(d);
    },
    all.map((q) => q.pic).filter(Boolean).slice(0, 12), // prettier-ignore
  );
  await shot('word');
};
async function run(o) {
  const { Local } = await import('/js/rip/sim/local.js'),
    { Bot } = await import('/js/rip/cup/bot.js'),
    { specOf } = await import('/js/rip/parts/catalogue.js'),
    { SAMPLES } = await import('/js/rip/words.js'),
    { THREE } = await import('/js/render.js');
  rip.save?.first?.(o.who[0], { core: 'cat', name: 'Pickle' });
  const seats = o.who.map((person, i) => ({ person, cord: 'string', ripper: { ...SAMPLES[i], bond: 60 } })),
    arena = o.arena ? { arena: o.arena } : {},
    s = new Local({
      seed: o.seed,
      specs: seats.map((x) => specOf(x.ripper, x)),
      me: [],
      bots: [0, 1].map((seat) => new Bot({ seat, seed: o.seed + seat, skill: 0.75 })),
      ...arena,
    }),
    b = s.battle;
  await rip.go('battle', { seats, session: s, me: 0, seed: o.seed, ...arena, ...o.at, onEnd() {} });
  const S = rip.screen.now,
    V = new THREE.Vector3(),
    out = [],
    hide = document.createElement('canvas');
  hide.width = 426;
  hide.height = 240;
  // a circle in the picture round a point of the world
  const seen = (obj, up, r) => {
    obj.getWorldPosition(V);
    V.y += up;
    const cam = rip.R.cam,
      d = V.distanceTo(cam.position);
    V.project(cam);
    if (V.z > 1) return null;
    return {
      x: (V.x / 2 + 0.5) * innerWidth,
      y: (0.5 - V.y / 2) * innerHeight,
      r: (r / d / Math.tan((cam.fov * Math.PI) / 360)) * 0.5 * innerHeight,
    };
  };
  const hits = (box, c) => {
    if (!c) return false;
    const x = Math.max(box.left, Math.min(c.x, box.right)) - c.x,
      y = Math.max(box.top, Math.min(c.y, box.bottom)) - c.y;
    return x * x + y * y < c.r * c.r;
  };
  let q = null;
  for (let n = 0; n < 60 * 90 && b.phase !== 4; n++) {
    rip.step(1 / 60);
    if (n % 30 === 29) await new Promise((w) => setTimeout(w));
    const w = S.fx.letters.all.find((k) => k.on && k.t > 0.1 && b.phase >= 3);
    if (!w) {
      q = null;
      continue;
    }
    if (!q) out.push((q = { word: w.root.textContent.trim(), x: w.x, n: 0, head: 0, rip: 0, hud: 0, pic: '' }));
    q.n++;
    const L = [...w.root.querySelectorAll('i')].map((i) => i.getBoundingClientRect()),
      box = {
        left: Math.min(...L.map((r) => r.left)),
        right: Math.max(...L.map((r) => r.right)),
        top: Math.min(...L.map((r) => r.top)),
        bottom: Math.max(...L.map((r) => r.bottom)),
      };
    if ([...S.people, ...S.crowd].some((p) => hits(box, seen(p.a.body.bones.by.head, 0.08, 0.13)))) q.head++;
    if (S.rippers.some((r) => r.root.visible && hits(box, seen(r.root, 0.08, 0.13)))) q.rip++;
    if ([...document.querySelectorAll('.bt .sd')].map((e) => e.getBoundingClientRect()).some((r) => r.left < box.right && r.right > box.left && r.top < box.bottom)) q.hud++; // prettier-ignore
    if (q.n === 28) {
      const g = hide.getContext('2d');
      g.drawImage(rip.R.r.domElement, 0, 0, hide.width, hide.height);
      const k = hide.width / innerWidth;
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.strokeRect(box.left * k, box.top * k, (box.right - box.left) * k, (box.bottom - box.top) * k);
      q.pic = hide.toDataURL('image/jpeg', 0.8);
    }
  }
  return out;
}
