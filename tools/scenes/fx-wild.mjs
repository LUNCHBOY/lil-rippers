// The moves of many creatures, a few pictures each: the special (the big drawing, then what it does), the signature (the paper, the strike, the bowl).
//   WHO=frog,bat node tools/look.mjs tools/scenes/fx-wild.mjs --out previews/fx/wild
//   AT=special:4,14,30,46;sig:34,42,70,95   which ticks after its beginning. OTHER=crab the other one
import fs from 'node:fs';
import path from 'node:path';
import { again } from './fx-again.mjs';
export default again(async ({ page, log, size }, done) => {
  const at = process.argv.indexOf('--out'),
    out = path.resolve(at > 0 ? process.argv[at + 1] : 'previews/look'),
    who = (process.env.WHO || 'frog,bat').split(','),
    plan = (process.env.AT || 'special:5,20,32,48;sig:32,43,72,100').split(';').map((q) => [q.split(':')[0], q.split(':')[1].split(',').map(Number)]); // prettier-ignore
  await page.play();
  await page.eval(async (other) => {
    const { blank } = await import('/js/rip/words.js'),
      mk = (id, core, a, b, c) => ({ ...blank(), id, core, bond: 145, name: id, paint: { ...blank().paint, a, b, c } });
    await rip.go('battle', { seats: [{ person: 'p01', ripper: mk('One', 'cat', '#f2552c', '#fff1d6', '#3f4bd1') }, { person: 'p13', ripper: mk('Two', other, '#1fae86', '#ffd56b', '#4a2747') }], me: 0, seed: 5, skill: 0 }); // prettier-ignore
    const S = (window.S = rip.screen.now),
      b = S.session.battle,
      M = await import('/js/rip/sim/moves.js'),
      { IDS } = await import('/js/rip/words.js'),
      { creature } = await import('/js/rip/model/ripper.js');
    S.session.bots = {};
    const run = (n) => {
      for (let i = 0; i < n; i++) rip.step(1 / 60);
    };
    const put = (i, x, z) => Object.assign(b.rippers[i], { x, z, y: b.land.y(x, z), vx: 0, vz: 0, vy: 0, stun: 0, spin: 0.9, whole: 1, heat: 0, mv: 0, sh: 0, shouted: 0, alive: 1, edge: 0, ground: 1 }); // prettier-ignore
    window.become = (id) => {
      const f = S.fx;
      f.seats[0].ripper.core = b.kits[0].core = id;
      S.rippers[0].set(f.seats[0].ripper);
      f.cuts.beasts[0]?.dispose();
      f.cuts.beasts[0] = creature(rip.R, id);
    };
    window.begin = (kind) => {
      b.bag.p0 = b.bag.p1 = 0;
      for (let i = 0; i < 2400 && b.phase !== 2; i++) rip.step(1 / 60);
      for (const p of b.patches) p.kind = p.t = 0;
      for (const q of b.rippers) for (const k of ['life', 'stuck', 'slow', 'sap', 'swarm', 'wind', 'honey', 'float', 'rush', 'hold', 'tuck', 'blub', 'rope', 'ghost', 'big', 'push']) b.end(q, k); // prettier-ignore
      b.fightT = 0;
      b.freeze = 0;
      S.fx.clear();
      S.fx.letters.hush();
      for (const m of S.rippers) m.whole?.();
      S.fx.finish.lost = '';
      S.fx.seen.clear();
      put(0, -0.3, -0.5);
      put(1, 0.2, 0.4);
      run(30);
      put(0, -0.3, -0.5);
      put(1, 0.2, 0.4);
      const r = b.rippers[0],
        big = kind === 'sig';
      r.mv = M.numberOf(IDS.core.indexOf(b.kits[0].core), big);
      r.mvT = 0;
      b.stop(big ? 64 : 16, big ? 2 : 1, 0);
      S.fx.on({ tick: b.tick, seat: 0, first: true, key: 'hand' + Math.random(), type: kind, id: M.moveOf(r.mv).id, core: b.kits[0].core, as: big ? undefined : M.lender(b.kits[0].core, b.kits[1].core), level: 2 }); // prettier-ignore
    };
  }, process.env.OTHER || 'crab');
  fs.mkdirSync(out, { recursive: true });
  for (const id of who) {
    if (done.has(id)) continue;
    let most = 0;
    await page.eval((id) => become(id), id);
    for (const [kind, ticks] of plan) {
      await page.eval((k) => begin(k), kind);
      let t = 0;
      for (const n of ticks) {
        await page.run((n - t) / 60);
        t = n;
        most = Math.max(most, await page.eval(() => rip.R.r.info.render.calls));
        const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: size[0], height: size[1], scale: 0.5 } }); // prettier-ignore
        fs.writeFileSync(path.join(out, `.${id}-${kind === 'sig' ? 1 : 0}${String(n).padStart(3, '0')}.jpg`), Buffer.from(r.data, 'base64')); // prettier-ignore
      }
    }
    done.add(id);
    log(id, 'calls', most, await page.eval(() => rip.err || ''));
  }
});
