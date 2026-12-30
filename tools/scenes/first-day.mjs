// The whole way of somebody new, played with a real mouse and real keys while the game's own clock runs: title, who you are, the opening, the tutorial
// battle, home, the welcome, the journal that explains itself, home again, the word about the front door, and out of it.
// Nothing is called that a player could not press.
//   START=new     an empty browser (default)
//   START=over    a save that knows everything already, then Settings, Start over: all of it has to come again
//   START=door    only the end: back from the journal, the word about the front door, and out of it
//   START=back    left in the middle of the tutorial battle, and the page opened again: Play offline leads back into it
//   FILM=full     the opening to its end instead of Skip, and the run stops when the tutorial battle is there
//   In the edition without finished characters the character is made first, without a photo
//   PRACTICE=skip Skip in the practice     JOURNAL=later   not now, on the last page of the welcome     LEAVE=1  Leave in the pause of the battle
import assert from 'node:assert/strict';
const E = process.env;
export default async ({ page, shot, wait, log }) => {
  const t0 = Date.now(),
    trace = [],
    see = async () => {
      const s = await page.eval(`JSON.stringify({ name: rip.name, at: rip.place?.name, sheet: document.querySelector('.sheet.hello:not(.tguide) h2')?.textContent || '', guide: !!document.querySelector('.tguide'), practice: !!rip.screen?.now?.lesson?.live })`).then(JSON.parse), // prettier-ignore
        w = [s.name, s.practice && 'practice', s.sheet, s.guide && 'explained'].filter(Boolean).join(':');
      if (trace.at(-1) !== w) trace.push(w), log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), w, '@' + s.at);
      return s;
    },
    until = async (code, secs = 20) => {
      for (const t = Date.now(); Date.now() - t < secs * 1000; await wait(60)) {
        await see();
        if (await page.eval(`!!(${code})`)) return;
      }
      await shot('stuck');
      assert.fail(`never came in ${secs} s: ${code}\nthe way so far: ${trace.join(' > ')}\n${page.errors.join('\n')}`);
    },
    /** a real click in the middle of it, and only if nothing lies over it */
    click = async (find) => {
      await until(find);
      await page.eval(`(${find})?.scrollIntoView({ block: 'nearest' })`);
      const code = `(() => { const b = ${find}; if (!b) return null; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return r.width && (b === h || b.contains(h)) ? [x, y] : null; })()`;
      await until(code);
      await wait(450); // it may still be on its way in
      await until(code);
      const [x, y] = await page.eval(code);
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
        await page.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1, pointerType: 'mouse' }); // prettier-ignore
    },
    named = (t, q = 'button') => `[...document.querySelectorAll('${q}')].find((b) => b.textContent.trim() === '${t}' && b.getClientRects().length)`,
    CODE = { KeyW: ['w', 87], KeyA: ['a', 65], KeyS: ['s', 83], KeyD: ['d', 68], KeyE: ['e', 69], Space: [' ', 32], ShiftLeft: ['Shift', 16], KeyF: ['f', 70], Escape: ['Escape', 27] }, // prettier-ignore
    held = new Set(),
    key = async (code, down) => {
      if (held.has(code) === down) return;
      down ? held.add(code) : held.delete(code);
      await page.send('Input.dispatchKeyEvent', { type: down ? 'rawKeyDown' : 'keyUp', code, key: CODE[code][0], windowsVirtualKeyCode: CODE[code][1] });
    },
    tap = async (code) => (await key(code, true), await wait(60), await key(code, false)),
    rest = async () => { for (const k of [...held]) await key(k, false); }, // prettier-ignore
    /** what a player sees of the battle, and which keys lead to the other one */
    look = () => page.eval(`(() => { const s = rip.screen?.now; if (rip.name !== 'battle' || !s) return JSON.stringify({ gone: true });
      const b = s.session.battle, r = b.rippers[s.me], l = s.lesson?.live ? s.lesson : null, o = l?.goal || b.rippers[1 - s.me], h = s.cam.heading, x = o.x - r.x, z = o.z - r.z, d = Math.hypot(x, z) || 1;
      return JSON.stringify({ phase: b.phase, ripped: !!r.ripped, due: b.phaseT >= b.beat - 3, step: l?.step, beat: l?.beat, hot: !!l?.hot, now: !!l?.now, lock: b.bag.lock && (b.bag.lock - b.bag.lockAt > 10 ? 1 : 99), practice: !!l, same: (window.first ||= s.session) === s.session, round: b.round, card: !!s.card?.root.isConnected, points: b.points, x: (-h.z * x + h.x * z) / d, y: (h.x * x + h.z * z) / d }); })()`).then(JSON.parse), // prettier-ignore
    lean = async (q, on) => {
      for (const [k, v] of [['KeyD', q.x], ['KeyA', -q.x], ['KeyW', q.y], ['KeyS', -q.y]]) await key(k, on && v > 0.38); // prettier-ignore
    },
    /** two hands of a beginner, until done(q) */
    fight = async (done, secs) => {
      let q,
        n = 0,
        told = '';
      for (const t = Date.now(); Date.now() - t < secs * 1000; await wait(16)) {
        q = await look();
        if (++n % 12 === 0) await see();
        if (!q.gone) assert.ok(q.same, 'it is one battle from the first launch to the card');
        if (q.gone || done(q)) return await rest(), q;
        if (q.step && q.step !== told) (told = q.step), log('        practice:', told);
        if (q.phase === 1) await lean(q, false), await key('Space', !q.ripped && !q.due);
        else if (q.phase !== 2) await rest();
        else if (q.practice) {
          const on = q.beat === 'do';
          await lean(q, on && (q.step === 'hit' || q.step === 'dash' || q.step === 'lock' ? q.now : q.step === 'steer' || (q.step === 'sparks' && !q.hot)));
          await key('ShiftLeft', on && q.step === 'block' && q.now);
          await key('Space', q.lock ? q.lock < 15 : on && (q.step === 'dash' || q.step === 'lock') && q.now && n % 30 < 4);
          await key('KeyF', on && q.step === 'own' && n % 60 < 4);
        } else await lean(q, true), await key('Space', n % 40 < 4);
      }
      await shot('stuck');
      assert.fail(`the battle did not end in ${secs} s: ${JSON.stringify(q)}`);
    },
    save = (k) => page.eval(`JSON.stringify(rip.save.data${k}) ?? 'null'`).then(JSON.parse);

  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.until('window.rip?.ready', 60000);
  // the profile is used again and again: this one is really new
  await page.eval(`localStorage.clear(), sessionStorage.clear(), rip.save.reset(), rip.save.data.settings = {}, rip.save.flush?.(), void 0`);
  // whatever has a lit material but no normals, drawn or only prepared: it needs a program of its own, and falls back to flat shading
  await page.eval(() => {
    const r = rip.R.r,
      lit = /Lambert|Phong|Standard|Toon|Physical/,
      { renderBufferDirect: draw, compile } = r;
    window.BARE = {};
    const look = (o, geo, how) => {
      for (const mat of [o.material].flat()) {
        if (!mat || !geo || (geo.attributes.normal && !mat.flatShading) || !lit.test(mat.type)) continue;
        let way = '';
        for (let q = o; q; q = q.parent) way = `${q.name || q.type} > ${way}`;
        BARE[`${way}${mat.type} ${mat.name} ${JSON.stringify(mat.userData).slice(0, 200)} #${mat.color?.getHexString()} [${Object.keys(geo.attributes)}] ${geo.type}`] ??= `${how} ${rip.name} ${rip.place?.name} ${geo.attributes.position?.count}`;
      }
    };
    r.renderBufferDirect = function (cam, scene, geo, mat, o, group) {
      look(o, geo, 'drawn');
      return draw.call(this, cam, scene, geo, mat, o, group);
    };
    r.compile = function (scene, ...a) {
      scene.traverse((o) => o.material && look(o, o.geometry, 'prepared'));
      return compile.call(this, scene, ...a);
    };
  });
  if (E.START === 'over') {
    // everything was told and played once
    await page.eval(`(async () => { const { blank } = await import('./js/rip/words.js'); rip.save.first('p02', { ...blank(), name: 'Old one' }); rip.save.data.settings.learned = { opening: 1, lesson: 1, house: 1, journal: 1 }; rip.save.touch(); await rip.go('title'); })()`); // prettier-ignore
    await click(named('Settings'));
    await click(named('Profile', '.sheet button, .settings button, button, [role=tab]'));
    await click(named('Erase'));
    await click(named('Erase all'));
    await until(`rip.name === 'title' && !rip.save.data.rippers.length`);
    log('started over. Still kept:', JSON.stringify(await save('.settings.learned')));
  } else await page.eval(`void rip.go('title')`);

  if (E.START === 'door') {
    await page.eval(`(async () => { const { blank } = await import('./js/rip/words.js'); rip.save.first('p02', { ...blank(), name: 'Pickle' }); rip.save.data.settings.learned = { opening: 1, lesson: 1, battle: 1, house: 1, journal: 1, door: 0 }; rip.save.touch(); await rip.go('title'); })()`); // prettier-ignore
    await click(named('Play offline', '.menu button'));
    return leave();
  }
  // ---- who you are
  await until(`rip.name === 'title'`);
  trace.length = 0;
  await click(named('Play offline', '.menu button'));
  await until(`document.querySelector('.pg.maker.ask') || (${named('Pick')})`);
  if (await page.eval(`!!document.querySelector('.pg.maker.ask')`)) {
    // the edition without finished characters: everybody makes their own
    await click(named('Skip', '.mk-ask button'));
    await click(named('Next', '.mk-look button'));
    await click(`document.querySelector('.mk-sigs button:nth-child(5)')`);
    await wait(500);
    await shot('0-special');
    await click(named('Next', '.pg.maker.special button'));
    await click(`document.querySelector('.pg.maker.name input')`);
    await page.send('Input.insertText', { text: 'Robin' });
    await click(named('Done', '.pg.maker.name button'));
    log('        made:', await page.eval(`JSON.stringify(rip.save.data.made)`));
    await until(`document.querySelector('.three .one') || (${named('Pick')})`);
    await shot('0-made');
  }
  if (await page.eval(`!document.querySelector('.three .one')`)) await click(named('Pick'));
  await click(`document.querySelector('.three .one')`);
  await click(named('Next'));
  await click(`document.querySelector('.chips button')`);
  await click(named('Done'));

  // ---- the opening
  await until(`rip.name === 'opening' && rip.screen?.now?.frame > 30`, 60);
  await shot('1-opening');
  if (E.FILM === 'full') await until(`rip.name !== 'opening'`, 90);
  else await tap('Space'), await click(`document.querySelector('.opening .skip:not([hidden])')`);

  // ---- the tutorial battle comes by itself, and teaches
  await until(`rip.name !== 'opening' && rip.screen`, 20);
  await wait(300);
  assert.equal((await see()).name, 'battle', `after the opening comes the tutorial battle, not: ${trace.join(' > ')}`);
  await until(`rip.screen?.now?.lesson && !document.querySelector('.roam-wipe')`);
  await shot('2-practice');
  if (E.FILM === 'full') return log('ok, the opening to its end, then:', trace.join(' > '));
  if (E.START === 'back') {
    await fight((q) => q.step === 'hit', 30);
    await page.eval('rip.save.flush?.(), void 0');
    await page.goto('/');
    await page.until('window.rip?.ready', 60000);
    await click(named('Play offline', '.menu button'));
    await until(`rip.name === 'battle' && rip.screen?.now?.lesson`);
    log('opened again: Play offline leads back into the tutorial battle');
  }
  if (E.PRACTICE === 'skip') await click(`document.querySelector('.bt .skip')`);
  let q = await fight((q) => !q.practice, 150);
  assert.equal((await see()).name, 'battle', 'the round goes on, and it counts');
  assert.equal(q.round, 1);
  await wait(900);
  await shot('3-battle');
  if (E.LEAVE) {
    await tap('Escape');
    await click(named('Leave'));
  } else {
    q = await fight((q) => q.card, 170);
    log('        the battle ended', q.points.join(' : '));
    await wait(1200);
    await shot('4-card');
    log('        the card offers:', await page.eval(`[...document.querySelectorAll('.bt-card .go button')].map((b) => b.textContent).join(', ')`));
    await click(`document.querySelector('.bt-card .go button:last-child')`);
  }

  // ---- home, where the house begins, and the welcome
  await until(`rip.name === 'hub' && rip.screen?.me && document.querySelector('.sheet.hello')`, 40);
  assert.equal((await see()).at, 'home');
  const off = await page.eval(`Math.hypot(rip.screen.me.x - rip.place.spawn.x, rip.screen.me.z - rip.place.spawn.z)`);
  assert.ok(off < 0.5, `at the start of the house, but ${off} m from it`);
  assert.equal((await see()).sheet, 'Welcome home');
  await wait(700);
  await shot('5-welcome');
  await click(named('Next', '.hello button'));
  await click(named('Next', '.hello button'));
  if (E.JOURNAL === 'later') await click(named('Later', '.hello button'));
  else {
    await click(named('Open journal', '.hello button'));
    // ---- the journal explains itself
    await until(`document.querySelector('.tguide .gnote')`);
    await wait(1200);
    await shot('6-journal');
    for (let i = 0; i < 3; i++) await click(named('Next', '.gnote button'));
    await click(named('Got it', '.gnote button'));
    await until(`!document.querySelector('.tguide')`);
    await click(`document.querySelector('.goback')`);
  }

  await leave();

  // ---- the word about the front door, once
  async function leave() {
  await until(`(rip.name === 'hub' || rip.name === 'roam') && /front door/.test(document.querySelector('.sheet.hello')?.textContent || '')`, 40);
  await wait(700);
  await shot('7-front-door');
  log('        it says:', await page.eval(`document.querySelector('.sheet.hello p').textContent`));
  assert.ok(await page.eval(`(() => { const s = document.querySelector('.sheet.hello'), r = s.querySelector('.go').getBoundingClientRect(), p = s.querySelector('p').getBoundingClientRect(); return r.top >= p.bottom - 1 && r.bottom <= innerHeight && p.top >= 0; })()`), 'the words fit'); // prettier-ignore
  await click(named('Got it', '.hello button'));
  await until(`!document.querySelector('.sheet.hello')`);

  // ---- one can walk, and the front door leads out
  const was = await page.eval(`[rip.screen.me.x, rip.screen.me.z]`);
  await key('KeyW', true);
  await wait(900);
  await key('KeyW', false);
  assert.ok(await page.eval(`Math.hypot(rip.screen.me.x - ${was[0]}, rip.screen.me.z - ${was[1]}) > 0.4`), 'you can walk after it');
  // it is right behind where one stands at first
  await key('KeyS', true);
  await until(`rip.screen.near?.kind === 'door' && rip.screen.near.id === 'alley'`);
  await rest();
  await wait(400);
  await tap('KeyE');
  await until(`rip.place.name === 'alley' && rip.screen?.me && !document.querySelector('.roam-wipe')`, 40);
  await wait(500);
  await shot('8-outside');
  await page.eval(`void rip.go('hub', { at: 'home' })`);
  await until(`rip.place.name === 'home' && rip.screen?.me && !document.querySelector('.roam-wipe')`, 40);
  await wait(2500);
  await see();
  assert.equal(await page.eval(`!!document.querySelector('.sheet.hello')`), false, 'told only once');
  log('ok:', trace.join(' > '), JSON.stringify(await save('.settings.learned')));
  log('without normals:', JSON.stringify(await page.eval('window.BARE || {}'), null, 1));
  const bad = page.errors.filter((e) => !/__release/.test(e)); // the host's own address, not there in a test
  assert.equal(bad.length, 0, bad.join('\n'));
  }
};
