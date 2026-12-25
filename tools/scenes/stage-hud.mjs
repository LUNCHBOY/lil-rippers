// What the battle tells you, in full pictures: the keys, the health, somebody dazed, the card. TEXT=1.3: the largest letters. DEV=pad
//   node tools/look.mjs tools/scenes/stage-hud.mjs --out previews/stage
const E = process.env,
  tag = (E.NAME || 'hud') + (E.TEXT ? '-' + E.TEXT : '');
export default async ({ page, log, shot }) => {
  await page.play('title');
  await page.eval(`rip.save.first('p01',{core:'cat',name:'Pickle'}),0`);
  await page.eval(`(async t=>{ if(t){ rip.save.data.settings.text=+t; (await import('/js/rip/ui/shell.js')).dress(); }
    const {SAMPLES}=await import('/js/rip/words.js'); window.run=(f,m=900)=>{ for(let n=0;n<m&&!f(rip.screen.now.session.battle);n++) rip.step(1/60); }; window.till=async(f,m)=>{ run(f,m); await new Promise(r=>setTimeout(r,250)); };
    await rip.go('battle',{seats:['p01','p09'].map((person,i)=>({person,ripper:{...SAMPLES[i],bond:i?60:20}})),me:0,seed:11,skill:.9,onEnd(){}});
    rip.screen.now.hands.device=${JSON.stringify(E.DEV || 'keys')}; })(${JSON.stringify(E.TEXT || '')})`);
  const at = () => page.eval(`JSON.stringify([getComputedStyle(document.querySelector('.bt')).getPropertyValue('--ctl'),document.querySelector('.bt .keys').offsetWidth])`); // prettier-ignore
  await page.eval(`till(b=>b.phase===1&&b.phaseT>30)`);
  await shot(tag + '-1-before');
  log('keys end at, wide', await at());
  await page.eval(`till(b=>b.phase===2&&b.phaseT>25)`);
  log('keys end at, wide', await at());
  await shot(tag + '-2-fight');
  // a dash that waits, a guard that is up
  await page.eval(`rip.screen.now.hands.tap.add('main'),rip.keys.add('KeyD'),run(()=>false,16),rip.keys.delete('KeyD'),rip.screen.now.hands.tap.add('guard'),till(()=>false,2)`); // prettier-ignore
  await shot(tag + '-3-wait');
  await page.eval(`(()=>{const [a,b]=rip.screen.now.session.battle.rippers; if(a.alive) a.stun=30,a.whole=Math.min(a.whole,.27),a.heat=1})(),till(()=>false,10)`); // prettier-ignore
  await shot(tag + '-4-dazed');
  await page.eval(`(async()=>{ await till(b=>b.phase===4,9000); run(()=>false,60); rip.screen.now.done&&(rip.screen.now.done.skip=true); await till(()=>false,240); })()`); // prettier-ignore
  await shot(tag + '-5-card');
};
