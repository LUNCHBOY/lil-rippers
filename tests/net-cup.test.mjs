// What is battled on, in a whole room: one online cup from the board to the last battle, and the host's choice in a duel.
import { GROUND } from '../game/js/rip/cup/rivals.js';
import { ARENAS } from '../game/js/rip/words.js';
import { CUPS } from '../game/js/rip/cup/cups.js';
import * as bracket from '../game/js/rip/cup/bracket.js';
import { cleanDoc } from '../game/js/rip/net/room.js';
import { packState, readState } from '../game/js/rip/net/wire.js';
import { house } from './net-house.mjs';
import { ok, over, same } from './net-kit.mjs';
const copy = (o) => JSON.parse(JSON.stringify(o)),
  id = process.argv[2] || 'alley';
{
  const H = house({ ping: 40, jitter: 8, loss: 2 }),
    l = [H.add(true), H.add(false), H.add(false)],
    a = l[0];
  H.run(1.5);
  a.room.choose({ mode: 'cup', cup: id });
  H.run(0.3);
  // the room shows the first one before there is a board
  const before = l.map((c) => c.room.arena);
  let round = 0,
    battles = 0,
    kind = 0;
  for (; round < 3 && a.room.cup?.champion == null; round++) {
    for (const c of l) if (c !== a) c.room.set({ ready: true });
    H.run(0.5);
    const told = l.map((c) => c.room.arena);
    if (!ok(a.room.playing || a.room.start(), `round ${round + 1} starts: ${a.room.wait}`)) break;
    H.run(0.5);
    // what each of them has on the board (cup/board.js draws arenaOf), and what is under their Lil Ripper
    const board = l.map((c) => bracket.arenaOf(c.room.cup, round));
    ok(new Set([...board, ...told, ...(round ? [] : before)]).size === 1, `the same everywhere: ${told} ${board}`);
    for (const c of l) {
      if (!c.on) {
        const w = c.room.watchable[0];
        if (!w || !ok(c.room.watch(w.id), 'watches')) continue;
        H.run(1);
      }
      const { match, session } = c.on,
        q = bracket.setup(c.room.cup, match.cup),
        B = session.battle;
      battles++;
      ok(
        B.arena === board[0] && match.arena === board[0],
        `round ${round + 1}: ${B.arena} under, ${board[0]} on the board`,
      );
      q.seats.forEach((s, i) => {
        ok(
          JSON.stringify(match.seats[i].ripper) === JSON.stringify(s.ripper),
          `the parts of the bracket, tip ${s.ripper.tip}`,
        );
        if (!s.cpu) return;
        // the computer player itself: as kind, as good and of the same kind as alone
        const [x, y] = [session.bots?.[i] ?? null, q.bots[i]],
          m = match.seats[i];
        ok(m.gentle === y.gentle && m.skill === y.skill && m.style === y.style, `gentle ${m.gentle} ${y.gentle}`);
        if (x) ok(x.gentle === y.gentle, 'the one that plays is gentle too');
        if (m.gentle) kind++;
      });
    }
    ok(
      H.run(300, () => l.every((c) => !c.room.playing && c.room.settled)),
      'the round ends',
    );
    for (const m of a.room.doc.matches) {
      const two = l.filter((c) => c.on?.match.id === m.id && c.on.me >= 0);
      if (two.length !== 2) continue;
      ok(
        new Set(two.map((c) => c.on.session.checks.at(-1).hash)).size === 1 && same(two.map((c) => c.ears.at(-1))),
        'the same bits at the end, and both were told the same',
      );
      ok(
        two.every((c) => !c.on.session.stats.desync),
        'no difference on the way',
      );
    }
    for (const c of l) c.room.stop(), (c.on = null);
    console.log(`round ${round + 1}: ${board[0]}`);
  }
  ok(a.room.cup?.champion != null, 'somebody wins');
  ok(new Set(l.map((c) => JSON.stringify(c.room.cup))).size === 1, 'the same bracket');
  ok(battles >= 4, `${battles} battles looked at`);
  if (id === CUPS[0].id) ok(kind > 0, 'somebody met a gentle one');
}
// ---- a duel: the host picks, or chance does, and everybody sees it before
{
  const H = house(),
    [a, b, c] = [H.add(true), H.add(false), H.add(false)],
    seen = () => [a, b, c].map((q) => q.room.arena);
  H.run(1.5);
  const chance = seen();
  ok(new Set(chance).size === 1 && ARENAS.includes(chance[0]), `by chance, the same for all: ${chance}`);
  const rolled = new Set();
  for (let i = 0; i < 200; i++) a.room.choose({ arena: '' }), rolled.add(a.room.arena), H.run(0.05);
  ok(rolled.size === ARENAS.length, `chance knows them all: ${[...rolled]}`);
  ok(b.room.choose({ arena: 'twin' }) === false, 'only the host picks');
  for (const arena of ['twin', 'gaps', '']) {
    a.room.choose({ arena });
    for (const q of [b, c]) q.room.set({ ready: true });
    H.run(0.5);
    const told = seen();
    ok(new Set(told).size === 1 && (!arena || told[0] === arena), `${arena || 'chance'}: ${told}`);
    // one we do not know changes nothing at all
    const was = JSON.stringify(a.room.doc);
    ok(a.room.choose({ arena: 'moon', mode: 'cup' }) === false && JSON.stringify(a.room.doc) === was, 'no moon');
    ok(a.room.start(), 'starts');
    H.run(3);
    const two = [a, b, c].filter((q) => q.on);
    ok(two.length === 2 && two.every((q) => q.on.session.battle.arena === told[0]), `played on ${told[0]}`);
    // a whole state that would put us on another ground is thrown away
    const s = two[0].on.session,
      f = s.moment('back'),
      at = [...readState(f.s, s.size)];
    ok(at[s.names.indexOf('arena')] === ARENAS.indexOf(told[0]), 'the arena is in the state');
    at[s.names.indexOf('arena')] = (ARENAS.indexOf(told[0]) + 1) % ARENAS.length;
    let no = '';
    try {
      s.load({ ...f, s: packState(Float64Array.from(at)) });
    } catch (e) {
      no = e.message;
    }
    ok(no === 'arena' && s.battle.arena === told[0], `not moved to another ground: ${no}`);
    // two results that do not agree: once more, on the same
    const m = a.room.doc.matches[0];
    for (const [i, s] of m.seats.entries()) a.room.report(s.who, { m: m.id, winner: i, points: [3, i], hash: i });
    ok(a.room.doc.matches[0].id !== m.id && a.room.doc.matches[0].arena === told[0], 'again on the same');
    H.run(1);
    for (const q of two) q.room.quit();
    H.run(1);
    for (const q of [a, b, c]) q.on = null;
    ok(!a.room.playing, 'left');
  }
  // against the computer: it dresses for the ground
  for (const q of [b, c]) q.room.leave(), (q.dead = true);
  H.run(1);
  a.room.choose({ arena: 'hill' });
  ok(a.room.start() && a.room.doc.matches[0].seats[1].bot, 'alone against the computer');
  ok(!GROUND.hill.not.includes(a.room.doc.matches[0].seats[1].ripper.tip), 'with a tip for the hill');
}
// ---- a list from another version, with a ground we do not have
{
  const say = async (spoil, why) => {
    const H = house(),
      [a, b] = [H.add(true), H.add(false)];
    H.run(1);
    b.room.set({ ready: true });
    H.run(0.3);
    a.room.start();
    H.run(1);
    const d = copy(a.room.doc);
    spoil(d);
    ok(cleanDoc(d) === null, `${why}: not taken`);
    d.rev += 5;
    b.room.up.l.onmessage({ t: 'room', doc: d });
    ok(b.ended === 'version' && !b.room.game, `${why}: says so and goes: ${b.ended}`);
    H.run(1);
    ok(a.room.doc.people.length === 1 && !a.ended, `${why}: the host goes on without them`);
  };
  await say((d) => (d.arena = 'moon'), 'picked');
  await say((d) => (d.matches[0].arena = 'moon'), 'in a match');
  await say((d) => delete d.matches[0].arena, 'none in a match');
}
over();
