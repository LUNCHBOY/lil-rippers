// The one thing to read in the fight: the arrow (and the stick on the glass) of one push, held from fresh to scraping, and of tapping.
//   node tools/look.mjs tools/scenes/stage-push.mjs --out previews/stage --size 667x375 --url none      DEV=keys --size 1280x720     WHAT=hold,half,tap
// The other one stands still, yours is held on its spot, nothing else is touched: lean, wear, scraping and brace are the battle's own.
const E = process.env;
export default async ({ page, log, shot, size: [W, H] }) => {
  const dev = E.DEV || 'touch',
    what = (E.WHAT || 'hold,half,tap').split(',');
  if (dev === 'touch') {
    await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  await page.goto('/');
  await page.until('window.rip?.ready', 60000);
  await page.eval(`(async()=>{ rip.hold=true; await rip.go('title'); rip.step(1/60); rip.save.first('p01',{core:'cat',name:'Pickle'});
    const {SAMPLES}=await import('/js/rip/words.js'); window.now=()=>rip.screen.now; window.B=()=>now().session.battle;
    await rip.go('battle',{seats:['p01','p09'].map((person,i)=>({person,ripper:{...SAMPLES[i],bond:20}})),me:0,seed:11,skill:.1,lesson:false,onEnd(){}});
    now().session.bots[1].think=()=>({b:B().phase===1&&B().phaseT<130?1:0,x:0,z:0});
    window.pic=(k)=>{ const s=now(),h=s.cam.heading,[r,o]=B().rippers,x=o.x-r.x,z=o.z-r.z,d=Math.hypot(x,z)||1; s.hands.device='${dev}';
      Object.assign(s.hands.extra,{b:B().phase===1&&!r.ripped&&B().phaseT<B().beat?1:0,x:k*(-h.z*x+h.x*z)/d,y:k*(h.x*x+h.z*z)/d}); rip.step(1/60);
      s.hud.thumbs?.stick.classList.toggle('down',k>0); }; // as with a finger on it
    for(let n=0;n<900&&B().phase!==2;n++) pic(0);
    for(let n=0;n<150;n++) pic(0);
    const h=now().cam.heading,put=(q,x,z)=>Object.assign(q,{x:-h.z*x+h.x*z,z:h.x*x+h.z*z,vx:0,vz:0});
    window.stay=()=>{ const [r,o]=B().rippers; put(r,-.42,-.12); put(o,.5,.08); r.whole=o.whole=1; B().bag.clash=5; B().bag.fightT=Math.min(B().bag.fightT,200); B().bag.allT=Math.min(B().bag.allT,60); };
    window.fresh=()=>{ for(let n=0;n<90;n++) stay(),pic(0); };
    // the push (0..1) of every picture, and what it is worth then
    window.go=(f,n)=>{ for(let i=0;i<n;i++){ stay(); pic(f(at)); at++; } const s=now(),v=s.session.view(0);
      return ['t',(at/60).toFixed(2),'lean',v.lean.toFixed(2),'side',B().brace(0).toFixed(2),'scrape',v.scrape.toFixed(2),'shines',(s.best||0).toFixed(1)].join(' '); }; })()`);
  // held; half a stick; a tap of 13 pictures and 27 without, again and again
  const how = {
    hold: ['()=>1', [2, 5, 9, 14, 18, 22, 28, 40, 60]],
    half: ['()=>.5', [5, 9, 14, 18, 22, 28, 40, 60, 90]],
    tap: ['(t)=>t%40<13?1:0', [4, 9, 13, 18, 30, 44, 49, 53, 60]],
  };
  for (const k of what) {
    await page.eval('fresh(),window.at=0');
    let was = 0,
      shine = '';
    for (const t of how[k][1]) {
      const line = await page.eval(`go(${how[k][0]},${t - was})`);
      was = t;
      log(k, line);
      await page.eval('new Promise((r)=>setTimeout(r,160))');
      await shot(`push-${dev}-${W}-${k}-${String(t).padStart(2, '0')}`);
    }
    // the same once more, every picture: from when to when it shines, and whether that is when the edge is towards them
    shine = await page.eval(`(()=>{ fresh(); window.at=0; let s='',q=''; for(let i=0;i<90;i++){ go(${how[k][0]},1); s+=now().best>.5?'#':'.'; q+=B().brace(0)>.68?'#':'.'; } return s+' shines | '+q+' the edge'; })()`); // prettier-ignore
    log(k, shine);
  }
};
