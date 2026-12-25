// Strips of consecutive pictures of one thing in a battle: every TICKS ticks, N of them, on one sheet.
//   WHAT=hit,heavy,scrape node tools/look.mjs tools/scenes/fx-strip.mjs --out previews/fx
// ARENA=hill another arena, AT=alley outside at the public bowl.
// The real stage, simulation and models. The fight is held still; what is to be seen is made to happen by hand.
import fs from 'node:fs';
import path from 'node:path';
export default async ({ page, shot, log, out }) => {
  const what = (process.env.WHAT || 'scrape,hit,heavy').split(','),
    N = +process.env.N || 12,
    step = +process.env.TICKS || 2,
    skip = +process.env.SKIP || 0,
    cores = (process.env.CORES || 'cat,crab').split(','),
    people = (process.env.PEOPLE || 'p01,p13').split(','),
    wide = +process.env.WIDE || 480;
  await page.play();
  const ok = await page.eval(
    async (cores, people, bond, inks, where) => {
      const w = await import('/js/rip/words.js'),
        INKS = [
          ['#f2552c', '#fff1d6', '#3f4bd1'],
          ['#1fae86', '#ffd56b', '#4a2747'],
          ['#e8447a', '#fff1d6', '#3f4bd1'],
          ['#3f4bd1', '#ffd56b', '#e8447a'],
        ],
        mk = (core, i) => ({
          ...w.blank(),
          paint: { ...w.blank().paint, ...Object.fromEntries(['a', 'b', 'c'].map((k, j) => [k, INKS[inks[i]][j]])) },
          id: 'fx' + i,
          core,
          bond,
          name: i ? 'Two' : 'One',
        });
      await rip.go('battle', {
        seats: cores.map((c, i) => ({ person: people[i], ripper: mk(c, i), name: i ? 'Two' : 'One' })),
        me: 0,
        seed: 5,
        skill: 0,
        ...where,
      });
      const S = () => rip.screen.now;
      window.fxs = S;
      // straight to the fight: nobody steers
      const b = S().session.battle;
      S().session.bots = {};
      for (let i = 0; i < 1200 && b.phase !== 2; i++) rip.step(1 / 60);
      for (let i = 0; i < 70; i++) rip.step(1 / 60);
      window.place = (x0, z0, x1, z1) => {
        const [r, o] = b.rippers;
        for (const [q, x, z] of [
          [r, x0, z0],
          [o, x1, z1],
        ])
          Object.assign(q, {
            x,
            z,
            y: b.land.y(x, z),
            vx: 0,
            vz: 0,
            vy: 0,
            stun: 0,
            spin: 0.9,
            whole: 1,
            heat: 0,
            mv: 0,
            sh: 0,
            shouted: 0,
            alive: 1,
            edge: 0,
            ground: 1,
          });
        b.freeze = 0;
      };
      window.say = (type, seat, o = {}) => b.emit(seat === null ? null : b.rippers[seat], type, o);
      return b.phase + ' ' + S().fx.constructor.name + ' ' + (rip.err || '');
    },
    cores,
    people,
    +process.env.BOND || 0,
    (process.env.INKS || '0,1').split(',').map(Number),
    { ...(process.env.ARENA && { arena: process.env.ARENA }), ...(process.env.AT && { at: process.env.AT, spot: process.env.SPOT || 'yard' }) }, // prettier-ignore
  );
  log('phase ' + ok);
  // the same in a room of another colour: ROOM=#101018
  if (process.env.ROOM)
    await page.eval(async (c) => {
      const { THREE } = await import('/js/render.js'),
        m = new THREE.Mesh(
          new THREE.SphereGeometry(4.4, 24, 16),
          new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide }),
        );
      rip.bowl.add(m);
    }, process.env.ROOM);
  for (const w of what) {
    await page.eval((w) => {
      const b = fxs().session.battle,
        [r, o] = b.rippers;
      // every one of them in a round that is running, with nothing left from the one before
      b.bag.p0 = b.bag.p1 = 0;
      for (let i = 0; i < 2400 && b.phase !== 2; i++) rip.step(1 / 60);
      for (const p of b.patches) p.kind = p.t = 0;
      for (const q of b.rippers) for (const k of ['life', 'stuck', 'slow', 'sap', 'swarm', 'wind', 'honey', 'float', 'rush', 'hold']) b.end(q, k); // prettier-ignore
      b.fightT = 0;
      fxs().fx.clear();
      fxs().fx.letters.hush();
      for (const m of fxs().rippers) m.whole?.();
      fxs().fx.finish.lost = ''; // in a battle a new round does this
      place(-0.02, -0.16, 0.02, 0.16);
      for (let i = 0; i < 40; i++) rip.step(1 / 60);
      place(-0.02, -0.16, 0.02, 0.16);
      const mid = { x: 0, y: 0.14, z: 0, nx: 0, nz: 1 };
      const [kind, arg] = w.split(':');
      if (kind === 'scrape') say('scrape', 0, { ...mid, force: 0.3 });
      else if (kind === 'soft') {
        say('hit', 0, { ...mid, force: 0.15, by: 0 });
      } else if (kind === 'hit') {
        say('hit', 0, { ...mid, force: 0.42, by: 0 });
        b.stop(4, 0, 0);
        o.vz = 1.6;
      } else if (kind === 'heavy') {
        say('hit', 0, { ...mid, force: 0.85, by: 0, heavy: true });
        b.stop(9, 0, 0);
        o.vz = 3;
        r.vz = -0.8;
      } else if (['light', 'solid', 'big', 'even', 'evenbig', 'firm', 'thorn', 'ko', 'front'].includes(kind)) {
        // front: the knockout at the edge, the winner between the loser and the camera
        for (let i = 0; kind === 'front' && i < 60; i++) {
          const c = fxs().fx.bowl.worldToLocal(fxs().fx.cam.position.clone()),
            l = Math.hypot(c.x, c.z) || 1,
            [x, z] = [c.x / l, c.z / l],
            w = [z * 0.75 + x * 0.28, -x * 0.75 + z * 0.28];
          arg ? place(z * 0.75, -x * 0.75, ...w) : place(...w, z * 0.75, -x * 0.75);
          rip.step(1 / 60);
        }
        if (kind === 'front') Object.assign(mid, { x: (r.x + o.x) / 2, y: (r.y + o.y) / 2 + 0.08, z: (r.z + o.z) / 2 });
        // the events as the rules send them. Seat 1 pays more, `:1` seat 0 does
        const to = arg ? 0 : 1,
          [size, hurt, back] = { light: [1, 0.08, 0.03], solid: [2, 0.18, 0.06], big: [3, 0.34, 0.08], even: [2, 0.16, 0.14], evenbig: [3, 0.3, 0.27], firm: [2, 0.2, 0], thorn: [1, 0.09, 0], ko: [3, 0.31, 0.05], front: [3, 0.31, 0.05] }[kind], // prettier-ignore
          a = b.rippers[to],
          d = to ? 1 : -1;
        a.whole = kind === 'ko' || kind === 'front' ? 0 : 0.6;
        a.vz = d * [0, 1.4, 2.4, 4][size];
        if (kind.startsWith('even')) b.rippers[1 - to].vz = -a.vz;
        say('hit', 1 - to, { ...mid, nz: d, by: 1 - to, to, hurt, back, size, even: kind.startsWith('even') ? 1 : 0, force: size * 0.3, heavy: size > 2, why: kind === 'thorn' ? kind : '' }); // prettier-ignore
        b.stop([0, 2, 6, 10][size], 0, 0);
        if (kind === 'ko' || kind === 'front') say('finish', to, { how: 'broke' });
      } else if (kind === 'dash') {
        place(-0.5, -0.7, 0.5, 0.6);
        r.vx = 3;
        r.vz = 1;
        r.dx = 0.95;
        r.dz = 0.3;
        r.dashT = 10;
        say('dash', 0, { x: 0.95, z: 0.3 });
      } else if (kind === 'guard') {
        place(0, -0.4, 0, 0.5);
        r.guardT = 14;
      } else if (kind === 'perfect') {
        r.guardT = 14;
        say('guard', 0, { perfect: true });
        b.stop(6, 0, 0);
        o.vz = 1.5;
      } else if (kind === 'lock') {
        // the real one. lock:0.8 seat 0 wins, lock:-0.8 seat 1
        place(-0.02, -0.147, 0.02, 0.147);
        b.bite(0, 1, 0, 0);
        window.pull = +(arg || 0.8);
      } else if (kind === 'last') {
        place(0, -0.5, 0, 0.5);
        say('last', null);
      } else if (kind === 'face') {
        place(0, -0.5, 0, 0.5);
        const f = fxs().fx.faces;
        f.begin({ feel: arg, seat: 0, key: 'x' });
      } else if (kind === 'chain') {
        say('hit', 0, { ...mid, force: 0.5, by: 0, chain: 6 });
        b.stop(4, 0, 0);
        o.vz = 2;
      } else if (kind === 'heat') {
        place(0, -0.5, 0, 0.5);
        r.heat = 1;
        o.heat = 0.65;
      } else if (kind === 'wobble') {
        place(0, -0.5, 0, 0.5);
        r.spin = 0.12;
        say('wobble', 0);
      } else if (kind === 'edge') {
        place(0, -1.05, 0, 0.5);
        say('edge', 0);
      } else if (kind === 'special' || kind === 'sig' || kind === 'shout') {
        place(-0.3, -0.55, 0.2, 0.45);
        r.power = 1;
        window.go = [kind, arg];
      } else if (['spent', 'out', 'broke'].includes(kind)) {
        if (kind === 'out') {
          place(0.2, 0.3, 0.3, 1.2);
          o.vz = 3;
        }
        say('finish', 1, { how: kind });
      } else if (kind === 'rip') {
        say('rip', 0, { power: 1, perfect: arg === 'perfect' });
      } else if (kind === 'count') say('count', null, { n: 1 });
      // events said by hand go out by hand
      const ears = fxs().session.ears;
      for (const e of b.events.splice(0)) {
        e.first = true;
        e.key = 'hand' + Math.random();
        fxs().fx.on(e);
      }
      if (window.go) {
        const [k, a] = go;
        window.go = null;
        window.begin?.(k, a);
      }
    }, w);
    const swap = /^(special|sig):/.test(w) && w.split(':')[1];
    if (swap)
      await page.eval(async (id) => {
        const s = fxs(),
          m = await import('/js/rip/model/ripper.js'),
          f = s.fx;
        f.seats[0].ripper.core = id;
        s.session.battle.kits[0].core = id;
        s.rippers[0].set(f.seats[0].ripper);
        f.cuts.beasts[0]?.dispose();
        f.cuts.beasts[0] = m.creature(rip.R, id);
      }, swap);
    if (/^(special|sig|shout)/.test(w))
      await page.eval(async (w) => {
        const { SHOUTS } = await import('/js/rip/sim/rules.js'),
          { IDS } = await import('/js/rip/words.js'),
          M = await import('/js/rip/sim/moves.js');
        const [kind, arg] = w.split(':'),
          b = fxs().session.battle,
          r = b.rippers[0],
          core = IDS.core.indexOf(b.kits[0].core);
        const e = { tick: b.tick, seat: 0, first: true, key: 'hand' + Math.random() };
        if (kind === 'shout') {
          r.sh = SHOUTS.indexOf(arg) + 1;
          r.shT = 0;
          b.stop(56, 3, 0);
          Object.assign(e, { type: 'shout', id: arg });
        } else {
          r.mv = M.numberOf(core, kind === 'sig');
          r.mvT = 0;
          b.stop(kind === 'sig' ? 64 : 16, kind === 'sig' ? 2 : 1, 0);
          Object.assign(e, {
            type: kind,
            id: M.moveOf(r.mv).id,
            core: b.kits[0].core,
            level: +(rip.bond || b.kits[0].bond || 0),
          });
        }
        fxs().fx.on(e);
      }, w);
    const files = [];
    if (w.startsWith('lock')) await page.run(0.3, 'fxs().session.battle.bag.lockK += pull * 0.03');
    if (skip) await page.run(skip / 60);
    for (let i = 0; i < N; i++) {
      await page.run(step / 60);
      const f = await shot(`.${w.replace(':', '-')}-${String(i).padStart(2, '0')}`);
      files.push(f);
    }
    log(w + ' ' + files.length);
  }
  log(
    JSON.stringify(
      await page.eval(
        `(()=>{const i=rip.R.r.info; return {calls:i.render.calls,tri:i.render.triangles,prog:i.programs.length,err:rip.err}})()`,
      ),
    ),
  );
  void fs, path, out, wide;
};
