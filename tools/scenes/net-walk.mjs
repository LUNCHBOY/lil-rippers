// Two whole games in one browser that walk about together: one opens a room and goes for a walk, the other types the code and is out there too. They see
// each other, one asks for a battle, the other says yes, and afterwards both stand where they stood. PLACE=alley
export default async ({ page, shot, wait, log }) => {
  const PLACE = process.env.PLACE || 'home', SMALL = process.env.SMALL; // prettier-ignore
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.until('window.rip?.ready');
  const mine = async (who, i) => {
    const { save } = await import('/js/rip/ui/deps.js'), { SAMPLES } = await import('/js/rip/words.js'), { current } = await import('/js/rip/net/screen.js'); // prettier-ignore
    rip.save = null;
    save().first(who, { ...SAMPLES[i] });
    window.room = current;
    sessionStorage.clear();
    rip.hold = false;
    await rip.go('online');
    return true;
  };
  await page.eval(`(${mine})('p02', 0)`);
  await page.eval(() => {
    const f = document.createElement('iframe');
    f.id = 'other';
    f.src = '/';
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:50%;height:50%;border:0;z-index:999';
    document.body.append(f);
  });
  const other = `document.querySelector('#other').contentWindow`;
  await page.until(`${other}.rip?.ready`, 60000);
  const B = (code) => page.eval(`(${other}.eval(${JSON.stringify(code)}))`),
    untilB = (code, ms) => page.until(`${other}.eval(${JSON.stringify(code)})`, ms);
  await B(`(${mine})('p05', 1)`);
  await page.eval(`document.querySelector('[data-k=world]').click()`);
  await page.until(`document.querySelector('.ncode')`);
  if (SMALL) await page.eval(`document.querySelector('#other').style.visibility='hidden'`);
  await wait(900);
  await shot('walk-room');
  await page.eval(`document.querySelector('#other').style.visibility=''`);
  if (PLACE === 'home') await page.eval(`document.querySelector('[data-k=walk]').click()`);
  else await page.eval(`void rip.go('roam', { at: '${PLACE}' })`);
  await page.until(`rip.name === 'roam' && rip.screen?.parts?.mates && !document.querySelector('.roam-wipe:not([hidden]) path[d]')?.isConnected || rip.screen?.parts?.first === 0`, 30000); // prettier-ignore
  const code = await page.eval('room().code');
  await B(`{const i=document.querySelector('.code input');i.value='${code}';i.dispatchEvent(new Event('input'))}`);
  const state = `JSON.stringify({ name: rip.name, code: room()?.code, id: room()?.id, people: room()?.doc.people.map((p) => [p.id, p.here]), hears: !!room()?.onstroll, mates: !!rip.screen?.parts?.mates, me: rip.screen?.me && [rip.screen.me.x, rip.screen.me.y], says: document.querySelector('.nwhy')?.textContent })`; // prettier-ignore
  await untilB(`rip.name === 'roam' && !!rip.screen?.parts?.mates`, 15000).catch(async (e) => (log('A', await page.eval(state)), log('B', await B(state)), await shot('walk-stuck'), Promise.reject(e))); // prettier-ignore
  await page.until(`[...rip.screen.parts.mates.by.values()].some((m) => m.w)`, 20000);
  await untilB(`[...rip.screen.parts.mates.by.values()].some((m) => m.w)`, 20000);
  const where = `(() => { const me = rip.screen.me, m = [...rip.screen.parts.mates.by.values()][0]; return JSON.stringify({ place: rip.place.name, me: [me.x, me.y, me.z].map((v) => +v.toFixed(2)), friend: [m.s.x, m.s.y, m.s.z].map((v) => +v.toFixed(2)), who: m.w?.who?.id || m.w?.who, name: m.tag?.textContent, twice: !!rip.screen.folk?.by[m.w?.who?.id || m.w?.who] }) })()`; // prettier-ignore
  await wait(1500);
  // the guest walks off, so that the two do not stand in each other
  await B(`rip.screen.steer = () => ({ b: 0, mx: 0.2, mz: 1 })`);
  await wait(700);
  await B(`rip.screen.steer = () => ({ b: 0, mx: 0, mz: 0 })`);
  await wait(700);
  await page.eval(`{ const m = [...rip.screen.parts.mates.by.values()][0], me = rip.screen.me; rip.screen.view.yaw = Math.atan2(m.s.x - me.x, m.s.z - me.z) + 0.25; }`); // prettier-ignore
  await wait(900);
  log('A', await page.eval(where));
  log('B', await B(where));
  await shot('walk-two');
  // side by side, and one asks
  const go = `{ const t = rip.screen; t.steer = () => { const m = [...t.parts.mates.by.values()][0], me = t.me, x = m.s.x - me.x, z = m.s.z - me.z, d = Math.hypot(x, z); t.view.yaw = Math.atan2(x, z); return { b: 4096 * 0, mx: 0, mz: d > 1.3 ? 0.8 : 0.02 }; }; }`; // prettier-ignore
  await page.eval(go);
  await page.until(`rip.screen.near?.kind === 'mate'`, 12000);
  await wait(500);
  log('A reads', await page.eval(`document.querySelector('.hint').textContent`));
  await page.eval(`rip.screen.steer = null; rip.screen.parts.hint.word.onpointerdown()`);
  await untilB(`rip.screen.near?.kind === 'mate' && /^Yes/.test(rip.screen.near.words)`, 5000);
  await wait(500);
  log('B reads', await B(`document.querySelector('.hint').textContent`), '| A', await page.eval(`document.querySelector('.hint').textContent`)); // prettier-ignore
  await shot('walk-asked');
  await B(`rip.screen.steer = null; rip.screen.parts.hint.word.onpointerdown()`);
  await page.until(`rip.name === 'battle' && room().game?.session.battle.phase >= 1`, 30000);
  await untilB(`rip.name === 'battle' && room().game?.session.battle.phase >= 1`, 30000);
  await wait(2500);
  log('battle in', await page.eval('rip.place.name'), await B('rip.place.name'));
  await shot('walk-battle');
  // one walks out of it: a computer goes on for them, and they are back where they stood
  await B(`rip.screen.leave && room().quit(), rip.go('roam')`);
  await untilB(`rip.name === 'roam' && !!rip.screen?.parts?.mates`, 20000);
  log('B is back in', await B('rip.place.name'), 'errors', JSON.stringify(page.errors.slice(0, 4)));
};
