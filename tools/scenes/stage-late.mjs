// Online the other one's release reaches us late: ten ticks of its flight come at once. How far does it move from one picture to the next?
export default async ({ page, log }) => {
  await page.play('title');
  await page.eval(`rip.save.first('p01', { core: 'cat', name: 'Pickle' })`);
  for (const online of [false, true]) {
    await page.play('battle', { seats: [{ person: 'p01' }, { person: 'p09' }], me: 0, seed: 4 });
    log(
      online ? 'with the slow hand-over' : 'without',
      await page.eval(`(async()=>{ const S=rip.screen.now, m=S.rippers[1].root.position, steps=[]; S.session.online=${online}; let gone=0, was=null;
      for(let n=0;n<900&&steps.length<26;n++){ const r=S.session.battle.rippers[1]; const p=m.clone(); rip.step(1/60);
        if(r.ripped&&!gone){ gone=1; } if(gone===1){ gone=2; for(let k=0;k<10;k++) S.session.battle.step([{b:0,x:0,z:0},{b:0,x:0,z:0}]); }
        if(gone) steps.push(+(m.distanceTo(p)*100).toFixed(1)); if(n%25===24) await new Promise(r=>setTimeout(r)); }
      return JSON.stringify({max:Math.max(...steps),steps,err:rip.err}); })()`),
    );
  }
};
