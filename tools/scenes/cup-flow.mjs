// A whole cup through the real screens: pick, board, versus, battle, board ... The battles are played fast by a computer player in your seat.
// SKILL=0.2 to lose one
export default async ({ page, shot }) => {
  const skill = +(process.env.SKILL || 1);
  await page.play();
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      S = save(rip);
    if (!S.active()) S.first('p02', { core: 'cat', name: 'Pickle' });
    window.wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
    const go = rip.go.bind(rip);
    window.LOG = [];
    rip.go = (n, o) => {
      LOG.push(n);
      window.LAST = o;
      return go(n, o);
    };
  });
  const run = async (s) => {
    await page.run(s);
    await page.eval('wait(.25)');
  };
  const click = (t) =>
    page.eval((t) => {
      const b = [...document.querySelectorAll('button')].find(
        (q) => q.textContent.trim() === t || (t[0] === '.' && q.matches(t)),
      );
      b?.click();
      return !!b;
    }, t);
  await page.eval(() => rip.go('cup', { at: 'home', spot: 'yard' }));
  await run(0.6);
  console.log('focus on pick:', await page.eval(() => document.activeElement?.className));
  await click('.ccup');
  for (let r = 0; r < 3; r++) {
    await page.eval(
      `(async()=>{ for(let i=0;i<400;i++){ rip.step(1/60); await wait(.03); if([...document.querySelectorAll('button')].some(q=>q.textContent==='Battle'||q.textContent==='Again'))break; } })()`,
    );
    await run(0.3);
    await shot('flow-board-' + r);
    if (r === 1) {
      // to the bench between two matches: another tip, and back to the same board
      console.log('parts:', await click('Parts'));
      await run(1.2);
      await shot('flow-bench');
      await page.eval(() => {
        rip.save.active().tip = 'flat';
      });
      await page.key('Escape');
      await run(1);
      await shot('flow-back');
      console.log('back on:', await page.eval(() => rip.at + ' ' + LOG.join(' ')));
    }
    if (!(await click('Battle'))) break;
    await run(0.5);
    await page.key('Enter');
    await page.eval('wait(.8)');
    await run(1);
    if (r === 0) await shot('flow-battle');
    console.log(
      await page.eval(async (skill) => {
        const { Bot } = await import('/js/rip/cup/bot.js'),
          s = LAST.session,
          me = LAST.me;
        const b = new Bot({ seat: me, seed: 5, skill, style: 'mirror' });
        s.me = [];
        s.bots[me] = b;
        let n = 0;
        const how = [];
        s.on((e) => e.type === 'finish' && how.push(e.how + e.seat));
        const from = s.battle.phase + ':' + s.battle.phaseT + ' of ' + s.battle.beat;
        while (s.battle.winner < 0 && n++ < 40000) {
          s.advance(1 / 60, []);
          if (n % 600 === 0) await wait(0.001);
        }
        return (
          LAST.title +
          ' in ' +
          s.battle.arena +
          ' ' +
          LAST.arena +
          ' at ' +
          LAST.at +
          ' ' +
          LAST.spot +
          ' me ' +
          me +
          ' winner ' +
          s.battle.winner +
          ' ' +
          s.battle.points +
          ' ' +
          how +
          ' taken over at ' +
          from +
          ' v ' +
          LAST.seats[1 - me].ripper.name +
          ' ' +
          LAST.seats[1 - me].skill +
          ' ' +
          LAST.seats[1 - me].style +
          ' me ' +
          JSON.stringify(LAST.seats[me].ripper) +
          ' after ' +
          Math.round(n / 60) +
          's'
        );
      }, skill),
    );
    for (let k = 0; k < 14; k++) {
      await run(0.7);
      if (await page.eval(() => rip.at === 'cup' || LOG.at(-1) === 'cup')) break;
      if (k > 2)
        await page.eval(() => {
          const b =
            document.querySelector('.rcard button, .card button, [role=dialog] button') ||
            [...document.querySelectorAll('button')].pop();
          b?.click();
        });
      if (k === 3 && r === 0) await shot('flow-card');
    }
  }
  await page.eval('wait(2.5)');
  await run(2);
  await page.eval('wait(1.5)');
  await run(1);
  await shot('flow-end');
  console.log(
    await page.eval(() =>
      JSON.stringify([LOG, rip.save.data.coins, rip.save.data.cups, rip.save.data.settings.cup || null]),
    ),
  );
};
