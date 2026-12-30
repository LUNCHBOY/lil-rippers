// The tutorial as somebody plays it who just goes at the other one: does it stay to be hit, and does every loss get a number one can read?
//   node tools/look.mjs tools/scenes/lesson-numbers.mjs --size 1280x720 --url none       SEEDS=5,17   DEV=touch with --size 844x390   START=2 from that round   ROUNDS=2 until that one   PIC=1 stops for a picture when a number lies on the strip, 2 when one is right under it
const E = process.env;
export default async ({ page, log, shot, size: [W, H] }) => {
  const dev = E.DEV || 'keys';
  if (dev === 'touch') {
    await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  await page.goto('/');
  await page.until('window.rip?.ready', 60000);
  await page.eval(`(async()=>{ rip.hold=true; await rip.go('title'); rip.step(1/60); rip.save.first('p01',{core:'cat',name:'Pickle'}); })()`);
  for (const seed of (E.SEEDS || '5,17').split(',')) {
    const r = await page.eval(`(async()=>{
      const {SAMPLES}=await import('/js/rip/words.js');
      await rip.go('battle',{seats:['p01','p09'].map((person,i)=>({person,ripper:{...SAMPLES[i],bond:20}})),me:0,seed:${seed},skill:0,gentle:1,lesson:true,onEnd(){}});
      const s=rip.screen.now, from=${+(E.START || 1)}; if(from>1){ const g=s.session.battle.bag; g.round=from; g.p0=1; g.p1=from-2; s.lesson.begin(from); } const fx=s.fx, N=fx.numbers, rows=[], live=new Map(), steps={};
      let n=0, why='', t=0, was=0, told=false;
      const lost=N.lost, off=N.off;
      N.off=function(q){ const r=live.get(q); if(r&&q.on) r.end=q.t>=q.life?'time':(why||'taken'), live.delete(q); return off.call(this,q); };
      N.lost=function(seat,k,key,o={}){ if(!(k>0)) return; const l=s.lesson; why='next '+(o.cause||''); lost.call(this,seat,k,key,o); why='';
        const q=this.all.find(q=>q.on&&q.count&&q.seat===seat&&q.parts.some(p=>p[0]===key)); if(!q) return void rows.push({t,seat,none:1,cause:o.cause});
        if(live.has(q)) live.get(q).n++; else { const r={t,seat,hp:o.hp,cause:o.cause,step:l.live?l.step+' '+l.beat:'free',f:0,under:0,out:0,small:0,n:1}; rows.push(r); live.set(q,r); } };
      for(const m of ['drop','clear','say']){ const f=N[m]; N[m]=function(...a){ const w=why; why=m; const x=f.apply(this,a); why=w; return x; }; }
      s.session.on(e=>{ const l=s.lesson, k=l.live?l.step+' '+l.beat:'free', q=(steps[k]||={ticks:0,far:0,hits:0,graze:0,bumps:0,mute:0}); if(e.type==='hit'||e.type==='hurt'||e.type==='lock') told=true; if(e.type==='hit') q.hits++; if(e.type==='hurt'&&e.why==='graze') q.graze++; });
      for(let i=0;i<60*${+(E.SECS || 110)}&&!s.ended&&s.session.battle.round<${+(E.ROUNDS || 2)};i++){
        t=i/60; const b=s.session.battle, l=s.lesson,[a,o]=b.rippers,h=s.cam.heading; s.hands.device='${dev}'; s.hands.extra={b:0,x:0,y:0};
        const to=(x,z,bt=0)=>{ const X=x-a.x,Z=z-a.z,d=Math.hypot(X,Z)||1; s.hands.extra={b:bt,x:(-h.z*X+h.x*Z)/d,y:(h.x*X+h.z*Z)/d}; };
        const q=[l.live,l.r,l.step,l.beat,l.done,l.now].join(); if(q!==window.ask) window.ask=q,n=0; n++;
        if(b.phase===1) s.hands.extra.b=n>70&&!a.ripped&&b.phaseT<b.beat?1:0;
        else if(b.phase===2){
          const k=l.live?l.step+' '+l.beat:'free', c=(steps[k]||={ticks:0,far:0,hits:0,graze:0,bumps:0,mute:0}); c.ticks++; c.far+=Math.hypot(a.x-o.x,a.z-o.z);
          if(b.bag.lock) s.hands.extra.b=b.bag.lock-b.bag.lockAt>10&&n%2?2:0;
          else if(l.live&&l.step==='steer'&&l.goal&&n>40) to(l.goal.x,l.goal.z);
          else if(l.live&&l.step==='sparks'&&l.hot&&n>20) ;
          else if(l.live&&l.step==='block'&&l.now&&n>25) s.hands.extra.b=4;
          else to(o.x,o.z,i%150<3?2:0);
        }
        const key=l.live?l.step+' '+l.beat:'free'; told=false; rip.step(1/60);
        const on=b.bag.touching; if(on&&!was||told){ const c=(steps[key]||={ticks:0,far:0,hits:0,graze:0,bumps:0,mute:0}); c.bumps++; if(!told) c.mute++; } was=on;
        const box=document.querySelector('.bt .les.on')?.getBoundingClientRect();
        for(const [q,r] of live){ const b=q.root.getBoundingClientRect(),st=q.root.style,k=+/scale\\(([\\d.]+)/.exec(st.transform)?.[1];
          if(st.opacity==='0') { r.hid=(r.hid||0)+1; continue; }
          if(!(k>0.5)) { r.small++; continue; }
          if(!(b.left>=-2&&b.top>=-2&&b.right<=innerWidth+2&&b.bottom<=innerHeight+2)) r.out++;
          else if(box&&b.left<box.right&&b.right>box.left&&b.top<box.bottom&&b.bottom>box.top) { r.under++; if(${E.PIC === '1'}&&r.under===9) i=1e9; }
          else { r.f++; if(${E.PIC === '2'}&&box&&r.f===12&&b.height>40&&b.top<box.bottom+60) i=1e9; } }
        if(i%60===59) await new Promise(r=>setTimeout(r,0));
      }
      const zi=(q)=>{ const out=[]; for(let e=q;e&&e!==document.body;e=e.parentElement) out.push(e.className+':'+getComputedStyle(e).zIndex); return out.join(' < '); };
      return {rows,steps,t,les:zi(document.querySelector('.les')),num:zi(fx.letters.host)};
    })()`);
    log(`seed ${seed}: ${r.t.toFixed(0)} s, ${r.rows.length} numbers`);
    log(`  layers: strip ${r.les}   numbers ${r.num}`);
    for (const [k, q] of Object.entries(r.steps)) if (q.ticks) log(`  ${k.padEnd(14)} ${(q.ticks / 60).toFixed(1).padStart(5)} s   apart ${(q.far / q.ticks).toFixed(2)} m   hits ${q.hits}   only grazed ${q.graze}   bumps ${q.bumps}, without any number ${q.mute}`);
    for (const q of r.rows) if (q.none || q.f < 18) log(`  short: ${q.t.toFixed(1)} s ${q.step} seat ${q.seat} -${q.hp?.toFixed(1)} ${q.cause} x${q.n}: seen ${q.f}, under the strip ${q.under}, off ${q.out}, tiny ${q.small}, hidden ${q.hid || 0}, ended ${q.end}`);
  }
  await shot('lesson-numbers');
  log(page.errors.length ? page.errors : 'no errors');
};
