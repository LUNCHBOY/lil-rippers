// The game is updated while somebody has it open: what they read when they want to play online, and that loading again helps. On a copy of the
// game in the temp folder, with its own server. Also how long the version print takes, on a computer four times slower too.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
export default async ({ page, shot, wait, log }) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rip-stale-')),
    game = path.join(root, 'game');
  fs.cpSync('game', game, { recursive: true, filter: (f) => !/[\\/]game[\\/]local$/.test(f) });
  const port = await new Promise((r) => {
      const s = net.createServer().listen(0, '127.0.0.1', () => {
        const p = s.address().port;
        s.close(() => r(p));
      });
    }),
    server = spawn(process.execPath, ['serve.mjs'], { env: { ...process.env, PORT: port, ROOT: game }, stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true }), // prettier-ignore
    stop = () => server.kill();
  process.on('exit', stop);
  await new Promise((r) => server.stdout.once('data', r));
  const door = async () => {
    await page.until('window.rip?.ready', 90000);
    await page.eval(async () => {
      const { save } = await import('/js/rip/ui/deps.js'),
        { SAMPLES } = await import('/js/rip/words.js');
      if (!save().data.rippers.length) save().first('p02', { ...SAMPLES[0] });
      window.net = await import('/js/rip/net/print.js');
      await rip.go('online');
    });
    await page.until(`document.querySelector('[data-k=open]')`);
  };
  try {
    await page.send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
    await wait(500);
    await door();
    for (const [i, rate] of [1, 4].entries()) {
      await page.send('Emulation.setCPUThrottlingRate', { rate });
      log(`${rate} times slower:`, await page.eval(`(async () => { const m = await import('/js/rip/net/print.js?${i}'), t = performance.now(), p = m.print(); return p + ' ' + Math.round(performance.now() - t) + ' ms' })()`)); // prettier-ignore
    }
    await page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    // the update: one rule is another one now
    fs.appendFileSync(path.join(game, 'js/rip/sim/moves.js'), '\n// new\n');
    await page.eval(`document.querySelector('[data-k=open]').click()`);
    await page.until(`document.querySelector('.nwhy')`);
    await wait(700);
    log('an old page reads:', await page.eval(`document.querySelector('.nwhy').textContent + ' [' + document.activeElement.textContent + ']'`)); // prettier-ignore
    await shot('stale');
    await page.eval(`window.old = true, document.querySelector('[data-k=again]').click()`);
    await wait(1000);
    await page.until('!window.old && window.rip?.ready', 90000);
    await door();
    await page.eval(`document.querySelector('[data-k=open]').click()`);
    await page.until(`document.querySelector('.ncode')`);
    log('loaded again: in a room, with', await page.eval('net.print()'));
  } finally {
    stop();
    await wait(300);
    fs.rmSync(root, { recursive: true, force: true });
  }
};
