// Moments of one battle as pictures. WHAT: which, WHO: '["p01","p13"]', SEED, NAME, ME (0, 1, -1)
export default async ({ page, shot, log }) => {
  const [a, b] = JSON.parse(process.env.WHO || '["p01","p13"]'),
    E = process.env,
    P = E.NAME || 'strip',
    me = +(E.ME ?? 0),
    want = (E.WHAT || 'launch,pull,battle,hit,finish,winner,card').split(',');
  // a real save, so that the card has something to count. BOND: how well you know each other already
  await page.play('title');
  await page.eval(
    `(()=>{ const s=rip.save; s.first(${JSON.stringify(a)}, { core: 'cat', name: 'Pickle' }); const r=s.active(); r.bond=${+E.BOND || 0}; Object.assign(r, ${E.GEAR || '{}'}); })()`,
  );
  const theirs = E.THEIRS ? JSON.parse(E.THEIRS) : undefined;
  await page.play('battle', { seats: [{ person: a }, { person: b, ripper: theirs }], me, seed: +E.SEED || 7, skill: +E.SKILL || 0.6 }); // prettier-ignore
  if (!(await page.eval('!!rip.screen?.now'))) throw new Error('the battle did not open: ' + (await page.eval('String(rip.err?.stack||rip.err||"no reason given")'))); // prettier-ignore
  await page.eval(`(()=>{ const f={ E:[] }; rip.f=f;
    f.S=()=>rip.screen.now; f.B=()=>f.S().session.battle;
    f.hear=()=>{ if(f.on===f.S().session) return; f.on=f.S().session; f.on.on(e=>f.E.push(e)); };
    f.step=()=>{ f.hear(); f.E.length=0; const s=f.S(),b=f.B(),i=Math.max(0,s.me),r=b.rippers[i],o=b.rippers[1-i]; f.n=(f.n||0)+1; rip.keys.clear();
      if(b.phase===1&&b.phaseT>40&&b.phaseT<135) rip.keys.add('Space');
      if(b.phase===2&&${E.IDLE ? 'false' : 'true'}){ const h=s.cam.heading,x=o.x-r.x,z=o.z-r.z,u=x*h.x+z*h.z,w=-x*h.z+z*h.x; if(u>.2)rip.keys.add('KeyW'); if(u<-.2)rip.keys.add('KeyS'); if(w>.2)rip.keys.add('KeyD'); if(w<-.2)rip.keys.add('KeyA'); if(f.n%60===0)rip.keys.add('Space'); if(f.n%300===0)rip.keys.add('KeyE'); if(f.n%333===0)rip.keys.add('KeyQ'); }
      rip.step(1/60); };
    f.till=async(ok,max)=>{ for(let n=0;n<max;n++){ f.step(); if(ok(f)) return true; if(n%25===24) await new Promise(r=>setTimeout(r)); } return false; } })()`);
  const M = {
    launch: ['f.B().phase===1&&f.B().phaseT>20'],
    pull: ['f.B().phase===1&&f.B().phaseT>120'],
    rip: ['f.E.some(e=>e.type==="rip")', 5],
    battle: ['f.B().phase===2&&f.B().phaseT>100'],
    near: ['f.B().phase===2&&f.B().phaseT>60&&f.S().cam.near>.8'],
    hit: ['f.E.some(e=>e.type==="hit"&&e.force>.45)', 1],
    after: ['f.B().phase===2&&!f.B().freeze', 5],
    edge: ['f.E.some(e=>e.type==="edge")', 6],
    // helped along: the other one is pushed, cracked or tired
    out: [
      '(f.B().phase===2&&(Math.hypot(f.B().rippers[1].x,f.B().rippers[1].z)>.5&&(f.B().rippers[1].vx*=1.12,f.B().rippers[1].vz*=1.12)),f.E.some(e=>e.type==="finish"&&e.how==="out"))',
      16,
    ],
    broke: [
      '(f.B().phase===2&&f.B().phaseT>60&&(f.B().rippers[1].whole=Math.min(f.B().rippers[1].whole,.02)),f.E.some(e=>e.type==="finish"&&e.how==="broke"))',
      16,
    ],
    spent: [
      '(f.B().phase===2&&f.B().phaseT>60&&(f.B().rippers[1].spin=Math.min(f.B().rippers[1].spin,.03)),f.E.some(e=>e.type==="finish"&&e.how==="spent"))',
      40,
    ],
    finish: ['f.B().phase===3&&f.B().phaseT>14'],
    winner: ['f.B().phase===3&&f.B().phaseT>100'],
    card: ['f.B().phase===4', 260],
    special: ['f.E.some(e=>e.type==="special"||e.type==="sig")', 16],
  };
  let n = 0;
  for (const w of want) {
    const [test, more = 0] = M[w];
    if (!(await page.eval(`rip.f.till((f)=>${test}, 9000)`))) {
      log('never came: ' + w, await page.eval('rip.err||""'));
      continue;
    }
    if (more) await page.run(more / 60);
    await shot(`${P}-${++n}${w}`);
  }
  log(
    JSON.stringify(
      await page.eval(
        '({calls:rip.R.r.info.render.calls,tri:rip.R.r.info.render.triangles,points:[...rip.f.B().points]})',
      ),
    ),
  );
};
