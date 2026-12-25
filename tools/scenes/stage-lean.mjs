// The fight as it is read: the arrow and the toy while the stick is held (fresh, at its best, dragging), the word at a hit, the block and what follows a missed one.
//   node tools/look.mjs tools/scenes/stage-lean.mjs --out previews/stage --size 667x375 --url none      DEV=keys --size 1280x720     WHAT=lean,away,hit,block
const E = process.env;
export default async ({ page, log, shot, size: [W, H] }) => {
  const dev = E.DEV || 'touch',
    what = (E.WHAT || 'lean,away,hit,block').split(','),
    tag = `lean-${dev}-${W}x${H}`;
  if (dev === 'touch') {
    await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  await page.goto('/');
  await page.until('window.rip?.ready', 60000);
  await page.eval(`(async()=>{ rip.hold=true; await rip.go('title'); rip.step(1/60); rip.save.first('p01',{core:'cat',name:'Pickle'});
    const {SAMPLES}=await import('/js/rip/words.js'); window.now=()=>rip.screen.now; window.B=()=>now().session.battle;
    window.set=(x,z,b=0)=>{ const s=now(),h=s.cam.heading; Object.assign(s.hands.extra,{b,x:-h.z*x+h.x*z,y:h.x*x+h.z*z}); s.hands.device='${dev}'; };
    window.at=(k=1,b=0)=>{ const [r,o]=B().rippers,x=o.x-r.x,z=o.z-r.z,d=Math.hypot(x,z)||1; set(k*x/d,k*z/d,b); };
    window.run=(f,m=900,each)=>{ let n=0; for(;n<m&&!f(B(),now());n++){ each?.(B(),now()); rip.step(1/60); } return n; };
    window.cord=(b)=>{ const h=now().hands; h.device='${dev}'; h.extra.b=b.phase===1&&!b.rippers[0].ripped&&b.phaseT<b.beat?1:0; };
    // both where they are wanted, standing still. The other one keeps out of it unless told
    window.place=(...q)=>{ const h=now().cam.heading,t=(x,z)=>[-h.z*x+h.x*z,h.x*x+h.z*z]; const [ax,az]=t(q[0],q[1]),[bx,bz]=t(q[2],q[3]); const [r,o]=B().rippers; Object.assign(r,{x:ax,z:az,vx:0,vz:0,leanX:0,leanZ:0,scrape:0,thrown:0,open:0,guardCd:0,dashCd:0,tiltX:0,tiltZ:0,whole:1,y:B().land.y(ax,az)}); Object.assign(o,{x:bx,z:bz,vx:0,vz:0,leanX:0,leanZ:0,thrown:0,scrape:0,open:0,tiltX:0,tiltZ:0,whole:1,y:B().land.y(bx,bz)}); B().bag.clash=0; B().bag.freeze=0; };
    window.right=()=>{ const h=now().cam.heading; return [-h.z,h.x]; };
    // the other one comes at yours, so fast, and leans in
    window.come=(v)=>{ const [r,o]=B().rippers,x=r.x-o.x,z=r.z-o.z,d=Math.hypot(x,z); o.vx=x/d*v; o.vz=z/d*v; };
    // leaning back from it, on the spot
    window.stay=()=>{ at(-1); const r=B().rippers[0]; if(!r.thrown) r.vx=r.vz=0; };
    window.st=()=>{ const v=now().session.view(0); return [v.lean,v.scrape,B().brace(0),v.tilt,v.helpless].map((q)=>q.toFixed(2)).join(' '); };
    window.go=async(o)=>{ await rip.go('battle',{seats:['p01','p09'].map((person,i)=>({person,ripper:{...SAMPLES[i],bond:20}})),me:0,seed:11,skill:.1,gentle:1,lesson:false,onEnd(){},...o}); now().session.bots[1].think=()=>window.foe?.(B())||{b:B().phase===1&&B().phaseT<130?1:0,x:0,z:0}; run((b)=>b.phase===2,900,cord); now().hands.extra.b=0; run(()=>false,80); }; await go(); })()`);
  const pic = (n) => page.eval('new Promise(r=>setTimeout(r,200))').then(() => shot(`${tag}-${n}`));
  if (what.includes('lean')) {
    await page.eval(
      `place(-.5,-.1,.55,.1),window.keep=[B().rippers[0].x,B().rippers[0].z,B().rippers[1].x,B().rippers[1].z]`,
    );
    let n = 0;
    for (const [k, t] of [
      ['1-fresh', 3],
      ['2-best', 18],
      ['3-drags', 34],
      ['4-deep', 60],
    ]) {
      // prettier-ignore
      await page.eval(`run(()=>false,${t - n},(b)=>{ const [r,o]=b.rippers; at(); if(window.keep){ r.x=keep[0]; r.z=keep[1]; o.x=keep[2]; o.z=keep[3]; r.vx=r.vz=o.vx=o.vz=0; b.bag.clash=5; } })`);
      n = t;
      log(k, 'lean scrape edge tilt', await page.eval('st()'), await page.eval(`document.querySelector('.thumbs .stick').className+'|'+document.querySelector('.bt .hint').innerText`)); // prettier-ignore
      await pic(k);
    }
  }
  if (what.includes('away')) {
    await page.eval(`place(.3,.05,-.4,0),run(()=>false,34,()=>set(...right()))`);
    log('away', await page.eval('st()'));
    await pic('5-away');
  }
  if (what.includes('hit')) {
    // from the side, from below, edge on edge: the other one runs in
    for (const [k, mine] of [
      ['edge', 'at()'],
      ['side', 'set(0,0)'],
      ['under', 'window.stay()'],
    ]) {
      // prettier-ignore
      await page.eval(`(()=>{ window.heard=[]; now().session.on((e)=>e.type==='hit'&&heard.push([e.at,e.size,e.to,(e.hurt*100).toFixed(),(e.back*100).toFixed(),e.why].join(' '))); set(0,0); run((b)=>!b.freeze,60); place(.1,.05,-.75,0); come('${k}'==='under'?5:3.4); const o=B().rippers[1],r=B().rippers[0]; window.foe=()=>({b:0,x:heard.length?0:(r.x-o.x)*200,z:heard.length?0:(r.z-o.z)*200}); })()`);
      await page.eval(`run(()=>heard.length,70,()=>${mine}),run((b)=>!b.freeze,40),run(()=>false,5)`);
      log(k, await page.eval(`JSON.stringify(heard)`));
      await pic('6-' + k);
      await page.eval(`run(()=>false,14)`);
      await pic('6-' + k + '-later');
      await page.eval('window.foe=null,set(0,0),run(()=>false,50)');
    }
  }
  if (what.includes('block')) {
    await page.eval(`set(0,0),run((b)=>!b.freeze,60),place(.3,.05,-.5,0),run(()=>false,2,()=>set(0,0,4))`);
    await page.eval(`run(()=>false,4,()=>set(...right()))`);
    await pic('7-block-up');
    await page.eval(`run((b)=>b.rippers[0].open>0&&b.rippers[0].open<24,60,()=>set(...right()))`);
    log('helpless', await page.eval('st()'));
    await pic('8-helpless');
    for (const [k, from] of [
      ['blocked', 12],
      ['perfect', 4],
    ]) {
      // prettier-ignore
      await page.eval(`run((b)=>!b.freeze,60),set(0,0),run(()=>false,60),heard=[],now().session.on((e)=>/hit|guard/.test(e.type)&&heard.push(JSON.stringify([e.type,e.seat,e.perfect,e.why,e.size,e.hurt,e.back]))),place(.2,.05,-.75,0),come(3.6)`);
      await page.eval(
        `run(()=>heard.length,70,(b)=>{ const [r,o]=b.rippers,e=(Math.hypot(r.x-o.x,r.z-o.z)-.3)/Math.max(.5,Math.hypot(o.vx,o.vz))*60; set(0,0,e<${from}?4:0); }),run((b)=>!b.freeze,40),run(()=>false,4)`,
      );
      log(k, await page.eval(`heard.join(' ')`));
      await pic('9-' + k);
      await page.eval('window.foe=null');
    }
  }
};
