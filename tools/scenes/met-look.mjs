// The museum: from above with the roofs off, from places where one stands, the line over all five wings with real movement, and what it costs.
//   PART=plan,walk,line,cost   AT='[["name", x, z, yaw, y, pitch], ..]' other places     node tools/look.mjs tools/scenes/met-look.mjs --out previews/met
const VIEWS = [
  ['arrive', 0.55, 8.7, 3.11], ['hall', 9.4, 6.2, -2.2], ['stairs', 1.2, -4.6, 3.1], ['back', -1.2, -21.6, 0.05, 4.6], ['greek', -15.8, 1.2, -1.62], ['under-glass', -26.35, 2.4, -1.2, 6.8],
  ['kids', -10.7, 11.0, -0.75], ['deck', -28.6, 10.6, 1.35, 4.6], ['egypt', 16.4, 1.8, 1.45], ['temple', 43, 9.6, -2.35], ['over-water', 17, 10, 1.95, 4.6], ['vases', -9.6, -15, -1.4],
  ['works', 11.0, -13, 2.9, 4.6], ['music', 1.6, -28.4, 3.3, 4.6], ['crypt', -5.5, -26, 2.5], ['knights', 0.8, -40.6, 3.05], ['loggia', 6, -40.4, 3.6, 4.6], ['screen', -6, -57, 0.5], ['cafe', 10, 9.6, 0.1], ['balcony', -12.6, 5.4, 1.9, 4.6],
]; // prettier-ignore
export default async ({ page, shot, log, wait }) => {
  const part = (process.env.PART || 'plan,walk').split(','),
    only = process.env.ONLY?.split(','),
    V = process.env.AT ? JSON.parse(process.env.AT) : VIEWS.filter((v) => !only || only.includes(v[0])),
    place = process.env.PLACE || 'met'; // another place, to lay beside it
  await page.play();
  await page.eval(async (place) => {
    (await import('/js/rip/screens.js')).PLACES.met ||= './cities/met/city.js';
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    window.T0 = performance.now();
    void rip.go('roam', { at: place });
  }, place); // prettier-ignore
  for (let i = 0; i < 200 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05), await wait(20);
  log('there after', await page.eval(() => ((performance.now() - T0) / 1000).toFixed(1)), 's');
  await wait(1500);
  await page.run(2);
  const put = (x, z, yaw, y = 0, pitch) => page.eval((x, z, yaw, y, pitch) => { const { body, view } = rip.screen; body.put(x, y, z, yaw), (view.yaw = yaw); if (pitch !== null) view.pitch = pitch; view.snap(); }, x, z, yaw, y, pitch ?? null); // prettier-ignore
  if (part.includes('plan')) {
    // straight down: what hangs over the floors is left out, once for each storey
    for (const [name, cut] of [
      ['upper', 7.2],
      ['ground', 3.4],
    ]) {
      const url = await page.eval(async (cut) => {
        const { THREE } = await import('/js/render.js'),
          r = rip.R.r, w = 1800, h = 1660, t = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace, samples: 4 }), cam = new THREE.OrthographicCamera(-46.5, 44.5, 42, -42, 0.1, 60); // prettier-ignore
        cam.position.set(0, cut, -19), cam.up.set(0, 0, -1), cam.lookAt(0, 0, -19), cam.updateMatrixWorld();
        const z = rip.place.zones, hid = [];
        rip.scene.traverse((m) => m.isMesh && !m.visible && (hid.push(m), (m.visible = true)));
        const sh = r.shadowMap.enabled;
        (r.shadowMap.enabled = false), r.setRenderTarget(t), r.setClearColor('#2a2145', 1), r.clear(), r.render(rip.scene, cam);
        const px = new Uint8Array(w * h * 4);
        r.readRenderTargetPixels(t, 0, 0, w, h, px), r.setRenderTarget(null), (r.shadowMap.enabled = sh);
        for (const m of hid) m.visible = false;
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), d = g.createImageData(w, h); // prettier-ignore
        for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
        g.putImageData(d, 0, 0), (c.id = 'fromabove'), (c.style.cssText = 'position:fixed;inset:0;margin:auto;height:100%;z-index:99999;background:#2a2145'), document.body.append(c); // prettier-ignore
        return !!z;
      }, cut); // prettier-ignore
      await wait(200);
      await shot('plan-' + name);
      await page.eval(() => document.getElementById('fromabove').remove());
      log('from above', name, url);
    }
  }
  if (part.includes('walk'))
    for (const [n, x, z, yaw, y, pitch] of V) {
      if (x !== null) await put(x, z, yaw, y, pitch);
      await page.run(0.7);
      await shot('walk-' + n);
    }
  if (part.includes('cost'))
    for (const [n, x, z, yaw, y, pitch] of V) {
      await put(x, z, yaw, y, pitch);
      await page.run(0.4);
      log(n, await page.eval(() => {
        const r = rip.R.r, gl = r.getContext(), px = new Uint8Array(4), L = [];
        r.info.autoReset = false, r.info.reset(), rip.R.render(1 / 60, rip.focus);
        const q = [r.info.render.calls, r.info.render.triangles];
        r.info.autoReset = true;
        for (let i = 0; i < 15; i++) { const t = performance.now(); rip.R.render(1 / 60, rip.focus), gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), L.push(performance.now() - t); }
        return `${q[0]} draws, ${q[1]} triangles, ${L.sort((a, b) => a - b)[7].toFixed(1)} ms`;
      })); // prettier-ignore
    }
  // the same picture with hiding and without: what is different was hidden though one sees it
  if (part.includes('hide')) {
    const at = await page.eval(async () => {
      const { PATHS } = await import('/js/rip/cities/met/plan.js'), { LINES } = await import('/js/rip/cities/met/lines.js'); // prettier-ignore
      return [...PATHS.points, ...LINES['over all five wings'].go.map((p) => [p[0], p[2], p[1]])];
    });
    let n = 0, bad = []; // prettier-ignore
    for (const [i, [x, y, z]] of at.entries())
      for (let k = 0; k < 3; k++) {
        const yaw = i * 0.9 + k * 2.1;
        await put(x, z, yaw, y), await page.run(0.1);
        const d = await page.eval(() => {
          const r = rip.R.r, gl = r.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, take = () => { r.shadowMap.needsUpdate = true; rip.R.render(0, rip.focus); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; }, hid = []; // prettier-ignore
          take();
          const a = take();
          rip.scene.traverse((m) => m.isMesh && !m.visible && /^[a-z]+\|/.test(m.name) && hid.push(m));
          for (const m of hid) m.visible = true;
          take();
          const b = take();
          for (const m of hid) m.visible = false;
          const off = (q) => { let c = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - q[i]) + Math.abs(a[i + 1] - q[i + 1]) + Math.abs(a[i + 2] - q[i + 2]) > 24) c++; return c; }, c = off(b), who = []; // prettier-ignore
          // which one it is
          if (c > 60) for (const m of hid) (m.visible = true), take(), who.push([off(take()), m.name]), (m.visible = false); // prettier-ignore
          // the same picture once more: whatever differs here moves by itself and has nothing to do with hiding
          for (const m of hid) m.visible = false;
          take();
          const self = c > 60 ? off(take()) : 0;
          return [self > 60 ? 0 : c, hid.length, (self > 60 ? 'MOVES ' + self + ' ' : '') + who.sort((x, y) => y[0] - x[0]).slice(0, 2).join(' ')];
        }); // prettier-ignore
        n++;
        if (d[0] > 60) bad.push([d[0], x, y, z, +yaw.toFixed(2), d[2]]), bad.length < 9 && (await shot('hide-' + bad.length)); // prettier-ignore
        if (d[2].startsWith('MOVES')) log(d[2], 'by itself at', x, y, z);
        if (n % 40 === 0) log(n, 'pictures,', bad.length, 'different, hidden now', d[1]);
      }
    log('hide:', n, 'pictures,', bad.length, 'different', JSON.stringify(bad.sort((a, b) => b[0] - a[0]).slice(0, 14)));
  }
  // does one always see oneself: at every point of the ways, looking to eight sides. gone: faded away, near: the camera is closer than 1.2 m, behind: something solid in between
  if (part.includes('self')) {
    const at = await page.eval(() => rip.place.paths.points),
      sum = { n: 0, gone: 0, near: 0, behind: 0 }, L = []; // prettier-ignore
    for (const [i, [x, y, z]] of at.entries())
      for (let k = 0; k < 8; k++) {
        const yaw = (k * Math.PI) / 4;
        await put(x, z, yaw, y, -0.02), await page.run(0.35);
        const q = await page.eval(() => {
          const { view, me } = rip.screen, c = rip.cam.position, b = [me.pos?.x ?? me.x, (me.pos?.y ?? me.y) + 1.1, me.pos?.z ?? me.z], d = Math.hypot(c.x - b[0], c.y - b[1], c.z - b[2]); // prettier-ignore
          let hit = '';
          for (let t = 0.05; t < d - 0.35 && !hit; t += 0.06) { const u = t / d, h = rip.phys.near(c.x + (b[0] - c.x) * u, c.y + (b[1] - c.y) * u, c.z + (b[2] - c.z) * u, 0, 'crew', true); if (h.d < 0.01) hit = h.s + ''; } // prettier-ignore
          return [view.self, d, hit];
        });
        sum.n++;
        const w = q[0] > 0.3 ? 'gone' : q[2] ? 'behind' : q[1] < 1.2 ? 'near' : '';
        if (w) sum[w]++, L.push(`${w} ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)} yaw ${yaw.toFixed(2)} self ${q[0].toFixed(2)} dist ${q[1].toFixed(2)} ${q[2]}`); // prettier-ignore
      }
    log('self:', JSON.stringify(sum));
    for (const l of L.slice(0, +process.env.MANY || 40)) log(l);
  }
  if (part.includes('line')) {
    await page.eval(async () => {
      const { Runner } = await import('/js/rip/cities/kit/line.js'), { LINES } = await import('/js/rip/cities/met/lines.js'),
        l = LINES['over all five wings'], s = rip.screen, r = (window.run = new Runner(l)), [x, z, y] = l.from, yaw = Math.atan2(l.go[0][0] - x, l.go[0][1] - z); // prettier-ignore
      s.body.put(x, y, z, yaw), (s.view.yaw = yaw), s.view.snap();
      s.steer = (dt) => {
        if (r.done) return { b: 0, mx: 0, mz: 0 };
        const o = r.next(s.body.p, dt), d = Math.atan2(Math.sin(o.yaw - s.view.yaw), Math.cos(o.yaw - s.view.yaw));
        s.view.yaw += d * (1 - Math.exp(-dt * 7));
        const e = s.view.yaw - o.yaw;
        return { b: o.b, mx: Math.sin(e), mz: Math.cos(e) };
      };
    }); // prettier-ignore
    let t = 0;
    for (let i = 0; i < 40 && !(await page.eval(() => run.done)); i++) await page.run(0.8), (t += 0.8), i % 3 === 1 && (await shot('line-' + String(i).padStart(2, '0'))); // prettier-ignore
    log('the line', await page.eval(() => (run.done ? 'all the way' : 'before point ' + run.i)), t.toFixed(1), 's');
    await page.eval(() => (rip.screen.steer = null));
  }
  log('errors:', JSON.stringify(page.errors.slice(0, 6)));
};
