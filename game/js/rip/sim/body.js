// How one Lil Ripper moves: the bowl under it, its tip, the stick, a dash, the air, the lip, and its balance.
import { T, alive, firm } from './rules.js';
import { wound } from './clash.js';
import { sqrt, max, min, exp, sin, cos, clamp, lerp } from '../../sim/dmath.js';
export const DT = 1 / 60;
const g2 = { gx: 0, gz: 0 },
  a2 = { ax: 0, az: 0 };
let rise = 0; // how fast the ground under it was going up, m/s
/** traits that make it quicker here and now, ×: for leaning and for running */
function pace(B, r, k, o, d) {
  if (k.trait === 'bee') return B.bag.chainT ? 1 + k.traitK * min(6, B.bag.chain) : 1;
  if (k.trait === 'raptor') return o.whole < 0.4 && o.alive ? 1 + k.traitK : 1;
  if (k.trait === 'horse') return d > 0.72 * B.land.foot ? 1 + k.traitK : 1;
  return 1;
}
/** one tick. o: the other one. i: its input, or null when nobody steers. f: { tx, tz } where the other one is, measured before anything moved */
export function stepBody(B, r, k, o, i, f) {
  const L = B.land,
    FOOT = L.foot,
    M = T.ripMove,
    S = T.ripSpin,
    V = T.ripVerb,
    tip = k.tip,
    ctl = alive(r.spin),
    d = sqrt(r.x * r.x + r.z * r.z),
    ux = d > 1e-6 ? r.x / d : 1,
    uz = d > 1e-6 ? r.z / d : 0;
  let lx = 0,
    lz = 0;
  if (i && r.alive && !r.stun && !r.hold && !r.stuck && !r.tuck && !r.guardT && !r.open) {
    // the whole push in the same tick. What answers slowly is the weight of it, never the hand
    lx = i.x / 127;
    lz = i.z / 127;
  }
  r.stickX = lx;
  r.stickZ = lz;
  // it tips over as long as it is pushed the same way, and comes up again quicker. Too far, together with its wobble, and the crown drags on the floor.
  // A block is no rest: whoever keeps the stick in through it finds the lean as it was
  if (!((r.guardT || r.open) && i && i.x * i.x + i.z * i.z > 16129 * M.dead * M.dead)) {
    // how far is a matter of time, not of how far the stick is in: a little push gets there too, only somewhat later. Pushed another way it comes up on this side and begins afresh on that one
    const in_ = sqrt(lx * lx + lz * lz),
      on = in_ > M.dead,
      x = (on ? lx / in_ : 0) - r.leanX,
      z = (on ? lz / in_ : 0) - r.leanZ,
      l = sqrt(x * x + z * z),
      step =
        (x * r.leanX + z * r.leanZ < 0 ? DT / M.up : (DT / M.tip) * (M.little + (1 - M.little) * min(1, in_))) *
        k.quick;
    r.leanX += l > step ? (x / l) * step : x;
    r.leanZ += l > step ? (z / l) * step : z;
    const tx = r.leanX * M.over + r.tiltX,
      tz = r.leanZ * M.over + r.tiltZ;
    // little at first, more the longer it is held too far. Let go, and it is over at once
    const deep = r.ground && r.alive && !r.thrown ? clamp((sqrt(tx * tx + tz * tz) - M.floor) / (M.over - M.floor)) : 0;
    r.scrape += clamp(deep - r.scrape, -DT / M.lifts, (DT / M.bites) * (0.3 + r.scrape));
  }
  const push = sqrt(lx * lx + lz * lz);
  rise = 0;
  if (r.hold || r.stuck) {
    r.vx = r.vz = 0;
    if (r.hold) r.vy = 0;
  } else {
    const slick = r.slick ? 0.5 : 1,
      fast = pace(B, r, k, o, d) * (r.honey ? 0.6 : 1) * (r.slow ? r.slowK : 1),
      quick =
        (r.quick ? r.quickK : 1) * fast;
    let ax = 0,
      az = 0;
    if (r.ground) {
      const lip = d > FOOT - 0.06,
        // gravity: the ground pulls down its own slope, into the nearest low place, wherever that is. Nothing pulls to the
        // exact middle. In sudden death, when nobody dares, it grows. A tip that likes the middle feels it more. The wall holds a fresh one better, and a high wall everybody
        // a fresh one holds on to the wall better. A gap has no wall to hold on to
        gap = L.gaps.length && L.open(r.x, r.z) > 0.5,
        fresh = 1 + M.fresh * clamp((firm(r) - 0.25) / 0.5) * (r.whole * 0.5 + 0.5) * (gap ? M.gap : 1),
        hold = d > FOOT ? M.lip * fresh * (gap ? M.gapLip : 1 + M.shut * (1 - L.open(r.x, r.z))) : 1,
        since = B.bag.sudden ? (B.bag.sudden - T.ripSudden.breath) / 60 - T.ripSudden.calm : 0,
        slope =
          M.g *
          (d > FOOT ? 1 : 1 + max(0, since) * T.ripSudden.more) *
          (max(0.2, 1 + (tip.climb - 1) * (L.lows.length > 1 ? M.steep : 1)) * hold +
            (d > FOOT ? 0 : tip.mid * M.mid * ctl * slick)) *
          (r.thrown && d <= FOOT ? M.skim : 1),
        glide = k.trait === 'gull' ? k.traitK : 1;
      L.slope(r.x, r.z, g2);
      rise = g2.gx * r.vx + g2.gz * r.vz;
      ax -= g2.gx * slope;
      az -= g2.gz * slope;
      if (L.boost && r.alive && !r.rush) {
        // the track: tips made for speed get more out of it
        L.push(r.x, r.z, r.vx, r.vz, a2);
        const q = (M.track0 + M.track * tip.cruise) * ctl;
        ax += a2.ax * q;
        az += a2.az * q;
      }
      // the first seconds after the rip it digs in at the wall: that slows it on the way out, and never throws it back
      const off = r.vx * ux + r.vz * uz;
      if (d > FOOT && off > 0 && B.bag.fightT < M.digFor * 60) {
        const q = off * (1 - exp(-M.dig * DT));
        r.vx -= ux * q;
        r.vz -= uz * q;
      }
      // the lip is no spring: what rolls back down from it comes slowly, unless it steers in
      if (d > FOOT - 0.06 && off < -M.back && !r.dashT && !r.rush) {
        const q = (off + M.back) * (1 - exp(-M.soft * DT));
        r.vx -= ux * q;
        r.vz -= uz * q;
      }
      // the stick. At the lip it holds on harder when it leans back in: that is how a ring out is saved
      // against the momentum it has, Handling (speed) helps: to brake, to turn, to get going. Once it runs that way it is no faster for it
      const fight = lerp(k.speed, 1, clamp((r.vx * lx + r.vz * lz) / M.going));
      let a =
        (M.lean *
          fight *
          k.quick *
          quick *
          ctl *
          slick *
          (r.thrown ? M.flung : 1) *
          (r.dashT ? 0.35 : 1) *
          (1 - M.slip * r.scrape)) /
        k.mass;
      if (lip && lx * ux + lz * uz < 0) a *= M.save;
      ax += lx * a;
      az += lz * a;
      // its own way of moving
      const v = sqrt(r.vx * r.vx + r.vz * r.vz);
      if (!r.rush && r.alive) {
        const hx = v > 0.05 ? r.vx / v : cos(r.angle),
          hz = v > 0.05 ? r.vz / v : sin(r.angle),
          go =
            (r.thrown ? 0 : 1) *
            max(0, tip.cruise * fast * M.race * ctl - v) *
            tip.push *
            slick;
        ax += hx * go;
        az += hz * go;
        // dying: it circles
        const die = (1 - ctl) * S.circle * r.tilt;
        ax += r.tiltX * die;
        az += r.tiltZ * die;
        if (!r.dashT && !r.thrown && push < 0.9) {
          const w = tip.curl * (1 - push) * ctl * min(1, v) * DT * slick,
            x = r.vx - r.vz * w,
            z = r.vz + r.vx * w;
          r.vx = x;
          r.vz = z;
        }
        if (push > 0.1) {
          const nx = lx / push,
            nz = lz / push,
            along = r.vx * nx + r.vz * nz,
            keep = exp(
              (-M.grip *
                tip.grip *
                k.speed *
                quick *
                push *
                ctl *
                slick *
                (r.thrown ? M.flung : 1) *
                (1 - M.slip * r.scrape) *
                DT) /
                k.mass,
            ),
            sx = r.vx - nx * along,
            sz = r.vz - nz * along;
          r.vx = nx * along + sx * keep;
          r.vz = nz * along + sz * keep;
        }
      }
      const fr =
          (r.dashT || r.rush ? 0.1 : r.alive ? (r.thrown ? M.flies : M.fric) * slick + M.scrub * r.scrape : 2.4) +
          (r.honey ? 4 : 0) +
          (r.guardT ? V.brake : 0) +
          (r.tuck ? 12 : 0),
        q = exp(-(fr + (lip ? M.rim * glide : 0)) * DT);
      r.vx *= q;
      r.vz *= q;
      if (lip) r.spin = max(0, r.spin - M.rimSpin * glide * DT);
    } else {
      const a = M.lean * 0.5 * ctl;
      ax += lx * a;
      az += lz * a;
    }
    // the two draw each other, the nearer the more, but nobody who dashes or flies: a dash goes where it was aimed.
    // in sudden death there is air between them at first, so that a dash has a run-up. Drawn together harder only when nobody dares
    const gx = f.tx - r.x,
      gz = f.tz - r.z,
      g = sqrt(gx * gx + gz * gz) || 1;
    if (r.ground && !r.rush && !r.ghost && r.alive && i) {
      const Q = T.ripSudden,
        since = B.bag.sudden ? (B.bag.sudden - Q.breath) / 60 : 0;
      if (since && since < Q.calm && g < Q.air && !r.dashT && !r.dashW && !o.dashT && !o.dashW) {
        const m = -Q.apart * (1 - g / Q.air);
        ax += (gx / g) * m;
        az += (gz / g) * m;
      } else if (o.alive && !o.ghost && !r.thrown && !r.dashT && !r.dashW && !B.resting) {
        // not in the tutorial: nobody who stands and reads is drawn into the other one
        const near = clamp(1.6 - g) + (since ? max(0, since - Q.calm) * Q.more : 0),
          m = M.meet * near * ctl,
          v = sqrt(r.vx * r.vx + r.vz * r.vz),
          // going round each other they are drawn in: the more sideways it goes, the more its way bends. Straight in, or away, nothing bends
          side = v > 0.05 ? (r.vx * gz - r.vz * gx) / (g * v) : 0,
          h = 1 - exp(-M.hunt * near * side * side * ctl * slick * DT);
        r.vx += ((gx / g) * v - r.vx) * h;
        r.vz += ((gz / g) * v - r.vz) * h;
        ax += (gx / g) * m;
        az += (gz / g) * m;
      }
    }
    if (r.wind) {
      ax -= (gx / g) * (r.windK / k.mass);
      az -= (gz / g) * (r.windK / k.mass);
    }
    if (r.tow && g > 0.32) {
      ax += (gx / g) * r.towK;
      az += (gz / g) * r.towK;
    }
    if (o.push && o.alive && !r.ghost) {
      const reach = 0.45 + 0.3 * o.size;
      if (g < reach) {
        const a = (o.pushK * (1 - (g / reach) * 0.6)) / k.mass;
        ax -= (gx / g) * a;
        az -= (gz / g) * a;
      }
    }
    if (r.rush) {
      // follow the other one as well as this rush can
      let x = r.rx + (gx / g) * r.turn + lx * M.rushTurn,
        z = r.rz + (gz / g) * r.turn + lz * M.rushTurn;
      const l = sqrt(x * x + z * z) || 1;
      r.rx = x /= l;
      r.rz = z /= l;
      // a rush never carries anybody out by itself: at the lip it is over
      if (d > FOOT - 0.04 && !r.safe && x * ux + z * uz > 0.2) {
        B.end(r, 'rush');
        r.vx *= 0.5;
        r.vz *= 0.5;
      } else r.vx += (x * r.rushK - r.vx) * 0.3;
      if (r.rush) r.vz += (z * r.rushK - r.vz) * 0.3;
    }
    if (r.dashW > 1) {
      // draws back before it goes
      r.vx += (-r.dx * V.dashBack - r.vx) * 0.2;
      r.vz += (-r.dz * V.dashBack - r.vz) * 0.2;
    }
    if (r.dashW && --r.dashW === 0) {
      r.dashT = V.dashFor;
    }
    if (r.dashT && !r.rush) {
      const v =
          V.dash *
          tip.dash *
          (1 - V.dashDrag * r.scrape) *
          (0.55 + 0.45 * ctl),
        x = r.dx + lx * V.dashTurn,
        z = r.dz + lz * V.dashTurn,
        l = sqrt(x * x + z * z) || 1;
      r.dx = x / l;
      r.dz = z / l;
      if (d > FOOT - 0.02 && r.dx * ux + r.dz * uz > 0.2 && !r.safe) r.dashT = 0; // it never dashes out by itself
      // a hard push from the first tick on. Whatever it was doing before it has to be fought
      const px = r.dx * v - r.vx,
        pz = r.dz * v - r.vz,
        need = sqrt(px * px + pz * pz) || 1,
        q = min(1, (V.dashPush * DT) / need);
      r.vx += px * q;
      r.vz += pz * q;
    }
    r.vx += ax * DT;
    r.vz += az * DT;
    const v = sqrt(r.vx * r.vx + r.vz * r.vz);
    if (v > M.top) {
      r.vx *= M.top / v;
      r.vz *= M.top / v;
    }
    const step = r.slow ? DT * r.slowK : DT;
    r.x += r.vx * step;
    r.z += r.vz * step;
    if (r.rope) {
      const x = r.x - r.ax,
        z = r.z - r.az,
        l = sqrt(x * x + z * z);
      if (l > r.ropeK) {
        const nx = x / l,
          nz = z / l,
          out = r.vx * nx + r.vz * nz;
        r.x = r.ax + nx * r.ropeK;
        r.z = r.az + nz * r.ropeK;
        if (out > 0) {
          r.vx -= nx * out * 1.5;
          r.vz -= nz * out * 1.5;
        }
      }
    }
    height(B, r, k);
  }
  balance(B, r, k, ctl, push);
}
/** up and down: rolling on the bowl, hopping, falling, over the lip */
function height(B, r, k) {
  const L = B.land,
    R = L.R;
  let d = sqrt(r.x * r.x + r.z * r.z);
  const g = B.bag,
    fresh = r.flown && g.fightT < T.ripCord.safe * 60 && g.quiet >= g.fightT; // nobody has touched anybody yet: the rip alone never carries it out
  if (
    d > 1e-6 &&
    (((r.safe || fresh) && d > R - 0.05) ||
      (!r.ripped && d > R) ||
      (r.flown && r.alive && d > R - 0.05 && L.open(r.x, r.z) < 0.1))
  ) {
    const nx = r.x / d,
      nz = r.z / d,
      out = r.vx * nx + r.vz * nz;
    d = R - 0.05;
    r.x = nx * d;
    r.z = nz * d;
    if (out > 0) {
      r.vx -= nx * out * 1.6;
      r.vz -= nz * out * 1.6;
      if (out > 0.8) B.emit(r, 'rim', { force: clamp(out / 4) });
    }
  }
  if (r.float) {
    const q = d > R ? R / d : 1,
      y = L.y(r.x * q * 0.999, r.z * q * 0.999) + r.floatK;
    r.y += (y - r.y) * 0.14;
    r.vy = 0;
    r.ground = 0;
    if (d > R - 0.02 && r.flown && !r.safe) {
      // nothing floats out by itself
      r.x *= (R - 0.02) / d;
      r.z *= (R - 0.02) / d;
    }
    r.vx *= 0.985;
    r.vz *= 0.985;
    return;
  }
  const y = L.y(r.x, r.z),
    out = d > R ? (r.vx * r.x + r.vz * r.z) / d : 0;
  // a fast one is past the wall in a single tick: it ran up it all the same and leaves over the lip, never through it
  if (out > 0 && d - out * DT <= R + 0.001) {
    const lip = L.y((r.x / d) * R * 0.999, (r.z / d) * R * 0.999);
    if (r.y < lip) {
      r.y = lip;
      r.ground = 1;
    }
  }
  if (r.ground) {
    if (d > R) {
      r.ground = 0;
      r.vy = min(3.2, 0.6 + out * 0.45);
      r.y += r.vy * DT;
    } else if (rise > 0.3 && L.lows.length > 1 && !B.resting && d < 0.7 * R && r.y + (rise - T.ripMove.fall * DT) * DT > y + 0.002) {
      // over a crest at speed: it takes off
      r.ground = 0;
      r.vy = rise * L.fly;
      r.y = max(y, r.y + r.vy * DT);
    } else {
      r.y = y;
      if (k.tip.hop && r.alive && r.flown && --r.hopT <= 0 && !r.stun) {
        const c = alive(r.spin);
        if (c > 0.3) jump(r, k.tip.hop * (0.7 + 0.3 * c));
        r.hopT = 52;
      }
    }
  } else {
    r.vy -= T.ripMove.fall * DT;
    r.y += r.vy * DT;
    if (r.y <= y) {
      const v = -r.vy;
      r.y = y;
      r.vy = 0;
      if (d <= R) {
        r.ground = 1;
        if (!r.flown) {
          r.flown = 1;
          const s = B.aimed(r.seat, r.power); // on along the line it was shot, as fast as the rip was good
          r.vx = s.dx * s.speed;
          r.vz = s.dz * s.speed;
          B.emit(r, 'land', { force: 1, first: true });
        } else if (v > 1) B.emit(r, 'land', { force: clamp(v / 8) });
        if (v > 3.5 && r.alive) wobbleBy(r, k, r.vx, r.vz, (v - 3.5) * 0.03);
      } else r.vx = r.vz = 0;
    }
  }
}
export function jump(r, v) {
  r.ground = 0;
  r.vy = v;
  r.y += 0.004;
}
/** knock its balance: the top is thrown over along x z */
export function wobbleBy(r, k, x, z, much) {
  const l = sqrt(x * x + z * z);
  if (l < 1e-6) return;
  const q =
    (((much * k.weight.kick) / sqrt(k.life)) *
      (k.trait === 'cat' || k.trait === 'sealion' ? k.traitK : 1)) /
    l;
  r.tiltX += x * q;
  r.tiltZ += z * q;
}
function balance(B, r, k, ctl, push) {
  const S = T.ripSpin,
    v2 = r.vx * r.vx + r.vz * r.vz;
  r.angle += (5 + 40 * r.spin) * DT;
  if (r.angle > 6.283185307179586) r.angle -= 6.283185307179586;
  // the lean goes round (precession), the slower it spins the slower and wider
  const w = (3 + 9 * r.spin) * DT,
    c = cos(w),
    s = sin(w),
    x = r.tiltX * c - r.tiltZ * s,
    z = r.tiltX * s + r.tiltZ * c;
  let t = sqrt(x * x + z * z);
  if (!r.alive) {
    r.spin = max(0, r.spin - 0.5 * DT);
    const lie = r.gone === 1 ? 1.32 : 0.9,
      n = min(lie, (t + 0.004) * exp(4 * DT)),
      a = t > 1e-6 ? n / t : 0;
    r.tiltX = a ? x * a : 0.01;
    r.tiltZ = z * a;
    r.tilt = t > 1e-6 ? n : 0.01;
    return;
  }
  const weak = max(0, S.crit - r.spin) / S.crit,
    rate = S.wobble * weak * weak - S.right * k.weight.right * ctl,
    n = max(weak * 0.05, t * exp(rate * DT)),
    a = t > 1e-6 ? n / t : 0;
  r.tiltX = a ? x * a : n;
  r.tiltZ = a ? z * a : 0;
  t = n;
  if (B.bag.phase === 2) {
    let cost = (k.tip.drain / S.life) / k.life + S.run * v2 + S.lean * push;
    if (r.hot && (r.mv - 1) % 20 >= 10) cost *= 0.3; // while its signature burns
    if (k.trait === 'colibri') {
      const o = B.rippers[1 - r.seat],
        x = o.x - r.x,
        z = o.z - r.z;
      if (x * x + z * z > 0.25) r.whole = min(1, r.whole + k.traitK * DT);
    }
    if (r.feed) r.whole = min(1, r.whole + r.feedK * DT);
    if (r.ground && t > S.scrape * 0.7) cost += S.drag * (t / S.scrape);
    cost += (S.scrub * r.scrape) / k.life;
    B.bag.sudden && B.bag.sudden < T.ripSudden.stay * 60
      ? (r.spin = T.ripSudden.spin) // in sudden death nobody runs down, unless nobody does anything for a long time
      : (r.spin = clamp(r.spin - cost * (B.bag.sudden ? T.ripSudden.tire : 1) * DT));
  }
  if (r.scrape > 0.05 && B.bag.scrape === 0 && B.bag.phase === 2) {
    B.emit(r, 'scrape', { x: r.x, y: r.y, z: r.z, force: 0.25 + 0.6 * r.scrape, floor: 1 });
    B.bag.scrape = 7;
  }
  if (r.ground && t > S.scrape) {
    // the crown is on the floor: it loses its footing and swings back up
    if (B.bag.scrape === 0) {
      B.emit(r, 'scrape', { x: r.x, y: r.y, z: r.z, force: 0.4 });
      B.bag.scrape = 7;
    }
    const q = r.spin > S.crit ? 0.93 : 0.985;
    r.tiltX *= q;
    r.tiltZ *= q;
    r.vx += r.tiltX * 0.12;
    r.vz += r.tiltZ * 0.12;
    t *= q;
  }
  r.tilt = t;
  // heard only when the spin runs out, never because a hit tipped it
  const wob = r.spin < S.low ? 1 : 0;
  if (wob && !r.wob) B.emit(r, 'wobble');
  r.wob = wob;
  // the edge
  const d = sqrt(r.x * r.x + r.z * r.z),
    FOOT = B.land.foot;
  if (
    r.flown &&
    !r.edge &&
    B.land.wall(r.x, r.z) > 0.47 &&
    B.land.open(r.x, r.z) > 0.12 &&
    !r.safe &&
    r.vx * r.x + r.vz * r.z > 0.1
  ) {
    r.edge = 1;
    B.emit(r, 'edge');
  } else if (r.edge && d < FOOT) {
    r.edge = 0;
    r.heat = min(1, r.heat + T.ripHeat.saved);
    B.emit(r, 'saved');
  } else if (r.ground && d > FOOT && d <= FOOT + 0.05 && r.flown) {
    const out = (r.vx * r.x + r.vz * r.z) / d;
    if (out > 1.1) B.emit(r, 'rim', { force: clamp(out / 4) });
    // slammed into a high wall: that cracks. A plain lip gives way instead
    const hard = B.land.boost ? 0 : (out - T.ripHit.slamFrom) * (1 - B.land.open(r.x, r.z)); // the banked track catches it softly
    // only a real slam counts: a loss that nobody could read on the screen is none
    if (T.ripHit.slam * hard > T.ripHit.slamLeast && !r.slips && !r.safe) {
      r.slips = 12;
      wound(B, r, 1 - r.seat, T.ripHit.slam * hard, 'wall');
    }
  }
  // out of the ring or out of spin is only who still had health. Without it, it is a knockout already
  if (r.gone === 3) return;
  if (r.spin <= 0.004) r.gone = 1;
  if (d > B.land.R + 0.03 && r.flown && !r.float) r.gone = 2;
}
