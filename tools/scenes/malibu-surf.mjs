// node tools/look.mjs tools/scenes/malibu-surf.mjs --out previews/malibu-director      WHO=p15 for somebody small. TOUCH=1 with a thumb
import assert from 'node:assert/strict';
export default async ({ page, shot, wait, log }) => {
  const { WHO = 'p04', TOUCH } = process.env;
  await page.play();
  await page.eval(async (who) => {
    if (!rip.save.data.rippers.length) rip.save.first(who, { core: 'cat', name: 'Tomo' });
    (rip.save.data.settings.learned ||= {}).lesson = 1;
    await rip.visit('malibu');
    await rip.go('roam', { at: 'malibu' });
    window.surf = await import('/js/rip/cities/malibu/surf.js');
    window.r = rip.place.secrets.rides.get('malibu.board1');
    const [x, , z] = surf.ashore(surf.DOCKS[1]), { body, view } = rip.screen; // prettier-ignore
    body.put(x, 0, z, Math.PI), (view.yaw = Math.PI), view.snap();
    window.finger = (at, type, id, x, y) => at.dispatchEvent(new PointerEvent('pointer' + type, { pointerType: 'touch', pointerId: id, clientX: x, clientY: y, bubbles: true, cancelable: true })); // prettier-ignore
  }, WHO); // prettier-ignore
  await wait(400);
  await page.run(0.8);
  await page.key('KeyE'), await page.run(0.08), await page.key('KeyE', false);
  assert.equal(await page.eval('rip.screen.me.ride'), 'malibu.board1');
  const down = new Set(),
    keys = async (want) => {
      if (TOUCH) return thumb(want);
      for (const k of [...down]) if (!want.includes(k)) await page.key(k, false), down.delete(k);
      for (const k of want) if (!down.has(k)) await page.key(k), down.add(k);
    };
  let on = false, jumps = false; // prettier-ignore
  const thumb = async (want) => {
    const has = (k) => +want.includes(k), x = has('KeyD') - has('KeyA'), y = has('KeyS') - has('KeyW'), j = !!has('Space'); // prettier-ignore
    await page.eval((x, y, on, j, was) => {
      if ((x || y) && !on) finger(document.body, 'down', 12, 160, 230);
      if (x || y) finger(document.body, 'move', 12, 160 + 80 * x, 230 + 80 * y);
      else if (on) finger(document.body, 'up', 12, 160, 230);
      const b = document.querySelector('.thumbs .jump');
      if (b && j !== was) finger(b, j ? 'down' : 'up', 13, innerWidth - 90, innerHeight - 60);
    }, x, y, on, j, jumps); // prettier-ignore
    (on = !!(x || y)), (jumps = j);
  };
  const look = () => page.eval(() => { const { x, z, phase, ready, due, hits, level, lift, stars, tricks, rides } = r.s; return { x, z, phase, ready, due, hits, level, lift, tricks, rides, on: r.on, q: stars[0] || null }; }); // prettier-ignore
  const took = new Set(),
    once = async (n) => took.has(n) || (took.add(n), await shot(n));
  let s = await look(), n = 0; // prettier-ignore
  for (; n < 230 && s.rides < 1; n++) {
    const want = [];
    if (s.phase === 'paddle') want.push(s.ready ? 'KeyS' : s.z > surfLine - 1.5 ? 'KeyW' : '');
    else if (s.phase === 'ride' && s.q) {
      want.push(s.q.x > s.x ? 'KeyD' : 'KeyA');
      if (!s.q.air) want.push(s.q.u < 0.5 ? 'KeyW' : 'KeyS');
      else if (Math.abs(s.q.x - s.x) < 1.9 && !s.lift) want.push('Space');
    }
    await keys(want.filter(Boolean));
    await page.run(0.1);
    s = await look();
    if (n === 6) await shot('1-paddle');
    if (n === 24) await shot('2-out');
    if (s.ready) await once('3-ready');
    if (s.phase === 'turn') await once('4-turn');
    if (s.phase === 'ride') {
      await once('5-up');
      if (s.level < 0.25 && !s.lift) await once('6-lip');
      if (s.level > 1.05) await once('7-foot');
      if (s.lift > 0.7) await once('8-air');
      if (s.hits === 4) await once('9-four');
    }
  }
  log(WHO, TOUCH ? 'touch' : 'keys', 'steps', n, JSON.stringify(s));
  await page.run(0.5), await shot('a-after');
  await keys([]);
  assert(s.hits >= 3, 'stars');
  await page.key('KeyE'), await page.run(0.08), await page.key('KeyE', false), await page.run(0.6);
  assert.equal(await page.eval('rip.screen.me.ride'), '');
  await shot('b-home');
  assert.deepEqual(page.errors, []);
};
const surfLine = -23.5;
