// The lettering of Leshan, in the simplified signs of today. Boards over a door and couplets beside it are written with a brush (KaiTi), notices in plain
// letters. What they say:
//   乐山大佛 the great Buddha of Leshan · 九曲栈道 Nine Turns plank road · 佛脚平台 / 佛头平台 the terrace at its feet / beside its head · 凌云栈道 the gallery road
//   前方栈道年久失修 请勿通行 the planks ahead are old and not kept up, please do not pass · 灵宝塔 the pagoda · 凌云山 the hill · 大雄宝殿 the main hall
//   风调雨顺 国泰民安 rain and wind in their season, peace for the land and its people · 茶馆 tea house
//   一壶清茶待远客 / 半江明月照归船 a pot of clear tea waits for guests from far / the moon on half the river lights the boats home
//   盖碗茶 tea in a covered cup, 茉莉花茶 jasmine, 绿茶 green, 红茶 black, 菊花茶 chrysanthemum, 瓜子 seeds, 花生 peanuts, 元 yuan · 陀螺 spinning tops
//   钵钵鸡 cold chicken on sticks in red oil, the dish of this town · 廊桥 covered bridge · 渔村 fishing village · 渡口 ferry · 班次 times · 小心地滑 mind the wet floor
//   请勿攀爬 please do not climb
import { word, plate, fill, line, oval, poly } from '../kit/signs.js';
import { PICTURES } from './carve.js';
const KAI = 'KaiTi,STKaiti,"Kaiti SC","AR PL UKai CN","Noto Serif CJK SC","Noto Serif SC",SimSun,serif',
  HEI = '"Microsoft YaHei","PingFang SC","Noto Sans CJK SC","Noto Sans SC",SimHei,sans-serif',
  { min, PI, sin, cos } = Math,
  GOLD = '#ffd36b',
  INK = '#3a2233',
  RED = '#c9302a';
/** a board over a door: dark lacquer, a thin gold line, large gold signs */
const hang = (t, w, h, o = {}) => ({
  w,
  h,
  k: o.k || 190,
  draw(x, W, H) {
    fill(x, W, H, o.c || '#43233a');
    x.strokeStyle = o.line || '#c98f3c';
    x.lineWidth = H * 0.03;
    x.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H * 0.86);
    const n = [...t].length,
      s = min(H * 0.72, ((W - H * 0.3) / n) * 0.94);
    [...t].forEach((c, i) => word(x, c, W / 2 + (i - (n - 1) / 2) * ((W - H * 0.3) / n), H * 0.5, s, o.ink || GOLD, { face: KAI, weight: 700, fat: 0.035, side: '#8a4a2c' })); // prettier-ignore
  },
});
/** a tall board beside a door, read downwards */
const tall = (t, w, h, o = {}) => ({
  w,
  h,
  k: o.k || 230,
  draw(x, W, H) {
    fill(x, W, H, o.c || RED);
    x.strokeStyle = o.line || '#ffd36b';
    x.lineWidth = W * 0.035;
    x.strokeRect(W * 0.07, W * 0.07, W * 0.86, H - W * 0.14);
    const n = [...t].length,
      q = (H - W * 0.5) / n;
    [...t].forEach((c, i) => word(x, c, W / 2, W * 0.25 + (i + 0.5) * q, min(W * 0.74, q * 0.94), o.ink || GOLD, { face: KAI, weight: 700, fat: 0.03 }));
  },
});
/** a notice on brown wood, as it stands everywhere on this hill: a name, the same in letters, an arrow */
const note = (t, en, w, h, o = {}) => ({
  w,
  h,
  k: 210,
  draw(x, W, H) {
    plate(x, W, H, '#6b3f35', 0.08, '#d9a75f', 0.03);
    word(x, t, W / 2 + (o.go ? -H * 0.16 * o.go : 0), H * 0.38, H * 0.36, '#fff1d6', { face: HEI, weight: 700, max: W * (o.go ? 0.68 : 0.86) });
    word(x, en, W / 2 + (o.go ? -H * 0.16 * o.go : 0), H * 0.74, H * 0.15, '#f0c98a', { face: HEI, weight: 600, max: W * (o.go ? 0.68 : 0.86) });
    if (o.go) {
      const a = o.go > 0 ? W - H * 0.24 : H * 0.24,
        s = H * 0.13 * o.go;
      line(x, [[a - s, H * 0.5], [a + s, H * 0.5]], GOLD, H * 0.05); // prettier-ignore
      line(x, [[a + s * 0.2, H * 0.5 - H * 0.1], [a + s, H * 0.5], [a + s * 0.2, H * 0.5 + H * 0.1]], GOLD, H * 0.05); // prettier-ignore
    }
  },
});
export const SIGNS = {
  ...PICTURES,
  feet: note('佛脚平台', 'AT THE FEET', 1.5, 0.6),
  stairs: note('九曲栈道', 'NINE TURNS', 1.5, 0.6, { go: -1 }),
  head: note('佛头平台', 'BESIDE THE HEAD', 1.6, 0.6),
  pagoda: note('灵宝塔', 'LINGBAO PAGODA', 1.3, 0.55),
  cliff: hang('凌云栈道', 1.4, 0.42, { k: 220 }),
  closed: {
    w: 1.1,
    h: 0.7,
    k: 260,
    draw(x, W, H) {
      plate(x, W, H, '#fff1d6', 0.06, RED, 0.035);
      oval(x, H * 0.24, H * 0.3, H * 0.15, H * 0.15, RED);
      x.fillStyle = '#fff1d6';
      x.fillRect(H * 0.13, H * 0.265, H * 0.22, H * 0.07);
      word(x, '请勿通行', W * 0.61, H * 0.3, H * 0.25, RED, { face: HEI, weight: 700, max: W * 0.62 });
      word(x, '前方栈道年久失修', W / 2, H * 0.6, H * 0.15, INK, { face: HEI, weight: 700, max: W * 0.86 });
      word(x, 'OLD PLANKS. PLEASE TURN BACK', W / 2, H * 0.82, H * 0.085, INK, { face: HEI, weight: 600, max: W * 0.86 });
    },
  },
  gate: hang('凌云山', 1.5, 0.52),
  hall: hang('大雄宝殿', 2.7, 0.76, { c: '#2f3a72', line: '#ffd36b' }),
  rain: tall('风调雨顺', 0.3, 1.5),
  peace: tall('国泰民安', 0.3, 1.5),
  tea: hang('茶馆', 2.6, 0.78, { c: '#5a2433' }),
  // a couplet is read from the right: the first line hangs on the right of the door
  right: tall('一壶清茶待远客', 0.32, 1.9, { c: '#43233a', line: '#c98f3c' }),
  left: tall('半江明月照归船', 0.32, 1.9, { c: '#43233a', line: '#c98f3c' }),
  menu: {
    w: 1.7,
    h: 1.35,
    k: 230,
    draw(x, W, H) {
      plate(x, W, H, '#33403f', 0.03, '#b5794a', 0.035);
      word(x, '今日茶水', W / 2, H * 0.13, H * 0.13, GOLD, { face: KAI, weight: 700, fat: 0.02 });
      line(x, [[W * 0.12, H * 0.23], [W * 0.88, H * 0.225]], '#d9c9a0', H * 0.006); // prettier-ignore
      const L = [['盖碗茶', '10'], ['茉莉花茶', '12'], ['绿茶', '15'], ['红茶', '15'], ['菊花茶', '12'], ['瓜子 花生', '6']]; // prettier-ignore
      L.forEach(([a, b], i) => {
        const y = H * (0.31 + i * 0.112);
        word(x, a, W * 0.12, y, H * 0.085, '#fff1d6', { face: KAI, weight: 700, align: 'left' });
        word(x, b + ' 元', W * 0.88, y, H * 0.08, '#ffd9a0', { face: KAI, weight: 700, align: 'right' });
        for (let k = 0; k < 7; k++) { const t = W * (0.5 + k * 0.028); oval(x, t, y + H * 0.02, H * 0.0045, H * 0.0045, '#8fa39a'); } // prettier-ignore
      });
    },
  },
  bridge: hang('廊桥', 1.5, 0.5),
  tops: hang('陀螺', 1.5, 0.44, { c: RED, line: '#ffd36b', ink: '#fff1d6', k: 220 }),
  chicken: hang('钵钵鸡', 2.4, 0.52, { c: RED, line: '#ffd36b', ink: '#fff1d6' }),
  village: hang('渡口', 1.9, 0.52),
  pier: hang('渔村', 1.9, 0.52),
  boat: {
    w: 1.5,
    h: 0.85,
    k: 230,
    draw(x, W, H) {
      plate(x, W, H, '#f5e6c6', 0.05, '#33549c', 0.03);
      // The Qingyi joins the Dadu before it meets the Min at the cliff.
      const water = (p) => line(x, p.map(([a, b]) => [a * W, b * H]), '#278a95', H * 0.056);
      water([[0.09, 0.37], [0.31, 0.52], [0.51, 0.54], [0.69, 0.64]]);
      water([[0.09, 0.65], [0.24, 0.61], [0.31, 0.52]]);
      water([[0.73, 0.29], [0.67, 0.42], [0.69, 0.64], [0.8, 0.84]]);
      for (const [label, a, b] of [['青衣江', .18, .28], ['大渡河', .2, .77], ['岷江', .83, .34]])
        word(x, label, W * a, H * b, H * .107, INK, { face: HEI, weight: 700 });
      oval(x, W * .74, H * .58, H * .047, H * .047, RED);
      word(x, '乐山大佛', W * .51, H * .19, H * .16, '#33549c', {face: KAI, weight: 700});
      word(x, 'LESHAN  ·  71 m', W * .49, H * .79, H * .09, RED, {max: W * .4});
    },
  },
  flag: {
    w: 0.7,
    h: 1.6,
    k: 200,
    draw(x, W, H) {
      fill(x, W, H, '#c9302a');
      oval(x, W / 2, H * 0.36, W * 0.4, W * 0.4, '#fff1d6');
      word(x, '茶', W / 2, H * 0.36, W * 0.62, '#c9302a', { face: KAI, weight: 700, fat: 0.05 });
      for (let i = 0; i < 7; i++) poly(x, [[(W * i) / 7, H * 0.93], [(W * (i + 1)) / 7, H * 0.93], [(W * (i + 0.5)) / 7, H]], '#ffd36b'); // prettier-ignore
      fill2(x, W, H);
    },
  },
};
const fill2 = (x, W, H) => ((x.fillStyle = '#ffd36b'), x.fillRect(0, H * 0.9, W, H * 0.03));
