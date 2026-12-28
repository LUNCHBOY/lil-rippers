// Somebody new, through the QR code: a second tab opens the very link the host's code shows, with no save there. They pick who they are and a
// Lil Ripper, skip the film, leave the first battle, and must be in the room. Then the link of a room that is over.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.until('window.rip?.ready');
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js'),
      { current } = await import('/js/rip/net/screen.js');
    rip.save = null;
    save().first('p02', { ...SAMPLES[0] });
    window.room = current;
    sessionStorage.clear();
    // the same server under its other name: for the browser that is another place, with a save of its own
    const real = window.fetch;
    window.fetch = async (u, o) => {
      const r = await real(u, o);
      return /net\/hello$/.test(u) ? Response.json({ ...(await r.json()), at: `http://localhost:${location.port}` }) : r;
    };
    await rip.go('online');
    document.querySelector('[data-k=world]').click();
  });
  await page.until(`document.querySelector('.scanme svg')`);
  await page.eval(`document.querySelector('.scanme').click()`);
  const link = await page.eval(`document.querySelector('.scan .card').getAttribute('aria-label').replace('QR code: ', '')`);
  log('the link in the code:', link);
  // the second tab
  const port = await page.eval('location.port');
  let ep;
  for (const s of [0, 1]) {
    const p = +(fs.existsSync(path.join(os.tmpdir(), 'risky-look', `profile${s}`, 'DevToolsActivePort')) && fs.readFileSync(path.join(os.tmpdir(), 'risky-look', `profile${s}`, 'DevToolsActivePort'), 'utf8').split('\n')[0]); // prettier-ignore
    const all = p ? await fetch(`http://127.0.0.1:${p}/json`).then((r) => r.json(), () => []) : []; // prettier-ignore
    if (all.some((t) => t.url.includes(':' + port))) ep = p;
  }
  const t = await (await fetch(`http://127.0.0.1:${ep}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' })).json(),
    ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((ok) => (ws.onopen = ok));
  let id = 0;
  const calls = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    calls.get(d.id)?.(d.result);
  };
  const send = (method, params = {}) => new Promise((ok) => (calls.set(++id, ok), ws.send(JSON.stringify({ id, method, params })))),
    guest = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, replMode: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    until = async (code, ms = 40000) => {
      for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(150)) if (await guest(code).catch(() => false)) return;
      await pic('stuck');
      throw new Error(`guest waited for ${code}: ${await guest(`rip.name + ' ' + document.querySelector('#ui').innerText`)}`);
    },
    pic = async (name) => (fs.writeFileSync(`previews/qr/${name}.jpg`, Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data, 'base64')), log('saved ' + name)), // prettier-ignore
    press = async (text) => {
      const f = `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '${text}' && !b.disabled)`;
      await until(f + ' && true');
      await guest(f + '.click()');
    };
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Page.navigate', { url: link });
  await until('window.rip?.ready && rip.name === "start"');
  log('new here: first', await guest('rip.name'), 'rippers', await guest('rip.save.data.rippers.length'));
  if (process.env.GONE !== '1') {
    await press('Pick');
    await until(`document.querySelector('.three button')`);
    await guest(`document.querySelector('.three button').click()`);
    await press('Next');
    await press('Biscuit');
    await press('Done');
    await until(`rip.name === 'opening'`);
    await wait(1500);
    for (let i = 0; i < 20 && (await guest('rip.name')) === 'opening'; i++) {
      await guest(`dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }))`);
      await wait(700);
    }
    await until(`rip.name === 'battle'`);
    log('then the first battle. Leave it');
    await wait(3000);
    // as somebody would who has had enough of it: Escape, then the button beside "Go on"
    for (let i = 0; i < 12 && (await guest('rip.name')) === 'battle'; i++) {
      if (await guest(`!document.querySelector('.halt')`)) await guest(`dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }))`);
      await wait(500);
      await guest(`[...document.querySelectorAll('.halt button')].at(-1)?.click()`);
      await wait(1000);
    }
    await until(`document.querySelector('.nworld') || rip.name === 'roam'`);
    log('host sees', await page.eval(`JSON.stringify(room().doc.people.map((p) => [p.id, p.person, p.here]))`));
    log('guest is in', await guest(`import('/js/rip/net/screen.js').then((m) => [m.current()?.code, location.search, m.current()?.id].join(' '))`));
    await wait(1500);
    await pic('join-guest');
    await page.eval(`dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }))`);
    await wait(600);
    await shot('join-host');
    await page.eval(`document.querySelector('[data-k=cduel]').click()`);
    await page.until(`document.querySelector('.nline') && document.querySelector('.scanme svg')`);
    await wait(1500);
    await shot('join-duel');
  }
  // and a room that is over
  await send('Page.navigate', { url: link.replace(/.$/, (c) => (c === 'B' ? 'C' : 'B')) });
  await wait(1500);
  await until('window.rip?.ready && rip.name !== "start"');
  await until(`document.querySelector('.gone')`);
  log('room over:', await guest(`rip.name + ': ' + document.querySelector('.gone').textContent + ' ' + location.search`));
  await pic('join-gone');
};
