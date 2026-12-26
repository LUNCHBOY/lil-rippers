// Strength and upgrading wherever they are shown, in the running game, in one load.
//   node tools/look.mjs tools/scenes/ui-strength.mjs --url none --out previews/ui     ONLY='bench box ready hint shop stand card friends online cup map page'  SIZES='1280x720 844x390'
import { far } from './tour-map.mjs';
const ONLY = process.env.ONLY || 'bench box ready hint shop stand card friends online cup map page';
export default async ({ page, shot, log, wait }) => {
  const size = async (s) => {
    const [width, height] = s.split('x').map(Number);
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await wait(150);
  };
  const sizes = (process.env.SIZES || '1280x720 844x390').split(' ');
  await size(sizes[0]);
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.goto('/');
  await page.play();
  const seen = async (what) => {
    const bad = await page.eval(() =>
      [...document.querySelectorAll('.panel>.go button,.panel .slot,.sheet .go button,.ware button,.cbtns button,.might')]
        .filter((b) => b.offsetParent && !b.closest('[inert],.tcard,.wells,.secs'))
        .flatMap((b) => {
          const q = b.getBoundingClientRect();
          return q.width && (q.top < -4 || q.bottom > innerHeight + 4 || q.right > innerWidth + 4 || q.x < -4) ? [`${b.textContent} ${[q.x, q.y, q.right, q.bottom].map(Math.round)}`] : []; // prettier-ignore
        }),
    ); // prettier-ignore
    log(bad.length ? 'NOT' : 'ok ', what, bad.join(' | '));
  };
  const fresh = `(async () => {
    rip.save = null;
    const { save } = await import('/js/rip/ui/deps.js');
    window.S = save(rip);
    S.first('p04', { core: 'cat', name: 'Biscuit' });
    S.data.coins = 1400; S.active().bond = 34;
    S.data.tour.cities = { alley: { been: 0, found: 0, done: 0, beat: { n1: 1, n2: 1, n7: 1 } }, ...Object.fromEntries(['mexico', 'orem', 'malibu'].map((id) => [id, { been: 1, found: 1, done: 1766500000000, beat: {} }])) };
    for (const [s, l] of Object.entries({ crown: ['saw', 'ring', 'wing'], weight: ['anvil', 'feather'], tip: ['ball', 'needle'] })) for (const id of l) S.data.owned[s][id] = 1;
  })()`; // prettier-ignore
  const has = (w) => ONLY.split(' ').includes(w);
  for (const s of sizes) {
    const T = '-' + s;
    await size(s);
    log('---- ' + s);
    await page.eval(fresh);
    if (has('bench')) {
      await page.eval(`rip.go('bench', { id: S.active().id, slot: 'crown' })`);
      await page.run(0.8);
      await seen('bench');
      await shot('up-before' + T);
      const up = () => page.eval(`(() => { const b = document.querySelector('.go .up'); b?.focus(); b?.click(); return document.querySelector('.idea .might b')?.textContent + ' coins ' + S.data.coins; })()`); // prettier-ignore
      await up();
      await page.run(0.14);
      await shot('up-moment' + T);
      await up();
      await wait(450);
      await page.run(0.5);
      await shot('up-after' + T);
      for (let i = 0; i < 5; i++) log('again:', await up()), await page.run(0.2);
      await wait(400);
      await page.run(0.4);
      await seen('bench, no further');
      await shot('up-shut' + T);
      await page.eval(`(() => { const b = [...document.querySelectorAll('.rack .part')].find((q) => q.dataset.id !== S.active().crown); b?.focus(); b?.click(); })()`); // prettier-ignore
      await page.run(0.6);
      await seen('bench, another part');
      await shot('up-try' + T);
    }
    if (has('box')) {
      await page.eval(`rip.go('box')`);
      await page.run(0.8);
      await seen('box');
      log('box panel:', await page.eval(`JSON.stringify([...document.querySelectorAll('.pg.box .panel, .pg.box .panel > *')].map((e) => { const r = e.getBoundingClientRect(); return [e.className || e.tagName, Math.round(r.top), Math.round(r.bottom)]; }))`)); // prettier-ignore
      await shot('up-box' + T);
    }
    if (has('ready')) {
      await page.eval(`rip.go('roam', { at: 'alley' })`);
      await page.run(0.5);
      await page.eval(`(async () => { const m = await import('/js/rip/ui/menu.js'); window.M = m.openMenu(rip); document.querySelector('.menu [data-id=battle]').click(); })()`); // prettier-ignore
      await page.run(1);
      await seen('ready');
      await shot('up-ready' + T);
      await page.eval(`M.close()`);
    }
    if (has('shop')) {
      await page.eval(`rip.go('shop', { slot: 'crown', id: 'hook' })`);
      await page.run(4.5);
      const to = (id) => page.eval((id) => { const b = [...document.querySelectorAll('.it')].find((q) => q.dataset.id === id && !q.classList.contains('dark')); b?.focus(); return !!b; }, id); // prettier-ignore
      log('saw', await to('saw'), 'hook', await to('hook'));
      await page.run(1);
      await seen('shop');
      await shot('up-shop' + T);
    }
    if (has('hint')) {
      await page.eval(`rip.go('roam', { at: 'alley' })`);
      await page.run(1);
      for (const word of ['', 'talking']) {
        await page.eval(`(async () => { const f = rip.screen.folk, p = f.people.find((q) => f.seat(q) && q.what !== 'slurp'), me = rip.screen.body.me; if (${JSON.stringify(word)}) f.talk(p.id); rip.screen.body.put(p.s.x + 0.9, p.s.y, p.s.z, -Math.PI / 2); })()`).catch((e) => log('hint:', e.message)); // prettier-ignore
        await page.run(0.5);
        log('hint:', await page.eval(`document.querySelector('.hint')?.textContent`));
        await shot('up-hint' + word + T);
      }
    }
    if (has('card')) {
      await page.eval(`(async () => {
        const { Card } = await import('/js/rip/stage/card.js'), a = S.active();
        window.C = new Card({ me: 0, seats: [{ ripper: a, person: 'p04' }, { ripper: { ...a, name: 'Boots' }, person: 'p02' }], colours: ['#f2552c', '#3f4bd1'], again() {}, done() {},
          result: { won: true, winner: 0, points: [4, 1], finishes: [{ seat: 0, how: 'over' }, { seat: 1, how: 'spin' }, { seat: 0, how: 'spin' }] },
          rewards: { coins: 40, total: 75, lines: [{ name: 'Won', coins: 40 }, { name: 'First win', coins: 35 }], bond: { from: 28, to: 31, level: 2, opened: 'trait' }, strength: { from: 164, to: 168 } } });
        rip.ui.append(C.root); C.start(); for (let i = 0; i < 90; i++) C.update(1 / 30, []);
      })()`); // prettier-ignore
      await wait(700);
      await seen('card');
      await shot('up-card' + T);
      await page.eval(`C.root.remove()`);
    }
    if (has('friends')) {
      await page.eval(
        `(async () => { const f = await import('/js/rip/ui/friends.js'); window.M = f.openFriends(rip); })()`,
      );
      await page.run(0.2);
      await shot('up-friends' + T);
      await page.eval(`M.close()`);
    }
    if (has('online')) {
      await page.eval(`rip.go('online')`);
      await page.run(0.8);
      await page.eval(`[...document.querySelectorAll('#ui button')].find((b) => /open|new|room/i.test(b.textContent))?.click()`); // prettier-ignore
      await wait(1500);
      await page.run(0.6);
      log('online:', await page.eval(`[...document.querySelectorAll('#ui button')].map((b) => b.textContent).join(' | ')`)); // prettier-ignore
      await shot('up-online' + T);
    }
    if (has('cup')) {
      await page.eval(`rip.go('cup')`);
      await page.run(0.5);
      await wait(400);
      await shot('up-cups' + T);
      await page.eval(`rip.go('cup', { cup: 'alley' })`);
      await page.run(0.8);
      await wait(900);
      await seen('cup');
      await shot('up-cup' + T);
      await page.eval(`document.querySelector('.cbtns .hot')?.click()`);
      await wait(700);
      await shot('up-versus' + T);
      await wait(200);
    }
    if (has('stand')) {
      await page.eval(`S.data.tour.cities.mexico.beat = { 'mexico-1': 1, 'mexico-2': 1 }`);
      await page.eval(`rip.go('tour', { stand: 'mexico' })`);
      await page.run(0.4);
      await wait(1200);
      await shot('up-stand' + T);
    }
    // a controller and a finger, one press after another without waiting, with everything open and plenty of coins
    if (has('hands')) {
      await page.eval(`(async () => { const { REGIONS } = await import('/js/rip/parts/strength.js'); for (const { id } of REGIONS) (S.data.tour.cities[id] ||= {}).beat = { [id + '-1']: 1, [id + '-2']: 1, [id + '-3']: 1, [id + '-riplord']: 1 }, S.data.tour.cities[id].done = 1; S.data.coins = 99999;
        window.pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), connected: true, mapping: 'standard' }; window.pads0 = rip.pads; rip.pads = () => [pad]; })()`); // prettier-ignore
      const now = () => page.eval(`[document.activeElement.className, document.activeElement.textContent.trim(), document.querySelector('.idea .might b')?.textContent, S.data.coins, document.querySelectorAll('.pg.bench').length].join(' | ')`); // prettier-ignore
      await page.eval(`rip.go('bench', { id: S.active().id, slot: 'crown' })`);
      await page.run(0.8);
      await page.eval(`document.querySelector('.go .up').focus()`);
      for (const slot of ['crown', 'weight']) {
        if (slot === 'weight') {
          await page.eval(`rip.go('bench', { id: S.active().id, slot: 'weight' })`);
          await page.run(0.8);
          await page.eval(`document.querySelector('.go .up').focus()`);
        }
        for (let i = 0; i < 11; i++) {
          await page.eval(`pad.buttons[0].pressed = true`);
          await page.run(0.05);
          await page.eval(`pad.buttons[0].pressed = false`);
          await page.run(0.1);
          if (i % 5 < 1) log('controller:', slot, i + 1, await now());
        }
      }
      await wait(500);
      await page.run(0.6);
      await seen('bench after twenty');
      await shot('up-twenty' + T);
      await page.eval(`rip.pads = pads0; rip.go('bench', { id: S.active().id, slot: 'tip' })`);
      await page.run(0.8);
      for (let i = 0; i < 3; i++) {
        const [x, y] = await page.eval(`(() => { const r = document.querySelector('.go .up').getBoundingClientRect(); return [r.x + r.width / 3, r.y + r.height / 2]; })()`); // prettier-ignore
        await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await wait(120);
        await page.run(0.2);
        log('finger:', await now());
      }
      await page.play('tour', { page: 'mexico' });
      await wait(1600);
      await shot('up-lord' + T);
    }
    if (has('map') || has('page')) {
      await page.eval(far(3));
      if (has('map')) {
        await page.play('tour', { to: 'orem' });
        await page.run(0.2);
        await wait(1600);
        await shot('up-map' + T);
        await page.eval(`document.querySelector('.tcard[data-id=anatolia]')?.focus()`);
        await wait(500);
        await shot('up-map-far' + T);
      }
      if (has('page')) {
        await page.play('tour', { page: 'mexico' });
        await wait(1600);
        await shot('up-page' + T);
      }
    }
  }
};
