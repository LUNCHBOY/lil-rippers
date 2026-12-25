// What a battle adds up to, from its events. Plain numbers, runs in node. The fields are the ones rip/progress reads.
//   const t = new Tally(me);  t.see(battle) before every step;  t.on(event, battle);  t.frame(dt, spin of me);  t.result(battle, seats) -> result
//   t.why.round, result.why: the reason (why.js).   result.health: { dealt, lost } in points
//   healthLeft, 0..1: what the winner had left. finishes[i].healthLeft: of that round, stats.healthLeft: of the last one, so of the battle
import { FINISH } from '../words.js';
import { Why } from './why.js';
const share = (k = 1) => Math.min(1, Math.max(0, k));
export class Tally {
  constructor(me) {
    this.me = me === 1 ? 1 : 0;
    this.watch = me < 0;
    this.stats = { hits: 0, perfectGuards: 0, perfectRips: 0, dashes: 0, specials: 0, sigs: 0, shouts: 0, bestHit: 0, seconds: 0, spinLeft: 0, saves: 0 }; // prettier-ignore
    this.finishes = [];
    this.why = new Why(this.me);
  }
  see(b) {
    this.why.see(b.bag.tick, b.rippers[this.me], b.rippers[1 - this.me]);
  }
  on(e, b) {
    this.why.on(e);
    const s = this.stats,
      mine = e.seat === this.me;
    switch (e.type) {
      case 'hit':
        if ((e.by ?? e.seat) !== this.me) break;
        s.hits++;
        s.bestHit = Math.max(s.bestHit, Math.min(1, e.force || 0));
        break;
      case 'guard':
        if (mine && e.perfect) s.perfectGuards++;
        break;
      case 'rip':
        if (mine && e.perfect) s.perfectRips++;
        break;
      case 'dash':
        if (mine) s.dashes++;
        break;
      case 'saved':
        if (mine) s.saves++;
        break;
      case 'special':
        if (mine) s.specials++;
        break;
      case 'sig':
        if (mine) s.sigs++;
        break;
      case 'shout':
        if (mine) s.shouts++;
        break;
      case 'finish':
        this.how = e.how;
        this.sudden = e.sudden;
        break;
      case 'point':
        // seat: who got it
        this.finishes.push({
          how: this.how,
          seat: e.seat,
          points: FINISH[this.how]?.points || 1,
          healthLeft: share(b?.rippers[e.seat].whole),
          ...(this.sudden ? { sudden: 1 } : {}),
        });
        break;
    }
  }
  frame(dt, spin) {
    this.stats.seconds += dt;
    this.stats.spinLeft = Math.max(0, spin);
  }
  result(battle, seats, more = {}) {
    const { winner } = battle,
      won = !this.watch && winner === this.me,
      // won because the other one left: what there is right now
      last = battle.points[winner] >= (battle.toWin || 0) && this.finishes.at(-1),
      healthLeft = last ? last.healthLeft : share(battle.rippers?.[winner]?.whole);
    return {
      winner,
      points: [...battle.points],
      me: this.watch ? -1 : this.me,
      won,
      finishes: this.finishes,
      stats: { ...this.stats, healthLeft, seconds: Math.round(this.stats.seconds) },
      ...(this.watch ? {} : { why: this.why.all(won), health: { dealt: this.why.dealt, lost: this.why.lost } }),
      seats,
      ...more,
    };
  }
}
