// The stand of a city: a counter under an awning, and on it the two things nobody else sells, and whatever the secrets of this city have
// opened so far (Top Shelf has those, too). A click buys.
//
//   stand(app, P, { city, done() })       P: the shell
import { el } from '../../ui/el.js';
import { btn, purse } from '../ui/parts.js';
import { PARTS, part, partThumb, play, save, strengthOf } from '../ui/deps.js';
import { badge, might } from '../ui/strength.js';
import { isLook, itemPic } from '../ui/looks.js';
import { at as secretsOf } from '../secrets/index.js';
import { PLACE } from './cities.js';
/** what this city sells: whatever in the catalogue has its name on it. Creatures are never sold here */
export const goods = (city) =>
  Object.entries(PARTS).flatMap(([slot, l]) =>
    slot === 'core' ? [] : l.filter((p) => p.city === city).map((p) => ({ ...p, slot })),
  );
/** what has been found here and is therefore for sale */
export const opened = (city, S) =>
  secretsOf(city)
    .map(({ opens: [slot, id] }) => ({ ...part(slot, id), slot }))
    .filter((p) => p.id && S.unlocked(p.slot, p.id));
export function stand(app, P, { city, done, things }) {
  const S = save(app);
  things ||= [...goods(city), ...opened(city, S)];
  /** something here has to be done for it first */
  const shut = (p) => !S.owned(p.slot, p.id) && !S.unlocked(p.slot, p.id);
  const q = PLACE[city],
    money = el('div.tmoney'),
    say = el('p.tline'),
    shelf = el('div.tshelf' + (things.length > 3 ? '.many' : '')),
    awn = el('div.tawn', { style: { '--c': q.colour } }, ...[...Array(9)].map(() => el('i'))),
    back = btn('Back', () => P.back(), '.txt.tback'),
    node = el('section.pg.tstand', { 'aria-label': `The stand in ${q.name}` }, awn, money, shelf, el('i.tcounter'), say, back); // prettier-ignore
  const cards = things.map((p) => {
    const b = el('button.bare.tware', { type: 'button', onfocus: () => pick(p), onpointerenter: () => pick(p), onclick: () => buy(p) }, isLook(p.slot) ? itemPic(app.R, p.slot, p.id, { px: 320 }) : partThumb(app.R, p.slot, p.id, 320, { dark: shut(p) }), el('b.nm', {}, p.name), el('span.price')); // prettier-ignore
    shelf.append(b);
    return [p, b];
  });
  if (!cards.length) shelf.append(el('b.nm.none', {}, 'Nothing here yet'));
  function pick(p) {
    const r = S.active(),
      now = strengthOf(r),
      then = Number.isInteger(p.step) ? strengthOf(S.wear(r, p.slot, p.id)) : 0,
      d = then - now;
    // what it would make of yours
    say.replaceChildren(then ? badge(S.offer(p).rarity) : '', shut(p) ? '' : p.line || '', then ? el('span.sum', {}, might(then), el('b', {}, d ? (d > 0 ? '+' : '−') + Math.abs(d) : '')) : ''); // prettier-ignore
    for (const [o, b] of cards) b.classList.toggle('on', o === p);
  }
  function draw() {
    money.replaceChildren(purse(S.data.coins));
    for (const [p, b] of cards) {
      const mine = !!S.owned(p.slot, p.id),
        w = shut(p) && S.wayOf(p.slot, p.id);
      b.classList.toggle('shut', !!w);
      if (w) {
        b.lastChild.replaceChildren(w.line.replace(/ there$/, ' here'), w.need > 1 ? `: ${w.have} of ${w.need}` : '');
        b.setAttribute('aria-label', `${p.name}, ${b.lastChild.textContent}`);
        continue;
      }
      b.classList.toggle('dear', !mine && S.data.coins < p.price);
      b.lastChild.replaceChildren(mine ? 'Yours' : purse(p.price));
      b.setAttribute('aria-label', `${p.name}, ${mine ? 'yours' : `${p.price} coins`}`);
    }
  }
  function buy(p) {
    const b = cards.find((c) => c[0] === p)[1],
      result = !S.owned(p.slot, p.id) && S.buy(p.slot, p.id),
      ok = result?.ok,
      bonus = result?.achievements?.reduce((n, a) => n + a.reward, 0);
    if (bonus) say.textContent = `${result.achievements[0].name}! +${bonus} coins`;
    play(ok ? 'buy' : 'deny');
    b.classList.remove('no', 'got');
    void b.offsetWidth;
    b.classList.add(ok ? 'got' : 'no');
    draw();
  }
  draw();
  P.open(node, { back: () => (P.close(), done()), focus: cards[0]?.[1] || back });
  if (cards[0]) pick(cards[0][0]);
  return { goods: things };
}
