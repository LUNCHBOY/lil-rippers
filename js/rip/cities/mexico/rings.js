// A fairground game on the kiosco. Five throws, one ring per peg.
const { sin, cos, PI, abs, hypot, min, max } = Math;
const pegs = [-1.02, 0, 1.02],
  line = -31.14,
  stage = -35;
function hoop(out, c) {
  const p = (i) => [0.289 * cos((i * PI) / 12), 0, 0.289 * sin((i * PI) / 12)];
  for (let j = 0; j < 24; j++)
    out.rod(p(j), p(j + 1), 0.037, { m: 'glow', c: j % 4 ? c : '#fffde4', s: null, seg: 6, open: 1 });
}
export function rings(L) {
  const kit = L.secrets;
  const model = (x, y, z, c) => {
    const g = L.put((o) => hoop(o, c), [x, y, z]);
    g.traverse((m) => (m.castShadow = false));
    return g;
  };
  const target = model(stage, 1.54, 0, '#acfffa'),
    ring = model(line, 0.98, 0, '#fee342'),
    prizes = pegs.map((z) => model(stage, 0.94, z, '#fee342'));
  target.visible = ring.visible = false;
  const idle = () => {
    prizes.forEach((g, i) => {
      g.position.set(stage + 0.33, 0.947 + 0.085 * i, 0);
      g.rotation.x = 0;
      g.visible = true;
    });
  };
  idle();
  let active = false,
    time,
    tries,
    score,
    shot,
    tally,
    arm,
    flight,
    offset,
    hit,
    finish = 0,
    best = 0;
  const game = {
    name: 'rings',
    hands(a) {
      if (a.jump || hypot(a.mx, a.mz) > 0.3) {
        game.end();
        return false;
      }
      return true;
    },
    hint: () => (flight < 0 && !finish ? ['use', 'Toss ring'] : null),
    press(action) {
      if (action === 'pause') {
        game.end();
        return true;
      }
      if (action !== 'use') return false;
      if (flight >= 0 || finish) return true;
      offset = target.position.z;
      hit = pegs.findIndex((z, i) => abs(z - offset) < 0.206 && !prizes[i].visible);
      flight = 0;
      arm?.let();
      tries++;
      kit.sound('pick');
      return true;
    },
    end() {
      if (!active) return;
      active = false;
      kit.screen?.free(game);
      kit.screen?.body.act(null);
      shot?.end(0.24);
      ring.visible = target.visible = false;
      idle();
      if (!finish) tally.close();
    },
    leave() {
      game.end();
    },
  };

  L.touch('market-rings', 'Play ring toss', [line, 0.53, 0], 1.72, () => {
    const s = kit.screen;
    if (!s || active) return;
    active = true;
    time = score = tries = finish = 0;
    flight = -1;
    s.body.put(line, 0, 0, -PI / 2);
    s.view.yaw = -PI / 2;
    s.view.pitch = -0.1;
    s.take(game);
    arm = s.body.act('toss', { with: { wind: 0.72 } });
    shot = s.view.rig.request({
      from: { x: -28.95, y: 3.36, z: -0.23 },
      look: { x: -34.12, y: 1.12, z: 0 },
      fov: 41,
      blend: 0.29,
      maxTime: 120,
      priority: 3,
    });
    prizes.forEach((g) => (g.visible = false));
    tally = kit.tally({
      title: 'Ring toss',
      goal: 'Land a ring on each peg',
      tip: 'Throw when the blue hoop lines up · Move to leave',
      best: best ? best + ' / 3' : null,
    });
    tally.score('0 / 3 · 5 rings');
  });
  kit.list.push({
    leave: game.leave,
    step(dt) {
      if (!active) return;
      if (finish) {
        finish -= dt;
        if (finish <= 0) game.end();
        return;
      }
      if (!shot.alive) {
        game.end();
        return;
      }
      time += dt * (1.82 + score * 0.126);
      target.visible = flight < 0;
      if (flight < 0) {
        target.position.z = 1.37 * sin(time);
        ring.visible = true;
        const h = kit.screen?.body.a?.tall || 1.6;
        ring.position.set(line - 0.32, h * 0.54, 0.33);
        ring.rotation.x = 0.33;
        return;
      }
      flight += dt;
      const u = min(1, max(0, (flight - 0.16) / 0.82)),
        z = hit < 0 ? offset : pegs[hit];
      ring.position.set(line - 0.32 + (stage - line + 0.32) * u, 0.94 + 4.8 * u * (1 - u), 0.33 + (z - 0.33) * u);
      ring.rotation.x = 0.33 * (1 - u);
      ring.rotation.y = 10 * u;
      if (u < 1) return;
      if (hit >= 0) {
        prizes[hit].position.set(stage, 0.941, pegs[hit]);
        prizes[hit].visible = true;
        score++;
        kit.moment.small([stage, 1.34, pegs[hit]]);
        kit.sound('gate', { n: score });
      } else kit.sound('late');
      flight = -1;
      ring.visible = false;
      tally.score(score + ' / 3 · ' + (5 - tries) + (tries === 4 ? ' ring' : ' rings'));
      if (score === 3 || tries === 5) {
        finish = 1.65;
        best = max(best, score);
        if (score === 3) kit.moment.big([stage, 1.42, 0]);
        kit.sound(score === 3 ? 'won' : 'step');
        tally.end(
          score === 3,
          score === 3 ? 'All three in ' + tries + ' throws!' : score + ' of 3 pegs',
          best + ' / 3',
        );
      } else tally.goal(hit >= 0 ? 'Go for an empty peg!' : 'Watch the blue hoop');
    },
  });
}
