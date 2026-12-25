// A real battle between two computer players, with the heads answering: pictures at the first heavy hits, late in a round, and at the end.
// SEED, WHO. The few lines in hear() are what the stage needs to do
export default async ({ page, shot }) => {
  const who = JSON.parse(process.env.WHO || '["p01","p13"]');
  await page.play('title');
  await page.eval((a) => rip.save.first(a, { core: 'cat', name: 'Pickle' }), who[0]);
  await page.play('battle', { seats: [{ person: who[0] }, { person: who[1] }], me: -1, seed: +process.env.SEED || 11, skill: 0.7 }); // prettier-ignore
  await page.eval(() => {
    const f = (window.F = { n: 0, heavy: 0, log: [] });
    f.hear = (e) => {
      const s = rip.screen.now,
        B = s.session.battle.rippers,
        to = (a) => ({ x: B[1 - a].x - B[a].x, z: B[1 - a].z - B[a].z });
      f.log.push(e.type);
      if (e.type === 'hit' && e.force > 0.35) {
        s.rippers[e.seat].react('dealt', to(e.seat));
        s.rippers[1 - e.seat].react('took', to(1 - e.seat));
        f.heavy++;
      }
      if (e.type === 'lock') for (const i of [0, 1]) s.rippers[i].react('lock', to(i)), (f.lock = true);
      if (e.type === 'unlock') for (const i of [0, 1]) s.rippers[i].react(i === e.seat ? 'dealt' : 'took', to(i));
      if (e.type === 'finish') f.how = e.how;
    };
    f.till = async (ok, max) => {
      for (let n = 0; n < max; n++) {
        const s = rip.screen?.now;
        if (s && f.on !== s.session) (f.on = s.session).on(f.hear);
        rip.step(1 / 60);
        if (ok(s)) return true;
        if (n % 25 === 24) await new Promise((r) => setTimeout(r));
      }
      return false;
    };
  });
  let h = 0;
  for (const [name, ok, max, after] of [
    ['hit1', 'F.heavy>0', 1500, 5],
    ['hit2', 'F.heavy>2', 1200, 7],
    ['lock', 'F.lock', 900, 12],
    ['late', 's&&Math.min(...s.session.battle.rippers.map(r=>r.spin))<.2', 1800, 2],
    ['end', 'F.how', 1800, 26],
  ]) {
    const got = await page.eval(`F.till((s)=>${ok}, ${max})`);
    if (!got) {
      console.log(name, 'did not happen');
      continue;
    }
    await page.eval(`(async()=>{ for(let i=0;i<${after};i++) rip.step(1/60); })()`);
    await shot('fight-' + name);
    h++;
  }
  console.log(h, 'pictures;', await page.eval(() => [F.how, rip.screen?.now?.session.battle.rippers.map((r) => r.whole.toFixed(2)).join()].join(' '))); // prettier-ignore
};
