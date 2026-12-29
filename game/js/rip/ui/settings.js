// Settings, on top of the title or the hub. Kept in save.data.settings:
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
  LOUD = [
    [1, 'Full'],
    [0.5, 'Half'],
    [0, 'Off'],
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
  P.open(el('div.sheet.ask', { role: 'alertdialog', 'aria-label': 'You are online' }, el('h2', {}, 'You’re online'), el('p', {}, 'Leave the others first, then you can change.'), el('div.go', {}, ok)), { focus: ok }); // prettier-ignore
}
/** asks once, then everything is gone */
function startOver(P) {
  const keep = btn('Keep', () => P.back()),
    node = el(
      'div.sheet.ask',
      { role: 'alertdialog', 'aria-label': 'Start over' },
      el('h2', {}, 'Erase save?'),
      el('p', {}, 'Delete all Rippers, coins and progress?'),
      el(
        'div.go',
        {},
        keep,
        btn('Erase all', () => (save().reset(), play('back'), window.rip.go('title')), '.hot'),
      ),
    );
  P.open(node, { focus: keep });
}
export function openSettings(P) {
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
        ...[['game', 'Game'], ['controls', 'Controls']].map(([id, t]) => btn(t, null, '', { role: 'tab', data: { tab: id } })), // prettier-ignore
      ),
      btn('Back', () => P.back(), '.hot'),
    ),
    el(
      'div.page',
      {},
      el(
        'ul',
        { data: { panel: 'game' } },
        choice('Text size', 'text', SIZES),
        choice('Sound', 'sound', LOUD),
        choice('Music', 'music', LOUD),
        choice('Flashes', 'flashes', FLASHES, true),
        flip('Camera shake', 'shake', true),
        flip('Less movement', 'calm', false),
        flip('Controls in battle', 'controls', true),
        save().data.rippers.length ? row('Character', btn('Change', () => (play('pick'), changeWho(P)), '', { 'aria-label': 'Change your character, or make a new one' })) : '',
        // the film from the very beginning, with whoever you are and have now. It ends at home
        save().data.rippers.length ? row('Opening', btn('Watch', () => (play('pick'), window.rip.go('opening', { replay: true })), '', { 'aria-label': 'Watch the opening' })) : '', // prettier-ignore
        row('Old progress', btn('Fill in', () => (play('pick'), openPast(P)), '', { 'aria-label': 'Fill in your old progress' })),
        save().data.rippers.length && save().reset ? row('Start over', btn('Erase', () => (play('tick'), startOver(P)), '', { 'aria-label': 'Start over' })) : '', // prettier-ignore
        trouble(save()) ? el('p.trouble', {}, trouble(save())) : '',
      ),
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
