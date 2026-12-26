// Versus: does what they say lie on anybody? All sixteen, on both sides, every picture of their film. Prints who is touched, one picture each of the tallest and the smallest
export default async ({ page, shot }) => {
  await page.play();
  const bad = [];
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
    const id = 'p' + String(n).padStart(2, '0');
    const r = await page.eval(async (id) => {
      const { versus, poses } = await import('/js/rip/cup/versus.js'),
        { rival } = await import('/js/rip/cup/rivals.js'),
        s = { ...rival(id, 'alley'), cpu: true },
        V = versus(rip, { seats: [s, s], title: 'First Cup · Semi-final', records: ['4 won', 'First time'], n: 0, arena: 'hill', secs: 60 }); // prettier-ignore
      rip.ui.replaceChildren(V.root);
      const f = [poses(rip, s, 0), poses(rip, s, 1)];
      await Promise.all(f.map((q) => q.ready));
      await new Promise((r) => setTimeout(r, 900));
      return [...V.root.querySelectorAll('.vside')].map((side, i) => {
        const m = side.querySelector('.vman').getBoundingClientRect(),
          h = side.querySelector('.vhi').getBoundingClientRect(),
          k = f[i].w / m.width,
          x = f[i].canvas.getContext('2d');
        let most = 0;
        for (let q = 0; q < f[i].n; q++) {
          const a = Math.max(0, (h.left - m.left) * k),
            b = Math.min(f[i].w, (h.right - m.left) * k),
            c = Math.max(0, (h.top - m.top) * k),
            d = (h.bottom - m.top) * k;
          if (b - a < 1 || d - c < 1) continue;
          const px = x.getImageData(q * f[i].w + a, c, b - a, d - c).data;
          let on = 0;
          for (let j = 3; j < px.length; j += 4) on += px[j] > 128;
          most = Math.max(most, on / (px.length / 4));
        }
        return Math.round(most * 100);
      });
    }, id);
    console.log(id, 'covered', r.join('% '), '%');
    if (Math.max(...r) > 0) bad.push(id);
    if ([3, 7, 12, 8, 15, 16].includes(n)) await shot('strip-' + id);
  }
  console.log(bad.length ? 'touched: ' + bad.join(' ') : 'nobody is touched');
};
