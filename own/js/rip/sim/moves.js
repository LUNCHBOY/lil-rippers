// Specials, signatures and shouts. None of them has rules of its own: each is a few of the same small pieces (EFFECTS in state.js, patches, and
// the pieces below) put on somebody at the right tick. A move is { id, for: ticks, at(m, t) } and m has the pieces.
import { PATCH, PAST } from './state.js';
import { IDS } from '../words.js';
import { T, SHOUTS } from './rules.js';
import { sqrt, max, min, round, cos, sin, clamp } from '../../sim/dmath.js';
import { strike, wound } from './clash.js';
import { jump, DT } from './body.js';
import * as wild from './wild.js';
const TIMES = new Set(['hard', 'big', 'hot', 'quick', 'bite']),
  RATES = new Set(['push', 'tow', 'feed', 'sap', 'ghost', 'life', 'swarm', 'wind']),
  LONG = new Set(['hold', 'rope', 'safe', 'blub', 'tuck', 'slow']);
/** the pieces. a: whose move it is. o: the other one. k: how strong (1, or more at Family) */
class Pieces {
  set(B, a, o, i, k) {
    this.B = B;
    this.a = a;
    this.o = o;
    this.i = i;
    this.k = k;
    return this;
  }
  /** strength counts by what is on top of nothing: ×1.4 at twice the strength is ×1.8, 9 is 18. LONG ones last longer instead */
  give(r, id, ticks, k) {
    if (ticks >= 120) ticks = round(ticks * T.ripHeat.time);
    if (TIMES.has(id)) k = 1 + (k - 1) * this.k;
    else if (RATES.has(id)) k *= this.k;
    else if (LONG.has(id)) ticks = max(1, round(ticks * this.k));
    this.B.fx(r, id, ticks, k);
  }
  me(id, ticks, k = 1) {
    this.give(this.a, id, ticks, k);
  }
  /** on the other one. A ghost feels nothing */
  it(id, ticks, k = 1) {
    if (!this.o.ghost) this.give(this.o, id, ticks, k);
  }
  /** from me to the other one */
  get way() {
    const x = this.o.x - this.a.x,
      z = this.o.z - this.a.z,
      d = sqrt(x * x + z * z);
    return d > 1e-4 ? { x: x / d, z: z / d, d } : { x: 1, z: 0, d: 0 };
  }
  /** the stick, or at the other one */
  get stick() {
    const { x, z } = this.i,
      l = sqrt(x * x + z * z);
    return l > 40 ? { x: x / l, z: z / l } : this.way;
  }
  rush(speed, ticks, turn, d = this.way) {
    this.a.rx = d.x;
    this.a.rz = d.z;
    this.a.turn = turn;
    this.me('rush', ticks, speed * T.ripMove.rush);
  }
  /** jump so that it comes down there after so many ticks */
  leap(x, z, ticks) {
    const a = this.a,
      d = sqrt(x * x + z * z),
      S = this.B.land,
      far = 0.95 * S.foot,
      s = d > far ? far / d : 1,
      t = ticks * DT;
    x *= s;
    z *= s;
    a.vx = (x - a.x) / t;
    a.vz = (z - a.z) / t;
    jump(a, (S.y(x, z) - a.y) / t + 0.5 * T.ripMove.fall * t);
  }
  /** everything near is thrown off */
  wave(reach, atk) {
    const d = this.way.d;
    if (d < reach) this.hit(atk * (1 - (0.5 * d) / reach));
  }
  hit(atk) {
    strike(this.B, this.a, this.o, atk * this.k);
  }
  /** a little health, without a hit. 1 = 100 points */
  nip(much) {
    return this.o.ghost ? 0 : wound(this.B, this.o, this.a.seat, much * this.k, 'move');
  }
  /** tells the screen what a move does just now, and where: act { id, x, z, r, nx, nz } */
  act(id, r = 0.3, n = this.way) {
    this.B.emit(this.a, 'act', { id, x: this.a.x, z: this.a.z, r, nx: n.x, nz: n.z });
  }
  /** the same at another place */
  mark(id, x, z, r = 0.3) {
    this.B.emit(this.a, 'act', { id, x, z, r, nx: 0, nz: 1 });
  }
  daze(ticks) {
    this.o.stun = max(this.o.stun, round(ticks * this.k));
  }
  patch(kind, x, z, r, ticks, ex, ez) {
    this.B.patch(
      this.a.seat,
      kind,
      x,
      z,
      r,
      round(ticks * (kind === PATCH.HOLE || kind === PATCH.HERD ? 1 : this.k * T.ripHeat.time)),
      ex,
      ez,
    );
  }
}
export const M = new Pieces();
export const SPECIAL = {
  // jumps at the other one
  cat: { id: 'pounce', for: 40, at(m, t) {
    if (t === 0) m.leap(m.o.x + m.o.vx * 0.2, m.o.z + m.o.vz * 0.2, 17);
    else if (t > 9 && m.a.ground) {
      m.wave(0.55, 10);
      if (m.way.d < 0.55) m.daze(24);
      m.a.mv = 0;
    }
  } },
  // grabs, holds, throws where the stick points
  crab: { id: 'pinch', for: 40, at(m, t) {
    if (t) return;
    m.rush(3, 24, 0.16);
    m.me('grab', 28, 24);
  } },
  // up the wall and down
  gull: { id: 'swoop', for: 64, at(m, t) {
    const w = m.way;
    if (t === 0) {
      const d = sqrt(m.a.x * m.a.x + m.a.z * m.a.z);
      m.me('safe', 66);
      m.rush(2.8, 13, 0, d > 0.3 ? { x: m.a.x / d, z: m.a.z / d } : { x: -w.x, z: -w.z });
    } else if (t === 14) {
      m.rush(3.3, 21, 0.13);
      m.me('bite', 32, 1.15);
    }
  } },
  // swells and shoves everything off
  puffer: { id: 'puff', for: 60, at(m, t) {
    if (t) return;
    m.me('big', 66, 1.5);
    m.me('push', 60, 7);
    m.wave(0.7, 4.5);
  } },
  // a straight line
  bulldog: { id: 'charge', for: 40, at(m, t) {
    if (t) return;
    m.rush(3.8, 26, 0.012, m.stick);
    m.me('hard', 60, 2);
    m.me('bite', 40, 1.75);
  } },
  // over a hit, then a peck
  moth: { id: 'flutter', for: 50, at(m, t) {
    if (t === 0) {
      m.me('ghost', 34, 0);
      m.me('float', 30, 0.24);
      m.me('safe', 46); // it never flutters out by itself
      m.me('quick', 80, 1.5);
      m.me('feed', 34, 0.14);
    } else if (t === 32) {
      m.me('bite', 90, 2.5);
      m.a.dashCd = 0;
    }
  } },
  // a burning trail
  chili: { id: 'heat', for: 100, at(m, t) {
    if (t) return;
    m.me('hot', 180, 1.2);
    m.me('quick', 180, 1.2);
    m.me('feed', 180, 0.005);
  } },
  // a slick patch under the other one
  octopus: { id: 'ink', for: 10, at(m, t) {
    if (t) return;
    m.patch(PATCH.INK, m.o.x + m.o.vx * 0.15, m.o.z + m.o.vz * 0.15, 0.45, 400);
  } },
  // a bubble round itself. The next hit is swallowed, and whoever made it bounces off
  axolotl: { id: 'blub', for: 10, at(m, t) {
    if (t) return;
    m.me('blub', 260);
    m.me('feed', 60, 0.08);
  } },
  // there and back again in a blink
  colibri: { id: 'dart', for: 30, at(m, t) {
    const a = m.a;
    if (t === 0) {
      a.hx = a.x;
      a.hz = a.z;
      m.me('safe', 34);
      m.me('bite', 14, 1.35);
      m.rush(5, 13, 0.3);
    } else if (t === 14) {
      const x = a.hx - a.x,
        z = a.hz - a.z,
        d = sqrt(x * x + z * z) || 1;
      m.me('ghost', 15, 0);
      m.rush(5, 14, 0, { x: x / d, z: z / d });
    } else if (t > 14 && (a.x - a.hx) * (a.x - a.hx) + (a.z - a.hz) * (a.z - a.hz) < 0.02) {
      m.B.end(a, 'rush');
      a.vx *= 0.2;
      a.vz *= 0.2;
      a.mv = 0;
    }
  } },
  // a sticky puddle under the other one
  bee: { id: 'honey', for: 10, at(m, t) {
    if (t) return;
    m.patch(PATCH.HONEY, m.o.x + m.o.vx * 0.12, m.o.z + m.o.vz * 0.12, 0.42, 420);
  } },
  // jumps on top of it, stays there, pecks, and kicks off
  raptor: { id: 'leap', for: 70, at(m, t) {
    const { a, o } = m;
    if (t === 0) {
      const w = m.way;
      a.rx = w.x;
      a.rz = w.z;
      m.me('safe', 80);
      m.leap(o.x + o.vx * 0.22, o.z + o.vz * 0.22, 16);
    } else if (!a.float) {
      if (t > 8 && t < 26 && m.way.d < 0.42 && !o.ghost && !o.stuck) {
        m.me('float', 36, 0.2);
        m.me('ghost', 38, 0);
      } else if (t > 8 && a.ground) a.mv = 0;
    } else if (a.float > 2) {
      a.x += (o.x - a.rx * 0.07 - a.x) * 0.5;
      a.z += (o.z - a.rz * 0.07 - a.z) * 0.5;
      a.vx = o.vx;
      a.vz = o.vz;
      if (a.float % 11 === 0) {
        m.nip(0.035);
        o.stun = max(o.stun, 5);
        m.act('peck', 0.2);
      }
    } else {
      m.B.end(a, 'float');
      m.B.end(a, 'ghost');
      m.act('off', 0.3, { x: a.rx, z: a.rz });
      a.x = o.x - a.rx * 0.2;
      a.z = o.z - a.rz * 0.2;
      m.hit(5);
      a.vx = -a.rx * 1.6;
      a.vz = -a.rz * 1.6;
      jump(a, 1.4);
      a.mv = 0;
    }
  } },
  // three barks. Each is a ring of sound that pushes everything away, what lies about in the bowl as well
  sealion: { id: 'bark', for: 32, at(m, t) {
    if (t % 14) return;
    m.act('bark', 1);
    if (m.way.d < 1 && !m.o.ghost) {
      // the ears ring: it forgets what it was doing, and does nothing for a moment
      m.daze(9);
      m.o.dashW = m.o.dashT = m.o.guardT = 0;
    }
    m.wave(1, 2.2);
    for (const h of m.B.patches) if (h.kind && h.own === 1 + m.o.seat) h.t = min(h.t, 2);
  } },
  // picks it up in its bill, runs with it, spits it out
  pelican: { id: 'scoop', for: 74, held: 1, at(m, t) {
    if (t === 0) {
      m.me('safe', 78);
      m.rush(3, 26, 0.2);
      m.me('grab', 30, 40);
    } else if (m.o.stuck > 1) m.rush(1.9, 3, 0.02, m.i.x * m.i.x + m.i.z * m.i.z > 1600 ? m.stick : { x: m.a.rx, z: m.a.rz });
    else if (t > 32) m.a.mv = 0;
  } },
  // draws everything in. Nothing moves it for a moment
  tortoise: { id: 'tuck', for: 10, at(m, t) {
    if (t) return;
    m.me('tuck', 74);
    m.me('feed', 74, 0.085);
  } },
  // turns its back, and kicks out behind
  horse: { id: 'kick', for: 26, at(m, t) {
    const w = m.way;
    if (t === 0) {
      m.me('safe', 30);
      m.rush(1.5, 9, 0, { x: -w.x, z: -w.z });
    } else if (t === 10) {
      m.act('kick', 0.8);
      if (w.d < 0.85) {
        m.hit(9);
        m.daze(18);
      }
      m.a.vx = -w.x * 2.2;
      m.a.vz = -w.z * 2.2;
    }
  } },
}; // prettier-ignore
export const SIGNATURE = {
  cat: { id: 'claws', for: 66, at(m, t) {
    if (t === 0) m.me('hard', 84, 1.6);
    if (t % 22 === 0 && t < 66) {
      m.rush(3.9, 13, 0.24);
      m.me('bite', 20, 1.3);
    }
  } },
  crab: { id: 'crush', for: 90, at(m, t) {
    if (t === 0) {
      m.me('hard', 100, 2);
      m.me('grab', 50, 34);
      m.it('tow', 44, 22);
      m.rush(1.6, 40, 0.1);
    }
    if (m.o.stuck && m.o.stuck % 10 === 0) m.nip(0.05);
  } },
  gull: { id: 'dive', for: 130, at(m, t) {
    if (t === 0) {
      m.me('ghost', 52, 0);
      m.me('float', 48, 2.3);
      m.rush(2, 44, 0.16);
      m.me('safe', 90);
    } else if (t === 48) {
      m.a.vy = -8;
      m.a.vx *= 0.2;
      m.a.vz *= 0.2;
      m.B.end(m.a, 'float');
    } else if (t > 48 && m.a.ground) {
      m.B.end(m.a, 'ghost');
      m.wave(0.75, 8);
      m.a.mv = 0;
    }
  } },
  puffer: { id: 'bigpuff', for: 114, at(m, t) {
    if (t) return;
    m.me('big', 190, 1.9);
    m.me('push', 190, 9);
    m.me('hard', 190, 1.5);
    m.wave(0.85, 2.4);
  } },
  bulldog: { id: 'headlong', for: 100, at(m, t) {
    const a = m.a;
    if (t === 0) {
      m.me('safe', 102);
      m.me('hard', 100, 1.8);
    }
    // off the wall and at it again, faster each time
    if (t === 0 || (a.x * a.x + a.z * a.z > m.B.land.foot * m.B.land.foot && a.vx * a.x + a.vz * a.z > 0 && t < 86)) {
      m.rush(3.2 + t * 0.01, 100 - t, 0.012);
      m.me('bite', 100 - t, 1.4);
    }
  } },
  moth: { id: 'lamp', for: 126, at(m, t) {
    if (t === 0) {
      const S = m.B.land,
        d = (p) => (p.x - m.a.x) * (p.x - m.a.x) + (p.z - m.a.z) * (p.z - m.a.z);
      let p = S.lows[0]; // where things come to rest, the nearest such place
      for (const q of S.lows) if (d(q) < d(p)) p = q;
      m.patch(PATCH.LAMP, p.x, p.z, 0.93 * S.R, 190);
      m.me('feed', 190, 0.012);
      m.me('quick', 190, 1.4);
    }
    const p = t % 32;
    if (p === 0) m.me('ghost', 18, 0);
    else if (p === 19) {
      m.rush(3.4, 12, 0.3);
      m.me('bite', 13, 1.25);
    }
  } },
  chili: { id: 'redhot', for: 150, at(m, t) {
    if (t) return;
    m.me('hot', 250, 1.5);
    m.me('quick', 250, 1.4);
    m.me('feed', 250, 0.005);
  } },
  octopus: { id: 'arms', for: 104, at(m, t) {
    if (t === 0) {
      m.it('tow', 98, 10);
      m.me('hard', 98, 1.5);
    }
    if (t % 16 === 6 && m.way.d < 0.85) m.a.whole = min(1, m.a.whole + (0.8 * m.nip(0.02) * 100) / m.B.kits[m.a.seat].hp);
    if (t === 98) m.wave(0.75, 3);
  } },
  // for a while, being out does not count: it simply comes back
  axolotl: { id: 'secondlife', for: 10, at(m, t) {
    if (t) return;
    m.me('life', 600, 0.42);
    m.a.whole = min(1, m.a.whole + 0.15);
  } },
  // stands in the air where nobody gets at it, and a gale blows from its wings
  colibri: { id: 'wings', for: 92, at(m, t) {
    if (t === 0) {
      m.me('float', 84, 0.4);
      m.me('ghost', 84, 0);
      m.me('safe', 100);
      m.me('feed', 84, 0.03);
      m.it('wind', 84, 8);
    }
    if (t % 12 === 0 && t < 84) m.act('gust', 1.2);
    if (t === 85) m.me('bite', 60, 1.5);
  } },
  // they all come, and they all sting
  bee: { id: 'swarm', for: 10, at(m, t) {
    if (t) return;
    m.it('swarm', 200, 1);
    m.me('quick', 200, 1.3);
  } },
  // five great leaps, and the bowl shakes under each
  raptor: { id: 'stampede', for: 124, at(m, t) {
    const a = m.a;
    if (t === 0) {
      m.me('safe', 126);
      m.me('hard', 124, 1.5);
    }
    if (t % 24 === 0 && t < 120) {
      m.leap(m.o.x + m.o.vx * 0.2, m.o.z + m.o.vz * 0.2, 15);
      a.hx = 1;
    } else if (a.hx && a.ground) {
      a.hx = 0;
      m.act('stomp', 0.6);
      m.wave(0.6, 4.2);
    }
  } },
  // tosses it up on its nose three times, and bats it off
  sealion: { id: 'balltrick', for: 110, held: 2, at(m, t) {
    if (t === 0) {
      m.me('safe', 112);
      m.me('hard', 100, 1.5);
      m.rush(3.2, 36, 0.24);
      m.me('grab', 40, 60);
    } else if (m.o.stuck > 1) {
      m.B.end(m.a, 'rush');
      m.a.vx *= 0.8;
      m.a.vz *= 0.8;
    } else if (t > 42) m.a.mv = 0;
  } },
  // up, and down into the middle of the bowl. The wave goes to every wall, and the water stays
  pelican: { id: 'splashdown', for: 70, at(m, t) {
    const a = m.a;
    if (t === 0) {
      let p = m.B.land.lows[0];
      const d = (q) => (q.x - m.o.x) * (q.x - m.o.x) + (q.z - m.o.z) * (q.z - m.o.z);
      for (const q of m.B.land.lows) if (d(q) < d(p)) p = q;
      m.me('safe', 72);
      m.me('ghost', 60, 0);
      m.leap(p.x, p.z, 36);
    } else if (t > 10 && a.ground) {
      m.B.end(a, 'ghost');
      a.vx = a.vz = 0;
      m.act('splash', 1.4);
      m.wave(1.6, 6);
      m.patch(PATCH.WATER, a.x, a.z, 0.6, 400);
      a.mv = 0;
    }
  } },
  // a hundred years go by, but only for the other one
  tortoise: { id: 'hundred', for: 10, at(m, t) {
    if (t) return;
    m.it('slow', 260, 0.45);
    m.it('sap', 200, 0.02);
  } },
  // its whole herd runs through the bowl from wall to wall, twice, five side by side. There is room between them
  horse: { id: 'herd', for: 44, at(m, t) {
    if (t !== 0 && t !== 40) return;
    const w = m.way,
      a = m.a;
    if (t === 0) {
      a.hx = w.x;
      a.hz = w.z;
      m.me('hard', 100, 1.4);
    }
    const S = m.B.land,
      v = 2.8 * sqrt(m.k),
      far = 0.95 * S.R;
    m.act('herd', 1, { x: a.hx, z: a.hz });
    for (let n = -2; n < 3; n++) {
      const side = 0.42 * n + (t ? 0.21 : 0);
      m.patch(PATCH.HERD, -a.hx * far - a.hz * side, -a.hz * far + a.hx * side, 0.12, round((120 * far) / v), a.hx * v, a.hz * v);
    }
  } },
}; // prettier-ignore
// the schnauzer took the cat's place among the first three, and its moves with it: the same pieces, only that it says so out loud
SPECIAL.schnauzer = { ...SPECIAL.cat, id: 'squirrel' };
SIGNATURE.schnauzer = { ...SIGNATURE.cat, id: 'doorbell', at(m, t) {
  SIGNATURE.cat.at(m, t);
  if (t % 22 === 0 && t < 66) m.act('woof');
} }; // prettier-ignore
// the later ones: wild.js
Object.assign(SPECIAL, wild.SPECIAL);
Object.assign(SIGNATURE, wild.SIGNATURE);
/** whose special somebody with this creature has: the raccoon does what the other one can, and against another raccoon it pounces */
export const lender = (core, other) => (core !== 'raccoon' ? core : other === 'raccoon' || !SPECIAL[other] ? 'cat' : other);
SPECIAL.raccoon = { id: 'borrow', for: 110, at(m, t) {
  const s = SPECIAL[lender('raccoon', m.B.kits[m.o.seat].core)];
  if (t >= s.for) return void (m.a.mv = 0);
  m.k *= T.ripMoves[s.id];
  s.at(m, t);
} }; // prettier-ignore
const TRADE = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'ground', 'edge'];
export const SHOUT = {
  // change places, and what you were doing
  swap: { for: 50, at(m, t) {
    if (t) return;
    for (const f of TRADE) [m.a[f], m.o[f]] = [m.o[f], m.a[f]];
    m.me('hard', 60, 1.7);
    m.me('bite', 80, 1.7);
    m.daze(16);
  } },
  // the other one stops dead
  freeze: { for: 80, at(m, t) {
    if (t) return;
    m.it('hold', 20);
    m.me('bite', 100, 1.7);
  } },
  // goes exactly where you say, dashes free
  steer: { for: 240, at(m, t) {
    if (t) return;
    m.me('quick', 240, 2.5);
    m.me('bite', 240, 1.65);
    m.me('hard', 120, 1.5);
  } },
  giant: { for: 230, at(m, t) {
    if (!t) m.me('big', 230, 1.6);
    m.me('hard', 230, 1.45);
  } },
  // back to how it was four seconds ago
  rewind: { for: 10, at(m, t) {
    if (t) return;
    const a = m.a,
      n = PAST - 1;
    a.x = a['qx' + n];
    a.z = a['qz' + n];
    a.y = m.B.land.y(a.x, a.z);
    a.vx = a.vz = a.vy = a.edge = a.stun = 0;
    a.ground = 1;
    a.spin = max(a.spin, min(a['qs' + n], a.spin + 0.2 * m.k));
    a.whole = max(a.whole, a['qw' + n]);
    a.tiltX = a.tiltZ = a.tilt = 0;
  } },
  // kicks it, wherever it is
  volley: { for: 30, at(m, t) {
    if (t) return;
    if (!m.o.ghost && m.o.ground) jump(m.o, 2.4);
    m.hit(2.6);
    m.daze(24);
  } },
  // nothing touches it, and passing through the other one takes health
  ghost: { for: 190, at(m, t) {
    if (t === 0) {
      m.me('ghost', 170, 0.2);
      m.me('quick', 170, 1.35);
    } else if (t === 171) m.me('bite', 60, 1.4);
  } },
  // holds on to the wall: cannot leave the bowl
  roller: { for: 360, at(m, t) {
    if (t) return;
    m.me('safe', 360);
    m.me('quick', 360, 1.35);
    m.me('hard', 360, 1.35);
  } },
  // three bumpers that kick the other one
  pinball: { for: 10, at(m, t) {
    if (t) return;
    const w = m.way,
      far = 0.57 * m.B.land.foot;
    for (let n = 0; n < 3; n++) {
      const a = n * 2.0944,
        c = cos(a),
        s = sin(a);
      m.patch(PATCH.BUMPER, (w.x * c - w.z * s) * far, (w.x * s + w.z * c) * far, 0.13, 420);
    }
  } },
  // pulled through the air, straight into it
  zip: { for: 30, at(m, t) {
    if (t) return;
    m.rush(4.1, 22, 0.2);
    m.me('bite', 32, 1.45);
    m.me('hard', 32, 1.8);
  } },
  // the other one floats, helpless. A touch pops it
  bubble: { for: 100, at(m, t) {
    if (t || m.o.ghost) return;
    const w = m.way;
    m.it('float', 18, 0.09);
    m.o.vx = w.x * 0.15;
    m.o.vz = w.z * 0.15;
    m.me('bite', 100, 1.25);
  } },
  // a springy wall in front of you. Only the other one bounces off it
  wall: { for: 10, at(m, t) {
    if (t) return;
    const w = m.way,
      d = clamp(w.d * 0.5, 0.2, 0.34);
    m.patch(PATCH.WALL, m.a.x + w.x * d, m.a.z + w.z * d, 0.42, 420, w.x, w.z);
  } },
  // falls into a hole and comes out at the rim
  portal: { for: 10, at(m, t) {
    if (t || m.o.ghost) return;
    const w = m.way,
      d = sqrt(m.o.x * m.o.x + m.o.z * m.o.z),
      ex = d > 0.2 ? -m.o.x / d : w.x,
      ez = d > 0.2 ? -m.o.z / d : w.z,
      out = 0.87 * m.B.land.foot;
    m.patch(PATCH.HOLE, m.o.x, m.o.z, 0.24, 70, ex * out, ez * out);
    m.o.x = ex * out;
    m.o.z = ez * out;
    m.o.y = m.B.land.y(m.o.x, m.o.z) + 0.3;
    m.o.ground = 0;
    m.o.vy = 0;
    m.o.vx = ex;
    m.o.vz = ez;
    m.daze(34);
  } },
  // tied to the spot it is on
  anchor: { for: 10, at(m, t) {
    if (t || m.o.ghost) return;
    m.o.ax = m.o.x;
    m.o.az = m.o.z;
    m.it('rope', 260, 0.25);
  } },
  // runs past one side of the other one, the side the stick points to, turns a right angle on the spot, just as fast, and is there
  corner: { for: 44, at(m, t) {
    const a = m.a,
      w = m.way;
    if (t === 0) {
      const s = m.stick,
        k = s.x * w.z - s.z * w.x > 0 ? -0.7071 : 0.7071;
      // both legs are as long as each other: where it turns, the other one is at a right angle
      m.me('safe', 40);
      m.rush(clamp(3.6 * w.d, 1.8, 4.1), 12, 0, { x: w.x * 0.7071 - w.z * k, z: w.x * k + w.z * 0.7071 });
    } else if (t === 12) {
      const v = max(3, sqrt(a.vx * a.vx + a.vz * a.vz));
      m.B.emit(a, 'act', { id: 'corner', x: a.x, z: a.z, r: 0.5, nx: w.x, nz: w.z, ox: a.vx / v, oz: a.vz / v });
      a.vx = w.x * v;
      a.vz = w.z * v;
      m.rush(4.1, 20, 0.16);
      m.me('bite', 28, 1.5);
      m.me('hard', 28, 1.6);
    }
  } },
  // hops, bounces once more off thin air, and that one comes down on the other one, wherever it has gone
  echo: { for: 64, at(m, t) {
    const { a, o } = m;
    if (t === 0) {
      m.me('safe', 64);
      m.leap((a.x + o.x) * 0.5, (a.z + o.z) * 0.5, 22);
    } else if (t === 12) {
      m.act('thinair', 0.4);
      m.leap(o.x + o.vx * 0.22, o.z + o.vz * 0.22, 16);
      // whoever is in the way of the second one feels it, not the one who bounces
      m.me('bite', 24, 1.5);
      m.me('hard', 24, 1.6);
    } else if (t > 16 && a.ground) {
      m.act('land', 0.5);
      if (m.way.d < 0.6) m.daze(16);
      m.wave(0.6, 8);
      a.shT = 64; // that was it
    }
  } },
}; // prettier-ignore
for (const s of SHOUTS) SHOUT[s].id = s;
/** the number of a move in the state: eight creatures share a block of twenty, specials from 1, signatures from 11 */
export const numberOf = (core, big) => 20 * ((core - (core % 8)) / 8) + (core % 8) + (big ? 11 : 1);
export const isBig = (n) => (n - 1) % 20 >= 10;
/** and back: { core: 'horse', big: true }, or null */
export const whose = (n) =>
  n > 0 ? { core: IDS.core[8 * (((n - 1) / 20) | 0) + (((n - 1) % 20) % 10)], big: isBig(n) } : null;
const LISTED = []; // looked up often: worked out once
IDS.core.forEach((id, i) => ((LISTED[numberOf(i, false)] = SPECIAL[id] || SPECIAL.cat), (LISTED[numberOf(i, true)] = SIGNATURE[id] || SIGNATURE.cat)));
/** how strong a move is, for this creature against that one */
export const strengthOf = (m, other) =>
  T.ripMoves[m.id] * (m.id === 'borrow' ? T.ripMoves[SPECIAL[lender('raccoon', other)].id] : 1);
/** how the other one is held in it: `held` in state.js */
export const heldBy = (m, other) => (m.id === 'borrow' ? SPECIAL[lender('raccoon', other)] : m).held || 0;
/** the move behind a number in the state */
export const moveOf = (n) => LISTED[n] || null;
export const shoutOf = (n) => (n > 0 ? SHOUT[SHOUTS[n - 1]] : null);
