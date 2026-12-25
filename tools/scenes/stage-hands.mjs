// The same battle with a controller and with a mouse, and what a frame costs
export default async ({ page, log }) => {
  await page.play('title');
  await page.eval(`rip.save.first('p01', { core: 'cat', name: 'Pickle' })`);
  const seats = [{ person: 'p01' }, { person: 'p09' }];
  await page.eval(`(()=>{ window.G={connected:true,mapping:'standard',index:0,id:'test',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    navigator.getGamepads=()=>[G,null,null,null]; window.hold=(i,v)=>{G.buttons[i].pressed=v;G.buttons[i].value=+v}; window.E=[];
    window.run=async(f,max)=>{ for(let n=0;n<max;n++){ const S=rip.screen.now,b=S?.session.battle; if(f(S,b)) return true; rip.step(1/60); if(n%25===24) await new Promise(r=>setTimeout(r)); } return false; }; })()`);
  const listen = () =>
    page.eval(
      'E.length=0,rip.screen.now.session.on(e=>{ if(e.seat===0&&/^(rip|dash|raise)$/.test(e.type)) E.push(e.type+(e.perfect?"!":"")+(e.x!==undefined?" "+e.x.toFixed(1)+","+e.z.toFixed(1):"")) }),0',
    );
  await page.play('battle', { seats, me: 0, seed: 4, skill: 0.5 });
  await listen();
  log(
    'pad',
    await page.eval(`(async()=>{ await run((S,b)=>b.phase===1&&b.phaseT>40,900); hold(0,true); await run((S,b)=>b.phaseT>=b.beat,300); hold(0,false); await run((S,b)=>b.phase===2&&b.phaseT>20,300);
    G.axes[0]=1; hold(0,true); await run(()=>false,8); hold(0,false); await run(()=>false,50); G.axes[0]=0; hold(1,true); await run(()=>false,4); hold(1,false); await run(()=>false,30);
    const at=rip.screen.now.session.battle.tick; hold(9,true); rip.step(1/60); hold(9,false); await run(()=>false,20); const h=!!document.querySelector('.halt'), stood=rip.screen.now.session.battle.tick-at; hold(0,true); rip.step(1/60); hold(0,false); await run(()=>false,5);
    return JSON.stringify({E,device:rip.screen.now.hands.device,halt:h,stood,open:!!document.querySelector('.halt'),err:rip.err}); })()`),
  );
  await page.eval('G.connected=false,navigator.getGamepads=()=>[null,null,null,null],0');
  await page.play('battle', { seats, me: 0, seed: 4, skill: 0.5 });
  await listen();
  log(
    'mouse',
    await page.eval(`(async()=>{ const c=document.querySelector('canvas'),P=(t,x,y,b=0)=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,button:b,pointerType:'mouse',movementX:9,movementY:9}));
    await run((S,b)=>b.phase===1&&b.phaseT>40,900); P('pointerdown',innerWidth*.9,innerHeight*.5); await run((S,b)=>b.phaseT>=b.beat-1,300); const aim=[rip.screen.now.session.battle.rippers[0].aimX.toFixed(2),rip.screen.now.session.battle.rippers[0].aimZ.toFixed(2)]; P('pointerup',innerWidth*.9,innerHeight*.5);
    await run((S,b)=>b.phase===2&&b.phaseT>20,300); P('pointermove',innerWidth*.95,innerHeight*.5); await run(()=>false,20); P('pointerdown',innerWidth*.95,innerHeight*.5); await run(()=>false,5); P('pointerup',innerWidth*.95,innerHeight*.5); await run(()=>false,60); P('pointerdown',9,9,2); await run(()=>false,5); P('pointerup',9,9,2);
    await run(()=>false,20); return JSON.stringify({E,aim,device:rip.screen.now.hands.device,err:rip.err}); })()`),
  );
  log(
    'cost',
    await page.eval(`(async()=>{ await run((S,b)=>b.phase===2&&b.phaseT>60,900); const u=[],all=[],s=rip.screen,f=s.update; s.update=(d)=>{const t=performance.now();f(d);u.push(performance.now()-t)};
    for(let n=0;n<240;n++){const t=performance.now();rip.step(1/60);all.push(performance.now()-t);if(n%25===24)await new Promise(r=>setTimeout(r))} s.update=f; const q=(a,k)=>+a.sort((x,y)=>x-y)[Math.floor(a.length*k)].toFixed(2), i=rip.R.r.info;
    return JSON.stringify({update:[q(u,.5),q(u,.95)],frame:[q(all,.5),q(all,.95)],calls:i.render.calls,tri:i.render.triangles,geo:i.memory.geometries,tex:i.memory.textures}); })()`),
  );
  for (let k = 0; k < 3; k++) {
    await page.play('battle', { seats, me: 0, seed: 4 + k });
    await page.play('title');
    log(
      'left behind',
      await page.eval(
        'JSON.stringify([rip.R.r.info.memory.geometries,rip.R.r.info.memory.textures,rip.bowl.children.length])',
      ),
    );
  }
};
