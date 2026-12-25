// Thumbs, with real fingers through the browser itself: hold and drag the cord, let go, then the stick held while other fingers dash, slide to the
// guard, touch a special. Says what the battle was told in the same picture, whether anything lies over anything, and what a cancelled finger does.
//   node tools/look.mjs tools/scenes/stage-touch.mjs --out previews/stage --size 844x390 --url none      LOOKS=1: only the pictures
const E = process.env;
export default async ({ page: out, log, shot, size }) => {
  // the game lies in a frame, and the frame on its side when the glass is upright
  const up = size[1] > size[0],
    [W, H] = up ? [size[1], size[0]] : size,
    glass = (x, y) => (up ? { x: H - y, y: x } : { x, y }),
    G = `document.querySelector('#game').contentWindow`,
    page = { send: out.send, eval: (code) => out.eval(`(${G}.eval(${JSON.stringify(code)}))`) },
    tag = `touch-${size[0]}x${size[1]}`,
    say = (what, yes, more = '') => log(`${yes ? 'ok  ' : 'BAD '} ${what} ${more}`);
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: size[0],
    height: size[1],
    deviceScaleFactor: 1,
    mobile: true,
  });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await out.goto('/?frame');
  await out.until(G + '.rip?.ready', 60000);
  await page.eval(`(async()=>{ rip.hold=true; await rip.go('title'); rip.step(1/60); })()`);
  await page.eval(`rip.save.first('p01',{core:'cat',name:'Pickle'}),0`);
  await page.eval(`(async()=>{
    const {SAMPLES}=await import('/js/rip/words.js'); window.B=()=>rip.screen.now.session.battle; window.H=()=>rip.screen.now.hands;
    window.run=(f,m=900)=>{ for(let n=0;n<m&&!f(B());n++) rip.step(1/60); }; window.till=async(f,m)=>{ run(f,m); await new Promise(r=>setTimeout(r,250)); };
    window.one=()=>{ rip.step(1/60); const i=rip.screen.now.inputs[0]; return {b:i.b,l:Math.round(Math.hypot(i.x,i.z)),x:i.x,z:i.z,shown:[...document.querySelectorAll('.thumbs .down')].map(e=>e.className)}; };
    await rip.go('battle',{seats:['p01','p09'].map((person,i)=>({person,ripper:{...SAMPLES[i],bond:i?60:80}})),me:0,seed:11,skill:.9,onEnd(){}}); })()`);
  const down = new Map(),
    send = (type) => page.send('Input.dispatchTouchEvent', { type, touchPoints: [...down].map(([id, [x, y]]) => ({ id, ...glass(x, y) })) }), // prettier-ignore
    put = (id, x, y) => (down.set(id, [x, y]), send('touchStart')),
    move = (id, x, y) => (down.set(id, [x, y]), send('touchMove')),
    lift = (id) => { const [x, y] = down.get(id); down.delete(id); return page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, ...glass(x, y) }] }); }, // the end names the one that goes
    cancel = () => (down.clear(), send('touchCancel')),
    one = () => page.eval('one()'),
    mid = (sel) => page.eval(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return [(r.left+r.right)/2,(r.top+r.bottom)/2]})()`); // prettier-ignore
  await page.eval(`till(b=>b.phase===0&&b.phaseT>20)`);
  say('touch from the first picture on', (await page.eval('H().device')) === 'touch');
  await page.eval(`till(b=>b.phase===1&&b.phaseT>12)`);
  await shot(tag + '-1-hold');
  await put(1, W * 0.3, H * 0.6);
  say('a finger anywhere holds the cord', (await one()).b === 1);
  await move(1, W * 0.3 + 40, H * 0.6 - 12);
  const aim = await one();
  say('dragging aims', aim.b === 1 && aim.l > 40, JSON.stringify(aim));
  await page.eval(`till(b=>b.rippers[0].pull>.5,60)`);
  await shot(tag + '-2-drag');
  await cancel();
  say('taken away by the browser: still held', (await one()).b === 1);
  await put(2, W * 0.6, H * 0.6);
  await page.eval(`run(b=>b.phaseT>=b.beat-1||b.rippers[0].ripped)`);
  await lift(2);
  await page.eval('run(()=>false,2)');
  log('the rip', await page.eval(`JSON.stringify([B().rippers[0].ripped, H().fingers.size])`));
  await page.eval(`till(b=>b.phase===2&&b.phaseT>4)`);
  await shot(tag + '-3-fight');
  const box =
    await page.eval(`(()=>{ const q=[...document.querySelectorAll('.thumbs [class^=t-],.thumbs u,.bt .stop,.bt .sd')].map(e=>{const r=e.getBoundingClientRect();return {c:e.className||e.tagName,l:r.left,t:r.top,r:r.right,b:r.bottom,round:getComputedStyle(e).borderRadius==='50%'||e.className==='stop'}});
    const bad=[]; for(const a of q){ if(a.l<0||a.t<0||a.r>innerWidth||a.b>innerHeight) bad.push(a.c+' outside'); if(!a.c.startsWith('sd')&&Math.min(a.r-a.l,a.b-a.t)<48) bad.push(a.c+' small');
      for(const b of q) if(a!==b){ let over=a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b; if(over&&a.round&&b.round) over=Math.hypot(a.l+a.r-b.l-b.r,a.t+a.b-b.t-b.b)<(a.r-a.l+b.r-b.l); if(over) bad.push(a.c+' over '+b.c); } }
    // the edge of the bowl
    const V=rip.bowl.position.clone(), under=[]; for(let i=0;i<72;i++){ const n=i/72*6.2832; const p=rip.bowl.localToWorld(V.set(Math.sin(n)*1.15,0.1,Math.cos(n)*1.15)).project(rip.cam); const x=(p.x+1)/2*innerWidth,y=(1-p.y)/2*innerHeight;
      if(x<0||x>innerWidth||y<0||y>innerHeight) under.push('edge'); for(const a of q) if(!a.c.startsWith('sd')&&(a.round?Math.hypot(x-(a.l+a.r)/2,y-(a.t+a.b)/2)<(a.r-a.l)/2:x>a.l&&x<a.r&&y>a.t&&y<a.b)) under.push(a.c); }
    return JSON.stringify([bad,under.reduce((o,k)=>(o[k]=(o[k]||0)+1,o),{})]); })()`);
  log('over each other, outside, too small; on the edge of the bowl (of 72 points)', box);
  if (E.LOOKS) return;
  // the stick
  await put(3, 90, H - 90);
  await move(3, 113, H - 90);
  const half = await one();
  await move(3, 135, H - 90);
  const full = await one();
  say('half a lean, then all of it', Math.abs(half.l - full.l / 2) < 8 && full.l > 95, `${half.l} ${full.l}`);
  // dash, slide to the guard, all the while leaning
  const D = await mid('.t-main'),
    GU = await mid('.t-guard');
  await put(4, ...D);
  let r = await one();
  say('dash in the same picture, stick held', r.b === 2 && r.l > 95, JSON.stringify(r));
  await page.eval('till(()=>false,3)');
  await shot(tag + '-4-dash');
  await move(4, ...GU);
  r = await one();
  say('slid to the guard', r.b === 4 && r.l > 95, JSON.stringify(r));
  await page.eval('till(()=>false,6)');
  await shot(tag + '-5-slide');
  await lift(4);
  r = await one();
  say('let go, stick held', r.b === 0 && r.l > 95);
  await page.eval('till(()=>false,14)');
  await shot(tag + '-5-wait');
  await page.eval('run(()=>false,60)');
  await put(5, ...GU);
  r = await one();
  say('guard with one tap', r.b === 4 && r.l > 95);
  await lift(5);
  await page.eval(`(()=>{const a=B().rippers[0]; a.heat=1;a.stun=0})(),run(b=>!b.freeze,60),till(()=>false,1)`);
  await shot(tag + '-6-ready');
  const M = await mid('.t-special');
  await put(6, ...M);
  r = await one();
  say('special, stick held', !!(r.b & 8) && r.l > 95, JSON.stringify(r));
  await cancel();
  r = await one();
  say('all taken away: nothing stays pressed', r.b === 0 && r.l === 0, JSON.stringify(r));
  say('no zoom, no scrolling', await page.eval('visualViewport.scale===1&&scrollX===0&&scrollY===0'));
  // pause, and a swipe back
  await page.eval(`document.querySelector('.bt .stop').click(),0`);
  say('pause', await page.eval(`!!document.querySelector('.halt')`));
  await page.eval(`document.querySelector('.halt button').click(),run(()=>false,2)`);
  await page.eval(`(async()=>{ history.back(); await new Promise(r=>setTimeout(r,300)); })()`);
  say('back: still here, paused', await page.eval(`rip.screen.now.session&&!!document.querySelector('.halt')`));
};
