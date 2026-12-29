// Ranked play with two people: two browser profiles, each with its own identity, against a real server.
//   RANKED=<empty folder> PART=1 node tools/look.mjs tools/scenes/ranked.mjs      nobody else there, then a whole battle at even strength
//   RANKED=<the same>     PART=2 node tools/look.mjs ...                          the server is a new one: still there? Then the other league, and leaving
//   RANKED_DAYS=<a bit>   PART=3 ...                                              the season ends while both look at it
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const press = `window.hit = setInterval(() => { for (const [t, c] of [['keydown','Space'],['keyup','Space'],['keydown', Math.random()<.5?'KeyA':'KeyD'],['keyup','KeyA'],['keyup','KeyD']]) dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true})) }, 420)`;
/** a second page in a profile of its own */
async function other(page, wait, size) {
  const home = await page.eval('location.origin'),
    say = (url) => {
      const ws = new WebSocket(url),
        calls = new Map();
      let id = 0;
      ws.onmessage = (m) => {
        const d = JSON.parse(m.data);
        if (d.id) calls.get(d.id)?.(d), calls.delete(d.id);
        else if (d.method === 'Runtime.exceptionThrown') console.log('B ERROR', d.params.exceptionDetails.exception?.description);
      };
      const send = (method, params = {}) =>
        new Promise((ok, no) => {
          calls.set(++id, (d) => (d.error ? no(new Error(d.error.message)) : ok(d.result)));
          ws.send(JSON.stringify({ id, method, params }));
        });
      return new Promise((ok) => (ws.onopen = () => ok({ send, ws })));
    };
  const locks = path.join(os.tmpdir(), 'risky-look');
  for (const d of fs.readdirSync(locks).filter((f) => f.startsWith('profile'))) {
    try {
      const port = fs.readFileSync(path.join(locks, d, 'DevToolsActivePort'), 'utf8').split('\n')[0],
        list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      if (!list.some((t) => t.url.startsWith(home))) continue;
      const v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(),
        B = await say(v.webSocketDebuggerUrl),
        { browserContextId } = await B.send('Target.createBrowserContext'),
        { targetId } = await B.send('Target.createTarget', { url: home + '/', browserContextId, width: size[0], height: size[1] }),
        P = await say(`ws://127.0.0.1:${port}/devtools/page/${targetId}`);
      await P.send('Runtime.enable');
      await P.send('Emulation.setFocusEmulationEnabled', { enabled: true });
      const q = {
        send: P.send,
        async eval(expression) {
          const r = await P.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, replMode: !/^\s*\(/.test(expression) && /\bawait\b/.test(expression) });
          if (r.exceptionDetails) throw new Error('in B: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
          return r.result.value;
        },
        async until(code, ms = 25000) {
          for (const t = Date.now(); Date.now() - t < ms; await wait(150)) if (await q.eval(code).catch(() => false)) return;
          throw new Error('B waited for ' + code);
        },
      };
      return q;
    } catch (e) {
      if (!/ENOENT|fetch failed/.test(e.message)) throw e;
    }
  }
  throw new Error('no browser found');
}
export default async ({ page: A, shot, wait, log, size }) => {
  const part = process.env.PART || '1',
    phone = (p, on) => p.send('Emulation.setDeviceMetricsOverride', on ? { width: 844, height: 390, deviceScaleFactor: 2, mobile: true } : { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false });
  await A.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const mine = async (secret, who, i, worth) => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    localStorage.setItem('lil-rippers-ranked', secret);
    rip.save = null;
    save().first(who, { ...SAMPLES[i] });
    if (worth) Object.assign(save().active(), worth);
    window.L = await import('/js/rip/net/ladder.js');
    window.S = await import('/js/rip/parts/catalogue.js');
    window.click = (s) => {
      const e = document.querySelector(s);
      if (!e) throw new Error('not there: ' + s);
      e.click();
    };
    rip.hold = false;
    await rip.go('ranked', { from: 'title' });
    return true;
  };
  const load = other(A, wait, size);
  await A.until('window.rip?.ready', 60000);
  const B = await load;
  await B.until('window.rip?.ready', 60000);
  await Promise.all([
    A.eval(`(${mine})('${'a'.repeat(48)}', 'p02', 0, ${process.env.WORTH || 'null'})`),
    B.eval(`(${mine})('${'b'.repeat(48)}', 'p05', 1)`),
  ]);
  const table = `(async () => { const o = await L.standings(); return o && JSON.stringify({ season: o.season.n, ...Object.fromEntries(L.LEAGUES.map((l) => [l, o.leagues[l].rows.map((r) => r.name + ' ' + r.r + ' ' + r.w + '-' + r.l).join(', ')])), last: o.last && Object.fromEntries(L.LEAGUES.map((l) => [l, o.last.leagues[l].rows.map((r) => r.name + ' ' + r.r).join(', ')])) }) })()`,
    is = `JSON.stringify({ at: rip.name, state: L.now().state, why: L.now().why, result: L.now().result })`,
    league = (p, l) => p.eval(`click('[data-k=${l}]')`),
    meet = async (l) => {
      await Promise.all([league(A, l), league(B, l)]);
      await A.eval(`click('[data-k=go]')`);
      await A.until(`L.now().state === 'seek'`);
      await B.eval(`click('[data-k=go]')`);
      await Promise.all([A, B].map((p) => p.until(`L.now().state === 'found'`)));
      await wait(700);
      await shot(`${part}-found-${l}`);
      await B.eval(`click('[data-k=yes]')`);
      await wait(500);
      await A.eval(`click('[data-k=yes]')`);
      await Promise.all([A, B].map((p) => p.until(`rip.name === 'battle' && L.now().duel?.session.battle.phase === 2`, 45000)));
      const st = `JSON.stringify(L.now().duel.seats.map((s) => [s.name, S.strengthOf(s.ripper), S.specOf(s.ripper, { person: s.person, cord: s.cord, fair: L.now().league === 'even' })].map((v) => v?.stats ? v.stats : v)))`;
      log(l, 'in the battle', await A.eval(st));
    },
    both = async (code) => (log('A', await A.eval(code)), log('B', await B.eval(code)));
  await A.until(`document.querySelector('.rleft')?.textContent`);
  await wait(900);
  log('standings', await A.eval(table));
  await shot(`${part}-page`);
  if (part === '1') {
    await A.eval(`click('[data-k=go]')`);
    await wait(2500);
    await shot('1-nobody');
    await A.eval(`click('[data-k=walk]')`);
    await A.until(`rip.name === 'hub'`, 40000);
    await wait(1200);
    await shot('1-walking');
    await B.eval(`click('[data-k=go]')`);
    await A.until(`document.querySelector('.rsign.call')`);
    await wait(500);
    await shot('1-called');
    await A.eval(`dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN', bubbles: true }))`);
    await wait(1500);
    await both(is);
    await B.eval('L.stop()');
    await A.eval(`rip.go('ranked')`);
    await A.until(`document.querySelector('[data-k=go]:not(:disabled)')`);
    await meet('even');
    await Promise.all([A.eval(press), B.eval(press)]);
    await wait(2500);
    await shot('1-battle');
    await Promise.all([A, B].map((p) => p.until(`L.now().state === 'over'`, 110000)));
    await both(is);
    await wait(2500);
    await shot('1-card');
    await Promise.all([A, B].map((p) => p.eval(`clearInterval(hit), L.now().duel.session.over && rip.name === 'battle' && rip.go('ranked')`)));
    await A.until(`document.querySelector('.at-result')`);
    await wait(2000);
    await shot('1-result');
    await phone(A, true);
    await wait(500);
    await shot('1-result-phone');
    await A.eval(`click('[data-k=table]')`);
    await wait(1500);
    await shot('1-after-phone');
    await phone(A, false);
  }
  if (part === '2') {
    await meet('full');
    await wait(1500);
    await A.eval(`dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }))`);
    await wait(700);
    await shot('2-leave');
    await B.eval('L.quit()');
    await Promise.all([A, B].map((p) => p.until(`L.now().state === 'over'`, 30000)));
    await both(is);
    await A.until(`document.querySelector('.at-result')`);
    await wait(2000);
    await shot('2-result');
    await A.eval(`click('[data-k=table]')`);
    await wait(1500);
    await shot('2-after');
  }
  if (part === '3') {
    // one battle that counts, so that there is something to put away
    await meet('even');
    await B.eval('L.quit()');
    await A.until(`L.now().state === 'over'`, 30000);
    await A.until(`document.querySelector('.at-result')`);
    await A.eval(`click('[data-k=table]')`);
    await both(table);
    log('left', await A.eval(`document.querySelector('.rleft').textContent`));
    const n = await A.eval(`(async () => (await L.standings()).season.n)()`);
    await A.until(`(async () => (await L.standings()).season.n > ${n})()`, 150000);
    await wait(1500);
    await A.eval(`click('[data-k=wlast]')`);
    await wait(600);
    await shot('3-last');
  }
  await both(table);
};
