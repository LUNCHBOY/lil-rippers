// What a picture of the battle costs, and what it is made of.   node tools/look.mjs tools/scenes/stage-cost.mjs
//   AT=alley: in the yard.   N=360 pictures measured.   WHO='["p01","p09"]'
// Without a screen, so only good to compare with itself. Drawing is asynchronous: a pixel is read back after every picture so that the card's
// work counts as well (whole), next to what the script alone takes (script).
const E = process.env;
export default async ({ page, log }) => {
  await page.play('title');
  log(
    await page.eval(
      async (o) => {
        await rip.go('battle', { seats: o.who.map((person) => ({ person })), me: 0, seed: 4, skill: 0.6, ...(o.at && { at: o.at, spot: 'yard' }), onEnd() {} }); // prettier-ignore
        const s = rip.screen.now;
        if (!s) throw new Error('the battle did not open: ' + (rip.err?.stack || rip.err));
        const rest = () => new Promise((r) => setTimeout(r)),
          gl = rip.R.r.getContext(),
          px = new Uint8Array(4),
          q = (a, k) => +[...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))].toFixed(1),
          info = rip.R.r.info,
          b = s.session.battle,
          out = [];
        for (let n = 0; n < 900 && b.phase !== 2; n++) if ((rip.step(1 / 60), n % 25 === 24)) await rest();
        for (let n = 0; n < 60; n++) rip.step(1 / 60);
        const sum = {},
          peak = [],
          wrap = (o, k, name) => {
            const f = o[k];
            o[k] = function (...a) {
              const t = performance.now(),
                r = f.apply(this, a);
              sum[name] = (sum[name] || 0) + performance.now() - t;
              return r;
            };
          };
        s.people.forEach((p) => wrap(p, 'update', 'players'));
        s.crowd.forEach((p) => wrap(p, 'update', 'friends'));
        [...s.people, ...s.crowd].forEach((p) => wrap(p.face, 'see', '(faces)'));
        wrap(s.fx, 'update', 'effects');
        wrap(s.fx, 'on', 'effects start');
        s.fx.faces?.booth && wrap(s.fx.faces.booth, 'step', '(booth)');
        wrap(s.session, 'advance', 'battle + bot');
        s.rippers.forEach((m) => wrap(m, 'update', 'lil rippers'));
        wrap(rip.R, 'render', 'render');
        const run = async (N) => {
          const js = [],
            all = [];
          for (let n = 0; n < N; n++) {
            for (const k in sum) sum[k] = 0;
            const t = performance.now();
            rip.step(1 / 60);
            const ms = performance.now() - t;
            js.push(ms);
            peak.push({
              ms,
              n,
              tri: info.render.triangles,
              calls: info.render.calls,
              phase: b.phase,
              freeze: b.freeze,
              ...sum,
            });
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            all.push(performance.now() - t);
            if (n % 25 === 24) await rest();
          }
          return `script ${q(js, 0.5)} / ${q(js, 0.95)}  whole ${q(all, 0.5)} / ${q(all, 0.95)} ms (middle / 95%)`;
        };
        // as it was and as it is by turns, so that whatever else the computer does hits both
        const { Face } = await import('/js/rip/stage/faces.js'),
          each = Face.each,
          ab = { before: [], now: [] };
        for (let k = 0; k < 12; k++) {
          const now = k % 2 === 1;
          Face.each = now ? each : 1;
          s.crowd.forEach((w) => w.shade.on(now));
          s.people.forEach((w) => w.shade.on(now && s.session.battle.phase === 2));
          peak.length = 0;
          await run(60);
          ab[now ? 'now' : 'before'].push(...peak.slice(4).map((p) => [p.ms, p.tri]));
        }
        for (const k in ab) {
          const ms = ab[k].map((p) => p[0]),
            tri = ab[k].map((p) => p[1] / 1000);
          out.push(
            `${k}: ${q(ms, 0.25)} / ${q(ms, 0.5)} / ${q(ms, 0.95)} ms (25%, middle, 95%), ${q(tri, 0.5)}k triangles, at most ${q(tri, 1)}k`,
          );
        }
        peak.length = 0;
        out.push(await run(o.n));
        const say = (p) => `${p.n}: ${p.ms.toFixed(1)} ms, ${(p.tri / 1000).toFixed(0)}k, ${p.calls} calls, phase ${p.phase} | ` + Object.keys(sum).filter((k) => p[k] > 0.25).map((k) => `${k} ${p[k].toFixed(1)}`).join(' '); // prettier-ignore
        const mean = { n: 'mean', phase: '' };
        for (const k of ['ms', 'tri', 'calls', ...Object.keys(sum)])
          mean[k] = peak.reduce((a, p) => a + p[k], 0) / peak.length;
        mean.calls = Math.round(mean.calls);
        out.push(say(mean));
        peak.sort((a, b) => b.ms - a.ms);
        out.push('slowest', ...peak.slice(0, 14).map(say));
        out.push('most triangles ' + say(peak.sort((a, b) => b.tri - a.tri)[0]));
        // what goes when something goes
        const count = () => (rip.step(0), rip.step(0), [info.render.triangles, info.render.calls]),
          full = count(),
          without = (name, list) => {
            const was = list.map((m) => m.visible);
            list.forEach((m) => (m.visible = false));
            const c = count();
            list.forEach((m, i) => (m.visible = was[i]));
            out.push(`${name}: ${((full[0] - c[0]) / 1000).toFixed(0)}k triangles, ${full[1] - c[1]} calls`);
          },
          scene = rip.scene;
        out.push(`everything: ${(full[0] / 1000).toFixed(0)}k triangles, ${full[1]} calls`);
        without('two players', s.people.map((p) => p.root)); // prettier-ignore
        s.crowd.forEach((w) => without('friend ' + w.person.id, [w.root]));
        without('bowl', [s.bowl.root.children.length ? s.bowl.mesh : s.bowl.root]);
        without('lil rippers', s.rippers.map((m) => m.root)); // prettier-ignore
        without('everything of the bowl', [rip.bowl]);
        const rest_ = scene.children.filter((c) => c !== rip.bowl && !c.isLight);
        rest_.forEach((c) => without('scene: ' + (c.name || c.type) + ' ' + c.children.length, [c]));
        const sh = rip.R.r.shadowMap.enabled;
        rip.R.r.shadowMap.enabled = false;
        const c = count();
        rip.R.r.shadowMap.enabled = sh;
        out.push('shadows: ' + ((full[0] - c[0]) / 1000).toFixed(0) + 'k');
        const tri = (g) => (g?.index ? g.index.count : g?.attributes.position?.count || 0) / 3;
        for (const p of [...s.people, ...s.crowd]) {
          const l = [];
          p.root.traverse(
            (m) =>
              m.isMesh &&
              l.push(`${m.name || m.type} ${(tri(m.geometry) / 1000).toFixed(1)}k${m.castShadow ? '+' : ''}`),
          );
          out.push(p.person.id + ': ' + l.join(', '));
        }
        return out.join('\n');
      },
      { at: E.AT, n: +(E.N || 360), who: JSON.parse(E.WHO || '["p01","p09"]') },
    ),
  );
};
