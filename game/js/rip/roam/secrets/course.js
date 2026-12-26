// A run through a place: from a start through gates, in their order, before the clock is out.
//
//   L.course(id, { from: [x, y, z, yaw], words: 'Run', gates: [[x, y, z, r], ..], secs, draw(out, i) | node(i), pass(i, node), next(i, node),
//                  ride: 'id of a ride', goal: '...', tips: [first gate hint, second gate hint, ...] })
//
// You stand at the start and nothing runs yet: the clock begins with your first step. E at any time, and you stand there again. Whoever
// walks away or lets the time run out is simply walking about. With `ride` you begin in that boat, and E puts both of you back.
// Gate numbers follow the real openings. Splits compare against your fastest complete run in this visit.
import { secret } from '../../secrets/index.js';
const { hypot, abs, sin, exp, min, max } = Math,
  STAY = 5; // seconds "Again" stands there after the end
const ROUTES = {
  'alley.run': 'Follow the cats in order',
  'mexico.run': 'Jump the gaps between rooftops',
  'orem.run': 'Sprint through the mall gates',
  'malibu.run': 'Round the point and double back',
  'anatolia.run': 'Follow the horseshoes downhill',
  'leshan.run': 'Take the stairs through each arch',
  'cuando.reeds': 'Paddle under each lantern to Angola',
  'marseille.run': 'Jump from boat to boat',
  'seattle.run': 'Follow the gates down the trail',
  'met.run': 'Run through the wreaths in order',
};
const SPRINT = { keys: 'Shift to sprint · Space to jump', pad: 'ZL to sprint · A to jump', touch: 'Drag farther to sprint · Tap Jump' };
const SLIDE = { keys: 'Shift to sprint · Q to slide', pad: 'ZL to sprint · B to slide', touch: 'Drag farther to sprint · Tap Slide' };
const PADDLE = { keys: 'W paddle · A / D steer · Shift for speed', pad: 'Left stick to steer · ZL for speed', touch: 'Drag up to paddle · Left or right to steer' };
export class Course {
  constructor(kit, id, o) {
    Object.assign(this, { kit, id, o, i: 0, t: 0, state: '', left: 0 });
    this.words = o.words || 'Run';
    this.low = true;
    this.gates = o.gates.map((p, i) => ({ p, r: p[3] || 1.2, g: kit.thing(o.draw, i, p, p[4] || 0), a: 0, hop: 9 }));
    this.touch = kit.offer(id, this.words, o.from, o.r || 1.3, () => this.begin());
    this.name = 'course';
    this.tip = ['use', 'Retry'];
  }
  begin() {
    const { kit, o } = this,
      { screen } = kit,
      [x, y, z, yaw = 0] = o.from;
    if (!screen) return;
    if (o.ride) {
      const ride = this.ride = this.ride?.on ? this.ride : o.available?.() || kit.rides.get(o.ride);
      if (!ride) return void console.warn(`${this.id}: no ride ${o.ride}`);
      if (ride.by) return kit.sound('deny');
      ride.to(x, y, z, yaw);
      ride.s.spin = ride.s.jam = ride.s.boost = 0;
      ride.on || ride.board(0);
      ride.turned = yaw;
    } else {
      screen.body.put(x, y, z, yaw);
    }
    screen.view.yaw = yaw;
    screen.view.pitch = o.ride ? -0.22 : -0.12;
    screen.view.snap();
    this.i = this.t = this.still = 0;
    this.splits = [];
    this.device = '';
    this.split = '';
    this.recovered = 0;
    this.best = kit.store.best(this.id);
    this.goal = o.goal || ROUTES[this.id] || 'Clear the gates in order';
    this.state = 'set';
    for (const q of this.gates) q.hop = 9;
    this.tally?.close();
    this.tally = kit.tally({
      secs: o.secs, best: this.best ? this.best + 's' : null,
      title: secret(this.id)?.name || this.words, goal: o.tips?.[0] || this.goal,
      tip: 'Move to start the clock',
    });
    this.tally.score('0 / ' + this.gates.length);
    kit.sound('ready');
    screen.take(this);
    o.next?.(0, this.gates[0].g);
  }
  /** roam asks with every picture: nothing of ours stops you from running */
  hands(a) {
    if (this.device !== a.device && this.state !== 'over') this.guide(a.device);
    return false;
  }
  guide(device) {
    const tips = this.ride ? PADDLE : this.i === this.o.slideAt ? SLIDE : SPRINT;
    this.device = device;
    const input = device === 'mouse' ? 'keys' : device;
    this.tally.controls(this.o.controls?.[input] || tips[input] || tips.keys);
  }
  press(what) {
    if (what === 'pause') {
      this.tally.close();
      this.stop();
      return true;
    }
    if (what !== 'use') return false;
    this.begin();
    return true;
  }
  hint() {
    // while you run nothing is written there: it comes when the time is out, or when you stand about
    return this.state === 'over' || this.state === 'run' && (this.still > 1 || this.device === 'touch') ? this.tip : null;
  }
  point(p, target) {
    const cam = this.kit.app.cam;
    if (!cam) return;
    const [x, y, z] = target,
      v = (this.pin ||= cam.position.clone()).set(x, y + (this.ride ? 2.64 : 2.1), z).project(cam),
      // In a fixed overview the player can run towards the camera with the
      // next gate still in full view. Only the actual camera knows what's behind.
      behind = v.z > 1 || v.z < -1,
      right = behind ? v.x < 0 : v.x > 0,
      side = behind ? (right ? 'right' : 'left') : v.x > 0.9 ? 'right' : v.x < -0.9 ? 'left' : '',
      left = side ? (side === 'left' ? 5 : 95) : 50 + v.x * 50,
      top = side ? 48 : min(78, max(14, 50 - v.y * 50));
    this.tally.mark(left, top, this.i + 1, side);
    if (this.state !== 'run') return;
    const dy = y - p.y,
      help = behind ? 'Turn back for gate ' + (this.i + 1) :
        dy > 1.6 ? 'Gate above · Climb up' : dy < -2 ? 'Gate below · Head down' : this.split;
    this.tally.note(this.t < this.recovered ? 'Back at the last gate · +3s' : help);
  }
  step(dt, me, screen) {
    const { o, gates } = this;
    for (let i = 0; i < gates.length; i++) {
      const q = gates[i];
      q.g ||= o.node?.(i) || null;
      if (!q.g || o.next) continue;
      // the next one waves, the one just passed swings out
      const want = this.state === 'set' || this.state === 'run' ? (i === this.i ? 1 : 0) : 0;
      q.a += (want - q.a) * (1 - exp(-5 * dt));
      q.hop += dt;
      const s = q.a * 0.16 * sin(this.kit.t * 6) + 0.4 * sin(q.hop * 13) * exp(-q.hop * 2.6);
      if (abs(s) > 1e-4 || q.moved) (q.g.rotation.z = s), (q.moved = abs(s) > 1e-4);
    }
    if (!this.state) return;
    const [x, , z] = o.from;
    if (this.state === 'over') {
      if ((this.left -= dt) < 0) this.stop();
      return;
    }
    const p = this.ride?.s || me;
    this.still = hypot(p.vx, p.vz) < 0.4 ? this.still + dt : 0;
    if (this.state === 'set') {
      if (hypot(p.x - x, p.z - z) < 0.3) return this.point(p, gates[0].p);
      this.state = 'run';
    }
    this.t += dt;
    // High courses can provide flat checkpoints with a facing direction.
    // Only a drop to the floor below counts. A short jump still plays out.
    if (o.recoverBelow != null && p.y < o.recoverBelow && this.t + 3 < o.secs) {
      const [x, y, z, , yaw] = this.i ? gates[this.i - 1].p : [...o.from.slice(0, 3), 0, o.from[3]];
      screen.body.put(x, y, z, yaw);
      screen.view.yaw = yaw;
      screen.view.snap();
      this.t += 3;
      this.recovered = this.t + 1.6;
      this.kit.sound('late');
    }
    this.tally.time(Math.max(0, o.secs - this.t), o.secs - this.t < 5);
    const q = gates[this.i],
      [gx, gy, gz] = q.p;
    if (this.t > o.secs) {
      this.kit.sound('late');
      this.tally.note('Retry to return to the start');
      this.tally.end(false, 'Time up · Reached ' + this.i + ' of ' + gates.length);
      return this.over();
    }
    if (hypot(p.x - gx, p.z - gz) < q.r && abs(p.y - gy) < (o.high || 1.7)) {
      q.hop = 0;
      o.pass?.(this.i, q.g);
      this.splits.push(this.t);
      const diff = this.t - this.fastest?.[this.i];
      this.split = this.fastest ? Math.abs(diff).toFixed(1) + 's ' + (diff <= 0 ? 'ahead' : 'behind') + ' this visit' : '';
      this.i++;
      this.tally.score(this.i + ' / ' + gates.length);
      if (this.i === gates.length) return this.won(q.p);
      this.kit.sound('gate', { n: this.i });
      this.kit.moment.small([gx, me.y + 1, gz]);
      o.next?.(this.i, gates[this.i].g);
      this.tally.goal(o.tips?.[this.i] || this.goal);
      this.guide(this.device);
    }
    this.point(p, gates[this.i].p);
  }
  won(at) {
    const { kit } = this,
      { me } = kit.screen;
    const seconds = Math.round(this.t * 100) / 100;
    if (!this.fastest || this.t < this.fastest.at(-1)) this.fastest = this.splits;
    kit.store.best(this.id, seconds, true);
    this.tally.end(true, 'Finish · ' + seconds.toFixed(2) + 's', kit.store.best(this.id) + 's');
    if (!kit.won(this.id, [me.x, me.y + 0.3, me.z])) {
      kit.sound('finish');
      kit.moment.small([at[0], me.y + 1, at[2]]);
      kit.cheer('pump', 1.2);
    }
    if (this.ride) this.stop();
    else this.over();
  }
  over() {
    this.state = 'over';
    this.left = STAY;
  }
  stop() {
    this.state = '';
    this.still = 0;
    this.kit.screen?.free(this);
  }
  /** somebody else takes over, or the place is left */
  end() {
    if (this.state !== 'over') this.tally?.close();
    this.state = '';
  }
  leave() {
    if (this.state) this.end();
  }
}
