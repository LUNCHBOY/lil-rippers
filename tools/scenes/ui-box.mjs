// The box and the bench.  ONLY=none,one,box,full,bench,paint,name,polish,rub
const only = (process.env.ONLY || 'none,box,full,one,bench,paint,name,polish,rub').split(',');
export const seed = (n) => `(async()=>{
  const {open}=await import('./js/rip/progress/save.js'); const {IDS,PATTERNS,STICKERS}=await import('./js/rip/words.js');
  const m=new Map(); rip.save=open({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
  const S=rip.save,d=S.data; S.first('p08',{core:'cat',name:'Lady Trouble'});
  const names=['Lady Trouble','Wwwwwwwwwwwwwwww','Clamps','Contessa','Gremlin','Bo','Señor Rebote','Old Reliable','Socks','Mine','Flapjack','Sir Knocks','Pickle','Nugget'],
    cols=['#f2552c','#3f4bd1','#e8447a','#8fe3cf','#ffd56b','#1f8a5f','#b9a5e8','#4a2747'];
  d.coins=99999; for(const s of ['crown','weight','tip','cord']) for(const id of IDS[s]) d.owned[s][id]=2;
  for(let i=1;i<${n};i++){ d.coins=99999; Object.keys(d.owned.core); const c=IDS.core[i%8]; d.achievements={}; const {ACHIEVEMENTS}=await import('./js/rip/progress/achievements.js'); for(const a of ACHIEVEMENTS) d.achievements[a.id]=1; S.buy('core',c); }
  d.rippers.forEach((r,i)=>{ r.name=names[i]; if(i){r.crown=IDS.crown[(i*3)%8]; r.weight=IDS.weight[i%6]; r.tip=IDS.tip[i%7]; r.paint={a:cols[i%8],b:cols[(i*3+2)%8],c:cols[(i+4)%8],pattern:PATTERNS[i%8],sticker:STICKERS[i%9]};} r.bond=[34,150,12,75,3][i%5]; r.wins=i*7%23; r.losses=i*5%11; d.diary[r.id].polish=1; });
  if(${n}<3) d.achievements=Object.fromEntries(Object.entries(d.achievements).slice(0,5)); d.coins=1240; d.stats.streak=2; return d.rippers.length })()`;
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const see = async (name, s = 1) => {
    await page.run(s);
    await wait(350);
    await shot(name);
  };
  await page.play('title');
  if (only.includes('none')) {
    await page.eval(
      `(async()=>{const {open}=await import('./js/rip/progress/save.js'); const m=new Map(); rip.save=open({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)})})()`,
    );
    await page.play('box');
    await see('box-none');
    await page.play('bench');
    console.log('bench without a ripper goes to:', await page.eval('rip.name'));
  }
  if (only.includes('one')) {
    await page.eval(seed(1));
    await page.play('box');
    await see('box-one');
    await page.eval(`document.querySelectorAll('.well')[1].focus()`);
    await see('box-room', 0.6);
  }
  await page.eval(seed(14));
  if (only.includes('box')) {
    await page.play('box');
    await see('box');
    await page.eval(`document.querySelectorAll('.well')[1].focus()`);
    await see('box-long', 0.7);
  }
  if (only.includes('full')) {
    await page.eval(`dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))`);
    await see('box-tray-2', 0.7);
  }
  if (only.includes('bench')) {
    await page.play('bench');
    await see('bench', 0.8);
    await page.eval(`document.querySelectorAll('.part')[3].focus()`);
    await page.run(0.12);
    await shot('bench-pop');
    await see('bench-try', 0.8);
    await page.play('bench', { slot: 'cord' });
    await see('bench-cord', 0.8);
  }
  if (only.includes('paint')) {
    await page.play('bench', { tab: 'paint' });
    await see('bench-paint', 0.8);
  }
  if (only.includes('name')) {
    await page.play('bench', { tab: 'name' });
    await see('bench-name', 3.6);
  }
  if (only.includes('polish')) {
    await page.play('bench');
    await page.run(0.5);
    await page.eval(`document.querySelector('.rubit').click()`);
    for (let i = 0; i < 7; i++) {
      await page.eval(`dispatchEvent(new KeyboardEvent('keydown',{code:'${i % 2 ? 'ArrowLeft' : 'ArrowRight'}'}))`);
      await page.run(0.12);
    }
    await shot('bench-polish');
    for (let i = 0; i < 9; i++) {
      await page.eval(`dispatchEvent(new KeyboardEvent('keydown',{code:'${i % 2 ? 'ArrowLeft' : 'ArrowRight'}'}))`);
      await page.run(0.1);
    }
    await see('bench-polished', 0.5);
  }
  if (only.includes('rub')) {
    await page.eval(seed(14));
    // with a real mouse: the button, then over the toy and back
    await page.play('bench');
    await page.run(0.5);
    const mouse = (type, x, y, o = {}) => page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1, ...o }); // prettier-ignore
    const click = async (x, y) => (await mouse('mouseMoved', x, y), await mouse('mousePressed', x, y), await mouse('mouseReleased', x, y)); // prettier-ignore
    const [x, y, w, h] = await page.eval(
      `(()=>{const b=document.querySelector('.rubit').getBoundingClientRect(); return [b.x+b.width/2,b.y+b.height/2,innerWidth,innerHeight]})()`,
    );
    const bond = () => page.eval('rip.save.active().bond');
    const was = await bond();
    await click(x, y);
    await page.run(0.2);
    let moves = 0;
    while (moves < 90 && (await page.eval(`!!document.querySelector('.rubpad')`))) {
      await mouse('mouseMoved', w * (0.32 + 0.09 * Math.sin(moves * 0.9)), h * 0.6);
      await page.run(0.03);
      if (++moves === 14) await shot('bench-rub');
    }
    console.log(`rubbed with the mouse: ${moves} moves, bond ${was} -> ${await bond()}, focus on`, await page.eval(`document.activeElement.tagName + ' ' + document.activeElement.textContent.slice(0, 20)`)); // prettier-ignore
  }
};
