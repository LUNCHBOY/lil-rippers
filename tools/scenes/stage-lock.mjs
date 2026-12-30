// The clash: does everybody see when to press Dash? Two crowns bite, pictures while they strain, at the flash and after it, and after a press that was early or right.
//   node tools/look.mjs tools/scenes/stage-lock.mjs --out previews/lock --size 1280x720      DEV=touch --size 844x390
//   AT=-30,-2,0,6 only these ticks from the flash    CALM=1 with Less movement
const { DEV = 'keys', AT = '-30,-2,0,3,8,16,30', CALM } = process.env;
export default async ({ page, log, shot, size: [W, H] }) => {
  if (DEV === 'touch') {
    await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  await page.goto('/');
  await page.until('window.rip?.ready', 60000);
  await page.eval(`(async()=>{ rip.hold=true; await rip.go('title'); rip.step(1/60); rip.save.first('p01',{core:'cat',name:'Pickle'}); rip.save.data.settings.calm=${!!CALM};
    const {SAMPLES,BTN}=await import('/js/rip/words.js'); window.now=()=>rip.screen.now; window.B=()=>now().session.battle;
    await rip.go('battle',{seats:['p01','p09'].map((person,i)=>({person,ripper:{...SAMPLES[i],bond:20}})),me:0,seed:11,skill:.1,lesson:false,onEnd(){}});
    now().session.bots[1].think=()=>({b:B().phase===1&&B().phaseT<130?1:0,x:0,z:0});
    const step=B().step; B().step=function(i){ step.call(this,i); if(window.bite) window.bite=0,this.bite(0,1,0,0); };
    window.pic=()=>{ const s=now(); s.hands.device='${DEV}'; const r=B().rippers[0]; Object.assign(s.hands.extra,{b:window.tap?BTN.DASH:(B().phase===1&&!r.ripped&&B().phaseT<B().beat)?1:0,x:0,y:0}); rip.step(1/60); };
    window.since=()=>B().bag.lock-B().bag.lockAt;
    for(let n=0;n<900&&B().phase!==2;n++) pic();
    for(let n=0;n<60;n++) pic(); })()`);
  // both in the middle and whole, crown to crown
  const bite = () => page.eval(`(()=>{ window.tap=0; for(let n=0;n<400&&(B().bag.lock||B().freeze);n++) pic(); const b=B(); b.bag.fightT=b.bag.allT=100;
      b.rippers.forEach((r,i)=>Object.assign(r,{x:0,z:i?.14:-.14,vx:0,vz:0,whole:1,thrown:0,stun:0,dashCd:0})); window.bite=1; while(!B().bag.lock) pic(); return B().bag.lockAt; })()`),
    to = (t) => page.eval(`(()=>{ for(let n=0;n<400&&B().bag.lock&&since()<${t};n++) pic(); return since() })()`),
    say = () => page.eval(`JSON.stringify({ press: B().rippers[0].pushed-1, k: +B().bag.lockK.toFixed(2), theirs: B().rippers[1].whole })`);
  log('they flash after', await bite());
  for (const t of AT.split(',').map(Number)) log(t, await to(t), await say()), await shot('at' + t);
  for (const [name, off] of [['early', -20], ['right', 12]]) {
    await bite();
    await to(off);
    await page.eval(`(()=>{ window.tap=1; pic(); pic(); window.tap=0; pic(); })()`);
    log(name, await say());
    await shot('press-' + name);
    await page.eval(`(()=>{ for(let n=0;n<90&&B().bag.lock;n++) pic(); for(let n=0;n<4;n++) pic(); })()`);
    log('and then', await say());
    await shot('won-' + name);
  }
};
