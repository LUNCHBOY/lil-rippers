// The cup by keyboard only: what has the focus after each key, and leaving halfway and going on
export default async ({ page, shot }) => {
  await page.play();
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      S = save(rip);
    if (!S.active()) S.first('p02', { core: 'cat', name: 'Pickle' });
    window.wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
    window.who = () => {
      const a = document.activeElement;
      return (a?.textContent || a?.className || a?.tagName || '').trim().slice(0, 30);
    };
    window.tap = (code) => {
      const t = document.activeElement || document.body;
      const go = t.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true }));
      if (go && code === 'Enter' && t.matches?.('button')) t.click();
      t.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
    };
  });
  const at = async (t) =>
    console.log(
      t.padEnd(18),
      await page.eval(
        () => `${document.querySelector('.cupb')?.className} | focus: ${who()} | kept: ${!!rip.save.data.settings.cup}`,
      ),
    );
  const key = async (k, s = 0.5) => {
    await page.eval((k) => tap(k), k);
    await page.run(s);
    await page.eval('wait(.35)');
    await at(k);
  };
  await page.eval(() => rip.go('cup'));
  await page.run(0.6);
  await at('cup');
  await key('ArrowRight');
  await key('ArrowDown');
  await shot('keys-back');
  await key('ArrowUp'); await key('Enter', 1); await key('ArrowRight'); await key('Escape', 1);
  // halfway through: the first match is won, one other result is known, the page was closed
  await page.eval(() => { rip.save.data.settings.cup.log = [['r0m0', 0, 3, 1], ['r0m1', 1, 2, 3]]; rip.go('cup'); });
  await page.run(0.6); await at('cup again'); await shot('keys-go-on');
  await key('Enter', 0.5);
  for (let i = 0; i < 12; i++) { await page.run(0.5); await page.eval('wait(.4)'); }
  await at('board again'); await shot('keys-semi');
  await key('Enter', 0.6);
  // a controller: A goes on
  await page.eval(() => { const pad = { connected: true, index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 0, value: +(i === 0) })) }; const own = rip.pads; rip.pads = () => [pad]; window.padOff = () => (rip.pads = own); });
  await page.run(0.8); await page.eval('padOff()'); await page.eval('wait(1)'); await page.run(1);
  await at('battle by pad');
};
