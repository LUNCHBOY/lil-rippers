export default async ({page,log,shot})=>{
  await page.play();
  await page.eval(()=>{
    if(!rip.save.data.rippers.length)rip.save.first('p04',{core:'cat',name:'Biscuit'});
  });
  const list = 'alley,home,cuando,met,leshan,malibu,anatolia,mexico,seattle,orem,timp,marseille';
  for(const at of (process.env.ONLY || list).split(',')) {
    await page.eval(async at=>{await rip.go('roam',{at});},at);
    await page.run(.45);
    const report = await page.eval(async at=>{
      const {at:entries} = await import('/js/rip/secrets/index.js');
      const kit = rip.place.secrets, secrets = entries(at);
      const removed = new Set(['home.sock','alley.yoyo','cuando.photo','cuando.penalties','timp.camp','met.tune','leshan.tea','seattle.stones','malibu.wave','marseille.boules','anatolia.fly','orem.dig','mexico.hop']);
      for (const item of [...kit.touch,...kit.list,...secrets]) {
        if(removed.has(item.id)||item.kind==='game'||item.name==='game')throw Error('Obsolete activity in '+at+' '+item.id);
      }
      const count = at==='home'?3:at==='met'?6:5;
      if(secrets.length!==count)throw Error('Check journal '+at+' '+secrets.length);
      for(const course of secrets.filter(item=>item.kind==='course')){
        if(!kit.list.some(item=>item.id===course.id))throw Error('Missing race '+course.id);
      }
      if(at==='met') {
        const bars=kit.touch.filter(t=>t.id?.startsWith('xylophone'));
        if(bars.length!==6)throw Error('Missing instrument');
        bars[0].act();
        if(rip.screen.parts.hold)throw Error('Instrument took over');
      }
      if(at==='cuando'&&!kit.rides.size)throw Error('Missing boats');
      return { count, offers:kit.touch.length, rides:kit.rides.size };
    },at);
    log(at,report);
    if(at==='home'||at==='alley'||at==='met') await shot(at);
  }
  if(page.errors.length)throw Error(page.errors.join('\n'));
};
