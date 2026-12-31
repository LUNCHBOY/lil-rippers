// Two Lil Rippers touch. One clash has one force, and the two share it out: whoever stands worse at that moment pays more of it and flies further.
// `s` is how hard it is for that one: 1..2 light, 2..3 solid, 3..4 heavy. A fresh contact during recovery only chips health.
//   contact(B, r, tx, tz)   1 the hard edge .. 0 the underside, for a touch on the side of t
import { T, firm } from './rules.js';
import { RIPPER } from '../words.js';
import { sqrt, max, min, clamp, lerp, round, floor, abs, cos, sin, hash, pow } from '../../sim/dmath.js';
import { wobbleBy, jump } from './body.js';
export const massOf = (r, k) => k.mass * (r.big ? 1 + (r.bigK - 1) * 1.3 : 1) * (r.tuck ? 8 : 1);
const some = (k, share) => 1 + (k - 1) * share;
const g2 = { gx: 0, gz: 0 };
/**
 * Which side r shows at a touch: 1 the hard edge, .5 the side, 0 the underside. tx tz: from r to the other one, one long.
 * Tipped over towards it the rim meets it, tipped away the rim lifts and the soft floor side shows. Whoever wobbles or flies has no hold. Scraping changes nothing here: it costs speed and spin
 */
export function contact(B, r, tx, tz) {
  const Q = T.ripEdge,
    k = B.kits[r.seat],
    into = r.leanX * tx + r.leanZ * tz + (r.tiltX * tx + r.tiltZ * tz) / T.ripMove.over,
    q =
      0.5 +
      0.5 * (into < 0 ? max(-1, into / Q.away) : min(1, into / Q.full)) -
      Q.wobble * clamp(r.tilt / 0.5) * k.weight.kick -
      (r.thrown || r.stun || r.open ? Q.thrown : 0) -
      (r.ground ? 0 : Q.air) -
      Q.tired * (1 - r.spin) +
      (r.hard ? Q.hard * min(2, r.hardK - 1) : 0);
  return clamp(q);
}
/** what x puts into a hit besides its speed: around 1 */
function give(B, x) {
  const H = T.ripHit,
    kx = B.kits[x.seat];
  let a = kx.power * (1 - H.tired * (1 - x.spin));
  if (x.hot) a *= some(x.hotK, 0.5);
  if (x.bite) a *= some(x.biteK, 0.5);
  if (x.slow) a *= x.slowK;
  if (kx.trait === 'chili') a *= 1 + kx.traitK * (1 - x.whole);
  return a;
}
/** what two tops that meet take: twice as fast is twice as much, with no step in it. s: as in deal, before anything is cut off */
export const crash = (s) => {
  const H = T.ripHit;
  return (H.grow * max(0, min(s, 4) - H.base)) / H.per;
};
/** what a blow of a move takes, by its strength */
export function harm(s) {
  const H = T.ripHit,
    k = s - floor(min(s, 3.999));
  // a clink costs next to nothing, and from there on it is a hit worth its name: never in between
  return s < H.from
    ? H.light + H.lightTo * k
    : s < 2
      ? lerp(H.first, H.solid, (s - H.from) / (2 - H.from))
      : s < 3
        ? lerp(H.solid, H.heavy, k)
        : H.heavy + H.heavyTo * min(1, s - 3);
}
// One impact, in HP at the same precision as the damage number. Never add up chip ticks.
export function hitStop(hp) {
  const H = T.ripHit,
    extra = round(hp * 10) / 10 - H.stopFrom;
  if (extra < 0) return 0;
  const tier = floor(extra / max(1, H.stopEvery));
  return clamp(round(H.stopBase + tier * H.stopStep), 0, 18); // 0.3 s at 60 Hz
}
/**
 * Health is points: a blow takes as many, whoever it hits, 1 = 100 of them. `whole` is what is left of one's own, 1 .. 0, and the heavy have more
 * points in it: kit.hp. This is health lost without a hit: a sting, a thorn, a fire, the wall. Told as `hurt`, k: of its own, hp: points. Only direct blade contact
 * can knock out here. Returns what it took, 1 = 100 points
 */
export function wound(B, r, by, k, why) {
  k -= soak(B, r, k);
  const hp = B.kits[r.seat].hp / 100;
  const contact = why === 'graze' || why === 'grab';
  k = min(k / hp, contact ? r.whole : r.whole - 0.01);
  if (k <= 0 || !r.alive) return 0;
  r.whole -= k;
  if (contact && !r.whole) r.gone = 3;
  if (why === 'wall') B.stop(hitStop(k * hp * 100), 0, by);
  B.emit(r, 'hurt', { by, k, hp: k * hp * 100, why });
  return k * hp;
}
/** what the bubble round r takes of a loss, 1 = 100 points. With nothing left of it, it pops */
export function soak(B, r, cost) {
  if (!r.dome || !(cost > 0)) return 0;
  const took = min(cost, r.domeK);
  r.domeK -= took;
  const pops = r.domeK < 0.001;
  if (pops) B.end(r, 'dome');
  B.emit(r, 'act', { id: pops ? 'pop' : 'soak', x: r.x, z: r.z, r: 0.3, nx: 0, nz: 1, hp: took * 100 });
  return took;
}
/** a bubble takes it all, a shell nearly all. x, who ran into it, bounces off along n */
function bounceOff(B, x, y, nx, nz, touching) {
  const id = y.blub ? 'blub' : 'tuck';
  if (y.blub) B.end(y, 'blub');
  if (touching) {
    B.end(x, 'rush');
    fly(B, x, nx, nz, T.ripHit.bounce, 14);
  }
  B.bag.clash = T.ripHit.gap;
  B.bag.quiet = 0;
  B.emit(y, 'act', { id, x: y.x, z: y.z, r: 0.3, nx: -nx, nz: -nz });
}
/** how fast a hit that costs so much throws, 1 = 100 points, and for how long nothing can be done about it */
const fling = (cost) => T.ripHit.fling + T.ripHit.flingPer * cost,
  held = (cost) => min(T.ripHit.heldMost, T.ripHit.held + T.ripHit.heldPer * cost);
/** thrown along n. That is momentum to fight, and for so many ticks its tip holds less */
function fly(B, r, nx, nz, v, ticks) {
  const k = B.kits[r.seat],
    slide = (-r.vx * nz + r.vz * nx) * 0.25;
  v *= (1 + T.ripHit.loose * (1 - firm(r))) / massOf(r, k);
  r.vx = nx * v - nz * slide;
  r.vz = nz * v + nx * slide;
  r.thrown = max(r.thrown, round(ticks * (k.trait === 'cat' ? k.traitK : 1)));
  r.dashW = r.dashT = 0;
}
const own = { cut: 1, push: 1 };
/** what r itself makes of a hit: how much of the loss and of the push gets through. o: the other one */
function shell(B, r, o, size, nx, nz, why) {
  const k = B.kits[r.seat],
    t = k.trait,
    q = k.traitK;
  own.cut = 1;
  own.push = k.crown.soft * k.tip.shove;
  if (r.hard) own.push /= sqrt(r.hardK);
  if (t === 'crab' && !r.dodged && size > 1) {
    r.dodged = 1;
    own.cut *= q;
    own.push *= q;
  }
  // a deep bill catches whoever comes in fast from the front, once a round
  if (
    t === 'pelican' &&
    !r.dodged &&
    why !== 'move' &&
    abs(o.vx * nx + o.vz * nz) > T.ripVerb.dash * 0.5 &&
    r.vx * nx + r.vz * nz < 0
  ) {
    r.dodged = 1;
    own.cut *= q;
    own.push *= q;
    B.emit(r, 'trait', { id: 'bill' });
  }
  if (t === 'tortoise') own.cut *= q;
  if (t === 'sealion') own.push *= q;
  if (t === 'bulldog' && sqrt(r.x * r.x + r.z * r.z) > 0.71 * B.land.foot) own.push *= q;
  return own;
}
/**
 * The hit itself. y pays more: `share` of it, .5 to .9 (1: x pays nothing, a blow from a distance), x the rest. n: from x to y, one long.
 * cut: only so much of the loss. counter: y's Power over x's, for what x pays. s: how hard for y. why: '' | 'dash' | 'back' | 'move'. Returns its size
 */
export function deal(B, x, y, s, share, nx, nz, px, py, pz, why, cut = 1, counter = 1, more = null) {
  const H = T.ripHit,
    g = B.bag,
    S = T.ripSudden,
    kx = B.kits[x.seat],
    ky = B.kits[y.seat],
    hx = kx.hp / 100,
    hy = ky.hp / 100,
    less = (1 - share) / share; // what x pays of what y pays
  const met = why === 'move' ? 0 : crash(s);
  s = clamp(s, 1, 4);
  // sudden death: the next big hit wins, and what counts as big gets less and less
  const ends = g.sudden && !y.guardT && s >= S.bar - S.less * ((g.sudden - S.breath) / 60),
    // A light, ordinary bump can tick the health counter down even on an even clash.
    raw = (why === 'move' ? harm(s) : met) * cut,
    h = why === '' && s < H.from ? max(raw, H.glancing) : raw,
    // how big it looks and feels is what it costs: two hard edges that cancel each other out are only a clink
    size = ends || h >= H.heavyFrom ? 3 : h >= H.solidFrom ? 2 : 1;
  const Y = shell(B, y, x, size, nx, nz, why),
    py_ = Y.push;
  // in points, 1 = 100 of them: what is left, and what it costs
  const wx = x.whole * hx,
    wy = y.whole * hy;
  let ly = ends ? wy : h * Y.cut;
  const X = shell(B, x, y, less > 0.5 ? size : 1, -nx, -nz, why),
    px_ = X.push;
  let lx = less ? h * (less * counter * X.cut + ky.crown.thorn + (ky.trait === 'puffer' ? ky.traitK : 0)) : 0;
  // what it costs is what moves them. A last hit throws as hard as a heavy one, and nobody flies less because little was left
  const costY = ends ? max(ly, H.heavy) : ly,
    costX = lx,
    part = min(1, costX / max(costY, 1e-6));
  // The floor is in HP, after protection. It must not add speed or knockback.
  if (why !== 'move' && !ends) {
    ly = max(ly, H.glancing);
    if (share < H.even) lx = max(lx, H.glancing);
  }
  // a bubble takes the damage. It is still thrown as far
  const sy = soak(B, y, ly),
    sx = soak(B, x, lx);
  ly -= sy;
  lx -= sx;
  if (ends) lx = min(lx, wx - 0.01);
  if (ly && wy - ly < H.crumbs) ly = max(ly, wy); // nobody goes on with nothing
  if (lx && wx - lx < H.crumbs) lx = max(lx, wx);
  // both at once: the one with less left goes
  if (ly >= wy && lx >= wx) wy - ly <= wx - lx ? (lx = wx - 0.01) : (ly = wy - 0.01);
  ly = min(ly, wy);
  lx = max(0, min(lx, wx));
  y.whole = ly >= wy ? 0 : y.whole - ly / hy;
  x.whole = lx >= wx ? 0 : x.whole - lx / hx;
  // y flies. x bounces off too, by its part of the cost: all of it when both pay the same, and when it pays nothing it goes on through
  const came = x.vx * nx + x.vz * nz;
  fly(B, y, nx, nz, fling(costY) * py_, held(costY));
  wobbleBy(y, ky, nx, nz, H.kick + H.kickPer * costY);
  if (kx.crown.lift && y.ground && size > 1) jump(y, kx.crown.lift);
  if (less && !(x.rush && less < 0.7)) {
    const on = min(max(0, came) * H.through * (1 - part), H.behind * (y.vx * nx + y.vz * nz));
    fly(B, x, -nx, -nz, fling(costX) * px_ * part, held(costX) * part);
    x.vx += nx * on;
    x.vz += nz * on;
    x.dashT = 0;
    B.end(x, 'rush');
    wobbleBy(x, kx, -nx, -nz, (H.kick + H.kickPer * costX) * part);
  }
  if (x.bite) B.end(x, 'bite');
  const steal = kx.crown.steal + (kx.trait === 'octopus' ? kx.traitK : 0);
  if (steal && size > 1 && x.whole > 0) x.whole = min(1, x.whole + steal / hx);
  // the stop, the chain, the heat
  const force = clamp(size === 1 ? 0.1 + 0.15 * s : size === 2 ? 0.1 + 0.2 * s : 0.75 + 0.25 * max(0, s - 3));
  // Use the larger individual loss after defense. Two small losses are still a light contact.
  B.stop(hitStop(max(ly + sy, lx + sx) * 100), 0, x.seat);
  g.chain = g.chainT > 0 ? g.chain + 1 : 1;
  g.chainT = 75;
  g.quiet = 0;
  g.clash = H.gap;
  g.blow = size;
  B.emit(x, 'hit', { chain: g.chain, x: px, y: py, z: pz, nx, nz, force, by: x.seat, to: y.seat, hurt: ly / hy, back: lx / hx, hurtHp: ly * 100, backHp: lx * 100, even: share < H.even ? 1 : 0, share, size, why, heavy: size === 3, ...more, at: size > 1 ? more?.at || '' : '' }); // prettier-ignore
  x.hits++;
  B.warm(x, H.heat * (0.3 + force));
  B.warm(y, H.heat * (0.35 + 1.1 * force));
  if (ends) B.last(y, nx, nz);
  else if (y.whole <= 0) y.gone = 3;
  else if (x.whole <= 0) x.gone = 3;
  if (size === 3 && ky.trait === 'axolotl' && !y.gone) {
    y.whole = min(1, y.whole + ky.traitK);
    B.emit(y, 'trait', { id: 'regrow' });
  }
  return size;
}
/** side by side without a hit: clearly apart again, both the same way whoever pushes */
function shove(B, a, b, nx, nz, speed) {
  const ma = massOf(a, B.kits[0]) * (a.hold ? 8 : 1),
    mb = massOf(b, B.kits[1]) * (b.hold ? 8 : 1),
    c = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz,
    j = max(0, c + speed) / (ma + mb);
  a.vx -= nx * j * mb;
  a.vz -= nz * j * mb;
  b.vx += nx * j * ma;
  b.vz += nz * j * ma;
}
export function touch(B) {
  const [a, b] = B.rippers,
    [ka, kb] = B.kits,
    H = T.ripHit,
    g = B.bag;
  const together = g.touching;
  g.touching = 0;
  if (!a.alive || !b.alive || !a.flown || !b.flown || a.stuck || b.stuck) return;
  let nx = b.x - a.x,
    nz = b.z - a.z;
  const far = RIPPER.r * (a.size + b.size),
    d2 = nx * nx + nz * nz;
  if (d2 >= far * far) {
    // Ignore rounding noise from pushing overlapping rims back to exactly touching.
    if (d2 < far * far + 1e-6) g.touching = together;
    return;
  }
  const dy = b.y - a.y;
  if ((dy < 0 ? -dy : dy) > RIPPER.h * (dy > 0 ? a.size : b.size)) return;
  if (a.ghost || b.ghost) {
    if (g.fightT % 20 === 0)
      for (const [x, y] of [[a, b], [b, a]]) // prettier-ignore
        if (x.ghost && x.ghostK && !y.ghost) wound(B, y, x.seat, x.ghostK / 3, 'move');
    return;
  }
  const d = sqrt(d2);
  if (d > 1e-4) {
    nx /= d;
    nz /= d;
  } else {
    nx = cos(a.angle);
    nz = sin(a.angle);
  }
  const ma = massOf(a, ka) * (a.hold ? 8 : 1),
    mb = massOf(b, kb) * (b.hold ? 8 : 1),
    lap = far - d;
  a.x -= (nx * lap * mb) / (ma + mb);
  a.z -= (nz * lap * mb) / (ma + mb);
  b.x += (nx * lap * ma) / (ma + mb);
  b.z += (nz * lap * ma) / (ma + mb);
  const va = a.vx * nx + a.vz * nz,
    vb = b.vx * nx + b.vz * nz,
    c = va - vb;
  // the tutorial only lets them hit each other when that is what is being tried (stage/lesson.js, never online). Otherwise they just roll along each other
  if (B.apart) {
    const j = max(0, c) / (ma + mb);
    a.vx -= nx * j * mb;
    a.vz -= nz * j * mb;
    b.vx += nx * j * ma;
    b.vz += nz * j * ma;
    return;
  }
  if (c <= 0) {
    g.touching = together;
    return;
  }
  g.touching = 1;
  for (const [x, y] of [[a, b], [b, a]]) // prettier-ignore
    // a hand takes hold of a block as well: that is what beats it
    if (x.grab && !y.hold && !y.float) return B.grip(x, y);
  const px = (a.x + b.x) / 2,
    pz = (a.z + b.z) / 2,
    py = (a.y + b.y) / 2 + 0.09,
    going = (r) => r.dashT > 0 || r.rush > 0,
    ea = contact(B, a, nx, nz),
    eb = contact(B, b, -nx, -nz),
    L = T.ripLock;
  if (
    c >= L.speed &&
    va >= L.each &&
    -vb >= L.each &&
    ea > L.edge &&
    eb > L.edge &&
    g.clash === 0 &&
    g.locks < L.most &&
    !a.guardT &&
    !b.guardT &&
    !a.hold &&
    !b.hold
  )
    return B.bite(nx, nz, px, pz);
  if (g.clash === 0) {
    for (const [x, y, q] of [[a, b, 1], [b, a, -1]]) // prettier-ignore
      if ((going(x) || g.quiet >= H.gap) && (y.blub || y.tuck)) return bounceOff(B, x, y, -nx * q, -nz * q, true);
    // One rule for every contact. How big it is: how fast they meet. Who pays: which side each one shows, and Power against
    // Power; where edge meets edge the heavier one stands better. How many points it costs is Power, speed and contact alone, whoever pays.
    // A block gives back what came in, by the speed of that one alone and by how squarely it came
    const ga = give(B, a),
      gb = give(B, b),
      ca = covers(a, nx, nz),
      cb = covers(b, -nx, -nz),
      block = ca && !cb ? a : cb && !ca ? b : null,
      edge = (e) => H.under + (1 - H.under) * e, // what one with this side does to the other one
      soft = (e) => 1 + H.firm - e, // and what it takes itself
      // whoever brings more of the speed into it comes out of it better: the player's own doing, next to the lean. v: only what goes at the other one
      came = (v) => H.runSoft + max(0, v),
      sway = pow(gb / ga, H.sway) * pow(came(-vb) / came(va), H.run),
      la = sway * edge(eb) * soft(ea),
      lb = edge(ea) * soft(eb);
    let q = 1 / (1 + pow(la / lb, H.clear)), // the share of b
      stand = 1 / (1 + pow((la / lb) * pow(kb.mass / ka.mass, H.stand * ea * eb), H.clear)), // and who pays, with the weights
      hard = c,
      perfect = 0;
    if (block) {
      const x = block === a ? b : a,
        v = block === a ? -vb : va,
        all = sqrt(x.vx * x.vx + x.vz * x.vz) || 1;
      perfect = block.guardT <= T.ripVerb.perfect ? 1 : 0;
      hard = max(0, v) * clamp(v / all) * (perfect ? H.exact : H.back);
      q = stand = block === a ? H.most : 1 - H.most;
    }
    const to = stand > 0.5 || (stand === 0.5 && hash(B.seed, g.round, g.fightT) < 0.5) ? b : a,
      by = to === a ? b : a,
      m = to === a ? -1 : 1,
      e = to === a ? ea : eb,
      why = block ? 'back' : going(a) || going(b) ? 'dash' : '';
    q = clamp(to === b ? q : 1 - q, 0.5, H.most);
    let s = (H.base + H.per * hard * (a.rush || b.rush ? H.rush : 1)) * (g.sudden ? T.ripSudden.hard : 1);
    if (a.rush || b.rush) s = max(s, 2);
    for (const r of [a, b])
      if (r.guardT) {
        r.guardT = 0;
        // hit from outside its block: as if there had been none
        if (!(r === a ? ca : cb)) continue;
        B.emit(r, 'guard', { perfect: r === block && perfect, back: r === block });
        if (r === block && perfect) B.warm(r, T.ripHeat.perfect);
      }
    const at = e > H.isEdge ? 'edge' : e > H.isSide ? 'side' : 'under',
      size = deal(B, by, to, s, q, nx * m, nz * m, px, py, pz, why, (to === a ? gb : ga) * (block ? 1 : edge(to === a ? eb : ea)) * (H.half + (1 - H.half) * (2 * q - 1)), block ? 1 : to === a ? ga / gb : gb / ga, {
        at,
        edge: e,
        edgeBy: to === a ? eb : ea,
        lean: to.leanX * -nx * m + to.leanZ * -nz * m,
        leanBy: by.leanX * nx * m + by.leanZ * nz * m,
      }); // prettier-ignore
    if (at === 'under' && size > 1 && !block && to.ground) jump(to, H.up);
    if (size === 1) {
      // both spin the same way round, so where they touch the rims run against each other: off along the rim too, one to each side
      const v = H.along * (0.4 + 0.3 * (a.spin + b.spin)) * (1 + ka.crown.bite + kb.crown.bite);
      a.vx -= nz * v;
      a.vz += nx * v;
      b.vx += nz * v;
      b.vz -= nx * v;
    }
    return;
  }
  // A second contact during recovery costs health once. No extra launch, hit stop or meter.
  shove(B, a, b, nx, nz, H.apart);
  if (together) return;
  for (const [x, y] of [[a, b], [b, a]]) {
    if (y.blub || y.tuck) return bounceOff(B, x, y, x === a ? -nx : nx, x === a ? -nz : nz, true);
  }
  if (a.gone || b.gone) return;
  wound(B, a, b.seat, H.glancing, 'graze');
  wound(B, b, a.seat, H.glancing, 'graze');
  B.emit(a, 'scrape', { x: px, y: py, z: pz, force: clamp(0.15 + c / 3) });
}
/** does the block of r stand between it and something that comes from x z, seen from r? */
export const covers = (r, x, z) => r.guardT > 0 && r.gx * x + r.gz * z >= cos((T.ripVerb.guardArc * 3.141592653589793) / 360);
/** a blow from a distance: a wave, a claw, something falling. n is from x to y */
export function strike(B, x, y, atk) {
  let nx = y.x - x.x,
    nz = y.z - x.z;
  const d = sqrt(nx * nx + nz * nz);
  if (d > 1e-4) {
    nx /= d;
    nz /= d;
  } else nx = 1;
  return blow(B, x, y, 1 + T.ripHit.far * atk, nx, nz, y.x - nx * 0.12, y.y + 0.09, y.z - nz * 0.12);
}
/** x pays nothing for it, but how y stands counts here too */
export function blow(B, x, y, s, nx, nz, px, py, pz) {
  const H = T.ripHit;
  if (!y.alive || y.ghost) return 0;
  // a hit frees it from ice and pops a bubble
  if (y.hold) B.end(y, 'hold');
  if (y.float) B.end(y, 'float');
  if (y.blub || y.tuck) return bounceOff(B, x, y, -nx, -nz, false), 0;
  s *= 1.2 - 0.4 * contact(B, y, -nx, -nz);
  if (y.guardT && !covers(y, -nx, -nz)) y.guardT = 0;
  if (y.guardT) {
    const p = y.guardT <= T.ripVerb.perfect;
    B.emit(y, 'guard', { perfect: p, back: false, broken: false });
    if (p) return B.warm(y, T.ripHeat.perfect), 0;
    s = min(s, H.from);
  }
  return deal(B, x, y, s, 1, nx, nz, px, py, pz, 'move');
}
