// A battle on this computer alone, at a steady 60 ticks a second whatever the screen does. rip/net/session.js has the same face, so the
// screen never asks which of the two it has:
//   battle                the simulation, to read
//   me                    seats this computer plays
//   advance(dt, inputs)   seconds to add. inputs: array or Map, seat -> { b, x, z } from packInput, for the seats in `me`
//   view(seat)            where to draw it: x y z angle tilt tiltX tiltZ size spin heat, cut (it was put somewhere else at once), r (the truth)
//   on(f)                 f(event, confirmed) for everything that happens. Here everything is confirmed at once
//   online                false
import { Battle, TICK } from './battle.js';
import { NONE } from './input.js';
export class Local {
  /** o: { seed, specs, rules } or { battle }, me: seats played here, bots: { seat: something with think(battle) -> input } */
  constructor(o) {
    this.battle = o.battle || new Battle(o);
    this.me = o.me || [0];
    this.bots = o.bots || {};
    this.online = false;
    this.acc = 0;
    this.alpha = 1;
    this.speed = 1; // slower or faster, for a practice screen
    this.ears = new Set();
    this.held = [0, 0]; // buttons touched since the last tick: a quick tap between two ticks still counts
    this.now = [{ ...NONE }, { ...NONE }];
    this.count = 0;
  }
  on(f) {
    this.ears.add(f);
    return () => this.ears.delete(f);
  }
  advance(dt, inputs) {
    const get = (s) => (inputs instanceof Map ? inputs.get(s) : inputs?.[s]);
    for (const s of this.me) this.held[s] |= get(s)?.b || 0;
    this.acc += Math.min(dt, 0.25) * this.speed;
    let n = 0;
    while (this.acc >= TICK && n < 8) {
      n++;
      this.acc -= TICK;
      for (let s = 0; s < 2; s++) {
        const i = this.now[s],
          bot = this.bots[s],
          from = this.me.includes(s) ? get(s) : bot ? bot.think(this.battle) : null;
        i.b = (from?.b || 0) | this.held[s];
        i.x = from?.x || 0;
        i.z = from?.z || 0;
        this.held[s] = 0;
      }
      this.battle.step(this.now);
      const list = this.battle.events.length ? [...this.battle.events] : null;
      if (list)
        for (const e of list) {
          e.first = true;
          e.key = `${e.tick}:${e.type}:${e.seat}:${this.count++}`;
          for (const f of this.ears) f(e, true);
        }
    }
    if (n >= 8) this.acc = 0; // hopelessly behind: slow down rather than spiral
    this.alpha = Math.min(1, this.acc / TICK);
    return n;
  }
  view(seat) {
    return this.battle.views(this.alpha)[seat];
  }
}
