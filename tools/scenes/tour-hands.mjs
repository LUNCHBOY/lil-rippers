// The map with keys, with a controller and with a finger: does the focus go where it should, does each of them start the journey
import { far } from './tour-map.mjs';
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.eval(`(async () => { const { PLACES } = await import('./js/rip/screens.js'); for (const k of ['mexico', 'orem', 'malibu', 'anatolia']) PLACES[k] = './alley/alley.js';
    window.G = { connected: true, mapping: 'standard', index: 0, id: 'test', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.at = () => document.activeElement?.dataset?.id || document.activeElement?.getAttribute?.('aria-label') || document.activeElement?.textContent || '-'; })()`);
  const map = async () => {
    await page.eval(far(3));
    await page.play('tour', { to: 'mexico' });
    await page.run(0.2);
    await wait(1300);
  };
  const where = () =>
    page.eval(
      'at() + " | " + rip.name + " | " + (rip.screen.map?.busy ? "on the way" : "waits") + " | pages " + document.querySelectorAll(".pg").length',
    );
  const key = async (code, k = code) => {
    for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, code, key: k, ...(code === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}), windowsVirtualKeyCode: { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Enter: 13, Escape: 27, KeyR: 82 }[code] }); // prettier-ignore
    await page.run(0.1);
    await wait(120);
  };
  await map();
  log('keys, start:', await where());
  for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'])
    await key(k), log(' ', k, await where());
  await key('KeyR', 'r');
  await wait(300);
  log('  R', await where());
  for (const k of ['ArrowDown', 'ArrowDown', 'Enter']) await key(k), log(' ', k, await where());
  await shot('hands-passport');
  await key('Escape');
  await wait(300);
  log('  Escape', await where());
  await key('Enter');
  log('  Enter', await where());

  await page.eval('navigator.getGamepads = () => [G, null, null, null], 0');
  await map();
  const pad = async (i) => {
    await page.eval(`G.buttons[${i}].pressed = true, G.buttons[${i}].value = 1, 0`);
    await page.run(0.08);
    await wait(120);
    await page.eval(`G.buttons[${i}].pressed = false, G.buttons[${i}].value = 0, 0`);
    await page.run(0.08);
    await wait(120);
  };
  log('controller, start:', await where());
  for (const [i, n] of [[14, 'left'], [12, 'up'], [15, 'right'], [3, 'Y'], [13, 'down'], [1, 'B'], [0, 'A']]) await pad(i), await wait(200), log(' ', n, await where()); // prettier-ignore
  await page.eval('navigator.getGamepads = () => [null, null, null, null], 0');

  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await map();
  const tap = async (sel) => {
    const [x, y] = await page.eval(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); // prettier-ignore
    await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.run(0.1);
    await wait(500);
  };
  await tap('.tstrip button[data-id="orem"]');
  log('finger, on Orem:', await page.eval(`document.querySelector('.tsay').innerText`), '|', await where());
  await shot('hands-phone');
  await tap('.tsay button');
  log('finger, on the button:', await where());
};
