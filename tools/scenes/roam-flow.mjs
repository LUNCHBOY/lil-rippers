// A line through a place without a stop, on film: the one in tests/roam-lines.json (found by tests/roam-line.mjs), with real key presses.
//   AT=alley EVERY=12 (ticks between two pictures) node tools/look.mjs tools/scenes/roam-flow.mjs --out previews/roam
// It writes the numbers of every tick beside the pictures: flow-<place>.json
import fs from 'node:fs';
export default async ({ page, shot, log }) => {
  const at = process.env.AT || 'alley',
    every = +(process.env.EVERY || 12),
    line = JSON.parse(fs.readFileSync('tests/roam-lines.json'))[at];
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play();
  await page.eval(async (at, who, from, yaw) => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first(who, { core: 'cat', name: 'Biscuit' });
    S.data.who = who;
    await rip.go('roam', { at });
    for (let i = 0; i < 30; i++) rip.step(1 / 60);
    // the line was found without people: whoever stands in it would push you off it
    const { folk, body, view } = rip.screen;
    if (folk) (folk.update = () => {}), (folk.solid.length = 0), (folk.root.visible = false);
    body.put(...from, yaw);
    view.yaw = yaw;
    view.pitch = -0.02;
    view.snap();
    // the picture settles while nobody moves
    for (let i = 0; i < 40; i++) rip.step(1 / 60);
    body.put(...from, yaw);
    const { THREE } = await import('/js/render.js'),
      V = new THREE.Vector3(),
      film = (window.film = []),
      bones = [];
    body.a.root.traverse((o) => o.isBone && /foot|toe/i.test(o.name) && bones.push(o));
    window.X = 600;
    dispatchEvent(new MouseEvent('mousemove', { clientX: X, clientY: 300 }));
    body.on((e) => e.type !== 'step' && (film.ev ||= []).push(e.type));
    window.tick = (turn) => {
      dispatchEvent(new MouseEvent('mousemove', { clientX: (X += turn), clientY: 300 }));
      rip.step(1 / 60);
      const c = rip.cam.position,
        p = body.p;
      let foot = 9;
      for (const b of bones) {
        b.getWorldPosition(V);
        foot = Math.min(foot, rip.phys.near(V.x, V.y, V.z, 0, 'crew').d);
      }
      film.push({ x: body.a.pos.x, y: body.a.pos.y, z: body.a.pos.z, mode: p.mode, cam: [c.x, c.y, c.z], fov: rip.R.lens.fov, wall: rip.phys.near(c.x, c.y, c.z, 0, 'view').d, foot, ev: film.ev || [] }); // prettier-ignore
      film.ev = null;
    };
    window.feet = bones.map((b) => b.name);
  }, at, line.who, line.from, line.yaw); // prettier-ignore
  log('bones', JSON.stringify(await page.eval(() => feet)));
  const CODE = { KeyW: 87, ShiftLeft: 16, Space: 32, KeyQ: 81 },
    key = (code, on) =>
      page.send('Input.dispatchKeyEvent', { type: on ? 'keyDown' : 'keyUp', code, key: { KeyW: 'w', ShiftLeft: 'Shift', Space: ' ', KeyQ: 'q' }[code], windowsVirtualKeyCode: CODE[code] }); // prettier-ignore
  await key('ShiftLeft', true);
  await key('KeyW', true);
  const n = line.turn.length;
  let was = 0,
    k = 0;
  const { BTN } = await import('../../game/js/sim/input.js');
  for (let i = 0; i < n; ) {
    const b = line.keys[i];
    if ((b ^ was) & BTN.JUMP) await key('Space', !!(b & BTN.JUMP));
    if ((b ^ was) & BTN.SLIDE) await key('KeyQ', !!(b & BTN.SLIDE));
    was = b;
    // on until a key changes or a picture is due
    let j = i;
    do j++;
    while (j < n && line.keys[j] === b && j % every);
    await page.eval((l) => l.forEach((q) => tick(q)), line.turn.slice(i, j));
    i = j;
    if (i % every === 0) await shot(`flow-${at}-${String(k++).padStart(2, '0')}`);
  }
  for (const c of ['KeyW', 'ShiftLeft', 'Space', 'KeyQ']) await key(c, false);
  const film = await page.eval(() => film.map((f) => ({ ...f })));
  fs.writeFileSync(`previews/roam/flow-${at}.json`, JSON.stringify(film));
  const NAMES = 'run air slide wallrun vault mantle hang land roll'.split(' '),
    way = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  let slow = 0,
    worst = 0,
    jump = [0],
    foot = [9],
    wall = 9;
  film.forEach((f, i) => {
    if (!i) return;
    const q = film[i - 1],
      d = Math.hypot(...[0, 1, 2].map((k) => f.cam[k] - q.cam[k] - ([f.x, f.y, f.z][k] - [q.x, q.y, q.z][k])));
    if (d > jump[0]) jump = [d, i / 60, NAMES[f.mode]];
    slow = way(f, q) * 60 < 1 && i > 24 ? slow + 1 : 0;
    worst = Math.max(worst, slow);
    wall = Math.min(wall, f.wall);
    if (f.foot < foot[0]) foot = [f.foot, i / 60, NAMES[f.mode]];
  });
  log(`${at}: ${(film.length / 60).toFixed(1)} s, ${film.reduce((a, f, i) => a + (i ? way(f, film[i - 1]) : 0), 0).toFixed(0)} m, slower than 1 m/s for at most ${(worst / 60).toFixed(2)} s`); // prettier-ignore
  log(`camera against the body: at most ${(jump[0] * 100).toFixed(0)} cm in one picture (${jump.slice(1)}), nearest wall ${(wall * 100).toFixed(0)} cm · foot nearest to something: ${foot[0].toFixed(2)} (${foot.slice(1)})`); // prettier-ignore
  log(film.map((f, i) => (i && f.mode !== film[i - 1].mode ? `${(i / 60).toFixed(1)} ${NAMES[f.mode]}` : '')).filter(Boolean).join(' · ')); // prettier-ignore
};
