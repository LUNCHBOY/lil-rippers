// Aim directly at the painted corner. The keeper sweeps across the line.
// The instant a kick leaves the boot the keeper commits and the shot is fixed.
import { disc, flat } from '../kit/draw.js';
import { tapPlane } from '../../roam/secrets/tap.js';
import { GOAL, BALL } from './plan.js';
import { C } from './look.js';
const { sin, cos, hypot, PI, min, max, abs } = Math;
export const WANT = 4, SHOTS = 5, SECS = 13, R = 0.32, REACH = 0.68;
const FLIGHT = 0.24;
export class Shots {
  constructor(random = Math.random) {
    this.random = random;
    this.n = this.goals = this.points = 0;
    this.side = random() < 0.5 ? 1 : -1;
    this.next();
  }
  next() {
    this.x = this.age = this.flight = 0;
    this.y = 1;
    this.side *= -1;
    this.phase = this.random() * 2 * PI;
    this.sweep = 1.8 + this.random() * 2.55;
    this.high = this.n % 2 ? !this.high : this.random() < 0.5;
    this.target();
  }
  target() {
    const t = this.phase + this.age * (1.1 + 0.32 * this.n);
    // A stationary first target teaches the kick. Later marks slide along
    // the goal edge, sometimes behind the keeper's outstretched gloves.
    this.tx = this.side * (1.06 + (this.n ? 0.24 * sin(t) : 0));
    this.ty = 0.99 + (this.high ? 1 : -1) * (0.43 + (this.n ? 0.17 * cos(t) : 0));
    this.keeper = this.n ? this.side * 1.13 * sin(this.sweep - this.age * (2.9 + 0.27 * this.n)) : -this.side * 0.76;
  }
  get saved() { return abs(this.x - this.keeper) <= REACH; }
  get inside() { return !this.saved && hypot(this.x - this.tx, this.y - this.ty) <= R; }
  step(dt, hands) {
    if (this.over) return;
    if (this.flight) {
      const was = this.flight;
      this.flight += dt;
      if (was < FLIGHT && this.flight >= FLIGHT) {
        this.n++;
        if (!this.inside) {
          if (this.saved) return 'Saved · wait for a gap';
          const dx = this.x - this.tx, dy = this.y - this.ty;
          return abs(dx) > abs(dy) ? dx < 0 ? 'Left of the mark' : 'Right of the mark' : dy < 0 ? 'Too low' : 'Too high';
        }
        this.goals++;
        const bull = hypot(this.x - this.tx, this.y - this.ty) <= R * 0.36;
        this.points += bull ? 150 : 100;
        return bull ? 'Bullseye! +150' : 'Goal! +100';
      }
      if (this.flight > 0.54) {
        if (this.goals >= WANT || this.goals + SHOTS - this.n < WANT) this.over = true;
        else this.next();
      }
      return;
    }
    this.age += dt;
    // Commit against the keeper and target in the last visible picture.
    if (!hands.hit) this.target();
    this.x = max(-1.58, min(1.58, this.x + hands.mx * dt * 2.65 + (hands.dx || 0) * 3));
    this.y = max(0.13, min(1.94, this.y + hands.mz * dt * 2.2 - (hands.dy || 0) * 3));
    if (hands.hit) {
      this.flight = dt;
      return 'kick';
    }
  }
}

// Padded training dummy on a rail. The gloves mark the exact width it saves.
function keeper(out) {
  const paint = (c) => ({ m: 'glow', c, s: null, seg: 10 });
  out.ball([0, 1.54, 0], 0.205, paint('#8a5039'));
  out.ball([0, 1.64, -0.02], 0.19, paint(C.navy));
  out.rod([0, 0.73, 0], [0, 1.32, 0], 0.235, paint('#177682'));
  out.box([0, 0.68, 0], [0.46, 0.22, 0.34], paint(C.navy));
  for (const side of [-1, 1]) {
    out.rod([side * 0.12, 0.65, 0], [side * 0.28, 0.16, 0], 0.084, paint('#8a5039'));
    out.ball([side * 0.28, 0.12, 0.035], 0.104, paint(C.navy));
    out.rod([side * 0.12, 1.18, 0], [side * 0.53, 1.29, 0], 0.082, paint('#177682'));
    out.ball([side * (REACH - 0.13), 1.32, 0], 0.13, paint(C.cream));
    out.ball([side * 0.069, 1.55, 0.19], 0.027, paint(C.navy));
    out.rod([side * REACH, 0.06, -0.17], [side * REACH, 1.85, -0.17], 0.018, paint(C.red));
  }
  out.rod([-REACH, 0.06, -0.17], [REACH, 0.06, -0.17], 0.04, paint(C.red));
}

export function football(L) {
  const [gx, , gz] = GOAL, [bx, by, bz] = BALL;
  const ball = L.put((out) => {
    out.ball([0, 0, 0], 0.13, { m: 'wall', c: C.cream, s: null, seg: 12, rings: 8 });
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3;
      out.ball([cos(a) * 0.1, i % 2 ? 0.06 : -0.06, sin(a) * 0.1], 0.045,
        { m: 'wall', c: i % 2 ? C.navy : C.red, s: null, seg: 6, rings: 4 });
    }
  }, BALL);
  const guard = L.put(keeper, GOAL, PI / 2);
  const target = L.put((out) => {
    [C.navy, C.sun, C.red, C.cream].forEach((c, i) =>
      flat(out, disc(0, 0, R * [1.1, 1, 0.68, 0.27][i], 32), i * 0.006, c, { m: 'glow', two: 1 }));
  }, GOAL, PI / 2);
  const sight = L.put((out) => {
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2;
      for (const [r, c] of [[0.034, C.navy], [0.017, C.cream]]) {
        const p = (t) => [t * cos(a), t * sin(a), r > 0.02 ? 0 : 0.027];
        out.rod(p(0.055), p(0.19), r, { m: 'glow', c, s: null, seg: 7 });
      }
    }
  }, GOAL, PI / 2);
  const reset = () => {
    target.visible = sight.visible = guard.visible = false;
    ball.position.set(...BALL);
  };
  reset();
  L.game('cuando.penalties', {
    at: [bx, 0.3, bz], r: 1.4, words: 'Beat the keeper', title: 'Beat the keeper', practice: true,
    start(api) {
      const g = new Shots(), { me } = api, back = [me.x, me.y, me.z, me.yaw];
      api.root.userData.shots = g;
      api.screen.body.put(bx + 2.85, 0, bz, -PI / 2);
      api.camera([bx + 2.4, 0.82, bz], [gx, 0.72, gz], 42, 0.12);
      let kick = null;
      const untap = tapPlane(api, { x: gx + 0.06 }, (z, y) => {
        if (g.flight || kick || abs(z - gz) > 1.7 || y < 0 || y > 2.05) return false;
        kick = { x: gz - z, y };
        return true;
      });
      const score = () => api.score(g.points, g.goals + ' / ' + WANT);
      const finish = () => api.done(g.goals >= WANT, g.points, g.goals >= WANT ?
        (g.n === WANT ? 'Four for four' : 'Four targets hit') + ' · ' + g.points + ' points' : g.goals + ' hit · need ' + WANT);
      api.goal('Hit 4 targets in 5 kicks', 'Shoot outside the red bars');
      api.move('aim');
      api.say('Shoot');
      score();
      api.time(SECS, finish);
      return {
        step(dt) {
          if (api.over) return;
          if (kick) Object.assign(g, kick);
          const result = g.step(dt, kick ? { mx: 0, mz: 0, hit: true } : api.hands);
          kick = null;
          if (g.over) return finish();
          target.visible = guard.visible = true;
          guard.position.set(gx + 0.11, 0, gz - g.keeper);
          target.position.set(gx + 0.06, g.ty, gz - g.tx);
          sight.visible = !g.flight;
          if (!g.flight) {
            ball.position.set(...BALL);
            // Keep the sight in front of the gloves, projected onto the target plane.
            const scale = (bx + 2.4 - gx - 0.4) / (bx + 2.4 - gx - 0.06);
            sight.position.set(gx + 0.4, 0.82 + (g.y - 0.82) * scale, gz - g.x * scale);
            api.note((SHOTS - g.n) + (g.n === 4 ? ' kick' : ' kicks') + ' · avoid red bars');
            api.say(api.hands.device === 'touch' ? 'Shoot or tap the goal' : 'Shoot');
            return;
          }
          if (result === 'kick') {
            L.play('kick', BALL, 14, 1);
            api.say('');
          } else if (result) {
            score();
            api.note(result);
            if (g.inside) {
              L.play('goal', GOAL, 22, 0.8);
              api.kit.moment.small([gx, g.ty, gz - g.tx]);
            } else api.sound('late');
          }
          const t = min(1, g.flight / FLIGHT), bounce = max(0, g.flight - FLIGHT);
          ball.position.set(bx + (gx - bx) * t + bounce * (g.saved ? 4.8 : 1.9),
            max(by, by + (g.y - by) * t + 0.9 * t * (1 - t) - 4.9 * bounce * bounce), bz - g.x * t);
          ball.rotation.z += dt * 12;
        },
        end() {
          untap();
          reset();
          api.screen.body.put(...back);
        },
      };
    },
  });
}
