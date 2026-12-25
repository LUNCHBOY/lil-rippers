// A run through a place: from a start through gates, in their order, before the clock is out.
//
//   L.course(id, { from: [x, y, z, yaw], words: 'Run', gates: [[x, y, z, r], ..], secs, draw(out, i) | node(i), pass(i, node), next(i, node),
//                  ride: 'id of a ride' })
//
// You stand at the start and nothing runs yet: the clock begins with your first step. E at any time, and you stand there again. Whoever
// walks away or lets the time run out is simply walking about. With `ride` you begin in that boat, and E puts both of you back.
// The gate that comes next waves, so nobody needs an arrow. draw, node: the thing at each gate, hung at its place
const { hypot, abs, sin, exp } = Math,
  STAY = 5; // seconds "Again" stands there after the end
export class Course {
  constructor(kit, id, o) {
    Object.assign(this, { kit, id, o, i: 0, t: 0, state: '', left: 0 });
    this.words = o.words || 'Run';
    this.low = true;
    this.gates = o.gates.map((p, i) => ({ p, r: p[3] || 1.2, g: kit.thing(o.draw, i, p, p[4] || 0), a: 0, hop: 9 }));
    this.touch = kit.offer(id, this.words, o.from, o.r || 1.3, () => this.begin());
    this.name = 'course';
    this.tip = ['use', 'Again'];
  }
  begin() {
    const { kit, o } = this,
      { screen } = kit,
      [x, y, z, yaw = 0] = o.from;
    if (!screen) return;
    if (o.ride) {
      const ride = kit.rides.get(o.ride);
      if (!ride) return void console.warn(`${this.id}: no ride ${o.ride}`);
      ride.to(x, y, z, yaw);
      ride.on || ride.board(0);
    } else {
      screen.body.put(x, y, z, yaw);
    }
    screen.view.yaw = yaw;
    screen.view.pitch = -0.02;
    screen.view.snap();
    this.i = this.t = 0;
    this.state = 'set';
    for (const q of this.gates) q.hop = 9;
    this.tally?.close();
    this.tally = kit.tally({ secs: o.secs, best: kit.store.best(this.id) ?? undefined });
    this.tally.time(o.secs);
    kit.sound('ready');
    screen.take(this);
    o.next?.(0, this.gates[0].g);
  }
  /** roam asks with every picture: nothing of ours stops you from running */
  hands() {
    return false;
  }
  press(what) {
    if (what !== 'use') return false;
    this.begin();
    return true;
  }
  hint() {
    // while you run nothing is written there: it comes when the time is out, or when you stand about
    return this.state === 'over' || this.still > 2.5 ? this.tip : null;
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
    this.still = hypot(me.vx, me.vz) < 0.4 ? (this.still || 0) + dt : 0;
    if (this.state === 'set') {
      if (hypot(me.x - x, me.z - z) < 0.3) return;
      this.state = 'run';
    }
    this.t += dt;
    this.tally.time(Math.max(0, o.secs - this.t), o.secs - this.t < 5);
    const q = gates[this.i],
      [gx, gy, gz] = q.p;
    if (hypot(me.x - gx, me.z - gz) < q.r && abs(me.y - gy) < (o.high || 1.7)) {
      q.hop = 0;
      o.pass?.(this.i, q.g);
      this.i++;
      if (this.i === gates.length) return this.won(q.p);
      this.kit.sound('gate', { n: this.i });
      this.kit.moment.small([gx, me.y + 1, gz]);
      o.next?.(this.i, gates[this.i].g);
    } else if (this.t > o.secs) {
      this.kit.sound('late');
      this.tally.end(false);
      this.over();
    }
  }
  won(at) {
    const { kit } = this,
      { me } = kit.screen;
    kit.store.best(this.id, Math.round(this.t * 100) / 100, true);
    this.tally.end(true);
    if (!kit.won(this.id, [me.x, me.y + 0.3, me.z])) {
      kit.sound('finish');
      kit.moment.small([at[0], me.y + 1, at[2]]);
      kit.cheer('pump', 1.2);
    }
    this.over();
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
