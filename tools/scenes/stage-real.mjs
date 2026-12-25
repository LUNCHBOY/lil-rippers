// A person at the keyboard: real keys, eight directions, eyes a quarter of a second late, the real camera. How far is the push from where the key points on the
// picture, and who wins?     node tools/look.mjs tools/scenes/stage-real.mjs --out previews/next/real --url none      FOE=p04 HAND=0 N=2 LATE=15 WAY=hold|let|dash
const E = process.env;
export default async ({ page, log }) => {
  await page.goto('/');
  await page.until('window.rip?.ready', 60000);
  await page.eval(`(async()=>{ rip.hold=true; await rip.go('title'); rip.step(1/60); rip.save.first('p01',{core:'cat',name:'Pickle'}); rip.save.data.stats.hand=${+(E.HAND || 0)};
    const R=await import('/js/rip/cup/rivals.js'); window.now=()=>rip.screen.now; window.B=()=>now().session.battle; window.foe=${E.CUP ? `R.rival('${E.FOE || 'p04'}','alley')` : `R.casual('${E.FOE || 'p04'}')`};
    window.play=async(seed)=>{ await rip.go('battle',{seats:[{person:'p01'},{...foe,person:'${E.FOE || 'p04'}'}],me:0,seed,lesson:false,onEnd(){}});
      window.keys=new Set(); window.past=[]; window.S={off:[],turn:0,hits:{},hp:[0,0],steer:0,scrape:0,n:0,drag:0}; };
    const press=(c,on)=>{ if(on===keys.has(c)) return; on?keys.add(c):keys.delete(c); window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,key:c,bubbles:true})); };
    window.tick=()=>{ const b=B(),s=now(),[r,o]=b.rippers,h=s.cam.heading;
      past.push([o.x,o.z]); const [ox,oz]=past[Math.max(0,past.length-1-${+(E.LATE || 15)})];
      if(b.phase===1) press('Space',!r.ripped&&b.phaseT<b.beat+(b.round%3)*6-4);
      else if(b.phase===2){ const dx=ox-r.x,dz=oz-r.z, right=-h.z*dx+h.x*dz, up=h.x*dx+h.z*dz, a=Math.round(Math.atan2(up,right)/(Math.PI/4))*Math.PI/4, x=Math.round(Math.cos(a)*1.2), y=Math.round(Math.sin(a)*1.2);
        if(r.scrape>.2) S.drag=S.n+15+26; const rest='${E.WAY || 'let'}'!=='hold'&&S.n<S.drag&&S.n>S.drag-26, go=!rest;
        if(S.n%8===0||rest){ press('KeyD',go&&x>0); press('KeyA',go&&x<0); press('KeyW',go&&y>0); press('KeyS',go&&y<0); }
        if('${E.WAY || ''}'==='dash') press('Space',S.n%50<4); else press('Space',false);
        const i=s.inputs[0], kx=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0), ky=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0);
        if((kx||ky)&&(i.x||i.z)&&S.n%8===4){ const wx=-h.z*kx+h.x*ky, wz=h.x*kx+h.z*ky; S.off.push(Math.abs(Math.atan2(wx*i.z-wz*i.x,wx*i.x+wz*i.z))*57.3); }
        S.scrape+=r.scrape>.2?1:0; S.n++; } else for(const k of [...keys]) press(k,false);
      rip.step(1/60); for(const e of b.events) if(e.type==='hit'){ const k=(e.to===0?'took ':'gave ')+(e.why||'-')+' '+(e.at||'-'); S.hits[k]=(S.hits[k]||0)+1; S.hp[0]+=e.to===0?e.hurtHp:e.backHp; S.hp[1]+=e.to===0?e.backHp:e.hurtHp; } };
    window.run=(n)=>{ for(let i=0;i<n&&B().winner<0;i++) tick(); return B().winner; }; })()`);
  for (let k = 0; k < +(E.N || 2); k++) {
    await page.eval(`play(${100 + k * 17})`);
    for (let i = 0; i < 60 && (await page.eval('run(240)')) < 0; i++);
    log(await page.eval(`(()=>{ const o=S.off.sort((a,b)=>a-b); return JSON.stringify({ won:B().winner===0, points:[...B().points], foe:[foe.skill, now().session.bots?.[1]?.skill, now().session.bots?.[1]?.gentle], 'key off by (deg) half/9 of 10/worst':[o[o.length>>1],o[Math.floor(o.length*.9)],o.at(-1)].map(Math.round), over30:Math.round(100*o.filter(q=>q>30).length/o.length)+'%', scraping:Math.round(100*S.scrape/S.n)+'%', 'health lost/dealt':S.hp.map(Math.round), hits:S.hits }); })()`));
  }
};
