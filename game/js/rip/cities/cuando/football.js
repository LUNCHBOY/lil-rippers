// A practice game on the village pitch. Aim along the ground first, then lift
// the shot. The target stops when the ball leaves, so the sight is honest.
import { disc, flat } from '../kit/draw.js';
import { GOAL, BALL } from './plan.js';
import { C } from './look.js';
const { sin, cos, hypot, PI, min, max } = Math;
const WANT = 4, SHOTS = 5, R = 0.22, FLIGHT = 0.43;
export class Shots {
  constructor(random = Math.random) {
    this.random = random;
    this.side = random() < 0.5 ? 1 : -1;
    this.n = this.goals = this.points = 0;
    this.next();
  }
  next() {
    this.x = this.age = this.flight = 0;
    this.y = 0.13;
    this.side *= -1;
    this.phase = this.random() * 2 * PI;
    this.height = (this.n % 2 ? 1.36 : 0.63) + this.random() * 0.29;
    this.lift = 1.62 + this.random() * 0.35 + this.n * 0.12;
    this.target();
  }
  target() {
    const angle = this.phase + this.age * (2.2 + this.n * 0.36);
    this.tx = this.side * (0.84 + 0.47 * sin(angle));
    this.ty = this.height + 0.21 * cos(angle);
  }
  get inside() { return hypot(this.x - this.tx, this.y - this.ty) <= R; }
  step(dt, a) {
    if (this.over) return;
    if (this.flight) {
      const was = this.flight;
      this.flight += dt;
      if (was < FLIGHT && this.flight >= FLIGHT) {
        this.n++;
        if (this.inside) {
          this.goals++;
          const bull = hypot(this.x - this.tx, this.y - this.ty) <= R * 0.27;
          this.points += bull ? 150 : 100;
          return bull ? 'Bullseye! +150' : 'Hit! +100';
        }
        return Math.abs(this.x - this.tx) > R ? 'Wide · line up first' :
          this.y > this.ty ? 'High · release sooner' : 'Low · hold longer';
      }
      if (this.flight > 1.1) {
        if (this.goals >= WANT || this.goals + SHOTS - this.n < WANT) this.over = true;
        else this.next();
      }
      return;
    }
    this.age += dt;
    this.target();
    this.x = max(-1.5, min(1.5, this.x + a.mx * dt * (a.held ? 1.9 : 2.4)));
    if (a.held) this.y += this.lift * dt;
    if (a.let || this.y >= 2.38) {
      this.flight = 0.001;
      return 'kick';
    }
  }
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
    target.visible = sight.visible = false;
    ball.position.set(...BALL);
  };
  reset();
  L.game('cuando.penalties', {
    at: [bx, 0.3, bz], r: 1.4, words: 'Shoot at the targets', title: 'Target practice', practice: true,
    start(api) {
      const g = new Shots(), { me } = api, back = [me.x, me.y, me.z, me.yaw];
      api.root.userData.shots = g;
      api.screen.body.put(bx + 2.85, 0, bz, -PI / 2);
      api.camera([bx + 2.4, 0.82, bz], [gx, 0.52, gz], 45, 0.45);
      const score = () => api.score(g.points, g.goals + ' / ' + WANT);
      const finish = () => api.done(g.goals >= WANT, g.points, g.goals >= WANT ?
        (g.n === WANT ? 'Four for four' : 'Four targets hit') + ' · ' + g.points + ' points' : g.goals + ' hit · need ' + WANT);
      api.goal('Hit 4 targets in 5 kicks', 'Track the target as you lift');
      api.move('aim left or right', 'A / D');
      score();
      api.time(16, finish);
      return {
        step(dt) {
          if (api.over) return;
          const result = g.step(dt, api.hands);
          if (g.over) return finish();
          target.visible = true;
          target.position.set(gx + 0.06, g.ty, gz - g.tx);
          sight.visible = !g.flight;
          if (!g.flight) {
            ball.position.set(...BALL);
            sight.position.set(gx + 0.12, g.y, gz - g.x);
            api.note((SHOTS - g.n) + (g.n === 4 ? ' kick left' : ' kicks left'));
            api.say('Hold to lift · release to shoot');
            return;
          }
          if (result === 'kick') {
            L.play('kick', BALL, 14, 1);
            api.say('Shot away!');
          } else if (result) {
            score();
            api.note(result);
            if (g.inside) {
              L.play('goal', GOAL, 22, 0.8);
              api.kit.moment.small([gx, g.ty, gz - g.tx]);
            } else api.sound('late');
          }
          const t = min(1, g.flight / FLIGHT), bounce = max(0, g.flight - FLIGHT);
          ball.position.set(bx + (gx - bx) * t + bounce * 1.9,
            max(by, by + (g.y - by) * t + 0.9 * t * (1 - t) - 4.9 * bounce * bounce), bz - g.x * t);
          ball.rotation.z += dt * 12;
        },
        end() {
          reset();
          api.screen.body.put(...back);
        },
      };
    },
  });
}
