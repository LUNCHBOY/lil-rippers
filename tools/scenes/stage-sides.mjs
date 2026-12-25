// The other ways to see a battle: losing it, from the other side, only watching, stopped, once more
export default async ({ page, shot, log }) => {
  await page.play('title');
  await page.eval(`rip.save.first('p07', { core: 'gull', name: 'Biscuit' })`);
  const seats = [{ person: 'p07' }, { person: 'p06' }],
    till = (test, max = 14000) => page.eval(`(async()=>{ for(let n=0;n<${max};n++){ const S=rip.screen.now,b=S.session.battle; rip.step(1/60); if(${test}) return true; if(n%25===24) await new Promise(r=>setTimeout(r)); } return false; })()`); // prettier-ignore
  // you do nothing at all: the cord slips, and you lose
  await page.play('battle', { seats, me: 0, seed: 5, skill: 1 });
  await till('b.phase===2&&b.phaseT>30');
  await page.key('Escape');
  await page.run(0.1);
  await shot('s-1paused');
  await page.key('Escape');
  log('lost', await till('b.phase===4'));
  await page.run(4.5);
  await shot('s-2lost');
  await page.eval('document.querySelector(".bt-card button").click()');
  await page.run(0.7);
  log(
    'again',
    JSON.stringify(
      await page.eval(
        '({p:rip.screen.now?.session.battle.phase, card:!!document.querySelector(".bt-card"), kids:rip.bowl.children.length})',
      ),
    ),
  );
  await shot('s-3again');
  await page.play('battle', { seats: [{ person: 'p10' }, { person: 'p02' }], me: 1, seed: 9, skill: 0.7 });
  await till('b.phase===1&&b.phaseT>30');
  await shot('s-4seat1');
  await till('b.phase===2&&b.phaseT>90');
  await shot('s-5seat1');
  await page.play('battle', { seats: [{ person: 'p05' }, { person: 'p11' }], me: -1, seed: 21 });
  await till('b.phase===1&&b.phaseT>30');
  await shot('s-6watch');
  await till('b.phase===2&&b.phaseT>120');
  await shot('s-7watch');
  log(await till('b.phase===4'), JSON.stringify(await page.eval('rip.err||0')));
  await page.run(3);
  await shot('s-8watch');
};
