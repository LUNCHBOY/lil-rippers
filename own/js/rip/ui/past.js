// Played before? The old address is gone, and the old saves with it. Here a player fills in what they had: who they were, their Lil Rippers, parts,
// looks and places. progress/remember.js makes a save out of it. What they have now is filled in already, so nothing is lost.
//
//   openPast(P)      a sheet on top of the page P (title or Settings)
// What was filled in is kept until the tab is closed, so a phone that loads the page again does not start over.
import { el, btn, pic } from './parts.js';
import { tabs } from '../../ui/nav.js';
import { faces } from './people.js';
import { itemPic } from './looks.js';
import { part, play, save, thumb } from './deps.js';
import { ask, build, folk, last, one, plain, MOST } from '../progress/remember.js';
import { MAX_RIPPERS } from '../progress/save.js';
import { TIERS, TOP } from '../parts/strength.js';
import { GEAR, ownable } from '../parts/catalogue.js';
import { REGIONS, region } from '../tour/cities.js';
import { LINE } from '../../cast/index.js';
import { BOND, IDS, LOOK_IDS, blank } from '../words.js';

const DRAFT = 'rip-past',
  HEADS = { crown: 'Crowns', weight: 'Weights', tip: 'Tips', cord: 'Cords', pattern: 'Patterns', sticker: 'Stickers', finish: 'Finishes', trail: 'Trails', topper: 'Toppers' }; // prettier-ignore
const all = (slot) => IDS[slot].filter((id) => ownable(slot, id)),
  tile = (name, on, click, role = 'checkbox') => el('button.had.bare', { type: 'button', role, 'aria-checked': String(!!on), 'aria-label': name, onclick: click }, el('span.pic'), el('b', {}, name), el('small')), // prettier-ignore
  group = (head, kids) => el('section', {}, head ? el('h3', {}, head) : '', el('div.hads', {}, ...kids));

export function openPast(P) {
  const app = window.rip,
    S = save(),
    from = JSON.stringify(ask(S.data));
  let a = JSON.parse(from);
  try {
    const q = JSON.parse(sessionStorage.getItem(DRAFT));
    if (q?.from === from) a = q.a; // they have played since: then what they have now counts
  } catch {}
  a.have['cord.string'] ??= 0;
  const keep = () => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify({ from, a }));
    } catch {}
  };

  // ---- pictures, one after the other, and only of what is open
  const late = [];
  const draw = (panel) => {
    late.length = 0;
    for (const b of panel?.querySelectorAll('.had') || []) if (b.draw) late.push(b);
  };
  const drawn = (b, make) => ((b.draw = make), b),
    item = (b, slot, id) => drawn(b, () => itemPic(app.R, slot, id, { px: 120 }));
  const pager = (node, key, first) => {
    const open = () => draw(node.querySelector('[data-panel]:not([hidden])')),
      show = tabs(node, key, first);
    for (const b of node.querySelectorAll('[role=tab]')) b.addEventListener('click', () => (open(), (node.querySelector('.page').scrollTop = 0), play('tick'))); // prettier-ignore
    open();
    return (id) => (show(id), open());
  };
  const tabList = (list) => el('div.tabs', { role: 'tablist' }, ...list.map(([id, t]) => btn(t, null, '', { role: 'tab', data: { tab: id } }))); // prettier-ignore
  /** of these tiles one counts */
  const choose = (list, now, make, got) => {
    const kids = list.map((q) => {
      const b = make(q, () => {
        kids.forEach((k) => k.setAttribute('aria-checked', String(k === b)));
        got(q);
        play('tick');
        keep();
      });
      return b;
    });
    kids.forEach((k, i) => k.setAttribute('aria-checked', String(list[i] === now)));
    return kids;
  };

  // ---- you
  const number = (name, key, most) => {
    const box = el('input', { type: 'text', inputMode: 'numeric', maxLength: String(most).length, value: a[key] || '', placeholder: '0', 'aria-label': name, autocomplete: 'off' }); // prettier-ignore
    box.oninput = () => {
      const t = box.value.replace(/\D/g, '');
      if (t !== box.value) box.value = t;
      a[key] = +t;
      keep();
    };
    return el('li', {}, el('b', {}, name), box);
  };
  const people = choose(LINE, LINE.find((p) => p.id === a.who), (p, f) => tile(p.name, false, f, 'radio'), (p) => (a.who = p.id)); // prettier-ignore
  const you = el(
    'div',
    { data: { panel: 'you' } },
    el('p', {}, "Fill in what you remember. A good guess is fine, and you don't need all of it."),
    el('ul', {}, number('Coins', 'coins', MOST.coins), number('Battles', 'battles', MOST.battles), number('Battles won', 'wins', MOST.battles)),
    group('Who were you?', people),
  );

  // ---- your Lil Rippers
  const mine = el('div', { data: { panel: 'rippers' } });
  const look = (r) => ({ ...blank(), core: r.core, crown: r.crown, weight: r.weight, tip: r.tip, paint: S.data.rippers.find((q) => q.id === r.id)?.paint || { ...blank().paint, ...part('core', r.core).paint } }); // prettier-ignore
  const listMine = () => {
    const kids = a.rippers.map((r) => {
      const b = drawn(tile(r.name, false, () => (play('pick'), edit(r)), 'button'), () => pic(thumb(app.R, look(r), 160)));
      b.lastChild.textContent = BOND[r.bond].name;
      return b;
    });
    const more = btn('Add one', () => (play('pick'), add()), '.hot');
    more.disabled = a.rippers.length >= MAX_RIPPERS;
    mine.replaceChildren(
      el('p', {}, a.rippers.length ? 'Tap one to change it.' : 'Which ones did you have? You need at least one.'),
      kids.length ? group('', kids) : '',
      el('div.go', {}, more),
    );
    if (!mine.hidden) draw(mine);
  };
  const add = () => {
    const kids = all('core').map((id) =>
      item(tile(part('core', id).name, false, () => {
        const r = one(id);
        a.rippers.push(r);
        wear(r);
        keep();
        play('equip');
        P.close();
        listMine();
        edit(r);
      }, 'button'), 'core', id)); // prettier-ignore
    const node = el('div.sheet.sets.past.wide', {}, el('div.side', {}, el('h2', {}, 'Which one?'), el('div.tabs'), btn('Back', () => P.back(), '.hot')), el('div.page', {}, group('', kids))); // prettier-ignore
    P.open(node, { focus: kids[0] });
    draw(node);
  };
  /** what it wears is theirs */
  const wear = (r) => {
    for (const s in GEAR) a.have[`${s}.${r[s]}`] ??= plain(s, r[s]);
  };
  const edit = (r) => {
    const head = el('span.pic'),
      picture = () => head.replaceChildren(...pic(thumb(app.R, look(r), 256)).childNodes),
      name = el('input', { type: 'text', maxLength: 16, value: r.name, 'aria-label': 'Name', autocomplete: 'off', spellcheck: false }),
      close = () => (P.close(), listMine(), marks(), mine.querySelector('.hot')?.focus({ preventScroll: true }));
    name.oninput = () => ((r.name = name.value.trim() || part('core', r.core).name), keep());
    const near = BOND.map((q, i) => {
      const b = btn(q.name, () => {
        r.bond = i;
        near.forEach((k, n) => k.setAttribute('aria-checked', String(n === i)));
        play('tick');
        keep();
      }, '', { role: 'radio' }); // prettier-ignore
      b.setAttribute('aria-checked', String(i === r.bond));
      return b;
    });
    const gear = (slot) =>
      el('div', { data: { panel: slot } }, group('', choose(all(slot), r[slot], (id, f) => item(tile(part(slot, id).name, false, f, 'radio'), slot, id), (id) => ((r[slot] = id), wear(r), picture())))); // prettier-ignore
    const node = el(
      'div.sheet.sets.past.wide',
      {},
      el(
        'div.side',
        {},
        head,
        tabList([['name', 'Name'], ['crown', 'Crown'], ['weight', 'Weight'], ['tip', 'Tip']]), // prettier-ignore
        btn('Done', () => (play('pick'), close()), '.hot'),
      ),
      el(
        'div.page',
        {},
        el(
          'div',
          { data: { panel: 'name' } },
          el('h3', {}, 'What was its name?'),
          name,
          el('h3', {}, 'How close were you?'),
          el('div.near', { role: 'radiogroup' }, ...near),
          // one they have now is not thrown away here
          r.id ? '' : el('div.go', {}, btn('Take it off the list', () => ((a.rippers = a.rippers.filter((q) => q !== r)), keep(), play('back'), close()))), // prettier-ignore
        ),
        gear('crown'),
        gear('weight'),
        gear('tip'),
      ),
    );
    P.open(node, { back: close });
    pager(node, 'past-one', 'name');
    picture();
  };

  // ---- parts: each tap one better, after the best it is not theirs again
  const worn = (k) => a.rippers.some((r) => k.split('.')[0] in GEAR && k === `${k.split('.')[0]}.${r[k.split('.')[0]]}`) || k === 'cord.string',
    fresh = [];
  const thing = (slot, id) => {
    const k = `${slot}.${id}`,
      b = item(tile(part(slot, id).name, false, () => {
        const low = plain(slot, id),
          now = a.have[k];
        if (now === undefined) a.have[k] = low;
        else if (slot in GEAR && now < TOP) a.have[k]++;
        else if (worn(k)) a.have[k] = low;
        else delete a.have[k];
        mark();
        play('tick');
        keep();
      }), slot, id), // prettier-ignore
      mark = () => {
        const n = a.have[k];
        b.setAttribute('aria-checked', String(n !== undefined));
        b.lastChild.textContent = n === undefined || !(slot in GEAR) ? '' : TIERS[n].label;
      };
    fresh.push(mark);
    mark();
    return b;
  };
  const marks = () => fresh.forEach((f) => f());
  const parts = el(
    'div',
    { data: { panel: 'parts' } },
    el('p', {}, 'Tap the ones you had. Had you improved one? Tap it again until it says how good it was.'),
    ...['crown', 'weight', 'tip', 'cord'].map((s) => group(HEADS[s], all(s).map((id) => thing(s, id)))),
  );
  const looks = el(
    'div',
    { data: { panel: 'looks' } },
    el('p', {}, 'Tap the ones you had. Colours are free: paint yours again at the bench.'),
    ...Object.keys(LOOK_IDS).map((s) =>
      group(HEADS[s], LOOK_IDS[s].filter((id) => !part(s, id).free && !part(s, id).given).map((id) => {
        const k = `${s}.${id}`,
          b = item(tile(part(s, id).name, a.looks[k], () => {
            a.looks[k] ? delete a.looks[k] : (a.looks[k] = 1);
            b.setAttribute('aria-checked', String(!!a.looks[k]));
            play('tick');
            keep();
          }), s, id); // prettier-ignore
        return b;
      })),
    ),
  );

  // ---- places
  const places = el(
    'div',
    { data: { panel: 'places' } },
    el('p', {}, 'How far did you get? Finished means that you beat the Riplord there.'),
    el(
      'ul',
      {},
      ...REGIONS.map((id) => {
        const low = a.places[id] === undefined ? 0 : JSON.parse(from).places[id],
          top = last(id),
          // in the alley one is always: nobody has just been there
          steps = Array.from({ length: top + 1 }, (_, i) => i).filter((n) => n >= low && !(id === 'alley' && n === 1)),
          n = el('span', { role: 'status' }),
          set = (v) => {
            a.places[id] = v;
            n.textContent = v === top ? 'Finished' : v > 1 ? `${v - 1} of ${folk(id).length} beaten` : v ? 'Been there' : 'Not yet';
            row.classList.toggle('all', v === top);
            less.disabled = v === steps[0];
            more.disabled = whole.disabled = v === top;
          },
          go = (d) => (set(steps[Math.max(0, steps.indexOf(a.places[id])) + d]), play('tick'), keep()),
          name = region(id).name,
          less = btn('−', () => go(-1), '', { 'aria-label': `${name}: less` }),
          more = btn('+', () => go(1), '', { 'aria-label': `${name}: more` }),
          whole = btn('All of it', () => (set(top), play('equip'), keep(), P.focus(less.disabled ? null : less)), '', { 'aria-label': `${name}: all of it` }),
          row = el('li', {}, el('b', {}, name), less, n, more, whole);
        set(a.places[id]);
        return row;
      }),
    ),
  );

  // ---- that was all
  let show;
  const done = () => {
    if (!a.rippers.length) return play('deny'), show('rippers'), P.focus(mine.querySelector('.hot'));
    play('pick');
    const names = a.rippers.map((r) => r.name),
      ended = REGIONS.filter((id) => a.places[id] === last(id)).length,
      yes = btn('Yes, play', () => {
        if (!S.put(build(S.data, a)).ok) return play('deny'), (say.textContent = 'Your browser has no room left to save it.');
        try {
          sessionStorage.removeItem(DRAFT);
        } catch {}
        play('name');
        app.go('title');
      }, '.hot'), // prettier-ignore
      say = el('p', {}, 'Forgot something? You can always add it in Settings.');
    P.open(
      el(
        'div.sheet.ask',
        { role: 'alertdialog', 'aria-label': 'All set?' },
        el('h2', {}, 'All set?'),
        el('p', {}, el('b', {}, names.slice(0, 4).join(', ') + (names.length > 4 ? ` and ${names.length - 4} more` : '')), el('br'), `${a.coins} coins`, ended ? `, ${ended} ${ended > 1 ? 'places' : 'place'} finished` : ''), // prettier-ignore
        say,
        el('div.go', {}, yes, btn('Not yet', () => P.back())),
      ),
      { focus: yes },
    );
  };
  listMine();
  const node = el(
    'div.sheet.sets.past.wide',
    {},
    el(
      'div.side',
      {},
      el('h2', {}, 'Played before?'),
      tabList([['you', 'You'], ['rippers', 'Lil Rippers'], ['parts', 'Parts'], ['looks', 'Looks'], ['places', 'Places']]), // prettier-ignore
      el('div.go', {}, btn('Done', done, '.hot'), btn('Back', () => P.back())),
    ),
    el('div.page', {}, you, mine, parts, looks, places),
  );
  P.open(node);
  show = pager(node, 'past', 'you');
  faces(app, LINE, (p, c) => people[LINE.indexOf(p)]?.firstChild.replaceChildren(c));
  const stop = app.each(() => {
    if (!node.isConnected) return stop();
    const b = late.shift();
    if (!b) return;
    const box = b.draw();
    b.draw = null;
    b.firstChild.replaceWith(box);
  });
}
