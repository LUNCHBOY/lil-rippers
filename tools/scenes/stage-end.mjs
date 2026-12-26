// The end of a battle beside the card: is everybody who dances there in the picture, and in the part the paper leaves free?
//   node tools/look.mjs tools/scenes/stage-end.mjs --out previews/stage/end --size 1280x720
//   WHO=p01,p05   HOW=won,lost   ME=0,1,-1   AT=home   SECS=5 seconds measured beside the card   SHOTS=2 pictures of each (0: only numbers)   NAME=x
// A line for each: how far they go over the free part, in shares of its width and height (0: never): the winner or loser, the head alone, the two
// friends, the creature; and for how much of the time anybody does.
const E = process.env,
  list = (v, d) => (v || d).split(',');
export default async ({ page, shot, log }) => {
  const who = list(E.WHO, 'p01,p02,p03,p04,p05,p06,p07,p08,p09,p10,p11,p12,p13,p14'),
    secs = +E.SECS || 5,
    shots = +(E.SHOTS ?? 2);
  await page.play('title');
  await page.eval(`rip.save.first('p07', { core: 'gull', name: 'Biscuit' })`);
  const all = [];
  for (const at of list(E.AT, 'home'))
    for (const me of list(E.ME, '0').map(Number))
      for (const how of list(E.HOW, 'won'))
        for (const id of who) {
          const seat = me < 0 ? 0 : me,
            wins = how === 'won' || me < 0 ? seat : 1 - seat,
            other = id === 'p13' ? 'p01' : 'p13',
            seats = seat ? [{ person: other }, { person: id }] : [{ person: id }, { person: other }];
          const t0 = Date.now();
          await page.eval((at, seats, me) => rip.go('battle', { at, seats, me, seed: 5, rules: { toWin: 1 }, lesson: false, onEnd() {} }), at, seats, me); // prettier-ignore
          // a real end: once they fight, one of the two has nothing left
          const ok = await page.eval(async (wins) => {
            const s = rip.screen.now;
            for (let i = 0; i < 6000 && !document.querySelector('.bt-card'); i++) {
              const b = s.session.battle;
              if (b.phase === 2 && b.phaseT > 5) ((b.rippers[1 - wins].spin = 0.001), (b.rippers[wins].spin = 1));
              rip.screen.update(1 / 60);
              if (i % 60 === 59) await new Promise((r) => setTimeout(r));
            }
            return !!document.querySelector('.bt-card') && s.done.won === wins;
          }, wins);
          const t1 = Date.now();
          if (!ok) throw new Error('no card for ' + id);
          for (let n = 0; n < shots; n++) {
            await page.run(n ? 1.1 : 0.7);
            await shot([E.NAME || 'end', at, how, me, id, n].join('-'));
          }
          const r = await page.eval(
            async (secs, seat) => {
              const s = rip.screen.now,
              c = document.querySelector('.bt-card').getBoundingClientRect(),
              low = c.top > 1, // a tall window: the paper lies below
              W = low ? innerWidth : c.left,
              H = low ? c.top : innerHeight,
              V = rip.cam.position.clone(),
              box = (o, up) => {
                const q = [1e9, 1e9, -1e9, -1e9];
                for (const b of o) {
                  for (const y of [0, up(b)]) {
                    V.setFromMatrixPosition(b.matrixWorld);
                    V.y += y;
                    V.project(rip.cam);
                    const x = ((V.x + 1) / 2) * innerWidth,
                      z = ((1 - V.y) / 2) * innerHeight;
                    (q[0] = Math.min(q[0], x)), (q[1] = Math.min(q[1], z)), (q[2] = Math.max(q[2], x)), (q[3] = Math.max(q[3], z)); // prettier-ignore
                  }
                }
                return q;
              },
              // the hips upwards: legs may go out of the picture
              p = s.people[seat],
              B = p.a.body.bones,
              legs = /thigh|knee|foot|toe|shin|ankle|leg|heel/i,
              top = B.list.filter((b) => !legs.test(b.name)),
              worst = { body: 0, head: 0, friends: 0, pet: 0 },
              over = (q) => Math.max(-q[0] / W, (q[2] - W) / W, -q[1] / H, (q[3] - H) / H),
              tops = (q) => q.a.body.bones.list.filter((b) => !legs.test(b.name)),
              tip = (q) => (b) => (b === q.a.body.bones.by.head ? (0.2 * q.tall) / 1.7 : 0),
              pals = s.done.won === seat ? [...s.crowd].sort((a, b) => Math.abs(a.a.pos.z - p.a.pos.z) - Math.abs(b.a.pos.z - p.a.pos.z)).slice(0, 2).map((f) => [tops(f), tip(f)]) : [],
              pet = s.pets[seat].root,
              move = [p.root, pet, ...(pals.length ? s.crowd.map((f) => f.root) : [])]; // prettier-ignore
              let bad = 0,
                n = 0,
                mid = 0;
              for (let i = 0; i < secs * 60; i++) {
                rip.screen.update(1 / 60);
                if (i % 4) continue;
                rip.bowl.updateMatrixWorld();
                for (const m of move) m.updateMatrixWorld(true);
                rip.cam.updateMatrixWorld();
                rip.cam.fov = rip.R.lens.fov;
                rip.cam.updateProjectionMatrix();
                rip.cam.matrixWorldInverse.copy(rip.cam.matrixWorld).invert();
                const q = box(top, tip(p)),
                h = box([B.by.head], tip(p)),
                o = { body: over([q[0], q[1], q[2], 0]), head: over(h), friends: Math.max(0, ...pals.map(([l, t]) => over(box(l, t)))), pet: pet.visible && pals.length ? over(box([pet], () => 0.4)) : 0 }; // prettier-ignore
                for (const k in o) worst[k] = Math.max(worst[k], o[k]);
                if (Math.max(...Object.values(o)) > 0) bad++;
                mid += (h[0] + h[2]) / 2 / W;
                n++;
                if (i % 60 === 0) await new Promise((r) => setTimeout(r));
              }
              for (const k in worst) worst[k] = +worst[k].toFixed(2);
              return { ...worst, out: Math.round((bad / n) * 100) + '%', middle: +(mid / n).toFixed(2), fov: Math.round(rip.cam.fov), free: `${Math.round(W)}x${Math.round(H)}` }; // prettier-ignore
            },
            secs,
            seat,
          );
          all.push(r);
          log(
            [at, how, 'me ' + me, id].join(' ').padEnd(24),
            JSON.stringify(r).replace(/"/g, ''),
            process.env.TIME ? `${t1 - t0} ${Date.now() - t1} ms` : '',
          );
        }
  log('out of the picture at some time:', all.filter((r) => r.out !== '0%').length, 'of', all.length);
};
