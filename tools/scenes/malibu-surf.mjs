// node tools/look.mjs tools/scenes/malibu-surf.mjs --out previews/malibu-director
import assert from 'node:assert/strict';
export default async ({ page, shot, wait, log }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Tomo' });
    (await import('/js/rip/tour/cities.js')).test('malibu');
    await rip.go('roam', { at: 'malibu' });
    window.surf = await import('/js/rip/cities/malibu/surf.js');
    window.r = rip.place.secrets.rides.get('malibu.board1');
  });
  await wait(650);
  await page.run(0.85);
  const put = async (x, z, yaw = Math.PI, pitch = -0.26) => {
    await page.eval(
      (x, z, yaw, pitch) => {
        const { body, view } = rip.screen;
        body.put(x, 0, z, yaw);
        view.yaw = yaw;
        view.pitch = pitch;
        view.snap();
      },
      x,
      z,
      yaw,
      pitch,
    );
    await page.run(0.5);
  };
  const press = async (key) => {
    await page.key(key);
    await page.run(0.08);
    await page.key(key, false);
    await page.run(0.1);
  };
  await put(3, -6.5, 2.63);
  await shot('school');
  const approach = async (i) => {
    const [x, , z] = await page.eval((i) => surf.ashore(surf.DOCKS[i]), i);
    await put(x, z);
  };
  await approach(1);
  await shot('launch');
  log('start', await page.eval('document.body.innerText.slice(-135)'));
  await press('KeyE');
  assert.equal(await page.eval('rip.screen.me.ride'), 'malibu.board1');
  await page.run(0.9);
  await shot('out');
  await page.run(2.26);
  await shot('crest');
  let last = '',
    jump = false,
    jumpShot = false,
    won = false,
    glide = false;
  const report = () =>
    page.eval('(()=>{const {x,y,z,hits,phase,air}=r.s;return {x,y,z,hits,phase,air,on:r.on,goal:surf.target(r.s)}})()');
  log(await report());
  for (let i = 0; i < 170 && (await page.eval('r.on')); i++) {
    const { phase, x, goal, hits, air } = await report();
    const side = phase === 'ride' && hits < 5 ? (x < goal ? 'KeyA' : 'KeyD') : '';
    if (last !== side) {
      if (last) await page.key(last, false);
      if (side) await page.key(side);
      last = side;
    }
    const tap = phase === 'ride' && (hits === 2 || hits === 4) && Math.abs(x - goal) < 2.7 && !air;
    if (jump !== tap) await page.key('Space', (jump = tap));
    await page.run(0.13);
    if (i === 2) await shot('carve');
    if (tap && hits === 2) await shot('lift');
    if (air > 0.28 && air < 0.49 && !jumpShot) {
      jumpShot = true;
      await shot('jump');
    }
    if (hits === 5 && !won) {
      won = true;
      await shot('clean');
    }
    if (phase === 'glide' && !glide) {
      glide = true;
      await shot('glide');
    }
  }
  log(await report());
  await page.run(0.5);
  await shot('back');
  assert.equal(await page.eval('r.on'), false);
  assert.equal(await page.eval('r.s.hits'), 5);
  await press('KeyE');
  await page.run(3.25);
  assert.equal(await page.eval('r.on'), true);
  // Drag the actual touch stick and jump button together, then try a controller.
  await page.eval(() => {
    window.finger = (target, type, id, x, y) =>
      target.dispatchEvent(
        new PointerEvent('pointer' + type, {
          pointerType: 'touch',
          pointerId: id,
          clientX: x,
          clientY: y,
          bubbles: true,
          cancelable: true,
        }),
      );
    finger(document.body, 'down', 12, 130, 200);
    finger(document.body, 'move', 12, 205, 165);
    finger(document.querySelector('.thumbs .jump'), 'down', 13, innerWidth - 90, innerHeight - 60);
  });
  await page.run(0.34);
  assert(await page.eval('r.s.air>0 && r.s.steer>.5 && r.s.trim>.15'), 'touch jump, steer and pump');
  await shot('touch');
  await page.eval(() => {
    finger(document.body, 'up', 12, 205, 165);
    finger(document.querySelector('.thumbs .jump'), 'up', 13, innerWidth - 90, innerHeight - 60);
    window.pad = { axes: [-0.95, -0.35, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true });
  });
  await page.run(0.85);
  await page.eval('pad.buttons[0].pressed=true');
  await page.run(0.3);
  assert(await page.eval('r.s.air>0 && r.s.steer<-.5 && r.s.trim>.15'), 'pad jump, steer and pump');
  await shot('pad');
  await page.eval('delete navigator.getGamepads');
  await page.run(0.22);
  await press('KeyE');
  assert.equal(await page.eval('rip.screen.me.ride'), '');
  for (const i of [0, 2]) {
    await approach(i);
    await press('KeyE');
    assert.equal(await page.eval('rip.screen.me.ride'), 'malibu.board' + i);
    await page.run(0.45);
    await press('KeyE');
    assert.equal(await page.eval('rip.screen.me.ride'), '');
  }
  assert.deepEqual(page.errors, []);
};
