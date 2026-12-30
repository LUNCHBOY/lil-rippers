// The lesson of the first battle, the arrow that is the stick, the mark of a dash, and a lost round with its reason.
//   node tools/look.mjs tools/scenes/stage-lesson.mjs --out previews/stage --size 844x390 --url none      DEV=keys|pad with --size 1280x720    TEXT=1.3
//   PIC=3,4 only these pictures   START=2 from that round   ROUNDS=2 until that one   PAUSE=1 How to play and Skip as well
//   WHAT=lesson,arrow,why,bots      OFF=1: with `ripTeach` (lesson.js) as the game has it
const E = process.env;
export default async ({ page, log, shot, size: [W, H] }) => {
  const dev = E.DEV || 'touch',
    what = (E.WHAT || 'lesson,arrow,why').split(','),
    tag = `lesson-${dev}${E.TEXT || ''}-${W}x${H}`;
  if (dev === 'touch') {
    await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  await page.goto('/');
  await page.until('window.rip?.ready', 60000);
  await page.eval(`(async()=>{ rip.hold=true; await rip.go('title'); rip.step(1/60); rip.save.first('p01',{core:'cat',name:'Pickle'});
    await import('/js/rip/stage/lesson.js'); Object.assign((await import('/js/tuning.js')).T.ripTeach,${E.OFF ? '{}' : '{lesson:1,reasons:1}'});
    rip.save.data.settings.text=${+(E.TEXT || 1)}; (await import('/js/rip/ui/shell.js')).dress();
    const {SAMPLES}=await import('/js/rip/words.js'); window.now=()=>rip.screen.now; window.B=()=>now().session.battle;
    // hands: at the other one, or away from them (k), and a button
    window.at=(k=1,b=0)=>{ const s=now(),[r,o]=B().rippers,h=s.cam.heading,x=o.x-r.x,z=o.z-r.z,d=Math.hypot(x,z)||1; Object.assign(s.hands.extra,{ b, x:k*(-h.z*x+h.x*z)/d, y:k*(h.x*x+h.z*z)/d }); s.hands.device='${dev}'; };
    window.rest=()=>{ now().hands.extra={b:0,x:0,y:0}; };
    window.run=(f,m=900,each)=>{ let n=0; for(;n<m&&!f(B(),now());n++){ each?.(B(),now()); rip.step(1/60); } return n; };
    window.cord=(b)=>{ const h=now().hands; h.device='${dev}'; h.extra.b=b.phase===1&&!b.rippers[0].ripped&&b.phaseT<b.beat?1:0; };
    window.go=(o)=>rip.go('battle',{seats:['p01','p09'].map((person,i)=>({person,ripper:{...SAMPLES[i],bond:20}})),me:0,seed:11,skill:.9,onEnd(){},...o}); })()`);
  const pic = (n) => page.eval('new Promise(r=>setTimeout(r,320))').then(() => shot(`${tag}-${n}`)),
    lies = (sel) => page.eval(`(()=>{ const e=document.querySelector('${sel}'),r=e.getBoundingClientRect(),w=now().cam.where; return JSON.stringify({ text:e.innerText, box:[r.left,r.top,r.right,r.bottom].map(Math.round),
      outside:r.left<0||r.right>innerWidth||r.bottom>innerHeight,
      over:[...document.querySelectorAll('.thumbs.on [class^=t-],.thumbs.on u,.bt .sd,.bt .keys')].filter(q=>{const p=q.getBoundingClientRect(); return getComputedStyle(q).visibility!=='hidden'&&p.width&&p.left<r.right&&r.left<p.right&&p.top<r.bottom&&r.top<p.bottom}).map(q=>q.className||q.tagName),
      rippers:w.map(q=>q.x*innerWidth>r.left-10&&q.x*innerWidth<r.right+10&&(q.y+q.h/2)*innerHeight>r.top&&(q.y-q.h/2)*innerHeight<r.bottom) }) })()`); // prettier-ignore
  if (what.includes('lesson')) {
    // hands that do what the strip says, a little late, and the first block too early: a picture of everything it says
    await page.eval(`(async()=>{ await go({lesson:true,skill:0,gentle:1,rules:undefined,...${E.OPT || '{}'}}); window.same=now().session; const from=${+(E.START || 1)}; if(from>1){ const g=B().bag; g.round=from; g.p0=1; g.p1=from-2; now().lesson.begin(from); } let ask='',n=0,lean=0,early=0;
      window.hand=()=>{ const s=now(),b=B(),l=s.lesson,[r,o]=b.rippers,h=s.cam.heading; s.hands.device='${dev}'; s.hands.extra={b:0,x:0,y:0};
        const to=(x,z,b=0)=>{ const X=x-r.x,Z=z-r.z,d=Math.hypot(X,Z)||1; s.hands.extra={ b, x:(-h.z*X+h.x*Z)/d, y:(h.x*X+h.z*Z)/d }; };
        const q=[l.live,l.r,l.step,l.beat,l.done,l.now].join(); if(q!==ask) (ask=q),(n=0); n++;
        if(b.phase===1) s.hands.extra.b=n>70&&!r.ripped&&b.phaseT<b.beat?1:0;
        else if(b.phase===2){
          if(!l.live) { if(n%50<25) to(o.x,o.z,n%70<3?2:0); }
          else if(b.bag.lock) s.hands.extra.b=(l.tries?b.bag.lock-b.bag.lockAt>14:b.bag.lock>24)&&n%2?2:0;
          else if(l.beat==='do'){
            if(l.step==='steer'&&l.goal&&n>40) to(l.goal.x,l.goal.z);
            if(l.step==='hit'&&(l.now&&n>30||lean>0)) (lean=lean>0?lean-1:20),to(o.x,o.z);
            if(l.step==='sparks'&&(!l.hot||n<30)&&n>30) to(o.x,o.z); if(l.step==='sparks'&&l.hot&&n<30) to(o.x,o.z);
            if(l.step==='block'){ if(l.tell===10&&!early) (early=1),(s.hands.extra.b=4); if(l.now&&n>30) s.hands.extra.b=4; }
            if((l.step==='dash'||l.step==='lock')&&l.now&&n>40) to(o.x,o.z,n%8<3?2:0);
            if(l.step==='own'&&n>90) s.hands.extra.b=16;
          } } };
      window.word=()=>{ const e=document.querySelector('.bt .les.on'); return e?[...e.children].map(q=>q.textContent.trim()).filter(Boolean).join(' | '):''; };
    })()`);
    let was = '',
      k = 0,
      time = 0;
    const only = E.PIC?.split(',').map(Number);
    for (;;) {
      const q = JSON.parse(await page.eval(`(()=>{ const was=${JSON.stringify(was)}; let n=0; for(;n<600&&word()===was&&!now().ended&&!(B().round>=${+(E.ROUNDS || 9)});n++){ hand(); rip.step(1/60); }
        const w=word(); for(let i=0;i<9&&!now().ended;i++){ hand(); rip.step(1/60); n++; } return JSON.stringify({w,n,end:now().ended,round:B().round,phase:B().phase,points:B().points,same:now().session===same,whole:B().rippers.map(r=>+r.whole.toFixed(2))}); })()`)); // prettier-ignore
      time += q.n / 60;
      log(time.toFixed(1), 'round', q.round, q.points.join(':'), q.whole.join(' '), '-', q.w);
      if (!q.same) throw Error('another battle');
      was = q.w;
      if (q.w && (!only || only.includes(k))) {
        await pic(String(k).padStart(2, '0'));
        const at = JSON.parse(await lies('.les'));
        if (at.outside || at.over.length || at.rippers.some(Boolean)) log('   !', JSON.stringify(at));
      }
      k++;
      if (q.end || q.round >= +(E.ROUNDS || 9) || k > 90) break;
    }
    log('learned', await page.eval(`JSON.stringify(rip.save.data.settings.learned)`));
    if (E.PAUSE) {
      // all of it again from the pause, skipped, and it is still the same battle
      await page.eval(`(async()=>{ await go({lesson:false,skill:0}); window.same=now().session; B().bag.p1=1; run((b)=>b.phase===2&&b.phaseT>40,900,cord); now().hands.esc=true; rip.step(1/60); })()`);
      log('pause', await page.eval(`[...document.querySelectorAll('.halt button')].map(b=>b.textContent).join()`));
      await page.eval(`[...document.querySelectorAll('.halt button')].find(b=>b.textContent==='How to play').click(),rip.step(1/60),run(()=>false,120)`);
      await pic('p-again');
      log('again', await page.eval(`JSON.stringify([word(),now().session===same,B().points,B().phase])`));
      await page.eval(`run((b,s)=>s.lesson.step==='steer',900,cord),run(()=>false,20)`);
      log('goes on', await page.eval(`word()`));
      log('skipped', await page.eval(`(document.querySelector('.bt .skip').click(),run(()=>false,20),JSON.stringify([word(),now().lesson.live,now().session===same,B().points,B().phase,document.querySelector('.bt').className]))`)); // prettier-ignore
      await pic('p-skipped');
    }
  }
  if (what.includes('bots')) {
    // for fun they are as good as suits you: { skill, gentle } of the other one
    for (const [hand, skill] of [[0, 0.3], [30, 0.3], [90, 0.3], [0, 0.8]]) // prettier-ignore
      log('hand', hand, 'theirs', skill, await page.eval(`(async()=>{ rip.save.data.stats.hand=${hand}; await go({lesson:false,skill:${skill}}); const b=now().session.bots[1]; const n=run((b,s)=>s.ended,60*150,(b)=>{ cord(b); if(b.phase===2) at(1); }); return JSON.stringify({skill:+b.skill.toFixed(2),gentle:+b.gentle.toFixed(2),ticks:n,points:B().points,hand:rip.save.data.stats.hand}) })()`)); // prettier-ignore
  }
  if (what.includes('arrow')) {
    await page.eval(`go({lesson:false,skill:.1})`);
    await page.eval(
      `run((b)=>b.phase===2&&b.phaseT>4,900,cord),rest(),run((b)=>!b.freeze&&!b.rippers[0].dashCd&&!b.rippers[0].stun&&Math.hypot(b.rippers[0].x-b.rippers[1].x,b.rippers[0].z-b.rippers[1].z)>.75,300)`,
    );
    await page.eval(`at(1),run(()=>false,5,()=>at(1))`);
    await pic('a-at-them');
    await page.eval(
      `(()=>{ const [r,o]=B().rippers; o.x=0.1;o.z=0.1;r.x=0.2;r.z=-.5; for(const q of [r,o]) q.vx=q.vz=0; const h=now().cam.heading; Object.assign(now().hands.extra,{x:0,y:1}); rip.step(1/60); })()`,
    );
    await pic('d-up');
    await page.eval(`at(-1),rip.step(1/60)`); // the very next picture
    await pic('b-away');
    await page.eval(`at(.45),run(()=>false,5,()=>at(.45))`);
    await pic('c-half');
  }
  if (what.includes('why')) {
    await page.eval(`go({lesson:false,skill:1})`);
    for (const n of [1, 2]) {
      await page.eval(`run((b)=>b.phase===2,900,cord),rest(),run((b)=>b.phase===3,2400)`);
      for (const [k, t] of [
        ['a', 45],
        ['b', 50],
      ]) {
        // prettier-ignore
        await page.eval(`run(()=>false,${t})`);
        await pic(`why${n}${k}`);
      }
      log('round', n, await page.eval(`JSON.stringify(now().tally.why.round)`), await lies('.bt .why'));
      await page.eval(`run((b)=>b.phase===0,300)`);
      log('still there', await page.eval(`document.querySelector('.bt .why').className`), 'gone with the rip', await page.eval(`(run((b)=>b.phase===1&&b.phaseT>1,300),document.querySelector('.bt .why').className)`)); // prettier-ignore
    }
    await page.eval(`run((b,s)=>s.card?.root.isConnected,9000,(b)=>{cord(b); if(b.phase===2) now().hands.extra.b=0;})`);
    await page.eval(`run(()=>false,200)`);
    await pic('card');
    log('card', await page.eval(`document.querySelector('.bt-card').innerText.replace(/\\n+/g,' | ')`), 'cut', await page.eval(`(()=>{const c=document.querySelector('.bt-card');return c.scrollHeight-c.clientHeight})()`)); // prettier-ignore
  }
};
