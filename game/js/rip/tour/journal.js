// The page of a region in the journal: on the left the place and who lives there, on the right what is hidden in it, and last, large, its
// Riplord: a dark shape until everything else is done. The alley has one too, without a stamp and without a creature that hides.
//
//   regionPage(app, T, S, id) -> [left, right, faces]     T: tour(), S: the save. faces: [{ who, to, known, px }] for photo.js, whoever draws them
import { el, from } from '../../ui/el.js';
import { itemPic, sticker as look } from '../ui/looks.js';
import { part, strengthAt, strengthOf, thumb } from '../ui/deps.js';
import { against, might, own } from '../ui/strength.js';
import { card } from './cards.js';
import { isCity, region } from './cities.js';
import { entryOf } from './creatures.js';
import { pencil } from './draw.js';
import { headOf } from './heads.js';
import { DOT, KIND, MAN, STAR, TAG, TALK } from './mark.js';
import { charm, stamp, sticker } from './stamps.js';
const OFF = ['#d9c3c0', '#bfa6ae'];
/** the crest of a Riplord in the ink of its region */
export const crest = (id) => look(`crest_${id}`, { c: region(id).colour, rim: false });
/** how wide the longest word of a name is, in letters: long ones are written smaller, so that neighbours do not touch */
const wide = (name) => Math.max(6.3, ...name.split(' ').map((w) => w.length + 0.45 * (w.match(/[mw]/gi)?.length || 0)));
export function regionPage(app, T, S, id) {
  const q = region(id),
    c = T.city(id),
    page = T.page(id),
    town = isCity(id),
    open = !town || c.open,
    faces = [],
    lord = page.entries.find((e) => e.kind === 'riplord');
  /** how strong somebody is, beside how strong you are */
  const mine = strengthOf(S.active?.()),
    pow = (n) => {
      const how = against(mine, n);
      return [el('span.pow', {}, might(n, how.cls)), el('span.you', {}, own(app), how.word ? el('b', {}, how.word) : '')]; // prettier-ignore
    };
  // ---- who lives here
  const one = (e) => {
    const f = el('span.face'),
      hero = e.kind === 'hero',
      known = e.met || e.done;
    faces.push({ who: e.who, to: f, known });
    const mark = hero ? STAR(e.done ? '#ffd56b' : OFF[0]) : e.fights ? DOT(e.done ? '#f2552c' : OFF[0], e.done ? '#b3203f' : OFF[1]) : TALK(e.done ? '#2f9d8f' : OFF[0]); // prettier-ignore
    return el('div.who' + (hero ? '.hero' : '') + (known ? '' : '.dark'), {}, f, from(mark), el('b', { style: { '--n': known ? wide(e.name) : 6 } }, known ? e.name : '?')); // prettier-ignore
  };
  const nobody = (_, i) => el('div.who.dark' + (i === 5 ? '.hero' : ''), {}, el('span.face', {}, from(MAN)), el('b', {}, '?')), // prettier-ignore
    people = c.locals.length ? page.entries.filter((e) => e.who && e.kind !== 'riplord').map(one) : [...Array(6)].map(nobody); // prettier-ignore
  const gift = (has, svg, text) => el('div.gift' + (has ? '' : '.dark'), {}, from(svg), el('small', {}, text));
  const finds = () => {
    const [hides, won] = c.creatures,
      gifts = T.gifts(id),
      beast = ({ id: k, open: y }, text) => el('div.beast' + (y ? '' : '.dark'), {}, el('span', {}, headOf(app, k, y, 200)), el('small', {}, text)); // prettier-ignore
    return el('div.finds', {},
      beast(hides, !hides.open ? (open ? page.entries.find((e) => e.kind === 'creature').hint : 'Hides here') : S.owned('core', hides.id) ? entryOf(hides.id).name : `${entryOf(hides.id).name}: for sale now`), // prettier-ignore
      beast(won, won.open ? entryOf(won.id).name : 'Beat the best'),
      gift(gifts.sticker, sticker(id), gifts.sticker ? 'Sticker' : 'Stamp'),
      gift(gifts.charm, charm(id), gifts.charm ? 'Charm' : 'Beat all five'),
    ); // prettier-ignore
  };
  const active = page.entries.filter(e => e.job?.started && !e.done);
  const errands = () => el('div.errands', {},
    el('b', {}, 'Helping out'),
    ...active.map(e => el('div', {}, el('b', {}, e.name), el('span', {}, e.hint))),
  );
  const status = town ? T.status(id) : 'open',
    left = el(
      'div.tpage.city' + (town ? '' : '.alley'),
      {},
      el('h2', {}, q.name),
      el('p', {}, status === 'soon' ? 'Soon' : (T.why(id)?.line ?? q.line)),
      active.length ? errands() : el('span.photo', {}, from(open ? card(town ? id : 'home') : pencil(card(id))), pow(strengthAt(id).at)),
      town ? el('span.inked', {}, c.stamp ? from(stamp(id)) : el('i.empty')) : '',
      el('div.six', {}, ...people),
      town ? finds() : '',
    );
  // ---- what is hidden here
  const secret = (e) => {
    const [slot, item] = e.opens,
      p = e.done && part(slot, item);
    return el(
      'div.sec' + (e.done ? '.done' : '') + (open ? '' : '.dark'),
      {},
      el('span.p', {}, e.done ? itemPic(app.R, slot, item, { px: 200 }) : from(open ? KIND[e.of] : KIND.find), p && !S.owned(slot, item) ? from(TAG) : ''), // prettier-ignore
      open
        ? el('div', {}, el('b', {}, e.name), el('small', {}, p ? p.name : e.hint, e.of === 'gather' && !p ? el('i.dots', { 'aria-label': `${e.have} of 5` }, ...[...Array(5)].map((_, i) => el(i < e.have ? 'u.on' : 'u'))) : '')) // prettier-ignore
        : '',
    );
  };
  // ---- and who is better at it than everybody else
  function best() {
    const state = page.riplord,
      bust = el('span.bust'),
      shown = state === 'ready' || state === 'beaten',
      seat = shown && T.seat(id, lord.id);
    if (lord && open) faces.push({ who: lord.who, to: bust, known: shown, px: 560 });
    else bust.append(from(MAN));
    const line = state === 'beaten' ? lord.who.beaten : state === 'ready' ? lord.who.card?.line || lord.who.ready : open ? (page.left === 1 ? 'Only one thing here is still missing' : 'Knows everybody here, and everything. Do you?') : ''; // prettier-ignore
    return el(
      'div.lord' + (state ? '.' + state : ''),
      {},
      bust,
      el('div.about', {},
        el('small', {}, town ? `Riplord of ${q.name}` : 'Riplord of the alley'),
        el('b.nm', {}, lord && open ? lord.name : '?'),
        el('p', {}, line || ''),
        seat ? el('span.theirs', {}, thumb(app.R, seat.ripper, 260), el('b', {}, seat.ripper.name), might(strengthOf(seat.ripper, seat), against(mine, strengthOf(seat.ripper, seat)).cls)) : '',
      ),
      el('span.crest', {}, state === 'beaten' ? from(crest(id)) : ''),
    ); // prettier-ignore
  }
  const quiet = page.soon && !lord;
  if (quiet) return [left, el('div.tpage.quiet', {}, from(KIND.find), el('p', {}, 'More to find here soon')), faces];
  const right = el('div.tpage.hidden', {}, el('div.secs', {}, ...page.entries.filter((e) => e.kind === 'secret').map(secret)), best()); // prettier-ignore
  return [left, right, faces];
}
