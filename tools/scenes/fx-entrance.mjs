// The entrance of a Riplord, as a strip of pictures, and what must hold while it runs: pause waits, a button ends it, the second is short.
//   WHO=alley:fox,marseille:rascasse node tools/look.mjs tools/scenes/fx-entrance.mjs --out previews/fx/entrance
import { again } from './fx-again.mjs';
export default again(async ({ page, shot, log }, done) => {
  await page.play();
  const begin = (place, core, more = {}) =>
    page.eval(
      async (place, core, more) => {
        const { blank } = await import('/js/rip/words.js'),
          { region } = await import('/js/rip/tour/cities.js'),
          { load } = await import('/js/rip/tour/index.js'),
          who = (await load(place))?.riplord || (await import('/js/rip/folk/neighbours.js')).RIPLORD,
          mk = (id, core, a, b, c, name) => ({ ...blank(), id, core, name, paint: { ...blank().paint, a, b, c } }),
          R = region(place),
          NAME = { fox: 'Yoimatsuri', rascasse: 'Mistral', heron: 'Slow Morning', elk: 'First Frost' };
        await rip.go('battle', {
          seats: [
            { person: 'p01', ripper: mk('One', 'cat', '#f2552c', '#fff1d6', '#3f4bd1', 'Biscuit') },
            { person: who, name: who.name, ripper: mk('Two', core, '#4a2747', '#ffd56b', '#e8447a', NAME[core] || 'Karabaş') },
          ],
          me: 0, seed: 5, skill: 0, arena: R.arena,
          riplord: { place, region: R.name, name: who.name, line: '', colour: R.colour, person: who },
          ...more,
        }); // prettier-ignore
        window.S = rip.screen.now;
        return { who: who.name, on: S.fx.entrance?.on, face: !!S.fx.faces.booth.sheet(S.fx.cuts.people[1]?.look, -1) };
      },
      place,
      core,
      more,
    );
  const now = () => page.eval(() => ({ on: S.fx.entrance?.on, t: +S.fx.entrance?.t.toFixed(2), phase: S.session.battle.phase, tick: S.session.battle.tick, cut: S.fx.cuts.a?.what || '', halt: !!S.halt, calls: rip.R.r.info.render.calls, err: rip.err })); // prettier-ignore
  const all = (process.env.WHO || 'alley:fox,marseille:rascasse').split(',');
  for (const w of all) {
    if (done.has(w)) continue;
    const [place, core] = w.split(':');
    log(w, JSON.stringify(await begin(place, core)));
    let t = 0;
    for (const at of [0.35, 0.62, 0.95, 1.45, 1.8, 2.15, 2.42, 2.6, 2.95]) {
      while (t < at - 1e-6) await page.run(1 / 60), (t += 1 / 60);
      await shot(`.${place}-${String(Math.round(at * 100)).padStart(3, '0')}`);
      log(at, JSON.stringify(await now()));
    }
    done.add(w);
  }
  // into the fight: the lights stay
  if (!(await page.eval(() => !!window.S))) await begin(...all[0].split(':'));
  await page.eval(() => {
    S.session.bots = {};
    for (let i = 0; i < 900 && S.session.battle.phase !== 2; i++) rip.step(1 / 60);
    for (let i = 0; i < 40; i++) rip.step(1 / 60);
  });
  await page.run(1 / 60);
  await shot('.fight');
  log('fight', JSON.stringify(await now()));
  // pause in the middle of it, go on, and a button
  const [place, core] = all[0].split(':');
  await begin(place, core);
  const steps = await page.eval(() => {
    const run = (n) => {
        for (let i = 0; i < n; i++) rip.step(1 / 60);
      },
      see = () => ({
        on: S.fx.entrance.on,
        t: +S.fx.entrance.t.toFixed(2),
        halt: !!S.halt,
        tick: S.session.battle.tick,
      });
    const o = [];
    run(40);
    o.push(see());
    S.hands.esc = S.hands.hot = true;
    run(30);
    o.push(see());
    S.shut();
    run(10);
    o.push(see());
    S.hands.hot = true;
    run(2);
    o.push(see());
    run(60);
    o.push(see());
    return { o, hud: !S.hud.root.classList.contains('off'), cam: S.cam.name, err: rip.err };
  });
  log('before, paused, on again, pressed, a second later', JSON.stringify(steps));
  await page.run(1 / 60);
  await shot('.skipped');
  // the second time, without a Riplord, and the lesson before one
  await begin(place, core, { seen: true });
  await page.run(0.7);
  await shot('.again');
  const short = await page.eval(() => {
    let n = 42;
    while (S.fx.entrance.on && n < 400) rip.step(1 / 60), n++;
    return n / 60;
  });
  // two computer players from the entrance to the winner's show
  await begin(place, core, { me: -1, skill: 0.8 });
  log('to the end', JSON.stringify(await page.eval(async () => {
    const b = S.session.battle;
    let n = 0, on = 0;
    for (; n < 60 * 170 && b.phase !== 4; n++) {
      on += S.fx.entrance.on ? 1 : 0;
      rip.step(1 / 60);
      if (n % 60 === 59) await new Promise((q) => setTimeout(q));
    }
    for (let i = 0; i < 180; i++) rip.step(1 / 60);
    return { phase: b.phase, seconds: +(n / 60).toFixed(1), entrance: +(on / 60).toFixed(2), points: b.rippers.map((r) => r.points ?? r.score), lit: S.fx.entrance?.lit, err: rip.err };
  }))); // prettier-ignore
  await page.run(1 / 60);
  await shot('.end');
  await begin(place, core, { riplord: null });
  log('short', short, 'none', await page.eval(() => S.fx.entrance));
});
