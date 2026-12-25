// A battle started with somebody at home, as you do it: are they easy, and does the bar under the health say how much spin is left?
//   node tools/look.mjs tools/scenes/stage-spin.mjs --out previews/next/spin      DEV=touch   WHO=p09
export default async ({ page, shot, log }) => {
  const E = process.env, touch = E.DEV === 'touch';
  if (touch) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }).catch(() => {});
  await page.goto('/');
  await page.until('window.rip?.ready', 60000);
  await page.eval(`(async()=>{ rip.hold=true; ${touch ? "document.body.classList.add('touch');" : ''} await rip.go('title'); rip.step(1/60); rip.save.first('p02',{core:'cat',name:'Pickle'}); rip.save.data.stats.hand=60; await rip.go('roam',{at:'home'}); for(let i=0;i<30;i++) rip.step(1/60); })()`);
  log(await page.eval(`(()=>{ const s=rip.screen, f=s.folk||s.now?.folk||Object.values(s).find(q=>q?.people&&q?.battle); window.folk=f; return f? 'at home: '+f.people.map(p=>p.id).join(' ')+' seats '+JSON.stringify(f.people.map(p=>{const q=f.seat(p);return [q.name,q.ripper.name,q.skill,q.gentle,q.soft,q.ripper.crown,q.ripper.weight,q.ripper.tip].join(' ')})) : 'no folk: '+Object.keys(s).join(' ')+' | '+Object.keys(s.now||{}).join(' '); })()`));
  if (!(await page.eval('!!window.folk'))) return;
  await page.eval(`(async()=>{ await folk.battle(folk.people[0].id); for(let i=0;i<20;i++) rip.step(1/60); })()`);
  await page.eval(`(()=>{ window.B=()=>rip.screen.now.session.battle; window.go=(f)=>{ for(let i=0;i<1500&&!f(B());i++) rip.step(1/60); }; window.key=(on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'Space',key:' ',bubbles:true})); })()`);
  log(await page.eval(`(()=>{ const b=B(), q=rip.screen.now.session.bots[1]; return 'bot '+q.skill+' '+q.gentle+'  power/weight '+b.specs?.map(s=>s.power+'/'+s.weight); })()`));
  if (touch) await page.eval(`rip.screen.now.hands.device='touch'; rip.step(1/60)`);
  await shot('1-before');
  await page.eval(`(()=>{ go(b=>b.phase===1); key(true); go(b=>b.phaseT>=b.beat-1||b.phase>1); key(false); go(b=>b.phase===2&&b.phaseT>45); })()`);
  await shot('2-fight');
  await page.eval(`(()=>{ B().rippers[0].spin=.36; for(let i=0;i<4;i++) rip.step(1/60); })()`);
  if (touch) await page.eval(`rip.screen.now.hands.device='touch'; rip.step(1/60)`);
  await shot('3-low');
  await page.eval(`(async()=>{ await new Promise(r=>setTimeout(r,170)); rip.step(1/60); })()`);
  if (touch) await page.eval(`rip.screen.now.hands.device='touch'; rip.step(1/60)`);
  await shot('4-low');
  log(await page.eval(`JSON.stringify([...document.querySelectorAll('.bt .sd')].map(n=>[n.className,n.querySelector('.sp i').style.transform,Math.round(n.getBoundingClientRect().bottom),innerHeight]))`));
};
