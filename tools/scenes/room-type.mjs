// Can you really type a name? Real clicks and real keys, at the first start and at the bench. Every line says ok or NOT
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play();
  const type = async (text) => {
    for (const c of text) {
      const code = c === ' ' ? 'Space' : 'Key' + c.toUpperCase(), windowsVirtualKeyCode = c.toUpperCase().charCodeAt(0); // prettier-ignore
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: c, code, text: c, unmodifiedText: c, windowsVirtualKeyCode });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: c, code, windowsVirtualKeyCode });
      await page.run(0.05);
    }
  };
  const at = (what) => page.eval(`(() => { const e = ${what}, r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`); // prettier-ignore
  const click = async (what) => {
    const p = await at(what);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, ...p, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }); // prettier-ignore
    await page.run(0.3);
  };
  const b = (t) => `[...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('${t}') && b.offsetParent)`;
  const field = `document.querySelector('input[type=text]')`;
  const state = () => page.eval(`(() => { const i = ${field}; const r = i?.getBoundingClientRect(); return JSON.stringify({ value: i?.value, focus: document.activeElement?.tagName + '.' + document.activeElement?.className, over: r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.outerHTML.slice(0, 80) }); })()`); // prettier-ignore
  const until = async (what) => { for (let i = 0; i < 400 && !(await page.eval(`!!(${what})`)); i++) await page.run(0.1), await wait(60); }; // prettier-ignore
  await until(b('Play offline'));
  await page.run(1.5);
  await click(b('Play offline'));
  await until(b('Pick'));
  await click(b('Pick'));
  await until(b('Cat'));
  await click(b('Cat'));
  await until(b('Next'));
  await click(b('Next'));
  await until(field);
  await page.run(1);
  await page.eval(`(() => { window.KD = []; const i = ${field}; for (const t of ['keydown', 'keypress', 'beforeinput', 'input']) { addEventListener(t, (e) => KD.push(t + ' cap ' + e.target.tagName + ' ' + e.defaultPrevented), true); addEventListener(t, (e) => KD.push(t + ' end ' + e.defaultPrevented)); } const d = Event.prototype.preventDefault; Event.prototype.preventDefault = function () { KD.push('stopped by ' + new Error().stack.split('\\n').slice(2, 4).join(' < ').replace(/http:\\/\\/[^/]*/g, '')); return d.call(this); }; const c = getComputedStyle(i); KD.push('select ' + c.userSelect + ', ' + c.webkitUserModify + ', readonly ' + i.readOnly + ', disabled ' + i.disabled + ', inert ' + !!i.closest('[inert]')); })()`);
  log('before', await state());
  await type('wasd');
  log('typed without a click', await state());
  log(await page.eval('KD.slice(0, 14).join("\\n")'));
  if (process.env.SHORT) return;
  await click(field);
  log('clicked', await state());
  await type('biscuit q e');
  const s = await state();
  log(/biscuit q e/.test(s) ? 'ok ' : 'NOT', s);
  await shot('type-name');
};
