// The snowfield challenge. Walking, jumping and sliding down the same slope outside a race stay free.
import { START, FINISH, Slide, point, lane, fork, half } from './slalom.js';
import { ground, CELL } from './beds.js';
const { sin, cos, min, max, exp, abs, round } = Math;
const paint = (c) => ({ m: 'glow', c, s: null, two: 1 });
function flags(out, i) {
  const finish = !!i, radius = finish ? 1.18 : 1.9,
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
// Follow the terrain instead of stretching a single flat decal across the slope.
function ribbon(out) {
  // Match the triangle diagonals in land.js, including the steep bank at the lake.
  const grid = new Map();
  const height = (i, j) => {
    const key = i * 1000 + j;
    if (!grid.has(key)) grid.set(key, ground(i * CELL, j * CELL));
    return grid.get(key);
  };
  const surface = (p) => {
    const i = Math.floor(p.x / CELL), j = Math.floor(p.z / CELL);
    const x = p.x / CELL - i, z = p.z / CELL - j;
    const y = height(i, j) * (1 - max(x,z)) + height(i + 1, j + 1) * min(x,z)
      + abs(x-z) * (x > z ? height(i + 1, j) : height(i, j + 1));
    return max(p.y, y);
  };
  for (const alt of [false, true]) {
    const start = alt ? 14.6 : 0, end = alt ? 23.3 : FINISH;
    const slices = Math.ceil((end - start) / 0.14);
    const band = (d, u) => {
      const center = alt ? fork(d) ?? lane(d) : lane(d), w = alt ? 0.18 : half(d);
      const p = point(d, center + u * w);
      return [p.x, surface(p) + (alt ? 0.091 : 0.082), p.z];
    };
    for (let i = 0; i < slices; i++) {
      const a = start + (end - start) * i / slices, b = start + (end - start) * (i + 1) / slices;
      for (const [u, v, color] of [[-1,-0.89,'#286eb2'], [-0.89,0,'#63c9ed'], [0,0.89,'#76d3ed'], [0.89,1,'#286eb2']]) {
        out.poly([band(a,u), band(a,v), band(b,v), band(b,u)], paint(color));
      }
    }
  }
}
// A toy fox clinging to a red sled. Its pennant stays above the lip when its runners disappear.
function sled(out) {
  const prop = (c) => ({ m: 'prop', c, s: null });
  const red = '#df3144', gold = '#ffb531', white = '#fff5dd', fur = '#dd6333', black = '#322337';
  for (const s of [-1,1]) {
    out.box([s * 0.24, 0.09, 0], [0.052, 0.16, 1.1], prop(black));
    out.rod([s * 0.24, 0.07, 0.5], [s * 0.24, 0.24, 0.68], 0.035, prop(gold));
  }
  out.box([0, 0.19, 0], [0.67, 0.14, 1.11], prop(red));
  out.box([0, 0.24, -0.5], [0.63, 0.055, 0.14], prop(gold));
  const ball = (p, r, c) => out.ball(p, r, { ...prop(c), seg: 9, rings: 6 });
  ball([0,0.41,0], 0.25, fur);
  ball([0,0.69,0.1], 0.29, fur);
  ball([0,0.62,0.29], 0.16, white);
  ball([0,0.64,0.44], 0.05, black);
  for (const s of [-1,1]) {
    out.lathe([s * 0.18, 0.8, 0.09], [[0.14,0], [0.08,0.18,black], [0.01,0.31,black]], { ...prop(fur), seg: 5 });
    ball([s * 0.145,0.7,0.336], 0.03, black);
  }
  out.lathe([0,0.42,0.04], [[0.21,0], [0.27,0.05], [0.24,0.12]], { ...prop(red), seg: 9 });
  ball([0,0.43,-0.22], 0.15, fur);
  ball([0.06,0.51,-0.32], 0.108, white);
  out.rod([0.33,0.19,-0.39], [0.33,1.43,-0.39], 0.018, prop(black));
  out.poly([[0.33,1.43,-0.39], [0.33,1.14,-0.39], [0.69,1.29,-0.39]], paint(red));
}
const steerTip = (device) => device === 'touch' ? 'Drag to carve' : device === 'pad' ? 'Stick to carve' : 'A / D carve';
const driveTip = (device) => device === 'touch' || device === 'pad' ? 'Push up for speed' : 'Hold W for speed';

export class Slalom {
  constructor(kit, o) {
    this.kit = kit;
    this.id = 'timp.slide';
    this.name = 'course';
    this.o = o;
    this.state = '';
    this.touch = kit.offer(this.id, 'Race the red sled', o.from, 1.65, () => this.begin());
    this.start = kit.thing(flags, 0, START, START[3]);
    const end = point(FINISH, 0);
    this.line = kit.thing(flags, 1, [end.x, end.y, end.z], end.yaw);
    this.sled = kit.thing(sled, 0, START);
    this.track = kit.thing(ribbon, 0, [0, 0, 0]);
    this.other = {};
    this.foxFront = {};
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
    this.race = new Slide();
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
      title: 'Race the red sled', goal: 'Blue ice is fast · Powder slows you',
      best: this.best ? this.best + 's' : null, tip: driveTip(parts.hands.device),
    });
    this.tally.controls(steerTip(parts.hands.device));
    this.score();
    kit.sound('ready');
  }
  score() {
    const g = this.race, gap = g.d - g.fox;
    this.tally.score(abs(gap) < 0.1 ? 'Even' : `${abs(gap).toFixed(1)} m ${gap > 0 ? 'ahead' : 'behind'}`);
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
      const onIce = g.grip > 0.5;
      g.step(dt, mx, mz);
      this.feedback -= dt;
      if (onIce !== (g.grip > 0.5) && this.feedback <= 0) {
        if (onIce) screen.parts.hands.rumble(0.18, 0.1, 95);
        else this.kit.sound('gate', { n: 2 });
        this.feedback = 0.35;
      }
      this.score();
      this.tally.goal(`${Math.ceil(FINISH - g.d)} m to finish · ${g.air ? 'Airborne' : g.grip > 0.5 ? 'Fast ice' : 'Powder slows you'}`);
      this.tally.note(driveTip(device));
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
    if (this.start) this.start.visible = !g || !g.d;
    if (this.track) this.track.visible = !!g;
    if (this.line) this.line.visible = !!g;
    if (!this.sled) return;
    this.sled.visible = !!g;
    if (g) {
      const p = point(g.fox, 0.75, this.other);
      this.sled.position.set(p.x, p.y + 0.075, p.z);
      const drop = p.y - point(min(g.fox + 0.55, FINISH), 0.75, this.foxFront).y;
      this.sled.rotation.set(Math.atan2(drop, 0.55), p.yaw, 0, 'YXZ');
    }
  }
  camera(dt) {
    const { eye, look, race: g } = this, { p, d } = g,
      back = point(max(0, d - 2.85), 0, this.behind),
      front = point(min(FINISH, d + 2), 0, this.ahead),
      yaw = 0.45 * back.yaw + 0.55 * front.yaw,
      x = 0.58 * p.x + 0.42 * (front.x - 2 * sin(yaw)),
      z = 0.58 * p.z + 0.42 * (front.z - 2 * cos(yaw)),
      desired = max(back.y + 3.1, p.y + 3.7, START[1] + 5.1 - d + min(1.5, d * 0.5));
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
    let result = `The fox won by ${(FINISH - g.d).toFixed(1)} m`;
    if (g.won) {
      const { x, y, z } = g.p;
      const seconds = round(g.t * 100) / 100;
      kit.store.best(id, seconds, true);
      if (!kit.won(id, [x, y + 0.6, z])) {
        kit.sound('finish');
        kit.cheer('pump', 1.2);
      }
      result = `Won by ${(FINISH - g.fox).toFixed(1)} m · ${seconds.toFixed(2)} s`;
    } else {
      this.tally.note('Cut back to blue ice and push forward');
      kit.sound('late');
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
