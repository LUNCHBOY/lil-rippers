// The people of a battle as film, on a plain stage: one row for each view, one picture for each moment, all in one sheet.
//   node tools/look.mjs tools/scenes/anim-battle.mjs --out previews/anim-battle
//   DO=rip,watch   what: see DO below   WHO=p01,p13   VIEWS=front,quarter,side,back   CELL=170   NAME=before
import fs from 'node:fs';
import path from 'node:path';
const E = process.env,
  range = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => +(a + i * d).toFixed(3));
/** kind: big (a Big Ripper) or friend. do: [second, call, ...what goes with it]. at: the seconds that are drawn */
const DO = {
  rip: { do: [[0.5, 'cord', 0.5], [1.35, 'rip']], at: [0.4, 0.6, 0.75, 1.0, 1.3, 1.37, 1.4, 1.44, 1.5, 1.58, 1.7, 1.85, 2.05, 2.4] }, // prettier-ignore
  quick: { do: [[0.5, 'cord', 0.12], [0.75, 'rip']], at: range(0.45, 1.3, 0.0655) },
  follow: { do: [[0, 'rip']], ball: 1, at: range(1.4, 5.6, 0.32) },
  hurt: { do: [[0, 'rip'], [1.6, 'hurt', 0.9]], at: range(1.55, 2.6, 0.075) },
  hit: { do: [[0, 'rip'], [1.6, 'hit', 0.9]], at: range(1.55, 2.6, 0.075) },
  near: { do: [[0, 'rip'], [1.6, 'near']], at: range(1.55, 2.6, 0.075) },
  block: { do: [[0, 'rip'], [1.6, 'brace', 0.5]], at: range(1.55, 2.75, 0.1) }, // the shield is up
  lock: { do: [[0, 'rip'], [1.6, 'lock', true], [2.3, 'lock', false]], at: range(1.55, 2.9, 0.1) },
  joy: { do: [[0, 'rip'], [1.6, 'joy', 0.05]], at: range(1.6, 4.4, 0.2) },
  won: { do: [[0, 'rip'], [1.6, 'joy', 0.05]], at: range(2.95, 5.85, 0.115) }, // the picture that stays, and once more
  sorry: { do: [[0, 'rip'], [1.6, 'sorry']], at: range(1.7, 7.7, 0.4) },
  card: { do: [[0, 'rip'], [1.6, 'sorry']], at: range(5.9, 8, 0.14) }, // what the loser does beside the paper
  sit: { kind: 'friend', do: [], ball: 1, at: range(0.6, 4.6, 0.3) },
  gasp: { kind: 'friend', do: [[1, 'gasp', 1]], at: range(0.95, 2.1, 0.085) },
  flinch: { kind: 'friend', do: [[1, 'flinch', 1]], at: range(0.95, 2.1, 0.085) },
  happy: { kind: 'friend', do: [[1, 'happy', 1]], at: range(0.95, 2.1, 0.085) },
  leap: { kind: 'friend', do: [[1, 'leap']], at: range(0.95, 1.9, 0.07) },
  hold: { kind: 'friend', do: [[1, 'lock', true], [2.2, 'lock', false]], at: range(0.95, 2.6, 0.12) },
  wild: { kind: 'friend', do: [[1, 'wild', true]], at: range(0.95, 3.2, 0.17) },
  up: { kind: 'friend', do: [[1, 'joy', 0, 0]], at: range(0.95, 3.6, 0.2) },
  hug: { kind: 'friend', do: [[1, 'hug', 1, 0]], at: range(0.95, 3.6, 0.2) },
};
const VIEW = { front: 0.12, quarter: 0.8, side: 1.55, back: 2.75 };
export default async ({ page, log }) => {
  const out = path.resolve('previews/anim-battle'),
    whos = (E.WHO || 'p01').split(','),
    views = (E.VIEWS || 'front,quarter,side').split(','),
    w = +E.CELL || 170,
    h = Math.round(w * 1.3);
  await page.play('title');
  await page.eval(async () => {
    const { THREE } = await import('/js/render.js'),
      { BigRipper, Watcher } = await import('/js/rip/stage/people.js'),
      { part } = await import('/js/rip/model/ripper.js'),
      { paint } = await import('/js/paint.js'),
      { Build } = await import('/js/rip/shop/kit.js');
    rip.screen?.leave?.();
    rip.screen = null;
    rip.ui.replaceChildren();
    rip.place.group.visible = false;
    const room = new Build().box([30, 0.1, 30], '#c98d66', [0, -0.05, 0]).box([30, 12, 0.1], '#efc592', [0, 6, -9]).box([30, 12, 0.1], '#efc592', [0, 6, 9]).box([0.1, 12, 30], '#efc592', [-9, 6, 0]).box([0.1, 12, 30], '#efc592', [9, 6, 0]).mesh();
    rip.scene.add(room);
    rip.scene.background = new THREE.Color('#efc592');
    window.actor = null;
    window.eye = new THREE.Vector3(0, 1.4, 4);
    window.light = new THREE.MeshBasicMaterial({ color: rip.R.ink('#fffdf6'), side: THREE.DoubleSide, fog: false });
    window.cordOf = paint({ color: '#fff1d6', kind: 'cloth', brush: 0 });
    window.make = (kind, id, crouch) => {
      actor?.dispose();
      actor?.root.removeFromParent();
      if (kind === 'friend') actor = new Watcher({ person: id, x: 0, z: -2, crouch, colour: '#f0b23e', eye, light });
      else {
        const g = new THREE.Group(),
          own = part(rip.R, 'cord', 'string', { a: '#f2552c', b: '#fff1d6', c: '#1e1b45', pattern: 'plain', sticker: 'none' }); // prettier-ignore
        own.position.y = -0.055;
        g.add(own);
        actor = new BigRipper({ person: id, seat: 0, colour: '#f2552c', launcher: g, cord: cordOf, eye, light });
        actor.ready();
      }
      actor.odd = true;
      rip.scene.add(actor.root);
      window.clock = 0;
      window.told = 0;
      window.cord = null;
    };
    const A = { x: 0, y: 0, z: -0.3 },
      B = { x: 0, y: 0, z: 0.4 };
    /** on to second t of the film */
    window.until = (t, script, ball) => {
      while (clock < t - 1e-6) {
        for (; script[told] && script[told][0] <= clock + 1e-6; told++) {
          const [, what, ...a] = script[told];
          if (what === 'cord') cord = [clock, a[0]];
          else actor[what](...a);
        }
        if (cord) actor.pull(Math.min(1, (clock - cord[0]) / cord[1]));
        if (ball) (A.x = Math.sin(clock * 2.6) * 0.8), (A.z = Math.cos(clock * 1.9) * 0.7);
        actor.update(1 / 60, A, B);
        clock += 1 / 60;
      }
    };
    /** one picture of it: yaw, how far round we stand */
    window.look = (yaw, tall, pen, x, y, w, h) => {
      const c = rip.cam,
        q = actor.a.pos,
        H = tall * 0.8 + 0.75,
        far = H / 2 / Math.tan((11 * Math.PI) / 180);
      rip.focus.position.set(q.x, 0.9, q.z);
      c.position.set(q.x + Math.sin(yaw) * far, 0.45 * H + 0.75, q.z + Math.cos(yaw) * far);
      c.up.set(0, 1, 0);
      c.lookAt(q.x, H * 0.45, q.z);
      eye.copy(c.position);
      rip.R.setLens(22, 0);
      rip.step(1e-5);
      const s = rip.R.r.domElement,
        cw = (s.height * w) / h;
      pen.drawImage(s, (s.width - cw) / 2, 0, cw, s.height, x, y, w, h);
    };
  });
  for (const name of (E.DO || 'rip').split(',')) {
    const f = DO[name],
      at = f.at,
      data = await page.eval(
        async ([f, whos, views, w, h, name, down]) => {
          const c = document.createElement('canvas'),
            pen = c.getContext('2d');
          c.width = w * f.at.length;
          c.height = h * views.length * whos.length;
          pen.font = 'bold 12px sans-serif';
          for (const [i, id] of whos.entries()) {
            make(f.kind, id, down === '' ? 1 + (i % 2) : +down);
            for (const [k, t] of f.at.entries()) {
              until(t, f.do, f.ball);
              for (const [v, yaw] of views.entries()) {
                const x = k * w,
                  y = (i * views.length + v) * h;
                look(yaw, actor.tall, pen, x, y, w, h);
                pen.fillStyle = '#1e1b45';
                pen.fillText(k ? t.toFixed(2) : `${name} ${id} ${t.toFixed(2)}`, x + 5, y + 14);
              }
            }
            await new Promise((r) => setTimeout(r));
          }
          return c.toDataURL('image/jpeg', 0.88).split(',')[1];
        },
        [f, whos, views.map((v) => VIEW[v] ?? +v), w, h, name, E.DOWN || ''],
      ),
      file = path.join(out, `${E.NAME ? E.NAME + '-' : ''}${name}.jpg`);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    log(`saved ${file} (${at.length} moments)`);
  }
  log(await page.eval(`String(rip.err || 'ok')`));
};
