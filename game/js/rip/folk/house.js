// Who is at home, and what they do there. Plain data in the form of town.js, runs in node. The tags are those of docs/notes/home.md.
//
//   homeTown(me, now) -> town        four of the cast, and the baby when her person is among them. Others come with every new day of the clock
import { BABY, MINDERS } from './habits.js';
import { LONG, dice } from './day.js';
const { PI } = Math,
  // Tom, Lorelie and Lou may bring the baby along
  CAN = ['p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p08', 'p09', 'p10', 'p11', 'p12', 'p13', 'p15', 'p16', 'p17', 'p18', 'luke', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24', 'p25', 'p26', 'lucien', 'shen', 'yiming', 'alex', 'jason'], // prettier-ignore
  ROUNDS = {
    p01: [['table', 'draw', 80], ['sofa', 'draw', 60], ['look', 'peer', 26], ['floor', 'floor', 40]], // prettier-ignore
    p02: [['stool', 'eatsit', 40], ['fire', 'warm', 24], ['floor', 'floor', 40], ['idle', 'groove', 26], ['look', 'peer', 20]], // prettier-ignore
    p03: [['piano', 'play', 80], ['sofa', 'sit', 60], ['look', 'peer', 34], ['fire', 'warm', 40]], // prettier-ignore
    p04: [['table', 'eatsit', 60], ['cook', 'cook', 30], ['floor', 'floor', 44], ['fire', 'warm', 26]], // prettier-ignore
    p05: [['idle', 'stretch', 36], ['sofa', 'sit', 34], ['jamb', 'lean', 30], ['fire', 'warm', 22]], // prettier-ignore
    p06: [['table', 'sit', 60], ['cook', 'cook', 36], ['fire', 'warm', 34], ['jamb', 'lean', 40]], // prettier-ignore
    p07: [['floor', 'floor', 38], ['look', 'peer', 16, { run: 1 }], ['sofa', 'sit', 30, { run: 1 }]], // prettier-ignore
    p08: [['nook', 'doze', 110], ['sofa', 'doze', 60], ['jamb', 'lean', 40], ['fire', 'warm', 30]], // prettier-ignore
    p09: [['nook', 'sit', 60], ['sofa', 'doze', 80], ['sofa', 'sit', 50], ['fire', 'warm', 36]], // prettier-ignore
    p10: [['sofa', 'sit', 60], ['look', 'peer', 26], ['fire', 'warm', 30]], // prettier-ignore
    p11: [['jamb', 'hide', 26], ['floor', 'floor', 40], ['look', 'peer', 24]], // prettier-ignore
    p12: [['piano', 'play', 70], ['sofa', 'nod', 70], ['jamb', 'nodlean', 46], ['floor', 'floor', 36]], // prettier-ignore
    p13: [['chat', 'trick', 48], ['floor', 'floor', 40], ['jamb', 'lean', 28]], // prettier-ignore
    p15: [['jamb', 'lean', 34], ['floor', 'floor', 38], ['stool', 'eatsit', 36], ['idle', 'groove', 24], ['sofa', 'sit', 40]], // prettier-ignore
    p16: [['sofa', 'sit', 50], ['fire', 'warm', 32], ['look', 'peer', 26], ['floor', 'floor', 40], ['table', 'draw', 50]], // prettier-ignore
    p17: [['stool', 'eatsit', 38], ['look', 'peer', 24], ['fire', 'warm', 30], ['sofa', 'sit', 40]], // prettier-ignore
    p18: [['jamb', 'lean', 42], ['cook', 'cook', 34], ['table', 'sit', 50], ['fire', 'warm', 32]], // prettier-ignore
    luke: [['idle', 'groove', 34], ['sofa', 'nod', 60], ['jamb', 'nodlean', 44], ['stool', 'eatsit', 36]], // prettier-ignore
    p19: [['table', 'eatsit', 46], ['fire', 'warm', 34], ['floor', 'floor', 38], ['sofa', 'sit', 44]], // prettier-ignore
    p20: [['sofa', 'sit', 48], ['floor', 'floor', 40], ['jamb', 'lean', 36], ['stool', 'eatsit', 34]], // prettier-ignore
    p21: [['floor', 'floor', 42], ['look', 'peer', 18, { run: 1 }], ['stool', 'eatsit', 32], ['idle', 'groove', 22]], // prettier-ignore
    p22: [['nook', 'sit', 56], ['look', 'peer', 26], ['fire', 'warm', 32], ['table', 'draw', 48]], // prettier-ignore
    p23: [['cook', 'cook', 36], ['jamb', 'lean', 40], ['sofa', 'sit', 46], ['idle', 'stretch', 26]], // prettier-ignore
    p24: [['sofa', 'sit', 52], ['fire', 'warm', 34], ['table', 'draw', 54], ['look', 'peer', 24]], // prettier-ignore
    p25: [['idle', 'stretch', 30], ['stool', 'eatsit', 36], ['floor', 'floor', 38], ['jamb', 'lean', 32]], // prettier-ignore
    p26: [['table', 'draw', 56], ['nook', 'sit', 48], ['floor', 'floor', 36], ['look', 'peer', 24]], // prettier-ignore
    lucien: [['floor', 'floor', 44], ['stool', 'eatsit', 28], ['look', 'peer', 18, { run: 1 }], ['idle', 'groove', 20]], // prettier-ignore
    shen: [['nook', 'sit', 60], ['table', 'sit', 50], ['fire', 'warm', 34], ['look', 'peer', 26]], // prettier-ignore
    yiming: [['cook', 'cook', 40], ['sofa', 'sit', 50], ['table', 'eatsit', 40], ['fire', 'warm', 30]], // prettier-ignore
    alex: [['sofa', 'sit', 46], ['floor', 'floor', 40], ['jamb', 'lean', 32], ['stool', 'eatsit', 34]], // prettier-ignore
    jason: [['floor', 'floor', 42], ['cook', 'cook', 36], ['sofa', 'sit', 46], ['fire', 'warm', 28]], // prettier-ignore
    any: [['idle', 'idle', 30], ['look', 'peer', 26]], // prettier-ignore
  },
  /** beside the opening to the dining room, not in it */
  JAMB = { id: 'jamb', tag: 'jamb', x: 1.24, y: 0, z: 4.3, yaw: PI },
  /** where the two stand who battle: across the carpet, so that you see the fire between them */
  AT = [{ id: 'duel-a', tag: 'duel', x: -2, y: 0, z: 0, yaw: PI / 2 }, { id: 'duel-b', tag: 'duel', x: 2, y: 0, z: 0, yaw: -PI / 2 }]; // prettier-ignore
/** pairs that like a word by the fire. Only those who are there */
const CHATS = [['p06', 'p09'], ['p02', 'p04'], ['p12', 'p08'], ['p13', 'p03'], ['p01', 'p11'], ['p05', 'p06'], ['p10', 'p02'], ['p01', 'p12'], ['p04', 'p07'], ['p15', 'p16'], ['p05', 'p15'], ['p16', 'p10'], ['p17', 'p18'], ['p22', 'p23'], ['p24', 'p25'], ['luke', 'p21'], ['p20', 'luke'], ['p19', 'p10'], ['p26', 'p17'], ['p18', 'p09'], ['p24', 'p26'], ['p21', 'p07'], ['shen', 'yiming'], ['alex', 'p03'], ['lucien', 'p07'], ['yiming', 'lucien'], ['alex', 'shen'], ['jason', 'alex'], ['jason', 'lucien']].map(([a, b]) => [a, b, 'chat', 34]); // prettier-ignore
export function homeTown(me, now, seed = 7) {
  const n = Math.floor(now / LONG),
    l = CAN.filter((id) => id !== me)
      .map((id, i) => [dice(seed, 900 + (n % 9973), i), id])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 4)
      .map((q) => q[1]),
    mind = MINDERS.some((id) => l.includes(id)) && me !== BABY;
  return {
    spot: 'main',
    bowl: false, // the carpet is bare: the one they play in is ours
    cast: mind ? [...l, BABY] : l,
    people: [],
    rounds: ROUNDS,
    chats: CHATS,
    duelists: l,
    kids: [],
    minders: MINDERS,
    mindAt: 'sofa-south-1',
    pace: { any: [1, 1.9], p03: [0.9, 1.7], p07: [0.9, 2], p08: [0.8, 1.5], p09: [0.85, 1.5], p15: [1.1, 2.1], lucien: [0.9, 2], shen: [0.85, 1.5] },
    words: {},
    cat: null,
    stands: [...AT, JAMB],
    // under cushions, in the way of whoever goes through there, or in rooms where nobody would ever see them
    skip: ['piano-sofa-1', 'opening', 'entry', 'hall', 'landing', 'clocks', 'map', 'desk', 'oven', 'table-3', 'table-4', 'table-5', 'loft-sofa', 'bedroom-sofa', 'den-sofa-1', 'den-sofa-2', 'entry-bench-1', 'entry-bench-2'], // prettier-ignore
    tight: true,
    front: { table: [0.4, -0.5], piano: [-0.6, 0], stool: [0, -0.5] },
    ring: 'duel',
    every: 3, // a battle every fourth minute or so, the house is quiet in between
    gather: ['floor', 'bowl'], // everybody comes over
    easy: true, // where everybody begins: cup/rivals.js atHome
    dogs: true,
    key: 'day' + n,
  };
}
