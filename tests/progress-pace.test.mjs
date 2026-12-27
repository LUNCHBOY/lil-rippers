// Three made-up players, a casual one, a keen one and one in between, go through the real save, battle after battle, and we look at the clock: 60 hours of play, with
// cups, the World Tour, the great deeds, secrets and looks. Prints a table. --log prints the timeline of one of each, --look only prints
import assert from 'node:assert/strict';
import { ARENAS, IDS, bondLevel } from '../game/js/rip/words.js';
import { PAY, open } from '../game/js/rip/progress/save.js';
import { GEAR, LOOKS, PARTS, STARTERS, isLook, part } from '../game/js/rip/parts/catalogue.js';
import { CORE_PRICES } from '../game/js/rip/parts/kinds.js';
import { at as hidden } from '../game/js/rip/secrets/index.js';
import { CUPS } from '../game/js/rip/cup/cups.js';
import { arenaOf } from '../game/js/rip/cup/bracket.js';
import { rules } from '../game/js/rip/tour/rules.js';
import { CITIES, PLACE } from '../game/js/rip/tour/cities.js';
import { NEIGHBOURS, RIPLORD } from '../game/js/rip/folk/neighbours.js';
import { CAST } from '../game/js/cast/index.js';

/** minutes from one battle to the next: 1.25 for the battle with rips and stops, the rest is walking, bench, shop. wins: against people of the
 *  same kind. on: how much of the time they are out for something new and not just playing about */
const PLAYERS = {
    casual: { min: 2.2, wins: 0.45, on: 0.45 },
    between: { min: 2, wins: 0.53, on: 0.6 },
    keen: { min: 1.75, wins: 0.62, on: 0.75 },
  },
  HOURS = +(process.argv.find((a) => a.startsWith('--hours='))?.slice(8) || 60),
  /** minutes that a trip to a city takes besides its battles: the map, the flight, looking about */
  TRIP = 4,
  /** minutes for one try at a secret, and how often it works. Guessed: nobody has played them yet */
  SEEK = 3,
  LUCK = 0.4;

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
    seats: [{ person: 'p01', ripper: mine }, { region: more?.cup ? undefined : more?.region || 'alley', person: more?.who || CAST[1 + Math.floor(rand() * (CAST.length - 1))].id, ripper: { core: IDS.core[Math.floor(rand() * 16)], crown: IDS.crown[Math.floor(rand() * 8)], weight: rand() < 0.3 ? 'brick' : 'washer', bond: 40 } }],
  }; // prettier-ignore
}
// Ordinary rematches, counting only battle lines. Every sample uses the real save and
// grows the bond. First wins, achievements, dreams and starting cash stay out of the rate.
function rate(wins) {
  const rand = rng(491), s = open(null, { random: rand, now: () => 1 });
  s.first('p01', { core: 'schnauzer' });
  const n = 3000;
  let coins = 0;
  for (let i = 0; i < n; i++) {
    const b = battle(rand, wins, wins, s, { who: 'practice' });
    const r = s.battle(b);
    coins += r.coins - (r.lines.find(l => l.name === 'First win')?.coins || 0);
  }
  s.close();
  return coins / n;
}
const rates = new Map([0.25, 0.5, 0.75].map(wins => [wins, rate(wins)]));
for (const [wins, avg] of rates) {
  const price = CORE_PRICES.legendary, battles = price / avg;
  console.log(`${wins * 100}% wins, ${avg.toFixed(2)} coins per rematch, ${battles.toFixed(1)} to save ${price}, ${((price - PAY.page) / avg).toFixed(1)} after a page`);
  if (wins === 0.5) assert.ok(battles >= 48 && battles <= 52);
  if (wins === 0.25) assert.ok(battles < 65);
}
// Isolate the placement bonus from first trophies and changes in opponent skill.
for (const cup of CUPS) {
  const p = 0.5, games = 1 + p + p ** 2;
  const placement = cup.coins.reduce((sum, bonus, i) => sum + bonus * p ** i * (i === 3 ? 1 : 1 - p), 0);
  const income = rates.get(p) + placement / games;
  console.log(`${cup.name} at 50% wins, ${income.toFixed(2)} coins a battle, ${(CORE_PRICES.legendary / income).toFixed(1)} per legendary`);
  assert.equal(cup.coins[0], 0);
  assert.ok(income > rates.get(p) && income < 2.5 * rates.get(p));
}
const crew = { alley: { locals: NEIGHBOURS, riplord: RIPLORD } };
for (const id of CITIES) {
  const { LOCALS, HERO, RIPLORD } = await import(`../game/js/rip/cities/${id}/people.js`);
  crew[id] = { locals: LOCALS, hero: HERO, riplord: RIPLORD };
}
const people = (id) => crew[id],
  ALL = [PARTS, LOOKS].flatMap((o) => Object.values(o).flat()),
  KINDS = PARTS.core.length,
  // the twelve of the Riplords are for afterwards: 24000 coins on top of everything else
  lords = new Set(PARTS.core.filter((p) => p.lord).map((p) => p.id)),
  REST = KINDS - lords.size;
/** They play in turns of about ten battles: at home, a cup, or a city. Now and then they take out somebody else; the newest is taken along at once */
function player({ min, wins, on }, seed) {
  const rand = rng(seed),
    save = open(null, { random: rand, now: () => 1 }),
    T = rules(save, people, { stands: new Set(CITIES), now: () => 1 }),
    log = [],
    at = { bond: [0, 0, 0, 0, 0], opened: [], bought: [], found: [], kinds: [], deeds: [], coins: [], firstCore: 0, early: 0, improved: 0 },
    has = new Set(),
    any = (l) => l[Math.floor(rand() * l.length)];
  save.first('p01', { core: STARTERS[seed % 3] });
  const first = save.data.active;
  let n = 0,
    trips = 0,
    tries = 0,
    wish = null;
  const time = () => n * min + trips * TRIP + tries * SEEK,
    say = (s) => log.push([time(), s]);
  const news = (r) => {
    for (const a of r.achievements || []) say(`${a.name}: ${a.line}${a.opens.length ? '. Opens ' + a.opens.map((p) => p.name) : ''}`); // prettier-ignore
    for (const a of r.achievements || []) if (a.id === a.opens[0]?.id) at.deeds.push([time(), a.id]);
    for (const p of [...(r.unlocked || []), ...save.news()]) at.opened.push([time(), p.id]);
    for (const r of save.data.rippers)
      if (!has.has(r.core))
        has.add(r.core), at.kinds.push([time(), r.core]), say(`NEW: ${r.core}. ${has.size} of ${KINDS}`);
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
    if (!at.firstCore && save.data.stats.earned + PAY.start >= CORE_PRICES.common) at.firstCore = n;
    const lv = bondLevel(save.of(first).bond);
    for (let i = 1; i <= lv; i++)
      if (!at.bond[i]) (at.bond[i] = save.of(first).wins + save.of(first).losses), say('bond ' + i);
    shop();
    return b;
  };
  // looks for something that is hidden there
  const seek = (place, k) => {
    for (; k > 0; k--) {
      const q = hidden(place).find((s) => !save.data.finds[s.id]);
      if (!q) return;
      tries++;
      if (rand() < LUCK) save.find(q.id), at.found.push([time(), q.id]), say('found ' + q.name);
    }
    shop();
  };
  // buys what it can: a third of the time a creature is what it saves for, later more often, else something cheap or something it dreams of
  function shop() {
    for (;;) {
      // now and then what they wear is made better instead
      if (!wish && rand() < 0.3) {
        const r = save.active(),
          slot = any(['crown', 'weight', 'tip']),
          q = save.step(slot, r[slot]);
        if (!q.why || q.why === 'coins') wish = { slot, id: r[slot], price: q.price, better: true };
      }
      if (!wish) {
        const sold = ALL.filter((p) => save.unlocked(p.slot, p.id) && !save.owned(p.slot, p.id)),
          near = sold.filter((p) => p.city && p.slot !== 'core' && save.data.tour.cities[p.city]),
          looks = sold.filter((p) => isLook(p.slot)),
          all = sold.filter((p) => !isLook(p.slot) && (p.slot === 'core' ? n > 14 : !p.city)).sort((a, b) => a.price - b.price), // prettier-ignore
          cores = all.filter((p) => p.slot === 'core'),
          // a new one of a kind they have, for the deed that needs somebody new
          green = !cores.length && rand() < 0.3 && !save.data.deeds.done.dumpling && save.data.cups.alley?.wins && !save.data.rippers.some((r) => r.wins + r.losses < 8), // prettier-ignore
          any1 = (l) => (l.length ? any(l) : null);
        // every third thing is a look
        wish = green ? part('core', 'crab') : looks.length && n > 6 && rand() < 0.34 ? any(looks) : cores.length && rand() < (has.size > 12 ? 0.6 : 0.34) ? cores[0] : near.length && rand() < 0.5 ? any(near) : rand() < 0.6 ? all[0] : any1(all); // prettier-ignore
        wish ||= any1(near) || any1(looks);
        // everything is there: a second one of something, for another Lil Ripper
        wish ||= any(PARTS.crown.concat(PARTS.weight, PARTS.tip).filter((p) => !p.city && save.unlocked(p.slot, p.id)));
      }
      if (!wish.better) wish = save.offer(wish);
      if (save.data.coins < wish.price) return;
      if (wish.better) {
        save.improve(wish.slot, wish.id);
        at.improved++;
        wish = null;
        continue;
      }
      news(save.buy(wish.slot, wish.id));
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
  save.on(d => { if (time() <= 120) at.early = d.stats.earned; });
  while (time() < HOURS * 60) {
    const eager = rand() < on,
      box = save.data.rippers,
      fresh = box.filter((r) => r.wins + r.losses < 8);
    // the first two hours mostly with the first one, later it stays the favourite
    save.use(rand() < (n < 50 ? 0.8 : 0.3) ? first : fresh.length && rand() < 0.4 ? any(fresh).id : any(box).id);
    if (n > 6) dress();
    // Each ticket comes from a Riplord, starting in the alley.
    const alley = T.page('alley').riplord !== 'beaten',
      city = eager && (alley ? 'alley' : CITIES.find((c) => T.status(c) === 'ticket' || (T.status(c) === 'open' && !T.city(c).stamp)));
    if (city && rand() < 0.5) {
      if (alley) {
        for (const l of NEIGHBOURS) if (!l.rival) T.meet(city, l.id);
      } else {
        T.go(city);
        trips++;
        // it is well hidden, and found on one visit out of three
        if (rand() < 0.35 && T.find(city)) news({});
      }
      seek(city, 2);
      for (let i = 0; i < 6; i++) {
        const c = T.city(city),
          lord = T.page(city).riplord,
          hero = c.hero?.here && !c.hero.beaten;
        if (lord === 'beaten') break;
        const who = lord === 'ready' ? crew[city].riplord : hero ? c.hero : any(c.locals.filter((l) => l.who.rival && !l.beaten));
        if (!who) break;
        const k = 1 - 0.05 * T.stamps.length,
          chance = wins * k * (hero || lord === 'ready' ? 0.6 : 0.95);
        T.after(once(chance, { who: who.id, region: city, arena: alley ? 'round' : PLACE[city].arena }), city);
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
    } else {
      for (let i = 0; i < 6; i++) once(wins * 1.1);
      if (eager) seek(rand() < 0.4 ? 'home' : 'alley', 1);
    }
  }
  assert.equal(save.data.coins, PAY.start + save.data.stats.earned - save.data.stats.spent);
  save.close();
  return { log, at, save };
}
const med = (l) => l.toSorted((a, b) => a - b)[l.length >> 1],
  mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length),
  h = (m) => (Number.isFinite(m) ? +(m / 60).toFixed(1) : `>${HOURS}`),
  looked = (p) => p.at.bought.filter(([, w]) => isLook(w.slot)),
  given = [...Object.values(GEAR), STARTERS[0], 'string'],
  price = (r) => mean(Object.values(PARTS).flat().filter((p) => p.rarity === r && Number.isInteger(p.step) && !given.includes(p.id)).map((p) => p.price)), // prettier-ignore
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
    'early battle + awards': +(early * who.min).toFixed(0),
    'first core, battles': med(all.map(p => p.at.firstCore)),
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
    '30 h': +mean(all.map((p) => before(p.at.kinds, 1800))).toFixed(1),
    'complete by 30 h, %': 100 * all.filter((p) => before(p.at.kinds, 1800) === KINDS).length / all.length,
    '60 h, without the Riplords': +mean(all.map((p) => p.at.kinds.filter((k) => !lords.has(k[1])).length)).toFixed(1),
    'of the Riplords, 60 h': +mean(all.map((p) => p.at.kinds.filter((k) => lords.has(k[1])).length)).toFixed(1),
    '12th, h': h(nth(12)),
    '24th, h': h(nth(24)),
    [`all ${KINDS}, h`]: h(nth(KINDS)),
    'secrets 10 h': +mean(all.map((p) => before(p.at.found, 600))).toFixed(1),
    'secrets 30 h': +mean(all.map((p) => before(p.at.found, 1800))).toFixed(1),
    'looks 2 h': +mean(all.map((p) => before(looked(p), 120))).toFixed(1),
    'looks 10 h': +mean(all.map((p) => before(looked(p), 600))).toFixed(1),
    'looks 30 h': +mean(all.map((p) => before(looked(p), 1800))).toFixed(1),
    'bought in the first 2 h': +mean(all.map((p) => before(p.at.bought, 120))).toFixed(1),
    'coins of 2 h': Math.round(mean(all.map(p => p.at.early))),
    'parts bought': +mean(all.map((p) => p.at.bought.length)).toFixed(0),
    improved: +mean(all.map((p) => p.at.improved)).toFixed(0),
  };
  lack[name] = {};
  for (const p of all) for (const { id: c } of PARTS.core) if (!p.at.kinds.some((k) => k[1] === c)) lack[name][c] = (lack[name][c] || 0) + 1; // prettier-ignore
  when[name] = Object.fromEntries(PARTS.core.map(({ id: c }) => [c, h(med(all.map((p) => p.at.kinds.find((k) => k[1] === c)?.[0] ?? Infinity)))])); // prettier-ignore
  if (process.argv.includes('--log')) {
    console.log(`\n${name}`);
    for (const [t, s] of all[7].log) console.log(`${String(Math.floor(t / 60)).padStart(3)}:${String(Math.floor(t % 60)).padStart(2, '0')}  ${s}`); // prettier-ignore
  }
}
console.table(Object.fromEntries(Object.keys(rows.casual).map((k) => [k, { casual: rows.casual[k], between: rows.between[k], keen: rows.keen[k] }]))); // prettier-ignore
for (const name in lack) console.log(name, 'still without, of 10:', JSON.stringify(lack[name]));
console.log('Hour in which half of them have it:');
for (const name in when) console.log(name.padEnd(7), Object.entries(when[name]).map(([k, v]) => `${k} ${v}`).join(' · ')); // prettier-ignore
// what there is to buy, one of each, and how many battles that is with the coins an ordinary battle brings (achievements and cups not counted)
const kinds = Object.entries({ gear: ALL.filter((p) => !isLook(p.slot) && p.slot !== 'core'), creatures: PARTS.core, looks: ALL.filter((p) => isLook(p.slot)) }),
  cost = Object.fromEntries(kinds.map(([k, l]) => [k, l.filter((p) => !given.includes(p.id) || isLook(p.slot)).reduce((a, p) => a + p.price, 0)])),
  sum = Object.values(cost).reduce((a, b) => a + b, 0); // prettier-ignore
console.log('To buy everything once:', cost, 'together', sum, 'coins');
console.log('At 50% wins, before bonuses:', Math.ceil(sum / rates.get(0.5)), 'rematches');
if (!process.argv.includes('--look'))
  for (const [name, r] of Object.entries(rows)) {
    const near = (k, a, b) => assert.ok(+r[k] >= a && +r[k] <= b, `${name}: ${k} is ${r[k]}, wanted ${a} to ${b}`);
    // Time to afford a new part at each early tier, using measured income.
    near('common, min', 2, 4);
    near('uncommon, min', 3, 6);
    near('rare, min', 7, 13);
    near('first buy, min', 2, 12);
    near('first core, battles', 2, 5); // if saving from setup
    near('opened in 2 h', 4.5, 12); // shop listings every 10 to 27 minutes
    near('longest wait, min', 0, 60);
    // The simulation buys gear, looks and upgrades as well. Count the starter
    // plus roughly two paid Rippers in two hours, then about one per hour.
    near('creatures 2 h', 2.5, 5);
    near('10 h', 8, 14);
    // Eleven fewer secrets shorten the tour for keen players. A 50-seed run
    // averaged 31.8 creatures at 30 h. Most players should still have some to find.
    near('30 h', 19, name === 'keen' ? REST - 2 : 31);
    near('complete by 30 h, %', 0, 49);
    // Adding new regions grows the catalogue. Keep the original 60-hour
    // target for casual players and check full runs for the other two.
    near('60 h, without the Riplords', name === 'casual' ? 31 : REST - 2, REST);
    // The bench opens with the regions, so what used to go into early upgrades buys looks and parts instead (keen: 3.3 looks and 13.8 things before).
    near('looks 2 h', 1, 5);
    near('secrets 10 h', 8, 30);
    near('bought in the first 2 h', 8, 18);
  }
