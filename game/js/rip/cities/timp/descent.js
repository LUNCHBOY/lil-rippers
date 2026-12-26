// The snowfield challenge. Walking, jumping and sliding down the same slope outside a race stay free.
import { FLAGS, LIMIT, NEED, START, FINISH, Slide, point } from './slalom.js';
const { sin, cos, min, max, exp, abs, round } = Math;
const paint = (c) => ({ m: 'glow', c, s: null, two: 1 });
function flags(out, i) {
  const { radius } = FLAGS[i], finish = i === FLAGS.length - 1,
    c = i % 2 ? '#146eaf' : '#de3541', cream = '#fff6d3', ink = '#32294a';
  for (const sign of [-1, 1]) {
    const x = sign * radius;
    out.rod([x, -0.6, 0], [x, 1.78, 0], 0.043, { m: 'prop', c: ink, s: null, seg: 6 });
    for (const y of [0.15, 0.53, 0.91])
      out.rod([x, y, 0], [x, y + 0.18, 0], 0.047, { ...paint(cream), seg: 6 });
    out.ball([x, 1.81, 0], 0.074, { ...paint('#ffbf33'), seg: 8, rings: 5 });
    const flag = (u, v) => [x + sign * u * 0.68, 1.73 - 0.51 * v - 0.12 * u, 0.12 * u];
    if (finish) {
      for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) {
        const f = (dx, dy) => flag((a + dx) / 4, (b + dy) / 3);
        out.poly([f(0, 0), f(1, 0), f(1, 1), f(0, 1)], paint((a + b) % 2 ? cream : ink));
      }
    } else {
      out.poly([flag(0, 0), flag(1, 0), flag(0.74, 0.5), flag(0, 0.5)], paint(c));
      out.poly([flag(0, 0.5), flag(0.74, 0.5), flag(1, 1), flag(0, 1)], paint(c));
      const mark = (u, v) => { const p = flag(u, v); p[2] -= 0.012; return p; };
      out.poly([mark(0.12, 0.5), mark(0.54, 0.18), mark(0.54, 0.82)], paint(cream));
    }
  }
}
// A pair of golden chevrons points through the next opening. Keep it over the gap, never over the rider.
function marker(out) {
  for (const [z, w, y, c] of [[0, 0.46, 0, '#372b51'], [-0.02, 0.38, 0.06, '#ffd038']]) {
    for (const s of [-1, 1]) {
      out.poly([[0,y,z],[s*w,y+w*0.65,z],[s*w,y+w*1.25,z],[0,y+w*0.6,z]], paint(c));
    }
  }
}
const steerTip = (device) => device === 'touch' ? 'Left thumb to steer' : device === 'pad' ? 'Left stick to steer' : 'Tap A / D to steer';
const driveTip = (device) => device === 'touch' || device === 'pad' ? 'Push up on straights · ease off to turn' : 'Hold W on straights · ease off to turn';

export class Slalom {
  constructor(kit, o) {
    this.kit = kit;
    this.id = 'timp.slide';
    this.name = 'course';
    this.o = o;
    this.state = '';
    this.touch = kit.offer(this.id, 'Snowfield slalom', o.from, 1.65, () => this.begin());
    this.gates = FLAGS.map(({ x, y, z, yaw }, i) => kit.thing(flags, i, [x, y, z], yaw));
    this.mark = kit.thing(marker, 0, [0, 0, 0]);
    this.display();
    this.eye = {};
    this.look = {};
    this.behind = {};
    this.ahead = {};
    this.tip = ['use', 'Push off'];
  }
  begin() {
    const { kit, id } = this, { screen } = kit;
    if (!screen) return;
    if (this.state) this.end();
    this.race = new Slide(Math.random);
    this.gates.forEach((node, i) => {
      const { x, y, z } = this.race.flags[i];
      node?.position.set(x, y, z);
    });
    this.state = 'set';
    this.tip[1] = 'Push off';
    this.feedback = 0;
    this.ready = false;
    this.best = kit.store.best(id);
    const { body, view, parts } = screen;
    body.put(...START);
    view.yaw = START[3];
    view.pitch = -0.4;
    view.snap();
    this.pose = body.act('slide', { seat: 0.16, back: 0.18, with: { whee: 0, lean: 0 } });
    this.display();
    this.camera(0);
    this.shot = view.rig.request({ from: () => this.eye, look: () => this.look, fov: 59, blend: 0.25, maxTime: 1e6, priority: 4 });
    screen.take(this);
    screen.mount(this);
    parts.hands.play(true);
    this.tally = kit.tally({
      title: 'Snowfield slalom', goal: `Pass ${NEED} of ${FLAGS.length} gates`,
      secs: LIMIT, best: this.best ? this.best + 's' : null, tip: driveTip(parts.hands.device),
    });
    this.tally.controls(steerTip(parts.hands.device));
    this.score();
    kit.sound('ready');
  }
  score() {
    const { made, i } = this.race;
    this.tally.score(`${made} / ${FLAGS.length}`);
    if (made >= NEED) this.tally.goal('Reach the finish before time runs out');
    else if (i > made) this.tally.goal(i === FLAGS.length - 1 ? 'Get the last gate!' : 'No misses left · pass every remaining gate');
  }
  hands() {
    return true;
  }
  press(what) {
    if (what === 'no' || what === 'pause') this.end();
    else if (what === 'use') {
      if (this.state === 'set') this.state = 'run';
      else this.begin();
    }
    return true;
  }
  hint() {
    return this.state === 'run' ? null : this.tip;
  }
  // Roam calls carry instead of walking. Keep the hands, the body and the rig on the same clock.
  carry(dt, hands, screen) {
    const g = this.race, { mx, mz, device } = hands;
    this.tally.controls(steerTip(device));
    if (this.state === 'set') {
      this.tally.note(driveTip(device));
      // Wait for the approach keys and the touch that opened the race to be released.
      if (!hands.held && abs(mx) < 0.2 && abs(mz) < 0.2) this.ready = true;
      if (this.ready && (hands.hit || abs(mx) > 0.2 || mz > 0.2)) this.state = 'run';
    }
    if (this.state === 'run') {
      const i = g.i, made = g.made;
      g.step(dt, mx, mz);
      this.feedback -= dt;
      if (g.i !== i) {
        const pass = g.made > made, { x, y, z } = g.flags[i];
        if (pass) {
          this.kit.sound('gate', { n: g.made });
          this.kit.moment.small([x, y + 0.85, z]);
        } else {
          this.kit.sound('late');
          screen.parts.hands.rumble(0.22, 0.18, 120);
        }
        this.tally.note(pass ? `Gate ${g.i} cleared!` : 'Missed! Speed lost');
        this.feedback = 0.65;
        this.score();
      }
      if (this.feedback <= 0) this.tally.note(driveTip(device));
      this.tally.time(LIMIT - g.t, LIMIT - g.t < 4);
      this.display();
    }
    if (this.pose) {
      this.pose.with.lean = -g.turn * 0.35;
      this.pose.with.whee = min(1, g.air * 2);
    }
    screen.body.carry(dt, g.p);
    this.camera(dt);
    if (g.done) this.finish();
  }
  display() {
    const g = this.state === 'run' || this.state === 'set' ? this.race : null;
    this.gates.forEach((node, i) => {
      if (node) node.visible = g ? i >= g.i && i < g.i + 3 : i === 0;
    });
    if (!this.mark) return;
    const next = g && g.flags[g.i];
    this.mark.visible = !!next;
    if (next) {
      this.mark.position.set(next.x, next.y + 1.15 + 0.09 * sin(g.t * 7), next.z);
      this.mark.rotation.y = next.yaw;
    }
  }
  camera(dt) {
    const { eye, look, race: g } = this, { p, d } = g,
      back = point(max(0, d - 2.85), 0, this.behind),
      front = point(min(FINISH, d + 2), 0, this.ahead),
      yaw = 0.45 * back.yaw + 0.55 * front.yaw,
      x = 0.58 * p.x + 0.42 * (front.x - 2 * sin(yaw)),
      z = 0.58 * p.z + 0.42 * (front.z - 2 * cos(yaw)),
      desired = max(back.y + 2.5, p.y + 3.35, START[1] + 4.8 - d);
    eye.x = x - sin(yaw) * 2.85;
    eye.z = z - cos(yaw) * 2.85;
    eye.y = dt ? eye.y + (desired - eye.y) * (1 - exp(-10 * dt)) : desired;
    look.x = x + sin(yaw) * 0.76;
    look.z = z + cos(yaw) * 0.76;
    look.y = p.y + 1.16;
  }
  finish() {
    const { kit, id, race: g } = this;
    this.state = 'over';
    this.tip[1] = 'Race again';
    this.left = 6;
    this.unmount();
    let result = g.t >= LIMIT ? 'Time up' : `Missed ${g.i - g.made} gates`;
    if (g.won) {
      const { x, y, z } = g.p;
      const seconds = round(g.t * 100) / 100;
      kit.store.best(id, seconds, true);
      if (!kit.won(id, [x, y + 0.6, z])) {
        kit.sound('finish');
        kit.cheer('pump', 1.2);
      }
      result = `${g.made === FLAGS.length ? 'Perfect' : 'Finished'} in ${seconds.toFixed(2)} s`;
    } else {
      this.tally.note(g.t >= LIMIT ? 'Push forward for speed' : 'Use short turns to steer between the flags');
      if (g.t >= LIMIT) kit.sound('late');
    }
    this.tally.end(g.won, result, g.won ? kit.store.best(id) + 's' : null);
  }
  step(dt, me, screen) {
    if (this.state !== 'over') return;
    const { act } = screen.parts.hands;
    if ((this.left -= dt) <= 0 || (this.left < 5.5 && (abs(act.mx) + abs(act.mz) > 0.2 || act.jump))) this.end();
  }
  unmount() {
    if (!this.shot) return;
    const { screen } = this.kit, { p, won } = this.race;
    this.shot.end(0.001);
    this.shot = null;
    this.display();
    screen.mount(null, this);
    screen.parts.hands.play(false);
    screen.body.act(null);
    if (won) screen.body.put(p.x, p.y, p.z, p.yaw);
    else screen.body.put(...START);
    screen.view.yaw = won ? p.yaw : START[3];
    screen.view.pitch = -0.15;
    screen.view.snap();
  }
  alight() {
    this.end();
  }
  end() {
    if (!this.state) return;
    this.unmount();
    this.state = '';
    this.display();
    this.tally.close();
    this.kit.screen?.free(this);
  }
  leave() {
    this.end();
  }
}
