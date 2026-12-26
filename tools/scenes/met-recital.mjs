// Read the same note names and prompts shown on screen. Walk up to the
// instrument, lose three hearts, retry and repeat the four patterns by key.
export default async ({ page, shot, log }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'met' });
  });
  await page.run(1);
  await page.eval(() => {
    rip.screen.body.put(5.6, 4.6, -28.99, 0);
    rip.screen.view.yaw = 0;
    rip.screen.view.snap();
    const labels = ['cat', 'goose', 'top', 'owl', 'fish', 'horse'],
      note = () => document.querySelector('.round small span:last-child')?.textContent || '',
      step = (n) => { for (let i = 0; i < n; i++) rip.step(1 / 60); },
      tap = (code) => {
        const fire = (type) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
        fire('keydown'), step(5), fire('keyup'), step(4);
      };
    window.recital = {
      tap, step,
      listen() {
        const seen = [];
        for (let i = 0; i < 140; i++) {
          const s = note();
          if (s.startsWith('Your turn')) return seen;
          if (s.startsWith('Watch · ')) seen[Number(s.split(' · ')[1][0]) - 1] = labels.indexOf(s.split(' · ')[2]);
          step(3);
        }
        throw Error('No turn after watching ' + note() + ' ' + document.querySelector('.hint')?.innerText);
      },
      play(notes) {
        for (const target of notes) {
          const at = labels.indexOf(note().split(' · ')[2]);
          if (target < 0 || at < 0) throw Error('Unclear note ' + note());
          for (let i = 0; i < Math.abs(target - at); i++) tap(target < at ? 'KeyA' : 'KeyD');
          if (labels.indexOf(note().split(' · ')[2]) !== target) throw Error('Missed bar ' + note());
          tap('KeyE');
        }
      },
    };
  });
  await page.run(0.45);
  log('offer', await page.eval(() => document.querySelector('.hint')?.innerText));
  await shot('offer');
  await page.eval(() => recital.tap('KeyE'));
  await page.run(1.5);
  await shot('watch');
  for (let i = 0; i < 3; i++) await page.eval(() => recital.play([(recital.listen()[0] + 1) % 6]));
  await page.run(0.4);
  await shot('lost');
  if (!await page.eval(() => !!document.querySelector('.round.lost'))) throw Error('Should have lost three hearts');
  await page.eval(() => recital.tap('KeyE'));
  for (let i = 0; i < 4; i++) {
    const notes = await page.eval(() => recital.listen());
    if (notes.length !== i + 3) throw Error('Pattern length ' + notes.length);
    if (i === 3) await shot('repeat');
    await page.eval((notes) => recital.play(notes), notes);
    log('played notes', notes.length);
  }
  await page.run(0.12);
  await shot('won');
  if (!await page.eval(() => !!document.querySelector('.round.won'))) throw Error('No win');
  await page.run(1);
  if (await page.eval(() => !!rip.screen.parts.hold || !!document.querySelector('.round:not(.won):not(.lost)'))) throw Error('Game did not let go');
  await page.until("!document.querySelector('.round')", 5000);
};
