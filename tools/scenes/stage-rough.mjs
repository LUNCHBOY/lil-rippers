// A whole battle, a picture at each kind of moment. SEATS: '[{"person":"p14"},{"person":"p09"}]'
export default async ({ page, shot, log }) => {
  const seats = JSON.parse(process.env.SEATS || '[{"person":"p01"},{"person":"p13"}]'),
    P = process.env.NAME || 'rough';
  await page.play('battle', { seats, me: 0, seed: +process.env.SEED || 7, skill: 0.6 });
  const S = 'rip.screen.now';
  const till = async (what, max = 60) => {
    // your side: leans at the other one and dashes, like somebody who just began
    const ok = await page.eval(`(async()=>{ const S=()=>rip.screen.now, B=()=>S().session.battle; let n=0;
      while(!(${what}) && n++<${max * 60}){ const b=B(), r=b.rippers[0], o=b.rippers[1]; rip.keys.clear();
        if(b.phase===1 && b.phaseT>40 && b.phaseT<135) rip.keys.add('Space');
        if(b.phase===2){ const h=S().cam.heading, x=o.x-r.x, z=o.z-r.z, u=x*h.x+z*h.z, w=-x*h.z+z*h.x; if(u>.2)rip.keys.add('KeyW'); if(u<-.2)rip.keys.add('KeyS'); if(w>.2)rip.keys.add('KeyD'); if(w<-.2)rip.keys.add('KeyA'); if(n%70===0)rip.keys.add('Space'); if(n%400===0)rip.keys.add('KeyE'); }
        rip.step(1/60); if(!(S().cam.pos.x===S().cam.pos.x)){ rip.nan ||= JSON.stringify({n,ph:b.phase,t:b.phaseT,r:Object.entries(r).filter(e=>e[1]!==e[1]).map(e=>e[0]),last:S().last,shake:S().fx.shake}); return false } if(n%20===19) await new Promise(r=>setTimeout(r)); } return n<${max * 60}; })()`);
    if (!ok) log('never came: ' + what + ' ' + (await page.eval('rip.nan||rip.err||""')));
  };
  await till('B().phase===1 && B().phaseT>20');
  await shot(P + '-1launch');
  await till('B().rippers[0].pull>.95 && B().phaseT>118');
  await shot(P + '-2pull');
  await till('B().rippers[0].ripped');
  await page.run(0.08);
  await shot(P + '-3rip');
  await till('B().phase===2');
  await page.run(0.3);
  await shot(P + '-4swoop');
  await till('B().phase===2 && B().phaseT>90');
  await shot(P + '-5battle');
  await till('B().events.some(e=>e.type==="hit"&&e.force>.4)||B().phase===3');
  await shot(P + '-6hit');
  await till('B().phase===3 && B().phaseT>16');
  await shot(P + '-7finish');
  await till('B().phase===3 && B().phaseT>105');
  await shot(P + '-8winner');
  await till('B().phase===4', 220);
  await page.run(4);
  await shot(P + '-9card');
  log(
    JSON.stringify(
      await page.eval(`(()=>{const i=rip.R.r.info.render; return {calls:i.calls,tri:i.triangles,err:rip.err}})()`),
    ),
  );
};
