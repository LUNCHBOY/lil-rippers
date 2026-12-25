// How much of each Lil Ripper can really be seen, over a fight between two computer players (docs/BATTLE.md 4b).
//
//   node tools/look.mjs tools/scenes/fx-clear.mjs --size 640x360          ROUNDS=2  EVERY=2  SEED=7  WHO=p01,p13  CORES=cat,crab  SHOW=3
//
// Three pictures of the same moment: as it is, without effects, and only the two of them in plain colours. What lies in their shape and is not
// the same in the first two is covered. Their own white flash is in both, so it does not count; the impact picture, strips and words do.
// The impact picture shows them larger and somewhere else, so it is counted by itself. `paint` proves that the effects are there at all: how much
// of the picture they change just after a hit.
// SUDDEN=1  only sudden death: the clock of every round is put forward so that all of them get there.  SOFT=1  with soft flashes
// SHOW=n saves the n worst moments to previews/fx/clear-*.jpg
const E = process.env;
export default async ({ page, log, shot }) => {
  await page.play('title');
  const r = await page.eval(run, {
    rounds: +(E.ROUNDS || 2),
    every: +(E.EVERY || 2),
    seed: +(E.SEED || 7),
    who: (E.WHO || 'p01,p13').split(','),
    cores: (E.CORES || '').split(',').filter(Boolean),
    arena: E.ARENA || '',
    show: +(E.SHOW || 0),
    sudden: !!E.SUDDEN,
    soft: !!E.SOFT,
  });
  const { pics, ...rest } = r;
  log(JSON.stringify(rest, null, 1));
  if (pics.length) {
    await page.eval((pics) => {
      const d = document.createElement('div');
      d.style.cssText =
        'position:fixed;inset:0;z-index:99999;background:#000;display:flex;flex-wrap:wrap;align-content:start';
      d.innerHTML = pics.map(([src, t]) => `<div style="width:33.3%;color:#fff;font:11px sans-serif">${t}<img style="width:100%;display:block" src="${src}"></div>`).join(''); // prettier-ignore
      document.body.append(d);
    }, pics);
    await shot('clear-worst');
  }
};
async function run(o) {
  const { Local } = await import('/js/rip/sim/local.js'),
    { Bot } = await import('/js/rip/cup/bot.js'),
    { specOf } = await import('/js/rip/parts/catalogue.js'),
    { SAMPLES } = await import('/js/rip/words.js'),
    { THREE } = await import('/js/render.js'),
    { T } = await import('/js/tuning.js');
  rip.save?.first?.(o.who[0], { core: 'cat', name: 'Pickle' });
  if (o.soft) rip.save.data.settings.flashes = 'soft';
  const seats = o.who.map((person, i) => ({ person, cord: 'string', ripper: { ...SAMPLES[i], ...(o.cores[i] ? { core: o.cores[i] } : {}), bond: 60 } })); // prettier-ignore
  const s = new Local({
    seed: o.seed,
    specs: seats.map((x) => specOf(x.ripper, x)),
    me: [],
    bots: [0, 1].map((seat) => new Bot({ seat, seed: o.seed + seat, skill: 0.75 })),
    ...(o.arena ? { arena: o.arena } : {}),
  });
  const b = s.battle,
    first = b.round;
  await rip.go('battle', {
    seats,
    session: s,
    me: 0,
    seed: o.seed,
    ...(o.arena ? { arena: o.arena } : {}),
    onEnd() {},
  });
  const R = rip.R,
    gl = R.r.getContext(),
    fx = rip.screen.now.fx,
    W = gl.drawingBufferWidth,
    H = gl.drawingBufferHeight,
    bufs = [0, 1, 2].map(() => new Uint8Array(W * H * 4)),
    read = (i) => {
      R.r.setRenderTarget(null);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, bufs[i]);
    },
    plain = ['#ff0000', '#0000ff'].map((color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  const free = [[], []],
    held = [[], []],
    picture = { frames: 0, runs: 0, was: -9 },
    paint = [],
    low = [0, 0],
    worst = [0, 0],
    floor = [],
    pics = [];
  let said = '',
    n = 0,
    hitAt = -99,
    ends = [];
  s.on((e) => /^(hit|special|sig|shout|lock|unlock|finish|rip|last|edge)$/.test(e.type) && (said = `${e.type} ${n}`));
  s.on((e) => e.type === 'finish' && e.sudden && ends.push(+(b.bag.sudden / 60).toFixed(1) + ' ' + e.how));
  s.on((e) => e.type === 'hit' && e.force > 0.4 && (hitAt = n));
  for (; n < 60 * 60 && b.phase !== 4 && b.round - first < o.rounds; n++) {
    rip.step(1 / 60);
    if (o.sudden && b.phase === 2 && !b.bag.sudden && b.bag.fightT > 90)
      b.bag.allT = Math.max(b.bag.allT, T.ripSudden.at * 60);
    if (o.sudden && !b.bag.sudden) continue;
    if (n % 30 === 29) await new Promise((q) => setTimeout(q));
    if (b.phase < 1 || b.phase > 2 || n % o.every || !b.rippers.every((q) => q.alive)) continue;
    read(0);
    if (fx.screen.on) {
      picture.frames++;
      if (n - picture.was > o.every) picture.runs++;
      picture.was = n;
      continue;
    }
    const top = R.ripScreen;
    R.ripScreen = null;
    fx.group.visible = false;
    R.render(0);
    read(1);
    // only the two of them
    const back = [],
      mask = R.cam.layers.mask,
      bg = R.scene.background;
    fx.rippers.forEach((r, i) =>
      r.root.traverse((m) => {
        if (!m.isMesh || m.name === 'sweep' || m.material.transparent || m.material.isShaderMaterial) return;
        back.push([m, m.material, m.layers.mask]);
        m.material = plain[i];
        m.layers.set(20);
      }),
    );
    R.cam.layers.set(20);
    R.scene.background = null;
    R.render(0);
    read(2);
    for (const [m, x, l] of back) (m.material = x), (m.layers.mask = l);
    R.cam.layers.mask = mask;
    R.scene.background = bg;
    R.ripScreen = top;
    fx.group.visible = true;
    let other = 0;
    const all = [0, 0],
      seen = [0, 0],
      [p, q, k] = bufs;
    for (let i = 0; i < p.length; i += 4) {
      const same = Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) < 60;
      if (!same) other++;
      const w = k[i] > 120 && k[i + 2] < 90 ? 0 : k[i + 2] > 120 && k[i] < 90 ? 1 : -1;
      if (w < 0) continue;
      all[w]++;
      if (same) seen[w]++;
    }
    const v = [0, 1].map((i) => (all[i] > 40 ? seen[i] / all[i] : -1));
    if (n - hitAt < 10) paint.push(other / (W * H));
    for (let i = 0; i < 2; i++) {
      if (v[i] < 0) continue;
      (b.freeze ? held : free)[i].push(v[i]);
      low[i] = v[i] < 0.6 && !b.freeze ? low[i] + o.every : b.freeze ? low[i] : 0;
      worst[i] = Math.max(worst[i], low[i]);
    }
    floor.push(fx.floor.n);
    if (o.show) {
      const m = Math.min(...v.filter((x) => x >= 0));
      if (pics.length < 9 || m < pics.at(-1)[2]) {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const g = c.getContext('2d'),
          im = g.createImageData(W, H);
        for (let y = 0; y < H; y++) im.data.set(p.subarray(y * W * 4, (y + 1) * W * 4), (H - 1 - y) * W * 4);
        g.putImageData(im, 0, 0);
        pics.push([c.toDataURL('image/jpeg', 0.8), `${n} ${v.map((x) => x.toFixed(2))} ${b.freeze ? 'held ' : ''}${said}`, m]); // prettier-ignore
        pics.sort((x, y) => x[2] - y[2]);
        pics.length = Math.min(9, pics.length);
      }
    }
  }
  const sum = (a) => ({
    moments: a.length,
    average: +(a.reduce((x, y) => x + y, 0) / (a.length || 1)).toFixed(3),
    'below 60%': +(a.filter((x) => x < 0.6).length / (a.length || 1)).toFixed(3),
    least: +Math.min(1, ...a).toFixed(2),
  });
  floor.sort((x, y) => x - y);
  return {
    frames: n,
    ...(o.sudden && { 'sudden deaths: seconds, how': ends }),
    moving: free.map(sum),
    frozen: held.map(sum),
    'longest below 60%, seconds': worst.map((x) => +(x / 60).toFixed(2)),
    'on the floor': { half: floor[floor.length >> 1], most: floor.at(-1) },
    'impact picture': { times: picture.runs, 'frames looked at': picture.frames },
    'paint just after a hit, share of the picture': +(paint.reduce((x, y) => x + y, 0) / (paint.length || 1)).toFixed(
      4,
    ),
    pics,
  };
}
