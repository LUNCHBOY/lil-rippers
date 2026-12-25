// The lock: does everybody see when to press Dash? Two crowns bite, pictures on the way to the moment, at it, and after a press that was early, right or late.
//   node tools/look.mjs tools/scenes/stage-lock.mjs --out previews/lock --size 1280x720 --url none      DEV=touch --size 844x390
const DEV = process.env.DEV || 'keys';
export default async ({ page, log, shot, size: [W, H] }) => {
  if (DEV === 'touch') {
    await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  await page.goto('/');
  await page.until('window.rip?.ready', 60000);
  const L = await page.eval(`(async()=>{ rip.hold=true; await rip.go('title'); rip.step(1/60); rip.save.first('p01',{core:'cat',name:'Pickle'});
    const {SAMPLES}=await import('/js/rip/words.js'); window.now=()=>rip.screen.now; window.B=()=>now().session.battle;
    await rip.go('battle',{seats:['p01','p09'].map((person,i)=>({person,ripper:{...SAMPLES[i],bond:20}})),me:0,seed:11,skill:.1,lesson:false,onEnd(){}});
    const DASH=(await import('/js/rip/words.js')).BTN.DASH; const idle=now().session.bots[1]; idle.think=()=>({b:B().phase===1&&B().phaseT<130?1:0,x:0,z:0});
    const step=B().step; B().step=function(i){ step.call(this,i); if(window.bite) window.bite=0,this.bite(0,1,0,0); };
    window.pic=()=>{ const s=now(); s.hands.device='${DEV}'; const r=B().rippers[0]; Object.assign(s.hands.extra,{b:window.tap?DASH:(B().phase===1&&!r.ripped&&B().phaseT<B().beat)?1:0,x:0,y:0}); rip.step(1/60); };
    for(let n=0;n<900&&B().phase!==2;n++) pic();
    for(let n=0;n<60;n++) pic();
    return (await import('/js/rip/sim/rules.js')).T.ripLock; })()`);
  // both in the middle and whole, crown to crown
  const bite = () => page.eval(`(()=>{ window.tap=0; for(let n=0;n<200&&(B().bag.lock||B().freeze);n++) pic(); const b=B(); b.bag.fightT=b.bag.allT=100;
      b.rippers.forEach((r,i)=>Object.assign(r,{x:0,z:i?.14:-.14,vx:0,vz:0,whole:1,thrown:0,stun:0,dashCd:0})); window.bite=1; while(!B().bag.lock) pic(); })()`),
    to = (t) => page.eval(`(()=>{ for(let n=0;n<200&&B().bag.lock&&${L.time}-B().bag.lock<${t};n++) pic(); return ${L.time}-B().bag.lock })()`),
    say = () => page.eval(`JSON.stringify({ push: B().rippers[0].pushed, k: +B().bag.lockK.toFixed(2) })`);
  await bite();
  for (const t of (process.env.AT || [4, 9, 13, 20, 26, L.beat - 3, L.beat, L.beat + 4].join()).split(',').map(Number)) log(t, await to(t), await say()), await shot('at-' + t);
  for (const [name, off] of [['early', -9], ['right', 0]]) {
    await bite();
    await to(L.beat + off);
    await page.eval(`(()=>{ window.tap=1; pic(); pic(); window.tap=0; pic(); })()`);
    log(name, await say());
    await shot('press-' + name);
  }
};
