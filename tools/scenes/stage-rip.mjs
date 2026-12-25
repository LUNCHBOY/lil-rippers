// The rip as film, for whoever plays: the line, the band, the word.   -> previews/stage/rip-<name>.jpg
//   HOW=perfect,late,left   which ones: perfect great early late left right near far.   ARENA=hill   NAME=x   HAND=keys|mouse|pad|touch
//   LOOK=1   one picture of every arena while it is aimed, in place of the films        CORD=chain   ME=1   EVERY=6 ticks between pictures
import fs from 'node:fs';
const E = process.env,
  OFF = { early: -24, late: 26, great: -9 },
  AIM = { left: [-1, 0], right: [1, 0], near: [0, -1], far: [0, 1] };
export default async ({ page, log, size: [W, H] }) => {
  await page.play('title');
  const pics = [],
    take = async (said) => {
      const r = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: W, height: H, scale: E.LOOK ? 0.6 : 0.45 } }); // prettier-ignore
      pics.push([r.data, said]);
    },
    save = async (name, across) => {
      const data = await page.eval(
        async (list, n) => {
          const im = [];
          for (const [d] of list) {
            const m = new Image();
            m.src = 'data:image/jpeg;base64,' + d;
            await m.decode();
            im.push(m);
          }
          const { width: w, height: h } = im[0],
            c = document.createElement('canvas');
          c.width = w * n;
          c.height = h * Math.ceil(im.length / n);
          const g = c.getContext('2d');
          g.font = 'bold 15px sans-serif';
          im.forEach((m, i) => {
            const x = (i % n) * w,
              y = Math.floor(i / n) * h;
            g.drawImage(m, x, y);
            g.fillStyle = '#1e1b45';
            g.fillRect(x, y, g.measureText(list[i][1]).width + 12, 20);
            g.fillStyle = '#fff';
            g.fillText(list[i][1], x + 6, y + 15);
          });
          return c.toDataURL('image/jpeg', 0.86).split(',')[1];
        },
        pics.splice(0),
        across,
      );
      const f = `previews/stage/rip-${name}.jpg`;
      fs.writeFileSync(f, Buffer.from(data, 'base64'));
      log('saved ' + f);
    },
    open = (arena, seed) =>
      page.eval(
        async (o) => {
          rip.save.first('p01', { core: 'cat', name: 'Pickle' });
          rip.save.data.settings.learned = {}; // everything still to learn
          await rip.go('battle', { seats: [{ person: 'p01', cord: o.cord }, { person: 'p09', cord: o.cord }], me: o.me, seed: o.seed, arena: o.arena, onEnd() {} }); // prettier-ignore
          if (!rip.screen?.now) throw new Error('did not open: ' + (rip.err?.stack || rip.err));
          window.B = rip.screen.now.session.battle;
          window.E = [];
          rip.screen.now.session.on((e) => e.type === 'rip' && E.push(e));
          const G = (window.G = { connected: true, mapping: 'standard', index: 0, id: 'test', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }); // prettier-ignore
          navigator.getGamepads = () => (o.hand === 'pad' ? [G, null, null, null] : [null, null, null, null]);
          const P = (t, kind, id, x, y) => document.querySelector('canvas').dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: id, clientX: x, clientY: y, button: 0, pointerType: kind, movementX: 60, movementY: 60 })); // prettier-ignore
          window.aim = ([x, y]) => {
            if (o.hand === 'pad') (G.axes[0] = x), (G.axes[1] = -y);
            else if (o.hand === 'mouse') {
              const f = rip.screen.now.at;
              for (let i = 0; i < 3; i++)
                P('pointermove', 'mouse', 1, f.x + x * innerHeight * 0.3, f.y - y * innerHeight * 0.3);
            } else if (o.hand === 'touch') {
              P('pointerdown', 'touch', 7, innerWidth * 0.2, innerHeight * 0.6);
              P('pointermove', 'touch', 7, innerWidth * 0.2 + x * 60, innerHeight * 0.6 - y * 60);
            } else {
              for (const [k, on] of [['KeyA', x < 0], ['KeyD', x > 0], ['KeyW', y > 0], ['KeyS', y < 0]]) on ? rip.keys.add(k) : rip.keys.delete(k); // prettier-ignore
            }
          };
          window.hold = (on) => {
            if (o.hand === 'pad') G.buttons[0].pressed = on;
            else if (o.hand === 'mouse')
              P(on ? 'pointerdown' : 'pointerup', 'mouse', 1, rip.screen.now.hands.mouse.x, rip.screen.now.hands.mouse.y); // prettier-ignore
            else if (o.hand === 'touch') {
              P(on ? 'pointerdown' : 'pointerup', 'touch', 8, innerWidth * 0.8, innerHeight * 0.6);
              if (!on) P('pointerup', 'touch', 7, 0, 0);
            } else on ? rip.keys.add('Space') : rip.keys.delete('Space');
          };
          /** on to tick t of the rip */
          window.to = (t) => {
            for (let n = 0; n < 900 && !(B.phase === 1 && B.phaseT >= t) && B.phase < 2; n++) rip.step(1 / 60);
          };
        },
        { arena, seed, hand: E.HAND || 'keys', me: +(E.ME || 0), cord: E.CORD || 'string' },
      );
  if (E.LOOK) {
    for (const [i, a] of ['round', 'deep', 'hill', 'gaps', 'track', 'twin'].entries()) {
      await open(a, 3);
      await page.eval(
        (v) => (to(20), aim(v), to(40), hold(true), to(+B.beat - 12)),
        [i % 2 ? 0.75 : -0.75, i % 3 ? 0 : 0.5],
      );
      await take(a);
    }
    return save(E.NAME || 'arenas', 2);
  }
  for (const how of (E.HOW || 'perfect,late,left').split(',')) {
    await open(E.ARENA || 'round', 3);
    const every = +E.EVERY || 6;
    await page.eval(() => to(4));
    await take('4 ' + (await page.eval(() => document.querySelector('.bt .hint.on')?.textContent || '')));
    await page.eval((v) => (to(20), aim(v), to(34)), AIM[how] || [0, 0]);
    await take('34 ' + (await page.eval(() => document.querySelector('.bt .hint.on')?.textContent || '')));
    await page.eval(() => (to(60), hold(true), to(100)));
    await take('100 ' + (await page.eval(() => document.querySelector('.bt .hint.on')?.textContent || '')));
    const off = OFF[how] || 0;
    for (let t = Math.min(-9, off - 6); t <= off; t += 3) {
      await page.eval((q) => to(B.beat + q), t);
      if (t < off) await take(`beat ${t}`);
    }
    await take(`beat ${off}: let go`);
    await page.eval(() => hold(false));
    for (let i = 0; i < 9; i++) {
      await page.eval((n) => { for (let k = 0; k < n; k++) rip.step(1 / 60); }, i ? every : 2); // prettier-ignore
      await take('+' + (2 + i * every));
    }
    const e = await page.eval(() => { const e = E.find((q) => q.seat === rip.screen.now.me); return e && { grade: e.grade, off: e.off, power: e.power, dx: e.dx, dz: e.dz, device: rip.screen.now.hands.device, aimed: rip.save.data.settings.learned }; }); // prettier-ignore
    log(how, JSON.stringify(e));
    await save((E.NAME ? E.NAME + '-' : '') + how, 4);
  }
};
