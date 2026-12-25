// Two promises of the light way (paint/ease.js). Thin lines keep still while the view creeps round: how much each point goes up and down again from picture
// to picture, at the size of the glass. And the pace: what it does on phones of different strength.
//   SAMPLES=4 SHARP=1.5 to try others (SHARP counts on coarse screens only)
//   LIGHT=light|full node tools/look.mjs tools/scenes/roam-calm.mjs --out previews/roam --size 844x390
export default async ({ page, log, wait, size: [width, height] }) => {
  const light = process.env.LIGHT || 'light';
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage['lil-rippers'] ||= JSON.stringify({ v: 1, at: 0, data: { settings: { picture: '${light}' } } })` }); // prettier-ignore
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 3, mobile: false });
  await page.goto('/');
  await page.until('!!window.rip?.ready', 150000);
  await page.eval(
    `rip.hold = true, rip.save.data.rippers.length || rip.save.first('p04', { core: 'cat', name: 'Biscuit' }), 0`,
  );
  await page.eval(`rip.go('roam', { at: 'alley' }).then(() => 0)`);
  await page.run(2);
  await wait(500);
  const { SAMPLES, SHARP } = process.env;
  await page.eval(async (samples, sharp) => {
    const { SIZE } = await import('/js/paint/ease.js'),
      { T } = await import('/js/tuning.js');
    if (samples) (SIZE.samples = () => samples), (rip.R.stale = true);
    if (sharp) T.grade.sharp = sharp;
  }, +SAMPLES || 0, +SHARP || 0); // prettier-ignore
  const r = await page.eval(() => {
    const { R, cam } = rip,
      c = document.createElement('canvas'),
      W = (c.width = 844),
      H = (c.height = 390),
      g = c.getContext('2d', { willReadFrequently: true }),
      l = [];
    R.pace && (R.pace.took = () => false);
    // clouds, leaves and cloth stand still: no time passes, only the view turns
    for (let i = 0; i < 30; i++) {
      cam.rotateY(0.0005);
      R.render(0, rip.focus);
      g.drawImage(R.r.domElement, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data,
        o = new Float32Array(W * H);
      for (let k = 0; k < o.length; k++) o[k] = d[k * 4] * 0.3 + d[k * 4 + 1] * 0.55 + d[k * 4 + 2] * 0.15;
      l.push(o);
    }
    let sum = 0,
      much = 0,
      n = 0;
    for (let i = 2; i < l.length; i++)
      for (let k = 0; k < W * H; k++) {
        const a = l[i - 1][k] - l[i - 2][k],
          b = l[i][k] - l[i - 1][k],
          f = a * b < 0 ? Math.min(Math.abs(a), Math.abs(b)) : 0; // there and back again
        sum += f;
        much += f > 12;
        n++;
      }
    return {
      size: `${R.W}x${R.H}, painted ${R.rt.width}x${R.rt.height} x${R.rt.samples}`,
      back: +(sum / n).toFixed(4),
      much: +((much / n) * 1e6).toFixed(0),
    };
  });
  log(
    `${light}: shown ${r.size}, up and down again ${r.back} of 255 on average, more than 12: ${r.much} of a million points`,
  );
  if (light !== 'light' || SAMPLES || SHARP) return;
  for (const [what, cost] of [['a strong phone, 6 ms a picture', 6], ['busy with points, 22 ms', 22], ['weak, 30 ms', 30], ['very weak, 55 ms', 55]]) // prettier-ignore
    log(what + ': ' + (await page.eval(async (cost) => {
      const { Pace } = await import('/js/paint/ease.js'),
        p = new Pace(),
        seen = [];
      p.place('a');
      let was = -1;
      // a screen of 60: a picture that takes longer waits for the next beat
      for (let t = 0; t < 120; ) {
        const beats = Math.max(1, Math.ceil((cost) / 16.7)),
          dt = beats / 60;
        t += dt;
        const go = p.due(Math.min(0.05, dt));
        if (go) p.took(go);
        if (p.at !== was) seen.push(`${t.toFixed(0)} s ${p.rate}/s`), (was = p.at);
      }
      return seen.slice(0, 9).join(', ');
    }, cost))); // prettier-ignore
};
