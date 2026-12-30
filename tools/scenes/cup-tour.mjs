// Every state of the cup, one picture each. ONLY=pick,board ... to take only some
export default async ({ page, shot }) => {
  const only = (process.env.ONLY || '').split(',').filter(Boolean),
    want = (n) => !only.length || only.includes(n);
  await page.play();
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      S = save(rip);
    if (!S.active()) S.first('p02', { core: 'cat', name: 'Pickle' });
    window.wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  });
  const go = async (n, o) => {
    await page.eval((n, o) => rip.go(n, o), n, o || {});
    await page.run(1.2);
    await page.eval('wait(1.1)');
  };
  if (want('pick')) {
    await go('cup');
    await shot('pick');
  }
  if (want('open')) {
    await page.eval(() => {
      rip.save.data.cups = { alley: { wins: 2, best: 3, played: 4 } };
      rip.save.data.settings.cup = { id: 'harbour', seed: 5, ripper: rip.save.active().id, person: 'p02', log: [] };
    });
    await go('cup');
    await shot('pick-open');
    await page.eval(() => {
      delete rip.save.data.settings.cup;
    });
  }
  await page.eval(async () => {
    const m = await import('/js/rip/cup/bracket.js'),
      r = rip.save.active();
    window.cupOf = (id, person, rounds, lose) => {
      let c = m.makeCup({ id, seed: 11, humans: [{ id: 'me', person, ripper: r, cord: 'string' }] });
      for (let i = 0; i < rounds; i++) {
        c = m.settle(c);
        const q = m.nextFor(c, 'me');
        if (q)
          c = m.report(c, q.id, (q.a === m.seatOf(c, 'me')) !== (lose === i) ? 0 : 1, lose === i ? [1, 3] : [3, 1]);
      }
      return m.shown(m.settle(c), 'me');
    };
    window.showBoard = async (c) => {
      const { board } = await import('/js/rip/cup/board.js'),
        { el } = await import('/js/ui/el.js');
      const f = el(
        'div.cbtns',
        {},
        el('button.hot.big', {}, 'Battle'),
        el('button.txt', {}, 'Parts'),
        el('button.txt', {}, 'Leave'),
      );
      window.BB = board(rip, c, { me: 'me', onMatch() {}, foot: f });
      rip.ui.replaceChildren(BB.root);
    };
  });
  const board = async (name, ...a) => {
    await page.eval(
      async (...a) => {
        await showBoard(cupOf(...a));
      },
      ...a,
    );
    await page.run(1.2);
    await page.eval('wait(.9)');
    await shot(name);
  };
  if (want('board')) {
    await board('board-start', 'alley', 'p02', 0);
    await board('board-home', 'alley', 'p02', 2);
  }
  if (want('mid')) await board('board-semi', 'harbour', 'p07', 1);
  if (want('final')) await board('board-final', 'summit', 'p01', 2);
  if (want('lost')) await board('board-lost', 'alley', 'p02', 3, 1);
  if (want('versus'))
    // VS=p04-p12,p10-p08: who meets
    for (const [i, [a, b]] of (process.env.VS || 'p02-p14,p09-p07').split(',').map((q, i) => [i + 1, q.split('-')])) {
      await page.eval(
        async (a, b) => {
          const { versus } = await import('/js/rip/cup/versus.js'),
            { rival } = await import('/js/rip/cup/rivals.js');
          window.VV = versus(rip, {
            seats: [
              { ...rival(a, 'alley'), cpu: false, human: 'me' },
              { ...rival(b, 'alley'), cpu: true },
            ],
            title: 'First Cup · Semi-final',
            records: ['4 won', 'First time'],
            n: 0,
            arena: 'hill',
            secs: 60,
          });
          rip.ui.replaceChildren(VV.root);
        },
        a,
        b,
      );
      await page.run(0.6);
      await page.eval('wait(1.4)');
      await shot('versus-' + i);
    }
  if (want('win')) {
    await page.eval(async () => {
      const { win } = await import('/js/rip/cup/win.js'),
        { el } = await import('/js/ui/el.js'),
        { coin } = await import('/js/ui/shapes.js');
      const f = el(
        'div.cbtns',
        {},
        el('div.got', {}, el('span.pay.slab', { html: coin() }, '+170'), el('span.new.slab', {}, 'Big Cup open')),
        el('button.hot.big', {}, 'Done'),
      );
      window.WW = win(rip, cupOf('alley', 'p02', 3), { me: 'me', foot: f });
      rip.ui.replaceChildren(el('div', {}, WW.root)); // in the shell, as in the game: then the room is not drawn over it
    });
    await page.run(3);
    await page.eval('wait(2.5)');
    await page.run(1);
    await shot('win');
  }
};
