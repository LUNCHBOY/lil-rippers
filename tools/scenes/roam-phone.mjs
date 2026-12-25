// What the game weighs on a phone: 844x390 at three pixels to the point, a thumb instead of a mouse. Everything WebGL is given is counted where it is given,
// so the numbers are bytes and not guesses. What the browser needs on top of that, and when a real phone closes a page, cannot be seen here.
//   node tools/look.mjs tools/scenes/roam-phone.mjs --size 844x390 --out previews/roam        LIGHT=0|1 the choice in Settings (nothing: by itself)
//   PARTS=home,alley,battle,laps LAPS=5 SLOW=4 DEEP=1 (the biggest pieces) DPR=3 MOBILE=0 (a computer) SHOTS=1
const MB = (b) => (b / 1048576).toFixed(1);
export default async ({ page, log, wait, shot, size }) => {
  const env = process.env,
    parts = (env.PARTS || 'home,alley,battle,laps').split(','),
    mobile = env.MOBILE !== '0',
    dpr = +(env.DPR || (mobile ? 3 : 1));
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(${(light) => {
      if (light !== null) {
        const s = JSON.parse(localStorage['lil-rippers'] || 'null');
        if (s?.data) ((s.data.settings ||= {}).picture = light), (localStorage['lil-rippers'] = JSON.stringify(s));
        else localStorage['lil-rippers'] = JSON.stringify({ v: 1, at: 0, data: { settings: { picture: light } } });
      }
      // on a phone the page is only a frame with the game in it (ui/frame.js). Here the game itself is wanted
      let asked = 0;
      const media = window.matchMedia.bind(window);
      window.matchMedia = (q) => (/hover:none/.test(q) && !asked++ ? { matches: false } : media(q));
      // drawings the page still has
      window.DRAWN = [];
      const make = document.createElement.bind(document);
      document.createElement = (k, ...o) => {
        const e = make(k, ...o);
        if (k === 'canvas') DRAWN.push(new WeakRef(e));
        return e;
      };
      const G = (window.GPU = { all: new Map(), n: 0, sent: 0 }),
        P = WebGL2RenderingContext.prototype,
        bound = new Map(), // unit and target -> texture
        at = { unit: 0, rb: null },
        add = (o, k, b, what) => {
          let e = G.all.get(o);
          if (!e) G.all.set(o, (e = { kind: what, parts: new Map(), by: '' }));
          e.parts.set(k, b);
        };
      const wrap = (k, f) => {
        const was = P[k];
        P[k] = function (...a) {
          f(...a);
          return was.apply(this, a);
        };
      };
      // bytes for one point
      const T = { 0x1908: 4, 0x1907: 3, 0x1903: 1, 0x8229: 1, 0x822b: 2, 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x822e: 4, 0x822d: 2, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8051: 4, 0x8c3a: 4, 0x8c41: 4, 0x8c3a0: 4, 0x8230: 8, 0x822f: 4, 0x8d62: 2 }, // prettier-ignore
        faces = (t) => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t),
        cur = (t) => bound.get(at.unit + ' ' + faces(t)),
        name = () => (new Error().stack || '').split('\n').slice(3).map((l) => /([\w.-]+\.js)[^:]*:(\d+)/.exec(l)).filter((m) => m && !/three|cdn/.test(m[1])).slice(0, 2).map((m) => m[1] + ':' + m[2]).join(' < '); // prettier-ignore
      wrap('activeTexture', (u) => (at.unit = u));
      wrap('bindTexture', (t, x) => bound.set(at.unit + ' ' + t, x));
      wrap('bindRenderbuffer', (t, x) => (at.rb = x));
      wrap('texStorage2D', (t, l, f, w, h) => {
        const x = cur(t);
        let b = 0;
        for (let i = 0; i < l; i++) b += Math.max(1, w >> i) * Math.max(1, h >> i) * (T[f] || 4);
        add(x, 'store', b * (t === 0x8513 ? 6 : 1), 'texture');
        G.all.get(x).size = `${w}x${h}${l > 1 ? ' mips' : ''} ${T[f] ? T[f] + 'B' : '0x' + f.toString(16)}`;
        G.all.get(x).by ||= name();
      });
      wrap('texStorage3D', (t, l, f, w, h, d) => {
        add(cur(t), 'store', w * h * d * (T[f] || 4), 'texture');
        G.all.get(cur(t)).size = `${w}x${h}x${d}`;
      });
      wrap('texImage2D', (t, l, f, w, h) => {
        if (typeof h !== 'number') return;
        const x = cur(t);
        add(x, t + ' ' + l, w * h * (T[f] || 4), 'texture');
        if (!l) (G.all.get(x).size = `${w}x${h} ${T[f] || '?'}B`), (G.all.get(x).by ||= name());
      });
      wrap(
        'renderbufferStorage',
        (t, f, w, h) => (
          add(at.rb, 'b', w * h * (T[f] || 4), 'target'), (G.all.get(at.rb).size = `${w}x${h} ${T[f] || '?'}B`)
        ),
      );
      wrap(
        'renderbufferStorageMultisample',
        (t, s, f, w, h) => (
          add(at.rb, 'b', w * h * (T[f] || 4) * Math.max(1, s), 'target'),
          (G.all.get(at.rb).size = `${w}x${h} x${s} ${T[f] || '?'}B`)
        ),
      );
      const buf = new Map();
      wrap('bindBuffer', (t, b) => buf.set(t, b));
      wrap('bindVertexArray', () => buf.delete(0x8893));
      wrap('bufferData', (t, d) => {
        const b = buf.get(t);
        if (b) add(b, 'b', typeof d === 'number' ? d : d?.byteLength || 0, 'shape');
      });
      for (const k of ['deleteTexture', 'deleteRenderbuffer', 'deleteBuffer']) wrap(k, (o) => G.all.delete(o));
      G.sum = () => {
        const o = { texture: 0, target: 0, shape: 0 };
        for (const e of G.all.values()) for (const b of e.parts.values()) o[e.kind] += b;
        return o;
      };
      G.most = (n) => [...G.all.values()].map((e) => [[...e.parts.values()].reduce((a, b) => a + b, 0), e.kind, e.size || '', e.by]).sort((a, b) => b[0] - a[0]).slice(0, n); // prettier-ignore
      // what the page fetched, unpacked
      const fetched = (G.fetched = []),
        ask = window.fetch;
      window.fetch = async (...a) => {
        const r = await ask(...a);
        r.clone().arrayBuffer().then((b) => fetched.push([b.byteLength, String(a[0]).split('/').slice(-2).join('/')])); // prettier-ignore
        return r;
      };
    }})(${env.LIGHT === undefined ? 'null' : JSON.stringify(env.LIGHT)})`,
  });
  await page.send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: dpr, mobile, screenWidth: size[0], screenHeight: size[1] }); // prettier-ignore
  if (mobile) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.goto('/');
  await wait(600);
  await page.until('!!window.rip?.ready', 150000);
  await page.eval('rip.hold = true');
  const heap = async () => {
    await page.send('HeapProfiler.collectGarbage');
    const q = await page.send('Runtime.getHeapUsage');
    return [q.usedSize, q.backingStorageSize || 0];
  };
  const weigh = async (what) => {
    const [h, b] = await heap(),
      s = await page.eval(() => {
        const s = GPU.sum(),
          i = rip.R.r.info;
        return { ...s, drawn: DRAWN.map((w) => w.deref()).reduce((a, c) => a + (c && c.id !== 'c' ? c.width * c.height * 4 : 0), 0), textures: i.memory.textures, shapes: i.memory.geometries, draws: i.render.calls, tris: i.render.triangles, px: rip.R.rt.width + 'x' + rip.R.rt.height, canvas: rip.R.W + 'x' + rip.R.H, step: rip.R.pace?.at ?? '-', programs: i.programs.length }; // prettier-ignore
      });
    const gpu = s.texture + s.target + s.shape;
    log(`${what.padEnd(22)} graphics ${MB(gpu).padStart(6)} MB (textures ${MB(s.texture)}, targets ${MB(s.target)}, shapes ${MB(s.shape)}) · page ${MB(h)} + ${MB(b)} MB · drawings ${MB(s.drawn)} MB · ${s.draws} draws, ${Math.round(s.tris / 1000)}k triangles · painted ${s.px}, shown ${s.canvas}, step ${s.step}, ${s.textures} tex ${s.shapes} geo ${s.programs} shaders`); // prettier-ignore
    if (env.DEEP) for (const [n, k, z, by] of await page.eval(() => GPU.most(14))) log(`      ${MB(n).padStart(6)} MB ${k} ${z}  ${by}`); // prettier-ignore
    return gpu;
  };
  const speed = async (what) => {
    if (env.PROFILE) {
      await page.send('Profiler.enable');
      await page.send('Profiler.setSamplingInterval', { interval: 200 });
      await page.send('Profiler.start');
    }
    // every second picture is thrown away: the first after a change makes things
    await page.send('Emulation.setCPUThrottlingRate', { rate: +(env.SLOW || 4) });
    const l = await page.eval(async () => {
      const l = [];
      for (let i = 0; i < 90; i++) {
        const t = performance.now();
        rip.step(1 / 60);
        l.push(performance.now() - t);
        await new Promise((r) => requestAnimationFrame(r));
      }
      return l.slice(20).sort((a, b) => a - b);
    });
    await page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    if (env.PROFILE) {
      const { profile } = await page.send('Profiler.stop'),
        by = new Map(),
        up = new Map(profile.nodes.flatMap((n) => (n.children || []).map((c) => [c, n.id]))),
        node = new Map(profile.nodes.map((n) => [n.id, n])),
        whole = new Map();
      let all = 0;
      profile.samples.forEach((id, i) => {
        const d = profile.timeDeltas[i] / 1000,
          f = (n) =>
            `${n.callFrame.functionName || '?'} ${n.callFrame.url.split('/').slice(-2).join('/').slice(0, 28)}:${n.callFrame.lineNumber + 1}`;
        if (/idle|program/.test(node.get(id).callFrame.functionName)) return;
        all += d;
        by.set(f(node.get(id)), (by.get(f(node.get(id))) || 0) + d);
        const seen = new Set();
        for (let n = id; n; n = up.get(n)) seen.add(f(node.get(n)));
        for (const k of seen) whole.set(k, (whole.get(k) || 0) + d);
      });
      const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${(v / 90).toFixed(1)} ${k}`); // prettier-ignore
      log(
        `${what}: ms a picture, all ${(all / 90).toFixed(1)}\n   itself: ${top(by, 22).join(' | ')}\n   with what it calls: ${top(whole, 45).join(' | ')}`,
      );
    }
    log(`${what.padEnd(22)} script a picture at ${env.SLOW || 4}x slower: middle ${l[35].toFixed(1)}, 95% ${l[66].toFixed(1)} ms`); // prettier-ignore
  };
  await page.eval(() => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
  });
  log(
    `coarse ${await page.eval("matchMedia('(pointer:coarse)').matches")}, dpr ${await page.eval('devicePixelRatio')}`,
  );
  log('fetched, unpacked: ' + (await page.eval(() => GPU.fetched.sort((a, b) => b[0] - a[0]).slice(0, 6).map(([n, k]) => `${k} ${(n / 1048576).toFixed(1)}`).join(', ')))); // prettier-ignore
  // every file that came, for working out what goes over the line
  if (env.FILES) log('files ' + JSON.stringify(await page.eval(() => performance.getEntriesByType('resource').map((e) => new URL(e.name)).filter((u) => u.host === location.host).map((u) => u.pathname)))); // prettier-ignore
  await page.run(0.5);
  await weigh('title');
  const go = async (name, o) => {
    await page.eval((n, o) => rip.go(n, o), name, o);
    await page.run(1.2);
  };
  const battle = async () => {
    await page.eval(() => rip.screen.folk?.battle(rip.screen.folk.people.find((p) => /^p/.test(p.id)).id));
    for (let i = 0; i < 40 && (await page.eval('rip.name')) !== 'battle'; i++) await wait(100);
    await page.run(4);
  };
  for (const p of parts) {
    if (p === 'home' || p === 'alley') {
      await go('roam', { at: p });
      await weigh(p);
      if (env.SLOW !== '0') await speed(p);
      if (env.SHOTS) await shot(`phone-${p}-${env.LIGHT ?? 'auto'}${mobile ? '' : '-computer'}`);
    }
    if (p === 'battle') {
      await battle();
      await weigh('battle');
      if (env.SLOW !== '0') await speed('battle');
      if (env.SHOTS) await shot(`phone-battle-${env.LIGHT ?? 'auto'}${mobile ? '' : '-computer'}`);
    }
    // SPOTS=name:x,y,z,yaw;...   the home from places of your choice
    if (p === 'spots') {
      await go('roam', { at: 'home' });
      for (const q of env.SPOTS.split(';')) {
        const [name, at] = q.split(':');
        await page.eval((x, y, z, yaw) => {
          const { body, view } = rip.screen.parts;
          body.put(x, y, z, yaw);
          view.yaw = yaw;
          view.pitch = -0.02;
          view.snap();
        }, ...at.split(',').map(Number)); // prettier-ignore
        await page.run(1);
        await weigh(name);
        await shot(`phone-${name}-${env.LIGHT ?? 'auto'}`);
      }
    }
    if (p === 'laps')
      for (let i = 0; i < +(env.LAPS || 5); i++) {
        await go('roam', { at: 'alley' });
        await go('roam', { at: 'home' });
        await go('roam', { at: 'alley' });
        await battle();
        await go('roam', { at: 'alley' });
        await weigh(`round ${i + 1}`);
      }
  }
};
