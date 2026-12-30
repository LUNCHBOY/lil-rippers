// Settings, on top of the title, the menu while you walk, or a battle that waits. Kept in save.data.settings:
//   text (1, 1.15, 1.3)   sound, music (0..1, 1 when missing)   shake (false: the camera keeps still)   calm (true: less movement)   flashes (true, 'soft')
import { el, btn } from './parts.js';
import { tabs } from '../../ui/nav.js';
import { draw } from '../../ui/glyphs.js';
import { dress } from './shell.js';
import { openPast } from './past.js';
import { CONTROLS, trouble } from './logic.js';
import { play, save } from './deps.js';
const SIZES = [
    [1, 'Normal'],
    [1.15, 'Large'],
    [1.3, 'Largest'],
  ],
  FLASHES = [
    [true, 'Full'],
    ['soft', 'Soft'],
  ];
/** another character, or a new one. The others in a room know who you came as, so not in there */
async function changeWho(P) {
  const net = await import('../net/screen.js').catch(() => null);
  if (!net?.current?.()) return window.rip.go('start', { change: true });
  const ok = btn('OK', () => P.back(), '.hot');
  P.open(el('div.sheet.ask', { role: 'alertdialog', 'aria-label': 'You are online' }, el('h2', {}, 'You’re online'), el('p', {}, 'Leave the others first, then you can change.'), el('div.go', {}, ok)), { focus: ok, word: '' }); // prettier-ignore
}
/** asks once, then everything is gone */
function startOver(P) {
  const keep = btn('Keep', () => P.back()),
    node = el(
      'div.sheet.ask',
      { role: 'alertdialog', 'aria-label': 'Start over' },
      el('h2', {}, 'Erase save?'),
      el('p', {}, 'Delete all Rippers, coins and progress?' + (save().data.made?.length ? ' The characters you made will stay.' : '')),
      el(
        'div.go',
        {},
        keep,
        btn('Erase all', () => (save().reset(), play('back'), window.rip.go('title')), '.hot'),
      ),
    );
  P.open(node, { focus: keep, word: '' });
}
/** you: false in the middle of a battle. Who you are and what you have is changed elsewhere: all of it leads away from here */
export function openSettings(P, { you = true } = {}) {
  const S = (save().data.settings ||= {}),
    row = (name, b) => el('li', {}, el('b', {}, name), b),
    choice = (name, key, list, first = 1) => {
      const now = () => Math.max(0, list.findIndex(([v]) => v === (S[key] ?? first))), // prettier-ignore
        b = btn(list[now()][1], () => {
          const n = list[(now() + 1) % list.length];
          S[key] = n[0];
          b.textContent = n[1];
          done();
        });
      b.setAttribute('aria-label', name);
      return row(name, b);
    },
    loud = (name, key) => {
      const n = el('span.pct'),
        i = el('input', { type: 'range', min: 0, max: 1, step: 0.1, value: S[key] ?? 1, 'aria-label': name }),
        show = () => (n.textContent = +i.value ? `${Math.round(i.value * 100)}` : 'Off');
      i.oninput = () => ((S[key] = +i.value), show(), done());
      show();
      return row(name, el('span.loud', {}, i, n));
    },
    flip = (name, key, on) => {
      const b = btn('', () => ((S[key] = !(S[key] ?? on)), show(), done()), '', { role: 'switch' }),
        show = () => {
          const v = S[key] ?? on;
          b.setAttribute('aria-checked', String(v));
          b.textContent = v ? 'On' : 'Off';
        };
      b.setAttribute('aria-label', name);
      show();
      return row(name, b);
    },
    done = () => (save().touch?.(), dress(), play('tick'));
  const mine = you && save().data.rippers.length > 0;
  const cell = (k, dev) => el('td', { html: draw(`<kbd>${k}</kbd>`, dev) });
  const node = el(
    'div.sheet.sets.wide',
    {},
    el(
      'div.side',
      {},
      el('h2', {}, 'Settings'),
      el(
        'div.tabs',
        { role: 'tablist' },
        ...[['game', 'Game'], ['controls', 'Controls'], ...(you ? [['you', 'Profile']] : [])].map(([id, t]) => btn(t, null, '', { role: 'tab', data: { tab: id } })), // prettier-ignore
      ),
    ),
    el(
      'div.page',
      {},
      el(
        'ul',
        { data: { panel: 'game' } },
        loud('Sound', 'sound'),
        loud('Music', 'music'),
        choice('Text size', 'text', SIZES),
        choice('Flashes', 'flashes', FLASHES, true),
        flip('Camera shake', 'shake', true),
        flip('Less movement', 'calm', false),
        flip('Controls in battle', 'controls', true),
        trouble(save()) ? el('p.trouble', {}, trouble(save())) : '',
      ),
      you ? el(
        'ul',
        { data: { panel: 'you' } },
        mine ? row('Character', btn('Change', () => (play('pick'), changeWho(P)), '', { 'aria-label': 'Change your character, or make a new one' })) : '',
        // the film from the very beginning, with whoever you are and have now. It ends at home
        mine ? row('Opening', btn('Watch', () => (play('pick'), window.rip.go('opening', { replay: true })), '', { 'aria-label': 'Watch the opening' })) : '', // prettier-ignore
        row('Old progress', btn('Fill in', () => (play('pick'), openPast(P)), '', { 'aria-label': 'Fill in your old progress' })),
        mine && save().reset ? row('Start over', btn('Erase', () => (play('tick'), startOver(P)), '', { 'aria-label': 'Start over' })) : '', // prettier-ignore
      ) : '',
      el(
        'table.controls',
        { data: { panel: 'controls' } },
        el('thead', {}, el('tr', {}, el('th'), el('th', {}, 'Keyboard'), el('th', {}, 'Controller'))),
        el('tbody', {}, ...CONTROLS.map(([t, k, p]) => el('tr', {}, el('td', {}, t), cell(k, 'keys'), cell(p, 'pad')))),
      ),
    ),
  );
  P.open(node);
  tabs(node, 'settings', 'game');
}
