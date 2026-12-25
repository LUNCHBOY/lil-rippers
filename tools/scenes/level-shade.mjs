// Do shadows stay where they are while one walks? The camera walks a straight line in small steps with the shadows as the game takes them. At every step
// a second picture is taken from the same eye with the shadows of a step 3 m further on: whatever differs has moved by itself, and shows up as popping.
//   PLACE=alley LINE='[[x,y,z, x,y,z], ..]'  from, to; looks along the line. STEPS=6     prints how much of the picture changes, saves the worst pair
export default async ({ page, shot, log }) => {
  const id = process.env.PLACE || 'alley', LINES = JSON.parse(process.env.LINE), STEPS = +process.env.STEPS || 6; // prettier-ignore
  await page.play();
  await page.eval(async (id) => {
    if (id !== 'home') await rip.visit(id);
    const w = console.warn;
    console.warn = () => {};
    await rip.go('nobody', { at: id });
    console.warn = w;
    rip.ui.replaceChildren();
  }, id);
  await page.run(1);
  await page.eval(() => {
    const S = rip.R.shadows, up = S.update.bind(S); // prettier-ignore
    window.ahead = 0;
    S.update = (at, cam) => {
      if (!ahead) return up(at, cam);
      const d = cam.getWorldDirection(cam.position.clone()), p = cam.position.clone(); // prettier-ignore
      d.y = 0;
      d.normalize().multiplyScalar(ahead);
      cam.position.add(d);
      up(at.clone().add(d), cam);
      cam.position.copy(p);
    };
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 180;
    window.X = c.getContext('2d', { willReadFrequently: true });
    window.grab = () => (X.drawImage(rip.R.canvas, 0, 0, 320, 180), X.getImageData(0, 0, 320, 180).data);
  });
  for (const [n, [a, b, c, x, y, z]] of LINES.entries()) {
    let worst = [0, 0];
    for (let i = 0; i <= STEPS; i++) {
      const k = i / STEPS, p = [a + (x - a) * k, b + (y - b) * k, c + (z - c) * k]; // prettier-ignore
      const see = (off) =>
        page.eval(
          (p, d, off) => {
            window.ahead = off;
            rip.R.setLens(66, 0);
            rip.cam.position.set(...p);
            rip.cam.lookAt(p[0] + d[0], p[1] + d[1] - 0.12 * Math.hypot(...d), p[2] + d[2]);
            rip.focus.position.set(p[0] + (d[0] / Math.hypot(...d)) * 3, p[1] - 1.6, p[2] + (d[2] / Math.hypot(...d)) * 3);
            for (let i = 0; i < 4; i++) rip.step(1e-6);
            // read at once: afterwards the browser has thrown the drawing away
            window[off ? 'B' : 'A'] = grab();
            return A.some((v) => v > 0);
          },
          p, [x - a, y - b, z - c], off,
        ); // prettier-ignore
      if (!(await see(0))) log('EMPTY picture');
      await see(3);
      const d = await page.eval(() => { let n = 0; for (let i = 0; i < A.length; i += 4) n += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 45; return (100 * n) / (320 * 180); }); // prettier-ignore
      if (d > worst[0]) worst = [d, i, p];
      log(`${id} line ${n} step ${i}: ${d.toFixed(2)} % of the picture`);
    }
    const p = worst[2];
    if (!p) continue;
    for (const off of [0, 3]) {
      await page.eval((p, d, off) => { window.ahead = off; rip.cam.position.set(...p); rip.cam.lookAt(p[0] + d[0], p[1] + d[1] - 0.12 * Math.hypot(...d), p[2] + d[2]); rip.focus.position.set(p[0] + (d[0] / Math.hypot(...d)) * 3, p[1] - 1.6, p[2] + (d[2] / Math.hypot(...d)) * 3); }, p, [x - a, y - b, z - c], off); // prettier-ignore
      await page.run(0.08);
      await shot(`${id}-${n}-${off ? 'ahead' : 'here'}`);
    }
  }
};
