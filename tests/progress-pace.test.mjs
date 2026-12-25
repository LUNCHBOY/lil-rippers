// Three made-up players, a casual one, a keen one and one in between, go through the real save, battle after battle, and we look at the clock: 30 hours of play, with
// cups, the World Tour and the great deeds. Prints a table. --log prints the timeline of one of each, --look only prints
import assert from 'node:assert/strict';
import { ARENAS, IDS, bondLevel } from '../game/js/rip/words.js';
// the creatures of the great deeds have no id yet. Here they have one, so that we see all 24 (creatures need nothing from the simulation here)
for (const id of ['frog', 'hedgehog', 'raccoon', 'snail', 'bat', 'goat', 'dumpling', 'dragon'])
  if (!IDS.core.includes(id)) IDS.core.push(id);
const { open } = await import('../game/js/rip/progress/save.js'),
  { COMING, GEAR, PARTS, STARTERS, part } = await import('../game/js/rip/parts/catalogue.js'),
  { arenaOf } = await import('../game/js/rip/cup/bracket.js'),
  { rules } = await import('../game/js/rip/tour/rules.js'),
  { CITIES, PLACE } = await import('../game/js/rip/tour/cities.js'),
  { CAST } = await import('../game/js/cast/index.js');

/** minutes from one battle to the next: 1.25 for the battle with rips and stops, the rest is walking, bench, shop. wins: against people of the
 *  same kind. on: how much of the time they are out for something new and not just playing about */
const PLAYERS = {
    casual: { min: 2.2, wins: 0.45, on: 0.45 },
    between: { min: 2, wins: 0.53, on: 0.6 },
    keen: { min: 1.75, wins: 0.62, on: 0.75 },
  },
  HOURS = +(process.argv.find((a) => a.startsWith('--hours='))?.slice(8) || 32),
  /** minutes that a trip to a city takes besides its battles: the map, the flight, looking about */
  TRIP = 4;

/** how often things happen, measured with the bots of the cup: node tests/parts-fair.mjs prints these. Measure again when the simulation changes.
 *  out, broke: share of the rounds. sudden: rounds with sudden death. of one player in a round: guards, rips, saves, specials, sigs.
 *  big: battles with a hit of BIG or more. round: seconds */
const SEEN = { out: 0.43, broke: 0.19, sudden: 0.071, guards: 0.16, rips: 0.5, saves: 0.6, specials: 0.75, sigs: 0.17, big: 0.75, round: 9.2 }; // prettier-ignore
const rng = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** one battle, the way stage tells it. Better players do more of everything */
function battle(rand, chance, wins, save, more) {
  const won = rand() < chance,
    finishes = [],
    points = [0, 0],
    k = 0.45 + wins,
    some = (mean) => {
      let n = 0;
      for (let p = rand(), e = Math.exp(-mean); p > e; p *= rand()) n++;
      return n;
    };
  while (Math.max(...points) < 3) {
    const q = rand(),
      how = q < SEEN.out ? 'out' : q < SEEN.out + SEEN.broke ? 'broke' : 'spent',
      worth = how === 'spent' ? 1 : 2;
    let seat = rand() < (won ? 0.7 : 0.3) ? 0 : 1;
    if (points[seat] + worth >= 3) seat = won ? 0 : 1;
    finishes.push({ how, seat, points: worth, sudden: rand() < SEEN.sudden });
    points[seat] += worth;
  }
  const mine = save.active(),
    level = bondLevel(mine.bond),
    n = finishes.length;
  return {
    me: 0, won, points, finishes, winner: won ? 0 : 1, arena: ARENAS[Math.floor(rand() * ARENAS.length)], ...more,
    stats: {
      hits: 6 * n + some(4), bestHit: rand() < SEEN.big ? 1 : 0.7, perfectGuards: some(SEEN.guards * n * k), perfectRips: some(SEEN.rips * n * k), dashes: some(6.5 * n), saves: Math.floor(-Math.log(1 - rand()) * SEEN.saves * n * 1.2),
      specials: level >= 1 ? some(n * SEEN.specials) : 0, sigs: level >= 3 ? some(n * SEEN.sigs) : 0, shouts: rand() < 0.7 ? 1 : 0, seconds: Math.round(n * SEEN.round * (0.6 + rand() * 0.8)), healthLeft: 0.05 + rand() * 0.95,
    },
    seats: [{ person: 'p01', ripper: mine }, { person: more?.who || CAST[1 + Math.floor(rand() * (CAST.length - 1))].id, ripper: { core: IDS.core[Math.floor(rand() * 16)], crown: IDS.crown[Math.floor(rand() * 8)], weight: rand() < 0.3 ? 'brick' : 'washer', bond: 40 } }],
  }; // prettier-ignore
}
const people = (id) => ({
    locals: [1, 2, 3, 4, 5].map((n) => ({ id: `${id}-${n}`, name: 'x' })),
    hero: { id: `${id}-hero`, name: 'x' },
  }),
  CITY_PARTS = COMING.filter((p) => p.city && p.slot !== 'core');
/** They play in turns of about ten battles: at home, a cup, or a city. Now and then they take out somebody else; the newest is taken along at once */
function player({ min, wins, on }, seed) {
  const rand = rng(seed),
    save = open(null, { random: rand, now: () => 1 }),
    T = rules(save, people, { stands: new Set(CITIES), now: () => 1 }),
    log = [],
    at = { bond: [0, 0, 0, 0, 0], opened: [], bought: [], kinds: [], deeds: [], coins: [] },
    has = new Set(),
    any = (l) => l[Math.floor(rand() * l.length)];
  save.first('p01', { core: STARTERS[seed % 3] });
  const first = save.data.active;
  let n = 0,
    trips = 0,
    wish = null;
  const time = () => n * min + trips * TRIP,
    say = (s) => log.push([time(), s]);
  const news = (r) => {
    for (const a of r.achievements || []) say(`${a.name}: ${a.line}${a.opens.length ? '. Opens ' + a.opens.map((p) => p.name) : ''}`); // prettier-ignore
    for (const a of r.achievements || []) if (a.id === a.opens[0]?.id) at.deeds.push([time(), a.id]);
    for (const p of r.unlocked || []) at.opened.push([time(), p.id]);
    for (const r of save.data.rippers)
      if (!has.has(r.core)) has.add(r.core), at.kinds.push([time(), r.core]), say(`NEW: ${r.core}. ${has.size} of 24`);
  };
  news({});
  const once = (chance, more) => {
    n++;
    const b = battle(rand, chance, wins, save, more),
      had = save.data.coins,
      r = save.battle(b);
    news(r);
    if (rand() < 0.6) news(save.care(save.data.active));
    at.coins.push(save.data.coins - had);
    const lv = bondLevel(save.of(first).bond);
    for (let i = 1; i <= lv; i++)
      if (!at.bond[i]) (at.bond[i] = save.of(first).wins + save.of(first).losses), say('bond ' + i);
    shop();
    return b;
  };
  // buys what it can: a third of the time a creature is what it saves for, later more often, else something cheap or something it dreams of
  function shop() {
    for (;;) {
      if (!wish) {
        const all = Object.values(PARTS).flat().filter((p) => save.unlocked(p.slot, p.id) && !save.owned(p.slot, p.id) && (n > 14 || p.slot !== 'core')).sort((a, b) => a.price - b.price), // prettier-ignore
          cores = all.filter((p) => p.slot === 'core'),
          // a new one of a kind they have, for the deed that needs somebody new
          green = !cores.length && rand() < 0.3 && !save.data.deeds.done.dumpling && save.data.cups.alley?.wins && !save.data.rippers.some((r) => r.wins + r.losses < 8), // prettier-ignore
          near = CITY_PARTS.filter((p) => save.data.tour.cities[p.city] && !at.bought.some((b) => b[1] === p));
        wish = green ? part('core', 'crab') : cores.length && rand() < (has.size > 12 ? 0.6 : 0.34) ? cores[0] : near.length && rand() < 0.5 ? any(near) : rand() < 0.6 ? all[0] : any(all); // prettier-ignore
        // everything is there: a second one of something, for another Lil Ripper
        wish ||= any(PARTS.crown.concat(PARTS.weight, PARTS.tip).filter((p) => save.unlocked(p.slot, p.id)));
      }
      if (save.data.coins < wish.price) return;
      if (wish.city)
        save.data.coins -= wish.price; // it has no id yet
      else news(save.buy(wish.slot, wish.id));
      at.bought.push([time(), wish]);
      say(`bought ${wish.name} (${wish.rarity}, ${wish.price})`);
      wish = null;
    }
  }
  const dress = () => {
    for (const slot of ['crown', 'weight', 'tip']) {
      const own = PARTS[slot].filter((p) => save.free(slot, p.id) > 0);
      if (own.length && rand() < 0.5) save.fit(save.data.active, slot, any(own).id);
    }
  };
  while (time() < HOURS * 60) {
    const eager = rand() < on,
      box = save.data.rippers,
      fresh = box.filter((r) => r.wins + r.losses < 8);
    // the first two hours mostly with the first one, later it stays the favourite
    save.use(rand() < (n < 50 ? 0.8 : 0.3) ? first : fresh.length && rand() < 0.4 ? any(fresh).id : any(box).id);
    if (n > 6) dress();
    const city =
      eager &&
      CITIES.find((c) => T.status(c) === 'ticket' || (T.status(c) === 'open' && !(T.city(c).stamp && T.city(c).found)));
    if (city && rand() < 0.5) {
      T.go(city);
      trips++;
      // it is well hidden, and found on one visit out of three
      if (rand() < 0.35 && T.find(city)) news({});
      for (let i = 0; i < 6; i++) {
        const c = T.city(city);
        if (c.stamp) break;
        const who = c.hero.here ? c.hero : any(c.locals.filter((l) => !l.beaten)),
          k = 1 - 0.12 * CITIES.filter((q) => T.city(q).stamp).length; // the later the city, the better its people
        T.after(once(wins * k * (c.hero.here ? 0.6 : 0.95), { who: who.id, arena: PLACE[city].arena }), city);
        news({});
      }
      T.home();
    } else if (n > 6 && rand() < (eager ? 0.7 : 0.35)) {
      const open = ['alley', 'harbour', 'summit'].filter((c) => save.cupOpen(c)),
        id = eager ? open.find((c) => !save.data.cups[c]?.wins) || any(open) : any(open),
        // somebody who is out for the deeds takes other creatures along
        coats = eager && box.length > 2 && !save.data.deeds.done.raccoon && rand() < (has.size > 14 ? 0.7 : 0.3),
        green = eager && fresh.length && id !== 'alley' && !save.data.deeds.done.dumpling && rand() < 0.5;
      if (green) save.use(any(fresh).id);
      const cup = { id, seed: 1 + Math.floor(rand() * 1e9) };
      let round = 0;
      for (; round < 3; round++) {
        if (coats) save.use(any(box.filter((r) => !save.data.deeds.cup.slice(0, round).includes(r.core))).id);
        const hard = { alley: 1.05, harbour: 0.9, summit: 0.72 }[id] * (green ? 0.85 : 1);
        if (!once(Math.min(0.95, wins * hard), { cup: { id, round }, arena: arenaOf(cup, round) }).won) break;
      }
      news(save.cup(id, round));
      if (round === 3) say('won ' + id);
    } else for (let i = 0; i < 6; i++) once(wins * 1.1);
  }
  return { log, at, save };
}
const med = (l) => l.toSorted((a, b) => a - b)[l.length >> 1],
  mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length),
  h = (m) => (Number.isFinite(m) ? +(m / 60).toFixed(1) : `>${HOURS}`),
  given = [...Object.values(GEAR), ...STARTERS, 'string'],
  price = (r) => mean(Object.values(PARTS).flat().filter((p) => p.rarity === r && p.slot !== 'core' && !given.includes(p.id)).map((p) => p.price)), // prettier-ignore
  creature = mean(PARTS.core.filter((p) => !p.given).map((p) => p.price)),
  rows = {},
  when = {},
  lack = {};
for (const [name, who] of Object.entries(PLAYERS)) {
  const all = Array.from({ length: 10 }, (_, i) => player(who, 100 + i)),
    income = mean(all.flatMap((p) => p.at.coins)) / who.min,
    early = mean(all.flatMap((p) => p.at.coins.slice(0, Math.round(120 / who.min)))) / who.min,
    before = (l, m) => l.filter(([t]) => t <= m).length,
    nth = (k) => med(all.map((p) => p.at.kinds[k - 1]?.[0] ?? Infinity)),
    wait = med(all.map((p) => { const l = [0, ...p.at.opened.map((o) => o[0]).filter((t) => t <= 120), 120]; return Math.max(...l.slice(1).map((t, i) => t - l[i])); })); // prettier-ignore
  rows[name] = {
    'minutes a battle': who.min,
    'coins a battle': +(early * who.min).toFixed(0),
    'common, min': +(price('common') / early).toFixed(1),
    'uncommon, min': +(price('uncommon') / early).toFixed(1),
    'rare, min': +(price('rare') / early).toFixed(1),
    'creature, min': +(creature / income).toFixed(0),
    'first buy, min': +med(all.map((p) => p.at.bought[0][0])).toFixed(0),
    'opened in 2 h': +mean(all.map((p) => before(p.at.opened, 120))).toFixed(1),
    'longest wait, min': +wait.toFixed(0),
    'bond 1 2 3 4, battles': [1, 2, 3, 4].map((i) => med(all.map((p) => p.at.bond[i] || 999))).join(' '),
    'creatures 2 h': +mean(all.map((p) => before(p.at.kinds, 120))).toFixed(1),
    '5 h': +mean(all.map((p) => before(p.at.kinds, 300))).toFixed(1),
    '10 h': +mean(all.map((p) => before(p.at.kinds, 600))).toFixed(1),
    '20 h': +mean(all.map((p) => before(p.at.kinds, 1200))).toFixed(1),
    '30 h': +mean(all.map((p) => p.at.kinds.length)).toFixed(1),
    '12th, h': h(nth(12)),
    '20th, h': h(nth(20)),
    'all 24, h': h(nth(24)),
    'all 24 by 30 h': +mean(all.map((p) => +(p.at.kinds.length === 24))).toFixed(2),
    'parts bought': +mean(all.map((p) => p.at.bought.length)).toFixed(0),
  };
  lack[name] = {};
  for (const p of all) for (const c of IDS.core) if (!p.at.kinds.some((k) => k[1] === c)) lack[name][c] = (lack[name][c] || 0) + 1; // prettier-ignore
  when[name] = Object.fromEntries(IDS.core.map((c) => [c, h(med(all.map((p) => p.at.kinds.find((k) => k[1] === c)?.[0] ?? Infinity)))])); // prettier-ignore
  if (process.argv.includes('--log')) {
    console.log(`\n${name}`);
    for (const [t, s] of all[7].log) console.log(`${String(Math.floor(t / 60)).padStart(3)}:${String(Math.floor(t % 60)).padStart(2, '0')}  ${s}`); // prettier-ignore
  }
}
console.table(Object.fromEntries(Object.keys(rows.casual).map((k) => [k, { casual: rows.casual[k], between: rows.between[k], keen: rows.keen[k] }]))); // prettier-ignore
for (const name in lack) console.log(name, 'still without, of 10:', JSON.stringify(lack[name]));
console.log('Hour in which half of them have it:');
for (const name in when) console.log(name.padEnd(7), Object.entries(when[name]).map(([k, v]) => `${k} ${v}`).join(' · ')); // prettier-ignore
if (process.argv.includes('--opens'))
  for (const name in PLAYERS) {
    const all = Array.from({ length: 10 }, (_, i) => player(PLAYERS[name], 100 + i)),
      ids = Object.values(PARTS).flat().filter((p) => p.lock && !p.given).map((p) => p.id); // prettier-ignore
    console.log(name, 'minute in which half of them opened it:', ids.map((id) => `${id} ${Math.round(med(all.map((p) => p.at.opened.find((o) => o[1] === id)?.[0] ?? Infinity)))}`).join(' · ')); // prettier-ignore
  }
if (!process.argv.includes('--look'))
  for (const [name, r] of Object.entries(rows)) {
    const near = (k, a, b) => assert.ok(+r[k] >= a && +r[k] <= b, `${name}: ${k} is ${r[k]}, wanted ${a} to ${b}`);
    near('common, min', 4.2, 7.5);
    near('uncommon, min', 10.5, 18);
    near('first buy, min', 2, 12);
    near('opened in 2 h', 4.5, 9); // one every 13 to 27 minutes
    near('longest wait, min', 0, 45);
    near('creatures 2 h', 3, 9);
    near('10 h', 14, 23.5);
    near('30 h', 21.5, 24);
    near('all 24 by 30 h', 0.2, 1);
  }
