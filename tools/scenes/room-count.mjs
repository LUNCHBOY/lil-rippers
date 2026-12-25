// What hangs in the scene and is moved every picture, seen or not, and which paints change their program from draw to draw.   AT=alley
export default async ({ page, log, wait }) => {
  const at = process.env.AT || 'alley';
  await page.play('title');
  await page.eval(() => { if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' }); }); // prettier-ignore
  await page.play('roam', { at });
  for (let i = 0; i < 200 && !(await page.eval('!!rip.screen?.folk?.you')); i++) await page.run(0.1), await wait(50);
  await page.run(2);
  const l = await page.eval(() => {
    const out = [],
      count = (o) => { let n = 0, b = 0, m = 0, hid = 0; o.traverse((x) => { n++; if (x.isBone) b++; if (x.isMesh) m++; }); return `${n} (bones ${b}, meshes ${m})`; }; // prettier-ignore
    const walk = (o, d, vis) => {
      let n = 0;
      o.traverse(() => n++);
      if (n < 60) return;
      out.push(`${'  '.repeat(d)}${o.type} ${o.name || '-'} ${vis && o.visible ? '' : 'HIDDEN '}${count(o)}${o.matrixAutoUpdate ? '' : ' still'}`);
      if (d < 3) for (const c of o.children) walk(c, d + 1, vis && o.visible);
    };
    walk(rip.R.scene, 0, true);
    const r = rip.R.r, draw = r.renderBufferDirect, last = new Map(), flips = new Map(); // prettier-ignore
    r.renderBufferDirect = function (c, s, g, m, o, gr) {
      const k = `${o.isInstancedMesh ? 'inst ' : ''}${o.isInstancedMesh && o.instanceColor ? 'icol ' : ''}${o.isSkinnedMesh ? 'skin ' : ''}${o.isBatchedMesh ? 'batch ' : ''}${g.morphAttributes?.position ? 'morph ' : ''}${g.attributes.color ? `col${g.attributes.color.itemSize} ` : ''}${g.attributes.tangent ? 'tan ' : ''}recv${+o.receiveShadow} rt${r.getRenderTarget()?.texture?.name || r.getRenderTarget()?.uuid?.slice(0, 4)}`; // prettier-ignore
      const e = last.get(m);
      if (e && e !== k) { const f = flips.get(m) || { n: 0, ways: new Set(), who: new Set() }; f.n++; f.ways.add(k).add(e); f.who.add(o.name || o.parent?.name || o.type); flips.set(m, f); } // prettier-ignore
      last.set(m, k);
      return draw.call(r, c, s, g, m, o, gr);
    };
    for (let i = 0; i < 20; i++) rip.step(1 / 60);
    r.renderBufferDirect = draw;
    out.push('paints that flip, times a picture');
    for (const [m, f] of [...flips].sort((a, b) => b[1].n - a[1].n).slice(0, 14)) out.push(`  ${(f.n / 20).toFixed(1)} ${m.type} ${m.name} | ${[...f.ways].join(' / ')} | ${[...f.who].slice(0, 5).join(',')}`);
    return out;
  });
  log(l.join('\n'));
};
