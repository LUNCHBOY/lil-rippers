// The lesson of the first battle, the arrow that is the stick, the mark of a dash, and a lost round with its reason.
//   node tools/look.mjs tools/scenes/stage-lesson.mjs --out previews/stage --size 844x390 --url none      DEV=keys|pad with --size 1280x720    TEXT=1.3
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
    await page.eval(
      `go({lesson:true}).then(()=>{ window.heard=[]; now().session.on((e)=>/hit|guard|whiff|raise|dash$/.test(e.type)&&heard.push(e.tick+e.type+e.seat)); })`,
    );
    const t = () => page.eval(`[now().lesson?.step,now().lesson?.said,B().phase,B().tick].join(' ')`);
    await page.eval(`rest(),now().hands.device='${dev}',run(()=>false,180)`);
    if (!(await page.eval('B().phase===1&&!B().rippers[0].ripped'))) throw Error('Practice launched without a pull');
    await pic('0-start');
    await page.eval('run(b=>b.phaseT>=b.beat-b.kits[0].cord.wide,400,cord)');
    await pic('0-release');
    await page.eval('run(b=>b.rippers[0].ripped,200,cord),rest(),run(()=>false,20)');
    await pic('0-grade');
    log('begins', await page.eval(`run((b,s)=>s.lesson.step==='push',900,cord)`), await t());
    await page.eval(`rest(),now().hands.device='${dev}',run(()=>false,20)`);
    await pic('1-push');
    log('says', await lies('.les'));
    log('they come after', await page.eval(`run((b,s)=>s.lesson.now,900)`), await t());
    await page.eval(`run(()=>false,8)`);
    await pic('1-push-now');
    log('pushed after', await page.eval(`run((b,s)=>{ if(s.lesson.said) return true; window.shone=s.best; },900,()=>at(1))`), await t(), 'the arrow shone', await page.eval('shone.toFixed(1)')); // prettier-ignore
    await page.eval(`rest(),run((b)=>!b.freeze,60),run(()=>false,8)`);
    await pic('2-good');
    log('hold', await page.eval(`rest(),run((b,s)=>s.lesson.step==='hold',200)`), await t());
    await page.eval(`run(()=>false,12,()=>at(1))`);
    await pic('3-hold');
    log('says', await lies('.les'));
    log('it scrapes after', await page.eval(`run((b,s)=>s.lesson.now,900,()=>at(1))`), await t());
    await page.eval(`run(()=>false,6,()=>at(1))`);
    await pic('3-scrapes');
    log('says', await lies('.les'));
    log('let go after', await page.eval(`rest(),run((b,s)=>s.lesson.said>0,300)`), await t());
    await page.eval(`run(()=>false,10)`);
    await pic('3-short');
    log('says', await lies('.les'));
    log('guard', await page.eval(`rest(),run((b,s)=>s.lesson.step==='guard'&&!s.lesson.said,300)`), await t());
    log('they come after', await page.eval(`run((b,s)=>s.lesson.now,900)`), await t());
    await page.eval(`run(()=>false,8)`);
    await pic('4-guard');
    log('says', await lies('.les'));
    log('and it lasts for pictures', await page.eval(`run((b,s)=>!s.lesson.now,300)`), await page.eval(`'health '+B().rippers[0].whole.toFixed(2)`)); // prettier-ignore
    log('they come again after', await page.eval(`run((b,s)=>s.lesson.now,900)`), await t());
    log('blocked after', await page.eval(`run((b,s)=>s.lesson?.said>0,300,(b,s)=>{ s.hands.extra.b=s.lesson.now?4:0 })`), await t(), await page.eval(`heard.slice(-8).join(' ')`)); // prettier-ignore
    await page.eval(`rest(),run((b)=>!b.freeze,60),run(()=>false,6)`);
    await pic('4-blocked');
    log('dash', await page.eval(`rest(),run((b,s)=>s.lesson.step==='dash',300)`), await t());
    await page.eval(`run(()=>false,8)`);
    await pic('5-dash');
    log('says', await lies('.les'));
    log('dashed after', await page.eval(`run((b,s)=>s.lesson?.said>0,300,(b)=>at(1,b.tick%20<3?2:0))`), await t());
    await page.eval(`rest(),run((b)=>!b.freeze,60),run(()=>false,6)`);
    await pic('5-done');
    log('the real one after', await page.eval(`run((b,s)=>!s.lesson,400)`), await page.eval(`JSON.stringify([rip.save.data.settings.learned.lesson,B().points,B().phase,B().arena])`)); // prettier-ignore
    await page.eval(`rest(),run((b)=>b.phase===1&&b.phaseT>10)`);
    await pic('6-real');
    // again from the pause, skipped, and back to the same battle
    await page.eval(`B().bag.p1=1,run((b)=>b.phase===2&&b.phaseT>40,900,cord),now().hands.esc=true,rip.step(1/60),[...document.querySelectorAll('.halt button')].map(b=>b.textContent).join()`).then((q) => log('pause', q)); // prettier-ignore
    await pic('7-pause');
    log('again', await page.eval(`(window.old=now().session,document.querySelectorAll('.halt button')[1].click(),rip.step(1/60),run((b,s)=>s.lesson.step,900,cord),now().lesson.step)`)); // prettier-ignore
    log('skipped', await page.eval(`(document.querySelector('.bt .skip').click(),rip.step(1/60),JSON.stringify([!!now().lesson,now().session===old,B().points,B().phase]))`)); // prettier-ignore
    log('and it goes on', await page.eval(`run((b)=>b.phase===2&&b.phaseT>30,900,cord)`));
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
