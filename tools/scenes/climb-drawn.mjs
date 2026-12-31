// Is the body still drawn after a climb? Counts the pixels that change when it is taken out of the picture, after every vault and every pull up.
// Inner numbers can all look right while nobody is there. gone must be empty. checks: the share of the picture the body has, in 10000ths
//   PLACE=alley,home WHO=p04,p07 SECS=20 PICS=<folder> node tools/look.mjs tools/scenes/climb-drawn.mjs --url none --size 844x390
const { PLACE = 'alley', WHO = 'p04,p07', SECS = '25', DPR = '1' } = process.env;
import fs from 'node:fs';
export default async ({ page, log, size: [W, H] }) => {
  await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: +DPR, mobile: true });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.goto('/'); await page.play();
  for (const who of WHO.split(',')) for (const place of PLACE.split(',')) {
    const r = await page.eval(async (who, place, secs) => {
      const S = rip.save; S.first(who, { core: 'cat', name: 'Biscuit' }); S.data.settings.learned = { 'roam run': 9, 'roam look': 9, 'roam jump': 9, 'roam sprint': 9, 'roam ripper': 9 };
      await rip.go('title'); await rip.go('roam', { at: place }); for (let i = 0; i < 60; i++) rip.step(1 / 60);
      const { BTN } = await import('/js/sim/input.js'), { MOVE } = await import('/js/sim/state.js'), { EASY } = await import('/js/paint/ease.js'), N = Object.fromEntries(Object.entries(MOVE).map(([k, v]) => [v, k]));
      const s = rip.screen, b = s.body, v = s.view, R = rip.R, a = b.a, cv = R.r.domElement, gl = R.r.getContext();
      const o = { b: 0, go: 1 }, stp = b.step; b.step = function (d, i) { return stp.call(this, d, Object.assign(i, { b: o.b, mx: 0, mz: o.go })); };
      const grab = () => { const u = new Uint8Array(cv.width * cv.height * 4); R.render(1e-4, rip.focus); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, cv.width, cv.height, gl.RGBA, gl.UNSIGNED_BYTE, u); return u; };
      const body = () => { const x = grab(); a.root.visible = false; const y = grab(); a.root.visible = true; let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 24) n++; return +((1e4 * n) / (x.length / 4)).toFixed(0); };
      let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, home = [{ x: b.p.x, y: b.p.y, z: b.p.z }], pts = [...home], out = { who, place, EASY, start: body(), climbs: 0, fades: 0, checks: [], gone: [] }; window.PICS = [];
      const until = performance.now() + secs * 1000;
      for (let leg = 0; performance.now() < until; leg++) {
        const p = pts[Math.floor(rnd() * pts.length)]; b.put(p.x, p.y + 0.02, p.z, rnd() * 6.28); v.yaw = b.p.yaw; v.snap(); o.go = 1;
        let hit = 0, was = 0, f = 0, m = '';
        for (let i = 0; i < 90 && !(hit && i - hit > 14); i++) { o.b = BTN.SPRINT | (i % 22 < 6 ? BTN.JUMP : 0); v.spin(0.01, 0); rip.step(1 / 30); const M = b.p.mode; if ((M === MOVE.VAULT || M === MOVE.MANTLE) && M !== was) { out.climbs++; hit ||= i; m = N[M]; } was = M; if (v.self > 0.3) f = 1; if (!M && i % 30 === 0) pts.push({ x: b.p.x, y: b.p.y, z: b.p.z }); }
        if (!hit) continue; out.fades += f; o.go = 0; o.b = 0; for (let i = 0; i < 30; i++) rip.step(1 / 30);
        const n = body(); out.checks.push(n); if (n < 40) { out.gone.push([m, f, n, +v.self.toFixed(2), b.p.x.toFixed(1), b.p.y.toFixed(1), b.p.z.toFixed(1), v.yaw.toFixed(2)].join(' ')); if (PICS.length < 4) { grab(); PICS.push(cv.toDataURL('image/jpeg', .7)); } }
        await new Promise((r) => setTimeout(r));
      }
      b.step = stp; out.checks = out.checks.sort((x, y) => x - y).filter((_, i, l) => i % Math.ceil(l.length / 12) === 0); return out;
    }, who, place, +SECS);
    log(JSON.stringify(r)); const f = await page.eval(() => PICS); f.forEach((u, i) => fs.writeFileSync(`${process.env.PICS || '.'}/${place}-${who.slice(0, 6)}-${i}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  }
};
