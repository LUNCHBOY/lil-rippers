// People who move, seen from the side: every way of moving on one sheet, a row for each, with nothing else in the picture. The steering is
// the real simulation (Body) or a neighbour's numbers (Walker). Below each row: metres a planted foot slid, and how sudden the joints were.
//   WHO=p04,p14,p09,n4 DO=walk,jog,sprint,start,stop,turn NAME=before node tools/look.mjs tools/scenes/roam-film.mjs --out previews/roam
//   VIEW=side|front|back|quarter   N=16 pictures in a row   EVERY=3 frames apart
const E = process.env;
export default async ({ page, shot, log }) => {
  await page.play();
  const name = E.NAME || 'film',
    n = +(E.N || 16);
  await page.eval(async () => {
    const { THREE } = await import('/js/render.js'),
      { Physics } = await import('/js/physics.js'),
      { Body } = await import('/js/rip/roam/body.js'),
      { Walker } = await import('/js/rip/roam/walker.js'),
      { personOf } = await import('/js/cast/index.js'),
      { BTN } = await import('/js/sim/input.js'),
      { NEIGHBOURS } = await import('/js/rip/folk/neighbours.js').then((m) => ({ NEIGHBOURS: Object.values(m).find((v) => Array.isArray(v) && v[0]?.look) || [] })), // prettier-ignore
      { PI, sin, cos } = Math,
      R = rip.R,
      W = 170,
      H = 210;
    // ---- a floor with things on it, one lane for each. Everybody goes along +z
    const col = [],
      box = (x, y, z, w, h, d, r = 0) => col.push({ t: 'box', c: [x, y + h / 2, z], h: [w / 2, h / 2, d / 2], r: [0, r, 0], s: 'floor' }); // prettier-ignore
    box(0, -1, 0, 200, 1, 80);
    for (let i = 0; i < 12; i++)
      box(10, 0, 5 + i * 0.3 + (i === 11 ? 3 : 0), 3, 0.17 * (i + 1), 0.3 + (i === 11 ? 6 : 0)); // stairs
    box(20, -0.66, 6, 3, 1, 9, -0.17); // a slope
    box(30, 0, 5, 2.4, 0.8, 0.8); // a crate
    box(40, 0, 7.5, 1.6, 1.5, 6); // something to pull oneself up on
    box(50, 0, 7.5, 1.6, 2.9, 6); // and to hang from
    box(60, 0, -4, 3, 4, 8); // to jump off
    box(70, 0, -4, 3, 1.2, 8);
    const place = { name: 'film', surf: { floor: { label: 'floor', mat: 'stone', floor: 'stone' } }, col, more: [], dyn: [], holds: [], spawn: { x: 0, z: 0 }, low: -2 }; // prettier-ignore
    place.holds.push([49.2, 2.9, 4.5, 50.8, 2.9, 4.5, 0, -1, 0]);
    const phys = new Physics(place, []);
    const scene = new THREE.Scene(),
      sun = new THREE.DirectionalLight('#fff0d8', 2.4),
      cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 9),
      rt = new THREE.WebGLRenderTarget(W * 2, H * 2, { samples: 4, colorSpace: THREE.SRGBColorSpace }),
      mats = ['#9c86a8', '#c9b6cf'].map((c) => new THREE.MeshLambertMaterial({ color: c }));
    sun.position.set(3, 6, 2);
    scene.add(sun, new THREE.AmbientLight('#e6c9dc', 1.9));
    for (const c of col.slice(1)) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...c.h.map((v) => v * 2)), mats[0]);
      m.position.set(...c.c);
      m.rotation.set(c.r[1], c.r[0], 0, 'YXZ');
      scene.add(m);
    }
    // a line on the floor every half metre: they show whether a foot slides
    for (let x = 0; x <= 80; x += 10)
      for (let z = -30; z < 40; z += 0.5) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.012, z % 1 ? 0.02 : 0.05), mats[z % 1 ? 1 : 0]);
        m.position.set(x, 0, z);
        scene.add(m);
      }
    const app = { place, phys, scene };
    // ---- what the hand does: t -> what is pressed. Ahead is +z
    const go = (o = {}) => ({ mz: 1, ...o }),
      no = {},
      run = { b: BTN.SPRINT };
    const DO = {
      stroll: { at: [0, 0, -4], pre: 1, f: () => go({ mz: 0.22 }) },
      walk: { at: [0, 0, -6], pre: 1, f: () => go({ mz: 0.36 }) },
      jog: { at: [0, 0, -8], pre: 1, f: () => go({ mz: 0.6 }) },
      run: { at: [0, 0, -12], pre: 1, f: () => go() },
      sprint: { at: [0, 0, -16], pre: 1.6, f: () => go(run) },
      start: { at: [0, 0, 0], pre: 0.8, f: (t) => (t < 0.05 ? no : go()) },
      startwalk: { at: [0, 0, 0], pre: 0.8, f: (t) => (t < 0.05 ? no : go({ mz: 0.3 })) },
      stop: { at: [0, 0, -8], pre: 1, f: (t) => (t < 0.05 ? go() : no) },
      stop2: { at: [0, 0, -8], pre: 1.12, f: (t) => (t < 0.05 ? go() : no) },
      stopwalk: { at: [0, 0, -4], pre: 1, f: (t) => (t < 0.05 ? go({ mz: 0.3 }) : no) },
      stopsprint: { at: [0, 0, -14], pre: 1.6, f: (t) => (t < 0.05 ? go(run) : no) },
      turn: { at: [0, 0, -8], pre: 1, f: (t) => go(t < 0.05 ? {} : { mz: -1 }) },
      turn2: { at: [0, 0, -8], pre: 1.1, f: (t) => go(t < 0.05 ? {} : { mz: -1 }) },
      twice: { at: [0, 0, -8], pre: 1, f: (t) => go(t < 0.05 || t > 0.45 ? {} : { mz: -1 }) },
      turnsprint: { at: [0, 0, -14], pre: 1.6, f: (t) => go(t < 0.05 ? run : { mz: -1, ...run }) },
      turnwalk: { at: [0, 0, -4], pre: 1, f: (t) => go({ mz: t < 0.05 ? 0.3 : -0.3 }) },
      corner: { at: [0, 0, -8], pre: 1, f: (t) => (t < 0.05 ? go() : { mx: 1 }) },
      about: { at: [0, 0, 0], pre: 0.8, f: (t) => (t < 0.05 || t > 0.12 ? no : go({ mz: -1 })) },
      aside: { at: [0, 0, 0], pre: 0.8, f: (t) => (t < 0.05 || t > 0.12 ? no : { mx: 1 }) },
      up: { at: [10, 0, 1], pre: 0.6, f: () => go() },
      upwalk: { at: [10, 0, 3], pre: 1.2, f: () => go({ mz: 0.33 }) },
      down: { at: [10, 2.04, 11], yaw: PI, pre: 0.4, f: () => go({ mz: -1 }) },
      downwalk: { at: [10, 2.04, 9.4], yaw: PI, pre: 0.6, f: () => go({ mz: -0.33 }) },
      slope: { at: [20, 0, 0], pre: 0.6, f: () => go() },
      jump: { at: [0, 0, -5], pre: 0.7, f: (t) => go({ b: t > 0.05 && t < 0.35 ? BTN.JUMP : 0 }) },
      hop: { at: [0, 0, 0], pre: 0.7, f: (t) => ({ b: t > 0.05 && t < 0.35 ? BTN.JUMP : 0 }) },
      land: { at: [70, 1.2, -1.4], pre: 0.2, f: () => go({ mz: 0.4 }) },
      hard: { at: [60, 4, -0.6], pre: 0.2, f: (t) => (t < 0.4 ? go({ mz: 0.4 }) : no) },
      roll: { at: [60, 4, -2.5], pre: 0.25, f: () => go() },
      slide: { at: [0, 0, -8], pre: 1, f: (t) => go({ b: t > 0.05 && t < 0.6 ? BTN.SLIDE : 0 }) },
      vault: { at: [30, 0, 0.4], pre: 0.5, f: () => go() },
      mantle: { at: [40, 0, 0.6], pre: 0.55, f: (t) => go({ b: t < 0.3 ? BTN.JUMP : 0 }) },
      hang: { at: [50, 0, 2.2], pre: 0.25, f: (t) => go({ b: (t > 0.02 && t < 0.3) || t > 0.9 ? BTN.JUMP : 0 }) },
      // neighbours: at once off, at once standing, round corners as fast as they like (folk/way.js)
      stride: { walker: 1.15, at: [0, 0, 0] },
    };
    const v = new THREE.Vector3(),
      q0 = new THREE.Quaternion();
    window.film = (who, what, { n, every, view, skip, tell }) => {
      const D = DO[what],
        p = NEIGHBOURS.find((q) => q.id === who) || personOf(who),
        c = document.createElement('canvas'),
        g = c.getContext('2d');
      c.width = W * n;
      c.height = H + 16;
      const [x, y, z] = D.at;
      let b, a, step;
      if (D.walker) {
        const w = new Walker(p, phys);
        scene.add(w.root);
        const s = { x, y, z, yaw: 0, vx: 0, vz: 0, move: 0 };
        a = w.actor;
        // stands, walks, comes to a corner, stops
        step = (t, dt) => {
          const on = t > 0.2 && t < 2.6 ? D.walker : 0,
            to = t > 1.5 ? PI / 2 : 0;
          s.yaw += (to - s.yaw) * (1 - Math.exp(-5 * dt));
          s.vx = sin(s.yaw) * on;
          s.vz = cos(s.yaw) * on;
          s.x += s.vx * dt;
          s.z += s.vz * dt;
          w.update(dt, s);
          return s;
        };
        b = { dispose: () => w.dispose(), root: w.root };
      } else {
        b = new Body(app, p);
        a = b.a;
        b.put(x, y, z, D.yaw || 0);
        const i = { b: 0, mx: 0, mz: 0, yaw: 0, pitch: 0 };
        step = (t, dt) => {
          Object.assign(i, { b: 0, mx: 0, mz: 0 }, D.f(t));
          b.step(dt, i);
          return b.me;
        };
      }
      const dt = 1 / 60,
        bones = a.bones,
        was = bones.map(() => new THREE.Quaternion()),
        sp = new Float64Array(bones.length),
        feet = [a.B.footL, a.B.footR],
        fw = feet.map(() => new THREE.Vector3()),
        out = { slid: 0, slip: 0, jerk: [], twist: 0, hipTop: 0 };
      for (let t = -(D.pre || 0); t < skip - 1e-6; t += dt) step(t, dt);
      const tall = Math.max(1.25, a.tall),
        hh = tall * 0.68,
        hw = (hh * W) / H;
      cam.left = -hw;
      cam.right = hw;
      cam.top = hh;
      cam.bottom = -hh;
      cam.updateProjectionMatrix();
      for (let f = 0; f < n * every; f++) {
        const m = step(skip + f * dt, dt);
        a.root.updateMatrixWorld(true);
        // ---- numbers
        let worst = 0,
          name = '';
        bones.forEach((o, i) => {
          if (/finger|thumb|hair|curl|toe|tip/i.test(o.name)) return;
          const w = f ? was[i].angleTo(o.quaternion) / dt : 0;
          if (f > 1 && Math.abs(w - sp[i]) > worst) (worst = Math.abs(w - sp[i])), (name = o.name);
          sp[i] = w;
          was[i].copy(o.quaternion);
        });
        out.jerk.push([Math.round((worst * 180) / PI / 10), name + '@' + f]);
        const F = a.an.feet;
        feet.forEach((o, i) => {
          // the ball of the foot: turning on it is not sliding
          const k = i ? F.R : F.L;
          v.set(a.an.rig.body.ball?.[0] || 0, -0.06, 0.1).applyMatrix4(o.matrixWorld);
          if (f && k.st === 0 && k.since > 0.02 && k.pitch < 8) out.slid += Math.hypot(v.x - fw[i].x, v.z - fw[i].z);
          fw[i].copy(v);
        });
        if (tell) {
          const w = a.an.rig.wp,
            I = (k) => bones.indexOf(a.B[k]);
          (window.told ||= []).push(`${f} ${a.an.now} y ${m.y.toFixed(2)} hips ${w[I('hips')][1].toFixed(2)} ` + ['L', 'R'].map((s) => `${s}: foot ${F[s].p.map((q, i) => (q - [a.an.x, a.an.y, a.an.z][i]).toFixed(2))} st ${F[s].st} up ${(F[s].clear || 0).toFixed(2)} ankle ${w[I('foot' + s)].map((q) => q.toFixed(2))} knee ${w[I('shin' + s)].map((q) => q.toFixed(2))}`).join('  ')); // prettier-ignore
        }
        if (f % every) continue;
        // ---- a picture
        const e = { side: PI / 2, front: 0, back: PI, quarter: 0.7 }[view];
        cam.position.set(m.x + sin(e) * 4.5, m.y + tall * 0.5 + (view === 'quarter' ? 1.5 : 0), m.z + cos(e) * 4.5);
        cam.lookAt(m.x, m.y + tall * 0.5, m.z);
        R.r.shadowMap.needsUpdate = false;
        R.r.setRenderTarget(rt);
        R.r.setClearColor('#f3e6da', 1);
        R.r.clear();
        R.r.render(scene, cam);
        const px = new Uint8Array(W * H * 16);
        R.r.readRenderTargetPixels(rt, 0, 0, W * 2, H * 2, px);
        R.r.setRenderTarget(null);
        const im = new ImageData(W * 2, H * 2);
        for (let y = 0; y < H * 2; y++)
          im.data.set(px.subarray((H * 2 - 1 - y) * W * 8, (H * 2 - y) * W * 8), y * W * 8);
        const o = new OffscreenCanvas(W * 2, H * 2);
        o.getContext('2d').putImageData(im, 0, 0);
        g.drawImage(o, (f / every) * W, 0, W, H);
        g.fillStyle = '#5b3a66';
        g.font = '11px sans-serif';
        g.fillText(`${a.an.now} ${Math.hypot(m.vx, m.vz).toFixed(1)} ${['P', 'S', 's', '-'][F.L.st]}${['P', 'S', 's', '-'][F.R.st]}`, (f / every) * W + 4, 12); // prettier-ignore
        g.fillRect((f / every) * W, 0, 1, H);
      }
      const j = [...out.jerk].sort((a, b) => b[0] - a[0]),
        text = `${who} ${what}   slid ${(out.slid * 100).toFixed(1)} cm   jumps ${j.slice(0, 4).map(([v, k]) => `${k} ${v}0`).join(', ')}   middle ${j[j.length >> 1][0]}0`; // prettier-ignore
      g.fillStyle = '#fff';
      g.fillRect(0, H, c.width, 16);
      g.fillStyle = '#222';
      g.fillText(text, 6, H + 12);
      b.root?.removeFromParent?.();
      a.root.removeFromParent();
      b.dispose();
      document.querySelector('#sheet').append(c);
      return text;
    };
    void q0;
    window.sheet = () => {
      document.querySelector('#sheet')?.remove();
      const d = document.createElement('div');
      d.id = 'sheet';
      d.style.cssText =
        'position:fixed;inset:0;background:#fff;z-index:9999;display:flex;flex-direction:column;align-items:flex-start';
      document.body.append(d);
    };
    // everybody's textures are there before the first picture
    window.meet = async (who) => {
      const { bodyReady } = await import('/js/body/body.js');
      await bodyReady;
      void who;
    };
  });
  const rows = (E.DO || 'walk,run,sprint,start').split(',');
  await page.eval((w) => meet(w), 0);
  // half of it: the first of each only warms the shaders up
  for (const who of (E.WHO || 'p04').split(',')) {
    for (let k = 0, s = 0; k < rows.length; k += 6, s++) {
      await page.eval('sheet()');
      for (const what of rows.slice(k, k + 6))
        log(await page.eval((w, d, o) => film(w, d, o), who, what, { n, every: +(E.EVERY || 3), view: E.VIEW || 'side', skip: +(E.SKIP || 0), tell: !!E.TELL })); // prettier-ignore
      if (E.TELL) log((await page.eval('(() => { const t = told; told = []; return t; })()')).join('\n'));
      await page.eval(`document.querySelectorAll('#sheet canvas').forEach((c) => (c.style.width = '100vw'))`);
      await shot(`${name}-${who}-${s}`);
    }
  }
};
