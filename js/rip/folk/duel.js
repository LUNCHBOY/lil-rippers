// The public bowl. Nearly always two of them are at it: a real battle, worked out by the simulation from the seed of the day.
//
//   const d = new Duel(R, at, own)        at: BOWL_AT. own: false where the place draws a bowl itself. parent.add(d.root)
//   d.update(dt, now, day, folk)          now: the clock. day: day.js. folk(id): the person, or undefined
//   d.on                                  the two are fighting right now
//   d.last                                { won, lost, at } the one before, until the next begins
import { THREE } from '../../render.js';
import { Battle, PHASE } from '../sim/battle.js';
import { Bot } from '../cup/bot.js';
import { specOf } from '../parts/catalogue.js';
import { RipperMesh } from '../model/ripper.js';
import { Bowl, LIFT } from '../arena/bowl.js';
import { seatOf } from './town.js';
const { min, max, floor, hypot } = Math,
  START = 9, // seconds into their time at the bowl
  END = 61; // whatever the score is, they stop here
export class Duel {
  constructor(R, at, own = true) {
    this.R = R;
    this.at = at;
    this.root = new THREE.Group();
    this.root.position.set(at.x, at.y || 0, at.z);
    this.root.rotation.y = at.yaw;
    // the alley has a bowl standing there: then only what spins in it is ours
    this.bowl = own ? new Bowl({ arena: 'round' }) : null;
    if (own) this.root.add(this.bowl.root);
    this.inside = own ? this.bowl.inside : new THREE.Group();
    if (!own) (this.inside.position.y = LIFT), this.root.add(this.inside);
    this.n = null;
    this.toys = {};
    this.last = null;
    this.on = false;
  }
  /** what somebody plays with. The kids and the cast alike */
  static seat(p) {
    return seatOf(p.me) || { person: p.id, ripper: p.toy, cord: p.cord, skill: p.me.skill ?? 0.05, style: p.me.style || 'rusher' }; // prettier-ignore
  }
  begin(d, a, b) {
    this.n = d.n;
    this.who = [a.id, b.id];
    this.tick = 0;
    this.over = false;
    this.how = null;
    const seats = [a, b].map(Duel.seat);
    this.battle = new Battle({ seed: d.seed, specs: seats.map((s) => specOf(s.ripper, { ...s, fair: true })), rules: { toWin: 2 }, arena: 'round' }); // prettier-ignore
    // the two are friends of the same strength today, or it is over in no time
    this.bots = seats.map((s, seat) => new Bot({ seat, seed: d.seed + seat, skill: s.skill, style: s.style }));
    for (const m of this.meshes || []) m.root.visible = false;
    this.meshes = seats.map((s, i) => {
      const m = (this.toys[this.who[i]] ||= new RipperMesh(this.R, s.ripper));
      this.inside.add(m.root);
      m.root.visible = false;
      m.whole?.();
      return m;
    });
    this.phase = [{ s: 'wait', t: 0 }, { s: 'wait', t: 0 }]; // prettier-ignore
  }
  set(seat, s) {
    const p = this.phase[seat];
    if (p.s !== s) (p.s = s), (p.t = 0);
  }
  step(show) {
    const b = this.battle;
    b.step([this.bots[0].think(b), this.bots[1].think(b)]);
    this.tick++;
    for (const e of b.events) {
      if (e.type === 'rip') this.set(e.seat, 'rip');
      else if (e.type === 'fight') this.set(0, 'spin'), this.set(1, 'spin');
      else if (e.type === 'round') this.set(0, 'ready'), this.set(1, 'ready');
      else if (e.type === 'point') this.stirred = max(this.stirred, 1);
      else if (e.type === 'end') this.finish(e.winner);
      else if (e.type === 'hit') {
        if (e.heavy || e.force > 0.7) this.stirred = max(this.stirred, 0.55);
        if (show) this.meshes[e.by].react('dealt'), this.meshes[1 - e.by].react('took');
      }
    }
  }
  finish(w) {
    this.over = true;
    this.set(w, 'won');
    this.set(1 - w, 'lost');
    this.stirred = 1;
    this.last = { won: this.who[w], lost: this.who[1 - w] };
  }
  update(dt, now, day, folk, far = 0) {
    const d = day.duel(now);
    this.stirred = 0;
    if (!d) return this.rest();
    const a = folk(d.a),
      b = folk(d.b);
    if (!a || !b) return this.rest();
    if (this.n !== d.n) this.begin(d, a, b), (this.last = null);
    const t = d.t - START;
    this.on = t > -3 && !this.over;
    for (let i = 0; i < 2; i++) this.phase[i].t += dt;
    if (t < 0) {
      if (t > -2.5) this.set(0, 'ready'), this.set(1, 'ready');
    } else if (!this.over) {
      const due = floor(t * 60),
        // came by in the middle of it: quickly up to where they are, over a few pictures
        behind = due - this.tick,
        go = min(behind, 200);
      for (let i = 0; i < go && !this.over; i++) this.step(behind < 12 && far < 14);
      if (behind > 200) this.stirred = 0;
      if (d.t > END && !this.over) {
        const [p, q] = this.battle.points;
        this.finish(p === q ? (this.battle.rippers[0].spin >= this.battle.rippers[1].spin ? 0 : 1) : p > q ? 0 : 1);
      }
    }
    [a, b].forEach((p, i) => {
      p.duel = this.phase[i].s;
      p.duelT = this.phase[i].t;
    });
    // the two in the bowl
    const alpha = min(1, max(0, t * 60 - this.tick)),
      v = this.battle.views(alpha),
      live = t > 0 && this.phase[0].s !== 'ready' && this.battle.phase !== PHASE.RIP && this.phase[0].t < (this.over ? 2.6 : 1e9); // prettier-ignore
    this.meshes.forEach((m, i) => {
      const r = v[i];
      m.root.visible = live && far < 24 && r.size > 0.01;
      if (!m.root.visible) return;
      m.root.position.set(r.x, r.y, r.z);
      m.pose(r);
      m.update(dt);
      // their shadows stay inside the bowl: from further off nobody sees them. (update decides about the sweep anew each time)
      const near = far < 7;
      for (const k in m.parts) m.parts[k].castShadow = near;
      if (!near) m.sweep.castShadow = false;
    });
  }
  rest() {
    this.on = false;
    for (const m of this.meshes || []) m.root.visible = false;
  }
  /** how near somebody is to it */
  far(s) {
    return hypot(s.x - this.at.x, s.z - this.at.z);
  }
  dispose() {
    this.root.removeFromParent();
    this.bowl?.dispose();
    for (const k in this.toys) this.toys[k].dispose();
    this.toys = {};
  }
}
