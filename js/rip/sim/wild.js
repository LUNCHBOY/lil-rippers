// The moves of the later creatures: the eight of the great deeds, the eleven of the far places, and the eleven of the Riplords. Made of the same
// pieces as the first sixteen in moves.js, which puts them all together. Names and lines: docs/notes/sim-moves.md.
import { PATCH, PAST } from './state.js';
import { sqrt, max, min, round, cos, sin } from '../../sim/dmath.js';
import { jump } from './body.js';
const THIRD = 2.0943951;
/** w turned by a, one long as before */
const turned = (w, a) => ({ x: w.x * cos(a) - w.z * sin(a), z: w.x * sin(a) + w.z * cos(a) });
/** the way from the middle of the bowl to r. In the middle itself: w */
function outwards(r, w) {
  const d = sqrt(r.x * r.x + r.z * r.z);
  return d > 0.08 ? { x: r.x / d, z: r.z / d } : w;
}
/** throws the other one up, if there is anything to throw */
const up = (m, v) => !m.o.ghost && !m.o.stuck && m.o.ground && jump(m.o, v);
/** where the other one will be in a moment, or a place beside it, never outside the bowl */
function near(m, x = 0, z = 0, soon = 0.1) {
  const { o } = m,
    far = 0.95 * m.B.land.foot;
  x += o.x + o.vx * soon;
  z += o.z + o.vz * soon;
  const d = sqrt(x * x + z * z),
    s = d > far ? far / d : 1;
  return { x: x * s, z: z * s };
}
/** takes some health and eats it */
function snack(m, much) {
  const got = m.nip(much);
  m.a.whole = min(1, m.a.whole + (80 * got) / m.B.kits[m.a.seat].hp);
}
/** something that runs from wall to wall along w, `side` beside the point p. v: m/s */
function runner(m, p, w, side, r, v) {
  const x = p.x - w.z * side,
    z = p.z + w.x * side,
    R = 0.95 * m.B.land.R,
    b = x * w.x + z * w.z,
    q = b * b - x * x - z * z + R * R;
  if (q <= 0) return;
  const s = sqrt(q);
  m.patch(PATCH.HERD, x - w.x * (b + s), z - w.z * (b + s), r, round((120 * s) / v), w.x * v, w.z * v);
}
export const SPECIAL = {
  // over the other one, and in from behind
  frog: { id: 'hop', for: 60, at(m, t) {
    const a = m.a;
    if (t === 0) {
      const w = m.way,
        p = near(m, w.x * 0.5, w.z * 0.5, 0.25);
      a.hx = 0;
      m.me('safe', 60);
      m.me('ghost', 16, 0);
      m.leap(p.x, p.z, 20);
    } else if (t > 9 && a.ground && !a.hx) {
      a.hx = 1;
      m.act('land');
      m.wave(0.55, 3.5);
      m.rush(3.9, 15, 0.4);
      m.me('hard', 24, 2);
      m.me('bite', 20, 1.8);
    }
  } },
  // a ball that nothing moves, and then it rolls
  hedgehog: { id: 'curl', for: 54, at(m, t) {
    if (t === 0) m.me('tuck', 26);
    else if (t === 24) {
      m.B.end(m.a, 'tuck');
      m.act('roll');
      m.rush(3.3, 28, 0.03, m.stick);
      m.me('hard', 30, 1.6);
      m.me('bite', 30, 1.4);
    }
  } },
  // slime behind it
  snail: { id: 'trail', for: 100, at(m, t) {
    if (t === 0) {
      m.me('quick', 100, 1.7);
      m.me('feed', 100, 0.05);
      m.me('hard', 100, 1.8);
    }
    if (t % 12 === 0) m.patch(PATCH.INK, m.a.x, m.a.z, 0.28, 260);
  } },
  // calls twice, then knows where to go
  bat: { id: 'echo', for: 36, at(m, t) {
    if (t === 0) m.me('safe', 36);
    if (t === 0 || t === 10) m.act('echo', 0.6);
    if (t === 12) {
      m.rush(3.7, 22, 0.4);
      m.me('hard', 26, 1.6);
      m.me('bite', 24, 1.8);
    }
  } },
  // a few steps back, then the head
  goat: { id: 'butt', for: 32, at(m, t) {
    if (t === 0) {
      const w = m.way;
      m.act('stamp');
      m.me('safe', 32);
      m.me('hard', 12, 2);
      m.rush(1.7, 9, 0, { x: -w.x, z: -w.z });
    } else if (t === 10) {
      m.rush(4.4, 16, 0.22);
      m.me('hard', 30, 2.4);
      m.me('bite', 24, 2.5);
    }
  } },
  // a warm cloud
  dumpling: { id: 'steam', for: 10, at(m, t) {
    if (t) return;
    m.me('push', 110, 9);
    m.me('feed', 110, 0.05);
  } },
  // a small flame, and it hops back
  dragon: { id: 'hiccup', for: 30, at(m, t) {
    if (t) return;
    const w = m.way,
      a = m.a;
    m.act('hic', 0.7);
    for (const d of [0.3, 0.55, 0.8]) m.patch(PATCH.FIRE, a.x + w.x * d, a.z + w.z * d, 0.17, 130);
    m.wave(0.7, 3.4);
    a.vx -= w.x * 1.1;
    a.vz -= w.z * 1.1;
    jump(a, 1.1);
  } },
  // down here, up there, on the side of the middle
  marmot: { id: 'burrow', for: 40, at(m, t) {
    const { a, o } = m;
    if (t === 0) {
      m.act('dig', 0.2);
      m.patch(PATCH.HOLE, a.x, a.z, 0.2, 40, a.x, a.z);
      m.me('ghost', 26, 0);
    } else if (t < 20) a.vx = a.vz = 0;
    else if (t === 20) {
      const w = outwards(o, m.way);
      m.B.end(a, 'ghost');
      a.x = o.x - w.x * 0.33;
      a.z = o.z - w.z * 0.33;
      a.y = m.B.land.y(a.x, a.z);
      a.vx = o.vx * 0.5;
      a.vz = o.vz * 0.5;
      a.ground = 1;
      m.patch(PATCH.HOLE, a.x, a.z, 0.2, 40, a.x, a.z);
      m.act('up', 0.3);
      up(m, 1.4);
      m.hit(4.5);
      m.daze(12);
    }
  } },
  // takes hold, once round, and lets go: where the stick points
  macaque: { id: 'swing', for: 64, at(m, t) {
    if (t === 0) {
      m.me('safe', 64);
      m.rush(3.2, 26, 0.18);
      m.me('grab', 30, 28);
    } else if (m.o.stuck === 2) m.act('letgo');
    else if (t > 32 && !m.o.stuck) m.a.mv = 0;
  } },
  // lands, and stays where it is
  panda: { id: 'sit', for: 50, at(m, t) {
    if (t === 0) {
      const p = near(m, 0, 0, 0.2);
      m.me('safe', 40);
      m.leap(p.x, p.z, 19);
    } else if (t > 9 && m.a.ground) {
      m.act('sit', 0.5);
      m.wave(0.55, 8);
      m.me('tuck', 40);
      m.me('feed', 40, 0.04);
      m.a.mv = 0;
    }
  } },
  // everybody falls in, and is spat out again
  hippo: { id: 'yawn', for: 96, held: 1, at(m, t) {
    if (t === 0) {
      const w = m.way;
      m.act('yawn', 0.9);
      m.a.rx = w.x;
      m.a.rz = w.z;
      m.me('safe', 96);
      m.it('tow', 42, 18);
      m.me('grab', 44, 28);
      m.me('hard', 44, 1.4);
    } else if (m.o.stuck > 1) m.rush(1.3, 3, 0.02, m.i.x * m.i.x + m.i.z * m.i.z > 1600 ? m.stick : { x: m.a.rx, z: m.a.rz });
    else if (t > 46) m.a.mv = 0;
  } },
  // out of its trunk
  elephant: { id: 'shower', for: 44, at(m, t) {
    if (t === 0) {
      const p = near(m, 0, 0, 0.15);
      m.patch(PATCH.WATER, p.x, p.z, 0.42, 280);
      m.it('wind', 44, 12);
      m.wave(0.85, 3.5);
    }
    if (t % 15 === 0) m.act('spray', 0.8);
  } },
  // sings at noon
  cicada: { id: 'song', for: 40, at(m, t) {
    if (t === 0) m.it('slow', 110, 0.6);
    if (t % 14) return;
    m.act('song', 1);
    m.wave(1.2, 1.8);
  } },
  // left, right, there
  sardine: { id: 'zigzag', for: 42, at(m, t) {
    if (t === 0) {
      m.me('safe', 42);
      m.me('hard', 20, 1.5);
      m.rush(3.6, 10, 0, turned(m.way, 0.9));
    } else if (t === 11) {
      m.act('turn');
      m.rush(3.6, 10, 0, turned(m.way, -0.9));
    } else if (t === 22) {
      m.act('turn');
      m.rush(4, 16, 0.4);
      m.me('hard', 22, 2.4);
      m.me('bite', 20, 2.5);
    }
  } },
  // on its belly
  otter: { id: 'slide', for: 32, at(m, t) {
    if (t === 0) {
      m.rush(3.6, 28, 0.12, m.stick);
      m.me('hard', 40, 2.4);
      m.me('bite', 30, 2.2);
    }
    if (t % 7 === 0) m.patch(PATCH.INK, m.a.x, m.a.z, 0.2, 220);
  } },
  // high out of the water
  orca: { id: 'breach', for: 60, at(m, t) {
    const a = m.a;
    if (t === 0) {
      const p = near(m, 0, 0, 0.35);
      m.me('safe', 60);
      m.me('ghost', 24, 0);
      m.leap(p.x, p.z, 28);
    } else if (t > 10 && a.ground) {
      m.B.end(a, 'ghost');
      m.act('splash', 0.7);
      m.wave(0.7, 8);
      m.patch(PATCH.WATER, a.x, a.z, 0.38, 220);
      a.mv = 0;
    }
  } },
  // ---- the Riplords'
  // a little light on the far side
  fox: { id: 'foxfire', for: 10, at(m, t) {
    if (t) return;
    const w = outwards(m.o, m.way),
      d = 0.55 * m.B.land.foot;
    m.act('foxfire', 0.3);
    m.patch(PATCH.LAMP, -w.x * d, -w.z * d, 0.2, 150);
    m.patch(PATCH.FIRE, -w.x * d, -w.z * d, 0.3, 180);
    m.me('ghost', 16, 0);
    m.me('hard', 120, 2);
    m.me('feed', 100, 0.04);
    m.me('bite', 130, 2);
  } },
  // trots off, the other one behind it, and turns round
  xolo: { id: 'comealong', for: 76, at(m, t) {
    if (t === 0) {
      const w = m.way,
        s = m.i.x * m.i.x + m.i.z * m.i.z > 1600;
      m.act('come', 0.6);
      m.me('safe', 76);
      m.me('hard', 76, 1.4);
      m.it('tow', 52, 13);
      m.rush(2.1, 50, 0, s ? m.stick : { x: -w.x, z: -w.z });
    } else if (t === 54) {
      m.rush(3.9, 16, 0.3);
      m.me('bite', 20, 1.5);
    }
  } },
  // slow and wide
  cougar: { id: 'stroll', for: 50, at(m, t) {
    if (t) return;
    m.act('stroll', 0.5);
    m.me('big', 54, 1.3);
    m.me('push', 50, 10);
    m.me('hard', 54, 1.5);
    m.rush(2.6, 46, 0.012, m.stick);
  } },
  // tied to its own reef
  garibaldi: { id: 'reef', for: 10, at(m, t) {
    if (t) return;
    const a = m.a;
    m.act('home', 0.4);
    if (!a.rope) {
      a.ax = a.x;
      a.az = a.z;
      m.me('rope', 90, 0.5);
    }
    m.wave(0.75, 5);
    m.me('hard', 110, 2.4);
    m.me('bite', 110, 2);
    m.me('quick', 110, 1.5);
  } },
  // the other one stays where it is
  kangal: { id: 'stay', for: 10, at(m, t) {
    if (t) return;
    m.act('bark', 0.8);
    if (!m.o.ghost) {
      m.o.ax = m.o.x;
      m.o.az = m.o.z;
      m.it('rope', 90, 0.2);
    }
    m.me('bite', 100, 1.5);
  } },
  // under it, and up
  elk: { id: 'antlers', for: 30, at(m, t) {
    if (t === 0) {
      m.me('safe', 30);
      m.me('hard', 30, 1.4);
      m.rush(3.5, 26, 0.14);
    } else if (m.way.d < 0.42 && !m.o.ghost && !m.o.stuck) {
      m.act('lift', 0.3);
      m.B.end(m.a, 'rush');
      up(m, 2);
      m.hit(5.5);
      m.a.mv = 0;
    }
  } },
  // one has to look
  pheasant: { id: 'fan', for: 38, at(m, t) {
    if (t === 0) {
      m.act('fan', 1);
      if (m.way.d < 1.3 && !m.o.ghost) m.daze(24);
    } else if (t === 16) {
      m.rush(3.7, 16, 0.25);
      m.me('bite', 20, 2.4);
      m.me('hard', 24, 2);
    }
  } },
  // only a log
  crocodile: { id: 'log', for: 66, at(m, t) {
    if (t === 0) {
      m.me('blub', 52);
      m.me('safe', 64);
      m.rush(1.4, 50, 0.25);
    } else if (t === 52) {
      m.B.end(m.a, 'blub');
      m.act('snap');
      m.rush(4.6, 11, 0.35);
      m.me('hard', 14, 2);
      m.me('bite', 14, 1.7);
    }
  } },
  // sits still, and then it was no stone
  rascasse: { id: 'stone', for: 54, at(m, t) {
    if (t === 0) {
      m.me('tuck', 50);
      m.me('feed', 50, 0.03);
    } else if (t === 50) {
      m.B.end(m.a, 'tuck');
      m.act('spines', 0.75);
      m.wave(0.75, 7);
    }
  } },
  // stands, waits, and is very quick once
  heron: { id: 'patience', for: 36, at(m, t) {
    if (t === 0) m.me('hard', 34, 1.8);
    if (t < 32) {
      m.a.vx *= 0.88;
      m.a.vz *= 0.88;
    } else if (t === 32) {
      m.act('peck', 0.9);
      if (m.way.d < 0.9) {
        m.hit(8);
        m.daze(10);
      }
    }
  } },
  // ---- the museum
  // brings its pond along, and nothing moves it in there
  redpanda: { id:'sidestep', for:45, at(m,t) {
    if (!t) { m.me('safe',23); m.rush(2.6,13,0,turned(m.way,1.35)); }
    if (t===16) { m.rush(3.8,21,0.13); m.me('bite',24,1.9); }
  } },
  giraffe: { id:'neckarc', for:44, at(m,t) {
    if (!t) { m.me('hard',44,1.6); m.rush(3.5,19,0.03); }
    if (t===16) { m.wave(.88,4.5); if (m.way.d < .86) up(m,1.5); }
  } },
  tiger: { id:'bound', for:68, at(m,t) {
    if(t===0 || t===38){ m.me('hard',23,1.6); m.rush(4,20,.32); m.me('bite',23,2); }
  } },
  faience: { id: 'pond', for: 60, at(m, t) {
    if (t === 0) {
      m.act('under', 0.45);
      m.patch(PATCH.WATER, m.a.x, m.a.z, 0.5, 260);
      m.wave(0.7, 5);
      m.me('hard', 100, 2);
      m.me('feed', 60, 0.04);
    } else if (t === 24) {
      m.rush(3.3, 26, 0.2);
      m.me('bite', 30, 1.9);
    }
  } },
  // past the other one with the horn down, and once more from the other side
  unicorn: { id: 'tilt', for: 74, at(m, t) {
    if (t === 0) {
      m.act('stamp');
      m.me('safe', 74);
      m.me('hard', 74, 1.7);
    }
    if (t !== 8 && t !== 42) return;
    m.rush(4.3, 22, 0.05);
    m.me('bite', 24, 2.3);
  } },
  // one beat of the wings, and then all of it
  griffin: { id: 'wingbeat', for: 44, at(m, t) {
    if (t === 0) {
      m.me('safe', 44);
      m.wave(1.1, 3.6);
      m.it('wind', 18, 12);
    } else if (t === 20) {
      m.rush(3.9, 20, 0.28);
      m.me('bite', 24, 2);
      m.me('hard', 26, 1.8);
    }
  } },
}; // prettier-ignore
export const SIGNATURE = {
  // so loud that the bowl jumps
  frog: { id: 'choir', for: 64, at(m, t) {
    if (t % 30) return;
    m.act('croak', 1.4);
    up(m, 1.5);
    m.wave(1.7, 3.2);
    m.daze(8);
  } },
  // five rings of prickles
  hedgehog: { id: 'pincushion', for: 52, at(m, t) {
    if (t === 0) m.me('hard', 60, 1.5);
    if (t % 12) return;
    m.act('prickles', 0.95);
    if (t === 48) m.wave(0.95, 6);
    else if (m.way.d < 0.95) m.nip(0.025);
  } },
  // whatever was in the bin lands round the other one
  raccoon: { id: 'loot', for: 36, at(m, t) {
    if (t === 0) m.act('lid', 0.4);
    if (t % 7) return;
    const n = t / 7,
      w = turned({ x: 1, z: 0 }, n * 2.4),
      p = near(m, w.x * 0.26, w.z * 0.26),
      kind = n % 2 ? (n === 1 ? PATCH.INK : PATCH.HONEY) : PATCH.BUMPER;
    m.patch(kind, p.x, p.z, n % 2 ? 0.3 : 0.13, 300);
  } },
  // very fast, once
  snail: { id: 'express', for: 10, at(m, t) {
    if (t) return;
    m.act('zoom', 0.4);
    m.me('quick', 240, 2.6);
    m.me('bite', 240, 1.9);
    m.me('hard', 240, 1.9);
  } },
  // dark, flap, bang, light
  bat: { id: 'lightsout', for: 72, at(m, t) {
    if (t === 0) {
      m.act('dark', 1.4);
      m.me('safe', 72);
      m.it('slick', 70);
      m.it('slow', 70, 0.7);
      m.me('ghost', 44, 0);
      m.me('quick', 44, 1.5);
    } else if (t === 46) {
      m.rush(4.6, 18, 0.35);
      m.me('bite', 22, 2);
    } else if (t === 70) m.act('light', 1.4);
  } },
  // up to the rim, and down with half the mountain
  goat: { id: 'avalanche', for: 80, at(m, t) {
    const a = m.a;
    if (t === 0) {
      const w = m.way,
        out = outwards(a, { x: -w.x, z: -w.z }),
        far = 0.93 * m.B.land.foot;
      a.hx = 0;
      m.act('rumble', 0.8);
      m.me('safe', 80);
      m.me('hard', 90, 2);
      m.leap(out.x * far, out.z * far, 20);
    } else if (t > 8 && a.ground && !a.hx) {
      const w = m.way;
      a.hx = 1;
      m.rush(3.7, 32, 0.06);
      m.me('bite', 36, 2);
      for (let n = -2; n < 3; n++) runner(m, m.o, w, 0.27 * n, 0.1, (2.9 - 0.3 * max(n, -n)) * sqrt(m.k));
    }
  } },
  // six more
  dumpling: { id: 'basket', for: 74, at(m, t) {
    if (t % 14) return;
    const p = near(m);
    m.mark('drop', p.x, p.z, 0.2);
    m.patch(PATCH.BUMPER, p.x, p.z, 0.12, 170);
  } },
  // all the hiccups at once
  dragon: { id: 'fireworks', for: 74, at(m, t) {
    if (t === 0) m.me('hard', 90, 1.4);
    if (t % 14) return;
    const p = near(m);
    m.mark('firework', p.x, p.z, 0.4);
    m.patch(PATCH.FIRE, p.x, p.z, 0.2, 130);
    m.wave(1.2, 2.2);
  } },
  // everybody stands still, but for one
  marmot: { id: 'whistle', for: 10, at(m, t) {
    if (t) return;
    m.act('whistle', 1.4);
    m.it('hold', 30);
    m.me('quick', 160, 1.5);
    m.me('bite', 110, 1.7);
  } },
  // four runs through the picnic
  macaque: { id: 'picnic', for: 104, at(m, t) {
    const a = m.a;
    if (t === 0) m.me('safe', 104);
    if (t % 26 === 0) {
      a.hx = 1;
      m.me('ghost', 20, 0);
      m.rush(3.7, 19, 0.02);
    } else if (a.hx && m.way.d < 0.34 && !m.o.ghost) {
      a.hx = 0;
      m.act('snack', 0.2);
      snack(m, 0.05);
    }
  } },
  // rolls, and rolls, and rolls
  panda: { id: 'roly', for: 100, at(m, t) {
    if (t === 0) {
      m.act('roll', 0.5);
      m.me('safe', 104);
      m.me('big', 110, 1.45);
      m.me('hard', 110, 1.6);
    }
    if (t % 25 === 0) m.rush(2.8, 26, 0.06);
  } },
  // only ears, and then all of it
  hippo: { id: 'comeup', for: 64, at(m, t) {
    if (t === 0) {
      m.act('under', 0.45);
      m.me('safe', 64);
      m.me('ghost', 60, 0);
      m.patch(PATCH.WATER, m.a.x, m.a.z, 0.45, 180);
      m.rush(2.4, 56, 0.2);
    } else if (t === 58) {
      m.B.end(m.a, 'rush');
      m.B.end(m.a, 'ghost');
      m.act('up', 0.6);
      m.me('big', 110, 1.6);
      if (m.way.d < 0.65) up(m, 1.6);
      m.wave(0.65, 7);
    }
  } },
  // it was in better shape four seconds ago
  elephant: { id: 'remember', for: 10, at(m, t) {
    if (t) return;
    const a = m.a,
      n = PAST - 1;
    m.act('remember', 0.5);
    a.spin = max(a.spin, min(a['qs' + n], a.spin + 0.2 * m.k));
    a.whole = max(a.whole, min(a['qw' + n], a.whole + 0.3 * m.k));
    m.me('hard', 110, 1.6);
    m.me('bite', 110, 1.5);
  } },
  // out of the old one
  cicada: { id: 'newskin', for: 10, at(m, t) {
    if (t) return;
    m.act('shed', 0.3);
    m.me('blub', 220);
    m.me('feed', 40, 0.1);
    m.me('quick', 220, 1.5);
    m.me('bite', 220, 1.8);
  } },
  // cousins, from three sides
  sardine: { id: 'shoal', for: 46, at(m, t) {
    if (t % 22) return;
    const w = turned(m.way, (t / 22) * THIRD);
    m.act('shoal', 1, w);
    for (let n = -1; n < 2; n++) runner(m, near(m, 0, 0, 0.3), w, 0.17 * n, 0.07, 2.9 * sqrt(m.k));
  } },
  // tied to the otter, wherever it goes
  otter: { id: 'hands', for: 112, at(m, t) {
    const { a, o } = m;
    if (t === 0) {
      if (o.ghost) return void (a.mv = 0);
      m.act('hands', 0.4);
      m.me('safe', 112);
      m.me('hard', 112, 1.7);
      m.me('quick', 112, 1.5);
      m.B.fx(o, 'rope', 112, 0.42);
    }
    o.ax = a.x;
    o.az = a.z;
    if (t < 100 && o.rope) return;
    m.B.end(o, 'rope');
    m.act('letgo', 0.4);
    if (m.way.d < 0.7) m.hit(7);
    a.mv = 0;
  } },
  // the third one is the big one
  orca: { id: 'wavewash', for: 68, at(m, t) {
    if (t % 32) return;
    const n = t / 32;
    m.act('wave', 0.9 + 0.3 * n);
    m.wave(1.7, 2.4 + 1.6 * n);
    m.it('wind', 24, 10 + 4 * n);
  } },
  // ---- the Riplords'
  // nine lanterns in a ring, and the fox between them
  fox: { id: 'lanterns', for: 66, at(m, t) {
    const a = m.a;
    if (t === 0) {
      a.hx = m.o.x;
      a.hz = m.o.z;
      m.me('safe', 66);
    }
    if (t < 18 && t % 2 === 0) {
      const w = turned({ x: 1, z: 0 }, (t / 2) * 0.6981317),
        x = a.hx + w.x * 0.42,
        z = a.hz + w.z * 0.42;
      if (x * x + z * z < m.B.land.R * m.B.land.R) {
        m.mark('lantern', x, z, 0.13);
        m.patch(PATCH.FIRE, x, z, 0.14, 240);
      }
    }
    if (t === 18 || t === 42) m.me('ghost', 6, 0);
    if (t === 24 || t === 48) {
      m.rush(4, 16, 0.25);
      m.me('bite', 18, 2.4);
      m.me('hard', 20, 2);
    }
  } },
  // a line of candles through the middle, and the dog runs along it
  xolo: { id: 'candles', for: 60, at(m, t) {
    const a = m.a;
    if (t === 0) {
      const w = outwards(m.o, m.way);
      a.hx = w.x;
      a.hz = w.z;
      m.me('safe', 60);
      m.me('hard', 60, 1.5);
      m.me('feed', 60, 0.05);
    }
    if (t < 28 && t % 4 === 0) {
      const d = (-0.84 + 0.07 * t) * m.B.land.foot;
      m.mark('candle', a.hx * d, a.hz * d, 0.15);
      m.patch(PATCH.FIRE, a.hx * d, a.hz * d, 0.16, 260);
    } else if (t === 32) {
      m.rush(4, 22, 0.25);
      m.me('bite', 26, 1.7);
    }
  } },
  // snow from everywhere
  cougar: { id: 'whiteout', for: 120, at(m, t) {
    if (t === 0) {
      m.it('slow', 130, 0.65);
      m.it('slick', 130);
      m.me('hard', 130, 1.5);
      m.me('bite', 130, 1.5);
    }
    if (t % 20 === 0) m.act('snow', 1.4);
  } },
  // kelp on three sides
  garibaldi: { id: 'kelp', for: 10, at(m, t) {
    if (t) return;
    const p = near(m);
    m.act('kelp', 0.6);
    for (let n = 0; n < 3; n++) {
      const w = turned(m.way, n * THIRD);
      m.patch(PATCH.WALL, p.x + w.x * 0.32, p.z + w.z * 0.32, 0.36, 260, w.x, w.z);
    }
    m.me('quick', 180, 1.4);
    m.me('hard', 110, 1.6);
    m.me('bite', 110, 2.3);
  } },
  // and again
  kangal: { id: 'fetch', for: 100, at(m, t) {
    if (t === 0) {
      m.me('safe', 100);
      m.me('hard', 100, 1.5);
    }
    if (t !== 0 && t !== 54) return;
    m.act('fetch', 0.6);
    m.it('tow', 36, 18);
    m.rush(3.2, 32, 0.25);
    m.me('grab', 34, 16);
  } },
  // ice, wherever one looks
  elk: { id: 'firstfrost', for: 10, at(m, t) {
    if (t) return;
    const p = near(m);
    m.act('frost', 1.2);
    m.patch(PATCH.INK, p.x, p.z, 0.36, 340);
    for (let n = 0; n < 3; n++) {
      const w = turned(m.way, n * THIRD),
        q = near(m, w.x * 0.52, w.z * 0.52);
      m.patch(PATCH.INK, q.x, q.z, 0.28, 340);
    }
    m.me('quick', 220, 1.4);
    m.me('bite', 200, 1.5);
    m.me('hard', 140, 1.45);
  } },
  // feather by feather
  pheasant: { id: 'goldrain', for: 104, at(m, t) {
    if (t === 0) {
      m.me('safe', 104);
      m.me('float', 98, 0.38);
      m.me('ghost', 102, 0);
      m.rush(1.9, 96, 0.3);
    } else if (t === 100) {
      m.B.end(m.a, 'float');
      m.B.end(m.a, 'ghost');
      m.act('down', 0.6);
      m.wave(0.6, 6);
    } else if (t % 12 === 0 && m.way.d < 0.5) {
      m.act('feather', 0.2);
      m.nip(0.025);
    }
  } },
  // holds on, and round they go
  crocodile: { id: 'over', for: 112, at(m, t) {
    if (t === 0) {
      m.me('safe', 112);
      m.me('hard', 112, 1.5);
      m.me('grab', 36, 48);
      m.rush(3.4, 34, 0.2);
    } else if (m.o.stuck > 1) {
      m.rush(1.6, 3, 0, turned({ x: 1, z: 0 }, t * 0.13));
      if (m.o.stuck % 10 === 0) {
        m.act('over', 0.4);
        m.nip(0.02);
      }
    } else if (t > 38) m.a.mv = 0;
  } },
  // three gusts
  rascasse: { id: 'mistral', for: 116, at(m, t) {
    if (t === 0) {
      m.me('quick', 130, 1.4);
      m.me('bite', 130, 1.4);
    }
    if (t % 44) return;
    m.act('gust', 1.2);
    m.it('wind', 28, 10 + t / 11);
    m.wave(1.7, 1.6);
  } },
  // nothing is quick any more, but its neck
  heron: { id: 'fog', for: 126, at(m, t) {
    if (t === 0) {
      m.act('fog', 1.4);
      m.it('slow', 170, 0.5);
    } else if (t % 40 === 4) {
      m.act('peck', 0.7);
      if (m.way.d < 0.7) m.hit(4.5);
    }
  } },
  // ---- the museum
  // the river rises three times, and the hippo comes along with it
  redpanda: { id:'tailspin', for:78, at(m,t) {
    if (!t) m.me('safe',73);
    if(t===0 || t===19 || t===38) m.rush(3.2,18,.12,turned(m.way,.85));
    if(t===55){ m.rush(4,19,.07); m.me('bite',21,2.45); }
    if(t===69) m.wave(.82,4);
  } },
  giraffe: { id:'treeline', for:83, at(m,t) {
    if (!t) m.me('hard',83,2);
    if(t===0 || t===26 || t===52) m.rush(3.2,17,.18);
    if(t===16 || t===42 || t===68){ m.act('stamp'); m.wave(.67+t*.005,3.1+t*.042); }
  } },
  tiger: { id:'prowl', for:76, at(m,t) {
    if(!t){m.me('safe',74);m.me('ghost',32,0);m.rush(2.2,21,0,turned(m.way,-1.25));}
    if(t===33){m.rush(4.4,25,.26);m.me('bite',27,2.75);m.me('hard',28,1.7);}
    if(t===59)m.wave(.91,5);
  } },
  faience: { id: 'flood', for: 100, at(m, t) {
    if (t === 0) {
      m.me('safe', 100);
      m.me('big', 120, 1.35);
      m.me('hard', 120, 1.6);
    }
    if (t % 30 || t > 60) return;
    const p = near(m);
    m.act('wave', 0.9 + t / 100);
    m.patch(PATCH.WATER, p.x, p.z, 0.34, 240);
    m.wave(1.3, 2.4 + t / 40);
    m.rush(2.9, 24, 0.12);
    m.me('bite', 26, 1.6);
  } },
  // round it at a gallop: flowers where it stepped. Then straight through them
  unicorn: { id: 'meadow', for: 104, at(m, t) {
    if (t === 0) {
      m.me('safe', 104);
      m.me('hard', 104, 1.4);
      m.me('feed', 100, 0.04);
    }
    if (t < 80) {
      if (t % 20 === 0) m.rush(3, 21, 0.03, turned(m.way, 0.95));
      if (t % 10 === 0) m.patch(PATCH.HONEY, m.a.x, m.a.z, 0.2, 260);
    } else if (t === 82) {
      m.rush(4.4, 18, 0.35);
      m.me('bite', 22, 2.6);
    }
  } },
  // nothing left of it but pieces. They find each other again: gold
  griffin: { id: 'pieces', for: 76, at(m, t) {
    const a = m.a;
    if (t === 0) {
      m.act('stamp');
      m.me('safe', 76);
      m.me('ghost', 54, 0);
      for (let n = 0; n < 5; n++) {
        const w = turned(m.way, n * 1.2566371 + 0.6),
          p = near(m, w.x * 0.42, w.z * 0.42);
        m.patch(PATCH.BUMPER, p.x, p.z, 0.11, 190);
      }
      m.rush(2.2, 44, 0.2);
    } else if (t === 54) {
      m.B.end(a, 'ghost');
      m.act('remember', 0.6);
      a.whole = min(1, a.whole + 0.12 * m.k);
      m.wave(0.8, 6);
      m.me('hard', 120, 1.8);
      m.me('bite', 90, 2);
    }
  } },
}; // prettier-ignore
