// THE measurement: how long you wait, and how smooth it is afterwards. One place a run, about a minute each on a quiet computer:
//   AT=alley  node tools/look.mjs tools/scenes/roam-smooth.mjs --out previews/roam        (then AT=home, AT=mexico, orem, malibu, anatolia)
// WAITS=0 leaves the waiting out. AHEAD=1 calls roam/ahead.js during loading, for as long as main.js does not do it itself
//
// How smooth walking about is. Somebody runs through a place as a person does, the people of the place live, and every picture is timed.
//   SECS=12 for each half        REAL=0 COUNTED=0 leave one half out
// Two halves for each place. "real": the clock runs as in the game, so other programs on the computer count too. "counted": one picture after
// the other, and the browser says how long its own main thread was really working: that does not depend on how busy the computer is.
// For everything over 16.7 ms it says what was in it: new shaders (and whose), new shapes and pictures for the graphics card, garbage, or which part
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const busy = () => os.cpus().reduce((a, c) => [a[0] + c.times.idle, a[1] + Object.values(c.times).reduce((x, y) => x + y, 0)], [0, 0]); // prettier-ignore
const others = () => {
  const d = path.join(os.tmpdir(), 'risky-look');
  return fs.readdirSync(d).filter((f) => f.startsWith('slot')).length - 1;
};
const sum = (l) => l.reduce((a, b) => a + b, 0),
  at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))] ?? 0,
  f1 = (x) => x.toFixed(1);
export default async ({ page, log, wait }) => {
  const secs = +(process.env.SECS || 12),
    places = (process.env.AT || 'alley').split(',');
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.send('Performance.enable', { timeDomain: 'threadTicks' });
  if (process.env.AHEAD) {
    // where main.js would: the shaders of the home are being compiled already
    await page.until(`document.querySelector('#load p')?.textContent === 'Light'`, 90000);
    await page.eval(async () => void (await (await import('/js/rip/roam/ahead.js')).begin(rip)));
  }
  await page.until('window.rip?.ready', 120000);
  const pct = (a, b) => Math.round(100 * (1 - (b[0] - a[0]) / (b[1] - a[1])));
  await page.eval(() => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    /** from the press until you see where you are and two pictures in a row came quickly. what: a screen, or a function that goes there */
    const parts = [],
      long = (o, k, n) => {
        const f = o[k];
        o[k] = function (...a) {
          const t = performance.now(),
            p = rip.R.r.info.programs.length,
            end = () => performance.now() - t > 80 && parts.push(`${n(...a)} @${Math.round(t - parts.t0)}: ${Math.round(performance.now() - t)} (+${rip.R.r.info.programs.length - p})`), // prettier-ignore
            r = f.apply(this, a);
          if (r?.then) r.then(end, end);
          else end();
          return r;
        };
      };
    long(rip.R, 'render', () => 'draw');
    long(rip.R.r, 'compile', () => 'ask for shaders');
    long(rip.R.r, 'compileAsync', () => 'shaders ready');
    long(rip, 'visit', (id) => 'place ' + id);
    long(rip, 'go', (id) => 'go ' + id);
    window.waitFor = (name, go) =>
      new Promise((ok) => {
        parts.length = 0;
        parts.t0 = performance.now();
        const t0 = performance.now();
        let was = t0,
          good = 0,
          stop = 0;
        go();
        const f = () => {
          const t = performance.now(),
            gap = t - was;
          stop = Math.max(stop, gap);
          was = t;
          const there = [name].flat().includes(rip.name) && rip.screen && !document.querySelector('.roam-wipe') && (rip.name !== 'roam' && rip.name !== 'hub' || rip.screen.me); // prettier-ignore
          good = there && gap < 60 ? good + 1 : 0;
          if (good > 1 || t - t0 > 40000) ok([Math.round(t - t0), Math.round(stop), good > 1, parts.join(', ')]);
          else requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      });
  });
  if (process.env.WAITS !== '0') {
    const a0 = busy(),
      start = await page.eval(() => Math.round(performance.now())),
      stops = await page.eval(() => new Promise((ok) => {
        const l = [];
        let was = performance.now();
        const t0 = was,
          f = () => {
            const t = performance.now();
            l.push(t - was);
            was = t;
            if (t - t0 < 6000) requestAnimationFrame(f);
            else ok(l.sort((a, b) => b - a).slice(0, 5).map(Math.round));
          };
        requestAnimationFrame(f);
      })), // prettier-ignore
      rows = [],
      way = async (what, name, code) => {
        const [ms, stop, ok, of] = await page.eval(`waitFor(${JSON.stringify(name)}, () => { ${code} })`);
        rows.push(`${what.padEnd(24)} ${ok ? String(ms).padStart(6) : ' never'} ms, longest stop ${stop}   ${of}`);
        await wait(500);
      },
      walk = ['roam', 'hub'],
      id = places[0];
    await way(`title to ${id}, first`, walk, `rip.go('hub', { at: '${id}' })`);
    const other = id === 'alley' ? 'home' : 'alley';
    await way(`${id} to ${other}`, walk, `rip.go('roam', { at: '${other}' })`);
    await way(`back to ${id}`, walk, `rip.go('roam', { at: '${id}' })`);
    if (id === 'alley') {
      await way('shop, first', 'shop', `rip.go('shop')`);
      await way('back from it', walk, `rip.go('hub', { door: 'shop' })`);
      await way('shop, second', 'shop', `rip.go('shop')`);
      await way('back from it', walk, `rip.go('hub', { door: 'shop' })`);
      await way('online', 'online', `rip.go('online')`);
      await way('back from it', walk, `rip.go('hub', { door: 'online' })`);
      await way('first battle', 'battle', `rip.screen.folk.battle(rip.screen.folk.people.find((p) => /^p/.test(p.id)).id)`); // prettier-ignore
      await way('back from it', walk, `rip.go('hub', { at: 'alley' })`);
    }
    log(`WAITING   [computer ${pct(a0, busy())}% busy, ${others()} other browsers of ours]`);
    log(`  start to title ${start} ms; at the title the longest stops in 6 s: ${stops.join(' ')} ms`);
    rows.forEach((r) => log('  ' + r));
  }
  await page.eval('rip.hold = true');
  await page.eval(() => {
    const M = (window.M = { on: false, f: null, all: [], known: new Set() }),
      r = rip.R.r;
    /** adds the time a function takes to the picture that is being made */
    M.wrap = (o, k, n) => {
      const f = o?.[k];
      if (!f || f.wrapped) return;
      o[k] = function (...a) {
        const t = performance.now();
        try {
          return f.apply(this, a);
        } finally {
          if (M.f) M.f.of[n] = (M.f.of[n] || 0) + performance.now() - t;
        }
      };
      o[k].wrapped = true;
    };
    M.wrap(rip.R, 'render', 'draw');
    M.wrap(rip.R, 'mirror', 'draw: mirror');
    M.wrap(rip.R.shadows, 'update', 'draw: shadow set');
    const step = rip.step;
    rip.step = (dt) => {
      if (!M.on) return step(dt);
      const s = rip.screen;
      if (s.body) {
        M.wrap(s.body, 'step', 'you');
        M.wrap(s.folk, 'update', 'people');
        M.wrap(rip.place, 'update', 'place');
        M.wrap(s.view, 'follow', 'camera');
        M.wrap(s.view, 'others', 'people fade');
        M.wrap(s.parts?.buddy, 'update', 'buddy');
        M.wrap(s.parts?.ground, 'update', 'ground');
      }
      M.drive?.(dt);
      const i = r.info,
        was = [i.programs.length, i.memory.geometries, i.memory.textures],
        t = performance.now();
      M.f = { t, of: {} };
      step(dt);
      const f = M.f;
      M.f = null;
      f.ms = performance.now() - t;
      f.new = [i.programs.length - was[0], i.memory.geometries - was[1], i.memory.textures - was[2]];
      f.draws = i.render.calls;
      f.tris = i.render.triangles;
      f.heap = performance.memory?.usedJSHeapSize || 0;
      f.at = s.me && [s.me.x, s.me.y, s.me.z].map((v) => +v.toFixed(1));
      if (f.new[0] > 0) {
        // whose shader was that?
        const own = new Set();
        rip.scene.traverse((o) => {
          for (const m of [o.material, o.customDepthMaterial].flat()) {
            const p = m && r.properties.get(m).programs;
            if (!p) continue;
            for (const [k, q] of p) if (!M.known.has(q)) own.add(`${m.name || m.type}${m.transparent ? ' see-through' : ''}${o.isSkinnedMesh ? ' skinned' : ''}${o.isInstancedMesh ? ' many' : ''} of ${(() => { let n = o; const l = []; while (n && l.length < 4) (n.name && l.push(n.name)), (n = n.parent); return l.join('<') || o.type; })()}`); // prettier-ignore
          }
        });
        f.who = [...own].slice(0, 8);
      }
      for (const q of i.programs) M.known.add(q);
      M.all.push(f);
    };
    // the one who runs: where there is most room, with a jump now and then, and over what is low
    let seed = 7,
      rand = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
    M.runner = () => {
      const s = rip.screen,
        { body, view } = s;
      let want = body.me.yaw,
        next = 0,
        jump = 0,
        t = 0;
      const out = { b: 0, mx: 0, mz: 1 };
      M.hands = () => out;
      M.drive = (dt) => {
        t += dt;
        const me = body.me,
          ray = (a, y = 0.9) => rip.phys.ray(me.x, me.y + y, me.z, Math.sin(a), 0, Math.cos(a), 9, 0, 0.2, 'crew');
        if (t > next || ray(view.yaw) < 1.1) {
          let best = -1;
          for (let i = 0; i < 9; i++) {
            const a = view.yaw + (rand() - 0.5) * (t > next ? 3 : 6),
              d = Math.min(7, ray(a)) + rand() * 2;
            if (d > best) (best = d), (want = a);
          }
          next = t + 0.9 + rand() * 1.4;
        }
        if (rand() < dt * 0.9 || (ray(view.yaw, 0.4) < 1 && rand() < dt * 6)) jump = 0.25;
        jump -= dt;
        const d = Math.atan2(Math.sin(want - view.yaw), Math.cos(want - view.yaw));
        view.spin(d * Math.min(1, dt * 6), 0);
        out.b = 2 ** 30;
        out.jump = jump > 0;
      };
    };
  });
  const { BTN } = await import('../../game/js/sim/input.js');
  const print = (name, l, cpu, state) => {
    const ms = l.map((f) => f.ms),
      parts = {};
    for (const f of l) for (const k in f.of) (parts[k] ||= []).push(f.of[k]);
    log(`${name}   [${state}]`);
    log(`  script a picture: middle ${f1(at(ms, 0.5))}, 95% ${f1(at(ms, 0.95))}, worst ${f1(Math.max(...ms))} ms · over 16.7: ${ms.filter((x) => x > 16.7).length}, over 33: ${ms.filter((x) => x > 33).length} of ${ms.length}`); // prettier-ignore
    if (cpu.length) log(`  the thread itself worked: middle ${f1(at(cpu, 0.5))}, 95% ${f1(at(cpu, 0.95))}, worst ${f1(Math.max(...cpu))} ms`); // prettier-ignore
    const grow = l.slice(1).map((f, i) => f.heap - l[i].heap).filter((x) => x > 0); // prettier-ignore
    log(`  draws ${at(l.map((f) => f.draws), 0.5)} (most ${Math.max(...l.map((f) => f.draws))}), triangles ${Math.round(at(l.map((f) => f.tris), 0.5) / 1000)}k (most ${Math.round(Math.max(...l.map((f) => f.tris)) / 1000)}k), new shaders ${sum(l.map((f) => f.new[0]))}, new shapes ${sum(l.map((f) => Math.max(0, f.new[1])))}, new pictures ${sum(l.map((f) => Math.max(0, f.new[2])))}, memory taken ${Math.round(sum(grow) / l.length / 1024)} kB a picture`); // prettier-ignore
    log('  parts, middle / 95%: ' + Object.entries(parts).sort((a, b) => at(b[1], 0.5) - at(a[1], 0.5)).map(([k, v]) => `${k} ${f1(at(v, 0.5))}/${f1(at(v, 0.95))}`).join(' · ')); // prettier-ignore
    let told = 0;
    l.forEach((f, i) => {
      // everything over 33, and what made something new. The rest is only counted above
      if (f.ms < 33 && !(f.ms > 16.7 && (f.new[0] > 0 || told < 6))) return;
      if (told++ > 30) return;
      const drop = i && l[i - 1].heap - f.heap > 1e6 ? `garbage ${Math.round((l[i - 1].heap - f.heap) / 1e6)} MB` : '',
        top = Object.entries(f.of).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${f1(v)}`).join(' '); // prettier-ignore
      log(`    ${(i / 60).toFixed(1).padStart(5)} s ${f1(f.ms).padStart(6)} ms${cpu[i] !== undefined ? ` (thread ${f1(cpu[i])})` : ''} at ${f.at}: ${[f.new[0] ? `+${f.new[0]} shaders: ${f.who?.join(', ')}` : '', f.new[1] > 0 ? `+${f.new[1]} shapes` : '', f.new[2] > 0 ? `+${f.new[2]} pictures` : '', drop].filter(Boolean).join(' · ') || '-'} | ${top}`); // prettier-ignore
    });
  };
  for (const id of places) {
    await page.eval(async (id, B) => {
      M.on = false;
      M.all.length = 0;
      M.drive = null;
      await rip.go('roam', { at: id });
      M.runner();
      const S = rip.screen,
        read = M.hands;
      S.steer = () => {
        const o = read();
        o.b = B.SPRINT | (o.jump ? B.JUMP : 0);
        return o;
      };
    }, id, BTN); // prettier-ignore
    const half = async (name, real) => {
      const a = busy(),
        cpu = [];
      await page.eval(() => {
        for (const q of rip.R.r.info.programs) M.known.add(q);
        M.all.length = 0;
        M.on = true;
      });
      if (real) {
        await page.eval('rip.hold = false');
        await wait(secs * 1000);
        await page.eval('rip.hold = true');
      } else {
        const thread = async () => {
          const m = (await page.send('Performance.getMetrics')).metrics;
          return (m.find((q) => q.name === 'TaskDuration') || m.find((q) => q.name === 'ThreadTime')).value * 1000;
        };
        let was = await thread();
        // what asking costs by itself
        const none = [];
        for (let i = 0; i < 20; i++) {
          await page.eval('0');
          const t = await thread();
          none.push(t - was);
          was = t;
        }
        const rest = at(none, 0.5);
        for (let i = 0; i < secs * 60; i++) {
          await page.eval('rip.step(1 / 60)');
          const t = await thread();
          cpu.push(Math.max(0, t - was - rest));
          was = t;
        }
      }
      const l = await page.eval(() => ((M.on = false), M.all)),
        b = busy();
      print(`${id} ${name}`, l, cpu, `computer ${Math.round(100 * (1 - (b[0] - a[0]) / (b[1] - a[1])))}% busy, ${others()} other browser of ours`); // prettier-ignore
      if (real) {
        const gaps = l.slice(1).map((f, i) => f.t - l[i].t);
        log(`  from picture to picture: middle ${f1(at(gaps, 0.5))}, 95% ${f1(at(gaps, 0.95))}, worst ${f1(Math.max(...gaps))} ms`); // prettier-ignore
      }
    };
    if (process.env.REAL !== '0') await half('real', true);
    if (process.env.COUNTED !== '0') await half('counted', false);
  }
};
