// Keys whose release gets lost, with real presses through the browser: a click in the middle of a run must not keep you walking, and whoever
// still holds the key goes on. Real seconds count here
export default async ({ page, log, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'alley' });
  });
  const key = (on, repeat = false, code = 'KeyW', vk = 87) =>
      page.send('Input.dispatchKeyEvent', { type: on ? 'keyDown' : 'keyUp', code, key: code.slice(-1).toLowerCase(), windowsVirtualKeyCode: vk, autoRepeat: repeat }), // prettier-ignore
    click = async (x = 700, y = 200) => {
      for (const type of ['mousePressed', 'mouseReleased'])
        await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    put = () => page.eval(() => rip.screen.body.put(0.1, 0, 16, Math.PI)),
    /** ms of real time, the game beside it */
    live = async (ms, each) => {
      for (const t = Date.now(); Date.now() - t < ms; ) {
        await each?.();
        await page.run(0.034);
        await wait(12);
      }
    },
    speed = () => page.eval(() => +Math.hypot(rip.screen.me.vx, rip.screen.me.vz).toFixed(1)),
    say = async (t, ok) => {
      if (!ok(3)) await page.run(0.4); // time to stop
      const v = await speed(),
        o = await page.eval(
          () => `${[...document.querySelectorAll('.pg')].length ? 'menu ' : ''}locked ${!!document.pointerLockElement}`,
        );
      log(ok(v) ? 'ok ' : 'NOT', t, v, 'm/s', o);
    };
  await page.run(1);
  await put();
  await key(true);
  await live(400);
  await say('W pressed: running', (v) => v > 2);
  await live(600, () => key(true, true));
  await say('held, it repeats: running', (v) => v > 2);
  await click();
  await live(900);
  await say('a click, and nothing more is heard of the key: standing', (v) => v < 0.3);
  await put();
  await key(true, true);
  await live(300, () => key(true, true));
  await say('it was held after all: running', (v) => v > 2);
  await live(400, () => key(true, true));
  await live(1100);
  await say('it stops repeating without a click: standing', (v) => v < 0.3);
  await key(false);
  await put();
  await key(true);
  await live(1500);
  await say('a keyboard that never repeats, no click: running', (v) => v > 2);
  await key(false);
  await live(500);
  await say('let go: standing', (v) => v < 0.3);
  // the browser takes the mouse in the middle of a run, and swallows the release. Said by hand: a browser without a window never does it
  const lock = (on) =>
    page.eval((on) => {
      Object.defineProperty(document, 'pointerLockElement', {
        configurable: true,
        get: () => (on ? rip.R.r.domElement : null),
      });
      document.dispatchEvent(new Event('pointerlockchange'));
    }, on);
  await put();
  await key(true);
  await live(500, () => key(true, true));
  await lock(true);
  await say('the mouse is taken, the key is silent: standing', (v) => v < 0.3);
  await put();
  await live(500, () => key(true, true));
  await say('the key was held all along: running', (v) => v > 2);
  await key(false);
  await say('let go: standing', (v) => v < 0.3);
};
