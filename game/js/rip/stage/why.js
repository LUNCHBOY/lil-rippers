// Why a round went the way it did. Only from what really happened: every hit that took health, where it landed (e.at), and how both of them were just before it.
// Plain numbers, runs in node.
//   const y = new Why(me)
//   y.see(tick, me, other)     before every step: how the two are right now (rippers of the battle)
//   y.on(e)                    every event that is certain, in order
//   y.round                    after `finish`: { won, id, line } or null when there is no clear reason
//   y.all(won)                 over the whole battle, the same.   y.dealt, y.lost: health, in points
//   lost(e, a, past), won(e, o)    pure: what one hit was, from the side of the one who asks. '' when nobody could say
/** what cost you: only what happened */
export const LOST = {
  scraped: 'You scraped until you ran out of spin',
  under: 'They hit your soft side: you were steering away',
  side: 'They steered into you, you did not',
  first: 'They dashed into you',
  blocked: 'They blocked your hit',
  early: 'You blocked too early',
  past: 'Your dash went past them',
  thrown: 'They hit you again while you were flying',
  small: 'Many small hits',
  lock: 'They won the lock',
  special: 'Their special hit you',
  worn: 'Their special wore you down',
  wall: 'You hit the wall hard',
  knocked: 'They knocked you out over the edge',
  dashout: 'You dashed out over the edge',
  ranout: 'You went out over the edge',
  rip: 'Your rip was slow, and you ran out of spin first',
};
/** and what worked */
export const WON = {
  back: 'Your blocks paid off',
  under: 'You got their underside',
  side: 'You steered into them, they did not',
  first: 'You dashed in first',
  open: 'They blocked too early, you hit',
  thrown: 'You hit them again before they could turn',
  edge: 'You hit harder, edge on edge',
  small: 'Many small hits',
  special: 'Your special did it',
  lock: 'You won the lock',
  over: 'You knocked them out over the edge',
};
const AWAY = -0.2, // leaned so far away from the other one (-1..1): that is why the underside showed
  SCRAPED = 0.25,
  LONG = 90, // ticks of scraping in a round: then that is why the spin is gone
  LEAST = 15, // points. Less than this is no reason
  SHARE = 0.27, // and it must be this much of everything that was lost
  SOON = 90, // ticks: so long after a hit going over the edge is because of it
  DASH = 65; // and so long after a dash because of that
/** e: a hit that a paid for. a: how it was just before. past: a had dashed and met nobody */
export function lost(e, a, past = false) {
  // the one who came off better pays too. That is no mistake
  if (e.to !== a.seat) return '';
  if (e.why === 'back') return 'blocked';
  if (e.why === 'move') return 'special';
  // edge on edge: both did it well
  if (e.at === 'edge') return '';
  if (a.open > 0) return 'early';
  if (a.thrown > 0 || a.stun > 0) return 'thrown';
  if (e.at === 'under') return e.lean < AWAY ? 'under' : '';
  if (e.at === 'side') return a.guardT > 0 ? '' : past ? 'past' : e.why === 'dash' ? 'first' : 'side';
  return e.size === 1 ? 'small' : '';
}
/** e: a hit that o paid for, the one who asks dealt it */
export function won(e, o) {
  if (e.to !== o.seat) return '';
  if (e.why === 'back') return 'back';
  if (e.why === 'move') return 'special';
  if (o.open > 0) return 'open';
  if (o.thrown > 0 || o.stun > 0) return 'thrown';
  if (e.at === 'under') return 'under';
  if (e.at === 'side') return e.why === 'dash' ? 'first' : 'side';
  if (e.at === 'edge') return 'edge';
  return e.size === 1 ? 'small' : '';
}
/** the one that weighs most, if it weighs enough. sum: { id: points } */
export function most(sum, all) {
  let id = '',
    k = 0;
  for (const i in sum) if (i && sum[i] > k) (k = sum[i]), (id = i);
  return k >= LEAST && k >= all * SHARE ? id : '';
}
const KEYS = ['seat', 'guardT', 'open', 'thrown', 'stun', 'scrape', 'stickX', 'stickZ', 'whole'],
  N = KEYS.length,
  KEEP = 128; // ticks. Online an event is certain only a while after it happened
export class Why {
  constructor(me) {
    this.me = me;
    this.old = new Float64Array(KEEP * 2 * N);
    this.at = new Float64Array(KEEP).fill(-1);
    this.dealt = this.lost = 0;
    this.sum = { won: {}, lost: {} };
    this.a = {};
    this.o = {};
    this.fresh();
  }
  fresh() {
    this.now = { won: {}, lost: {} };
    this.got = this.gave = 0;
    this.dash = this.hit = this.gaveAt = this.tookAt = -999;
    this.power = 1;
    this.drag = 0;
    this.last = this.good = '';
  }
  see(tick, me, other) {
    const k = tick % KEEP;
    this.at[k] = tick;
    if (me.scrape > SCRAPED) this.drag++;
    for (let i = 0; i < N; i++) {
      this.old[(k * 2 + 0) * N + i] = +me[KEYS[i]] || 0;
      this.old[(k * 2 + 1) * N + i] = +other[KEYS[i]] || 0;
    }
  }
  /** how both were just before that tick, or null */
  before(tick) {
    for (let t = tick; t > tick - 12 && t >= 0; t--) {
      const k = t % KEEP;
      if (this.at[k] !== t) continue;
      for (let i = 0; i < N; i++) {
        this.a[KEYS[i]] = this.old[k * 2 * N + i];
        this.o[KEYS[i]] = this.old[(k * 2 + 1) * N + i];
      }
      return this;
    }
    return null;
  }
  add(side, id, k) {
    if (side === 'lost') (this.got += k), (this.lost += k);
    else (this.gave += k), (this.dealt += k);
    if (id) this.now[side][id] = (this.now[side][id] || 0) + k;
  }
  on(e) {
    const { me } = this,
      mine = e.seat === me;
    if (e.type === 'rip') {
      if (mine) this.power = e.power ?? 1;
    } else if (e.type === 'dash') {
      if (mine) this.dash = e.tick;
    } else if (e.type === 'hit') {
      const q = this.before(e.tick),
        to = e.to === me,
        took = (to ? e.hurtHp : e.backHp) || 0,
        gave = (to ? e.backHp : e.hurtHp) || 0,
        // it has been past them: no hit since the dash, and it is no longer coming at them
        past = q && e.tick - this.dash < DASH && this.hit < this.dash;
      if (took) this.add('lost', (this.last = q ? lost(e, this.a, past) : ''), took);
      if (gave) this.add('won', (this.good = q ? won(e, this.o) : ''), gave);
      this.hit = e.tick;
      if (!to) this.gaveAt = e.tick;
      else this.tookAt = e.tick;
    } else if (e.type === 'hurt') {
      const id = e.why === 'lock' ? 'lock' : e.why === 'wall' ? 'wall' : e.why === 'move' ? 'worn' : '';
      if (mine) this.add('lost', (this.last = id), e.hp || 0);
      else this.add('won', (this.good = id === 'worn' ? 'special' : id === 'lock' ? id : ''), e.hp || 0);
      if (id === 'lock') mine ? (this.tookAt = e.tick) : (this.gaveAt = e.tick);
    } else if (e.type === 'finish') this.end(e, mine);
    else if (e.type === 'round') this.fresh();
  }
  end(e, mine) {
    const side = mine ? 'lost' : 'won',
      q = this.before(e.tick);
    let id = '',
      rest = 0;
    if (e.how === 'out') {
      rest = 100 * ((q && (mine ? this.a : this.o).whole) || 0.3);
      if (!mine) id = e.tick - this.gaveAt < SOON ? 'over' : '';
      else if (this.dash > this.tookAt && e.tick - this.dash < DASH) id = 'dashout';
      else id = e.tick - this.tookAt < SOON ? 'knocked' : 'ranout';
    } else if (e.how === 'spent') id = !mine ? '' : this.drag > LONG ? 'scraped' : this.power < 0.6 ? 'rip' : '';
    // in sudden death the one hit counts, whatever was before
    else id = e.sudden ? (mine ? this.last : this.good) : most(this.now[side], mine ? this.got : this.gave);
    this.round = id ? { won: !mine, id, line: (mine ? LOST : WON)[id] } : null;
    const all = this.sum[side];
    for (const k in this.now[side]) all[k] = (all[k] || 0) + this.now[side][k];
    if (id && e.how !== 'broke') all[id] = (all[id] || 0) + (rest || 30);
  }
  all(yes) {
    const sum = this.sum[yes ? 'won' : 'lost'];
    let every = 0;
    for (const k in sum) every += sum[k];
    const id = most(sum, every);
    return id ? { won: yes, id, line: (yes ? WON : LOST)[id] } : null;
  }
}
