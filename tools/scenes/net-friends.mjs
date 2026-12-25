// Friends in another house, in real browsers and on this computer alone: the server with --friends behind a pretend tunnel (tests/net-tunnel.mjs).
// One opens a room and copies the link. The other opens it with nothing: no name, no Lil Ripper. They make one, land in the room, and battle to
// the end with every straight connection forbidden, so all of it goes through the relay.
//   PART=load   what the first and the second visit weigh instead
import { spawn } from 'node:child_process';
import net from 'node:net';
import { tunnel } from '../../tests/net-tunnel.mjs';
export default async ({ page, shot, wait, log }) => {
  const port = await new Promise((r) => {
      const s = net.createServer().listen(0, '127.0.0.1', () => {
        const p = s.address().port;
        s.close(() => r(p));
      });
    }),
    server = spawn(process.execPath, ['serve.mjs', '--friends'], { env: { ...process.env, PORT: port }, stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true }), // prettier-ignore
    stop = () => server.kill();
  process.on('exit', stop);
  await new Promise((r) => server.stdout.once('data', r));
  const T = await tunnel(port, { ping: 60, loss: 1, slow: 1 }),
    at = `http://127.0.0.1:${T.port}`,
    go = (u) => page.send('Page.navigate', { url: at + u });
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  try {
    await (process.env.PART === 'load' ? load : play)();
  } finally {
    T.stop();
    stop();
  }
  async function load() {
    const sum = async (what) => {
      const l = await page.eval(`(performance.getEntriesByType('resource').map((e) => [e.name, e.transferSize, e.encodedBodySize, Math.round(e.startTime), Math.round(e.responseEnd)]))`), // prettier-ignore
        mine = l.filter((e) => e[0].startsWith(at)),
        far = l.filter((e) => !e[0].startsWith(at) && /^http/.test(e[0]));
      log(what, `${mine.length} files, ${(mine.reduce((n, e) => n + e[2], 0) / 1e6).toFixed(1)} MB in all, sent ${(mine.reduce((n, e) => n + e[1], 0) / 1e6).toFixed(2)} MB`); // prettier-ignore
      return [mine, far];
    };
    for (const visit of ['first visit', 'second visit']) {
      const b = T.count.bytes,
        t = Date.now();
      await go('/');
      await wait(500);
      await page.until(`window.rip?.name === 'title'`, 90000);
      await sum(visit + ', the title is there');
      await page.until('window.rip?.ready', 90000);
      const [mine, far] = await sum(visit + ', ready'),
        s = ((Date.now() - t) / 1000).toFixed(1);
      log(`${s} s, through the tunnel ${((T.count.bytes - b) / 1e6).toFixed(2)} MB`);
      if (visit[0] === 'f') {
        for (const e of [...mine].sort((x, y) => y[2] - x[2]).slice(0, 16)) log('  ' + (e[2] / 1e6).toFixed(2), e[0].slice(at.length), `${e[3]}-${e[4]} ms`); // prettier-ignore
        const js = mine.filter((e) => /\.js$/.test(e[0]));
        log(`  code: ${js.length} files, ${(js.reduce((n, e) => n + e[2], 0) / 1e6).toFixed(2)} MB`);
        log('  from elsewhere: ' + far.map((e) => e[0] + ' ' + (e[2] / 1e6).toFixed(2)).join('  '));
      }
    }
  }
  async function play() {
    // straight connections find no way, as between two strict networks
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const R = RTCPeerConnection; window.RTCPeerConnection = class extends R { constructor(o) { super({ ...o, iceServers: [], iceTransportPolicy: 'relay' }) } } }` }); // prettier-ignore
    await go('/');
    await wait(500);
    await page.until('window.rip?.ready', 90000);
    await page.eval(async () => {
      const { save } = await import('/js/rip/ui/deps.js'),
        { SAMPLES } = await import('/js/rip/words.js');
      window.room = (await import('/js/rip/net/screen.js')).current;
      rip.save = null;
      save().first('p02', { ...SAMPLES[0] });
      sessionStorage.clear();
      await rip.go('online');
    });
    await page.until(`document.querySelectorAll('.code i:not([hidden])').length === 5`);
    log('the door asks for five letters');
    await page.eval(`document.querySelector('[data-k=open]').click()`);
    await page.until(`document.querySelector('.nlink:not([hidden])')`);
    await wait(1200);
    await shot('friends-room');
    // copied, and when the browser does not allow it
    await page.eval(`Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => void (window.copied = t) } }), document.querySelector('.nlink').click()`); // prettier-ignore
    await page.until('window.copied');
    const link = await page.eval('copied');
    log('copied', link, link === `${at}/?room=${await page.eval('room().code')}` ? 'right' : 'WRONG');
    await wait(400);
    log('says', await page.eval(`document.querySelector('.nsaid')?.textContent`));
    await page.eval(`Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }), document.querySelector('.nlink').click()`); // prettier-ignore
    await page.until(`document.querySelector('.nurl')`);
    await wait(400);
    log('by hand', await page.eval(`const i = document.querySelector('.nurl'); i.value.slice(i.selectionStart, i.selectionEnd)`)); // prettier-ignore
    await shot('friends-link');
    await page.eval(`document.querySelector('.nask .txt').click()`);
    // the friend: a page with an empty save
    await page.eval((u) => {
      localStorage.clear();
      sessionStorage.clear();
      const f = document.createElement('iframe');
      f.id = 'other';
      f.src = u;
      f.style.cssText = 'position:fixed;right:0;bottom:0;width:640px;height:360px;border:0;z-index:999';
      document.body.append(f);
    }, link);
    const inB = (c) => `document.querySelector('#other').contentWindow.eval(${JSON.stringify(c)})`,
      B = (c) => page.eval(`(${inB(c)})`),
      untilB = (c, ms) => page.until(inB(c), ms);
    await untilB('window.rip?.ready', 90000);
    log('the friend sees', await B('rip.name'), 'with', await B('rip.save.data.rippers.length'), 'Lil Rippers');
    const press = (text) => `[...document.querySelectorAll('#ui button')].find((b) => b.textContent.trim() === '${text}' && !b.disabled)`; // prettier-ignore
    await untilB(press('Pick'));
    await wait(800);
    await shot('friends-new');
    await B(press('Pick') + '.click(), 0');
    await untilB(`document.querySelector('.three button')`, 15000);
    await B(`document.querySelectorAll('.three button')[1].click(), 0`);
    await untilB(press('Next'));
    await B(press('Next') + '.click(), 0');
    await untilB(`document.querySelector('.chips button')`);
    await B(`document.querySelector('.chips button').click(), 0`);
    await untilB(press('Done'));
    await B(press('Done') + '.click(), 0');
    await untilB(`rip.name === 'online' && document.querySelector('.ncode')`, 30000);
    await B(`import('/js/rip/net/screen.js').then((m) => (window.room = m.current)), 0`);
    await page.until(`room().doc.people.length === 2`);
    log('both are in', await page.eval('room().doc.people.map((p) => p.name + " with " + p.ripper.name).join(", ")'), '· address', await B('location.search'), '· through the relay', await B('room().up.l.far === true')); // prettier-ignore
    await wait(1200);
    await shot('friends-both');
    await B(`document.querySelector('[data-k=go]').click(), 0`);
    await page.until(`!document.querySelector('[data-k=go]').disabled`);
    await page.eval(`document.querySelector('[data-k=go]').click()`);
    const on = `rip.name === 'battle' && room().game?.session.battle.phase === 2`;
    await page.until(on, 40000);
    await untilB(on, 40000);
    const bot = `import('/js/rip/cup/bot.js').then(({ Bot }) => { const G = room().game, s = G.session, b = new Bot({ seat: G.seat, seed: 7, skill: 0.7, style: 'rusher' }), own = s.advance.bind(s); s.advance = (dt, I = []) => ((I = [...I]), (I[G.seat] = b.think(s.battle)), own(dt, I)); }), 0`; // prettier-ignore
    await page.eval(bot);
    await B(bot);
    await wait(4000);
    await shot('friends-battle');
    const how = `(() => { const s = room().game?.session; return s && JSON.stringify({ tick: s.cur, points: s.points, winner: s.winner, ping: Math.round(s.ping), desync: s.stats.desync, again: s.stats.rolls, wires: room().wires.size }) })()`; // prettier-ignore
    await page.until('room().game?.session.over', 100000);
    await untilB('room().game?.session.over', 10000);
    log('A', await page.eval(how));
    log('B', await B(how), `· late ${T.count.lost} of ${T.count.pieces}`);
    await wait(2500);
    await shot('friends-end');
  }
};
