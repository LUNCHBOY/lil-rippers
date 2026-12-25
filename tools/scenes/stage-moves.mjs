// The two moves: Special with its two chunks of heat, and the person's own move. Every state in one sheet, and full pictures of the ones that count.
//   node tools/look.mjs tools/scenes/stage-moves.mjs --out previews/stage --size 844x390 --url none     DEV=keys|pad with --size 1280x720    TEXT=1.3
import fs from 'node:fs';
import path from 'node:path';
const E = process.env;
export default async ({ page: out, log, shot, size: [W, H] }) => {
  const touch = !E.DEV,
    G = touch ? `document.querySelector('#game').contentWindow` : 'window',
    page = { send: out.send, eval: (code) => out.eval(`(${G}.eval(${JSON.stringify(code)}))`) },
    tag = `moves-${E.DEV || 'touch'}${E.TEXT || ''}-${W}x${H}`,
    sheet = [];
  if (touch) {
    await page.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }
  await out.goto('/');
  await out.until(G + '.rip?.ready', 60000);
  await page.eval(`(async()=>{ rip.hold=true; await rip.go('title'); rip.step(1/60); rip.save.first('p01',{core:'cat',name:'Pickle'});
    rip.save.data.settings.text=${+(E.TEXT || 1)}; (await import('/js/rip/ui/shell.js')).dress();
    const {SAMPLES}=await import('/js/rip/words.js'), {CAST,SIGS}=await import('/js/cast/index.js'); window.B=()=>rip.screen.now.session.battle;
    window.names=Object.values(SIGS).sort((a,b)=>b.length-a.length); window.wide=CAST.find(p=>SIGS[p.sig]===names[0]).id;
    window.run=(f,m=900)=>{ for(let n=0;n<m&&!f(B());n++) rip.step(1/60); };
    window.go=async(bond)=>{ await rip.go('battle',{seats:[wide,'p01'].map((person,i)=>({person,ripper:{...SAMPLES[i],bond:i?80:bond}})),me:0,seed:11,skill:.1,onEnd(){}}); rip.screen.now.hands.device='${E.DEV || 'touch'}'; run(b=>b.phase===2&&b.phaseT>4); run(b=>!b.freeze,90); };
    window.at=async(heat,o={})=>{ const [a,b]=B().rippers; a.heat=heat; b.heat=o.other??heat; a.shouted=+!!o.spent; a.stun=a.mv=0; a.whole=b.whole=1; for(const r of [a,b]) r.dashCd=r.guardCd=0; rip.step(1/60); await new Promise(r=>setTimeout(r,420)); }; })()`);
  const box = async (sel) => page.eval(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return {x:r.left-14,y:r.top-14,width:r.width+28,height:r.height+28,scale:1}})()`); // prettier-ignore
  const add = async (label) => {
    for (const sel of touch ? ['.thumbs .up', '.sd.r'] : ['.bt .keys', '.sd.r']) {
      const clip = await box(sel);
      const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 90, clip });
      sheet.push({ label: label + (sel === '.sd.r' ? ', the other' : ''), data: r.data, w: clip.width, other: sel === '.sd.r' }); // prettier-ignore
    }
  };
  log('longest name', await page.eval('names[0]+" "+wide'));
  for (const [bond, heats] of [
    [80, [0, 0.25, 0.5, 0.75, 1]],
    [20, [0, 0.25, 0.5, 1]],
    [0, [1]],
  ]) {
    await page.eval(`go(${bond})`);
    for (const h of heats) {
      await page.eval(`at(${h})`);
      await add(`bond ${bond >= 70 ? 3 : bond >= 10 ? 1 : 0}, heat ${h}`);
      if (bond === 80 && h !== 0.25 && h !== 0.75) await shot(`${tag}-${h}`);
    }
    if (bond >= 10)
      log(`bond ${bond}: pressed at a half, at full, own move`, await page.eval(`(async()=>{ const o=[], S=rip.screen.now.session, off=S.on(e=>{ if(e.seat===0&&/^(special|sig|shout)$/.test(e.type)) o.push(e.type) });
        for(const [h,v] of [[.6,'special'],[1,'special'],[0,'shout']]){ run(b=>!b.freeze&&!b.rippers[0].mv&&b.phase===2,400); await at(h); rip.screen.now.hands.tap.add(v); run(()=>false,14); o.push('heat '+B().rippers[0].heat.toFixed(2)); await new Promise(r=>setTimeout(r,60)); } off?.(); return o.join(', ') })()`)); // prettier-ignore
    if (bond === 80) {
      await page.eval(`at(.5,{spent:1})`);
      await add('own move used');
      await shot(tag + '-used');
      log('told and shown are the same', await page.eval(`(async()=>{const {SIGS}=await import('/js/cast/index.js'); return SIGS[B().kits[0].shout]===document.querySelector('${touch ? '.t-shout b' : '.k-shout b'}').textContent})()`)); // prettier-ignore
    }
    log(bond, await page.eval(`JSON.stringify([...document.querySelectorAll('${touch ? '.thumbs [class^=t-],.thumbs .heat2' : '.keys ul:not([hidden]) li, .keys .heat2'}')].map(e=>{const r=e.getBoundingClientRect(),b=e.querySelector('b'); return [e.className.split(' ')[0],Math.round(r.width),Math.round(r.height), b&&b.scrollWidth>e.clientWidth?'CUT':''].join(' ')}))`)); // prettier-ignore
  }
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  for (const other of [false, true]) {
    const html = sheet.filter((q) => q.other === other).map((q) => `<figure style="margin:0;font:700 15px sans-serif;color:#fff;width:${Math.round(q.w * 1.5)}px">${q.label}<img style="width:100%;display:block" src="data:image/jpeg;base64,${q.data}"></figure>`).join(''); // prettier-ignore
    await out.eval(`(document.body.innerHTML=${JSON.stringify(`<div style="position:fixed;inset:0;z-index:99;background:#444;display:flex;flex-wrap:wrap;gap:12px;padding:12px;align-content:flex-start">${html}</div>`)},document.documentElement.className='',new Promise(r=>setTimeout(r,300)))`); // prettier-ignore
    await shot(tag + (other ? '-sheet-other' : '-sheet'));
  }
};
