// Settings, on top of the title, the menu while you walk, or a battle that waits. Kept in save.data.settings:
//   text (1, 1.15, 1.3)   master, sound, music (0..1, 1 when missing)   muteBlur (bool, true)   picture ('auto'|'full'|'light')
//   sharp (0.5|0.75|1|1.25)   windowMode ('fullscreen'|'borderless'|'windowed')   shake (false)   calm (true)   flashes (true, 'soft')
import { el, btn } from './parts.js';
import { tabs } from '../../ui/nav.js';
import { draw } from '../../ui/glyphs.js';
import { dress } from './shell.js';
import { openPast } from './past.js';
import { CONTROLS, ROAM_CONTROLS, trouble } from './logic.js';
import { play, save } from './deps.js';
import { volume } from '../fx/speaker.js';
import { T, set } from '../../tuning.js';
import { onPadKind, rumblePad, setRumbleEnabled } from './pad.js';
const SIZES = [
    [1, 'Normal'],
    [1.15, 'Large'],
    [1.3, 'Largest'],
  ],
  FLASHES = [
    [true, 'Full'],
    ['soft', 'Soft'],
  ],
  PICTURES = [
    ['auto', 'Auto'],
    ['full', 'Full'],
    ['light', 'Light'],
  ],
  SHARP = [
    [1, '100%'],
    [0.75, '75%'],
    [0.5, '50%'],
    [1.25, '125%'],
  ],
  WINDOWS = [
    ['fullscreen', 'Fullscreen'],
    ['borderless', 'Borderless'],
    ['windowed', 'Windowed'],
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
    choice = (name, key, list, first = 1, onChange) => {
      const now = () => Math.max(0, list.findIndex(([v]) => v === (S[key] ?? first))), // prettier-ignore
        b = btn(list[now()][1], () => {
          const n = list[(now() + 1) % list.length];
          S[key] = n[0];
          b.textContent = n[1];
          onChange?.(n[0]);
          done();
        });
      b.setAttribute('aria-label', name);
      return row(name, b);
    },
    loud = (name, key, onChange) => {
      const n = el('span.pct'),
        i = el('input', { type: 'range', min: 0, max: 1, step: 0.1, value: S[key] ?? 1, 'aria-label': name }),
        show = () => (n.textContent = +i.value ? `${Math.round(i.value * 100)}` : 'Off');
      i.oninput = () => ((S[key] = +i.value), onChange?.(+i.value), show(), done());
      show();
      return row(name, el('span.loud', {}, i, n));
    },
    flip = (name, key, on, onChange) => {
      const b = btn(
          '',
          () => {
            const v = !(S[key] ?? on);
            S[key] = v;
            onChange?.(v);
            show();
            done();
          },
          '',
          { role: 'switch' },
        ),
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
  const desktop = !!window.desktop?.isDesktop;
  const isSteam = !!window.desktop?.isSteam;
  const verText = (() => {
    const v = String(window.desktop?.version || '').trim();
    const h = String(window.desktop?.rulesHash || '').trim().slice(0, 8);
    if (v && h) return `${v} (${h})`;
    return v || h || '—';
  })();
  const padCells = [];
  const cell = (k, dev) => {
    const td = el('td', { html: draw(`<kbd>${k}</kbd>`, dev) });
    if (dev === 'pad') padCells.push([td, k]);
    return td;
  };
  const triggerNote = el('p.ctrl-note');
  const drawPadCells = () => {
    for (const [td, k] of padCells) td.innerHTML = draw(`<kbd>${k}</kbd>`, 'pad');
    triggerNote.innerHTML = draw('Triggers <kbd>RT</kbd> / <kbd>LT</kbd> also match <kbd>A</kbd> / <kbd>B</kbd>.', 'pad');
  };
  drawPadCells();
  const table = (list) =>
    el(
      'table.controls',
      {},
      el('thead', {}, el('tr', {}, el('th'), el('th', {}, 'Keyboard'), el('th', {}, 'Controller'))),
      el('tbody', {}, ...list.map(([t, k, p]) => el('tr', {}, el('td', {}, t), cell(k, 'keys'), cell(p, 'pad')))),
    );
  const picNote = el('p.trouble', { role: 'status', hidden: true }, 'Restart to apply Picture quality.');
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
        loud('Master', 'master', (v) => volume(v)),
        loud('Sound', 'sound'),
        loud('Music', 'music'),
        flip('Mute in background', 'muteBlur', true),
        desktop ? choice('Window', 'windowMode', WINDOWS, 'fullscreen', (v) => window.desktop?.setWindowMode?.(v)) : '',
        choice('Picture', 'picture', PICTURES, 'auto', () => (picNote.hidden = false)),
        picNote,
        choice('Resolution', 'sharp', SHARP, 1, (v) => {
          if (T.grade) set('grade.sharp', v);
          dispatchEvent(new Event('resize'));
        }),
        choice('Text size', 'text', SIZES),
        choice('Flashes', 'flashes', FLASHES, true),
        flip('Camera shake', 'shake', true),
        flip('Less movement', 'calm', false),
        flip('Vibration', 'rumble', true, (v) => {
          setRumbleEnabled(v);
          if (v) rumblePad(0.25, 0.35, 50);
        }),
        flip('Invert look', 'invert', false, (v) => {
          if (T.look) T.look.invert = !!v;
        }),
        flip('Controls in battle', 'controls', true),
        desktop && isSteam ? row('Steam Achievements', btn('Open', () => (play('pick'), window.desktop?.openOverlay?.('achievements')), '', { 'aria-label': 'Open Steam Achievements overlay' })) : '',
        desktop ? row('Diagnostics', btn('Open logs', () => (play('pick'), window.desktop?.openLogs?.()), '', { 'aria-label': 'Open logs folder' })) : '',
        desktop ? row('Version', el('span.ver', {}, verText)) : '',
        trouble(save()) ? el('p.trouble', {}, trouble(save())) : '',
      ),
      you ? el(
        'ul',
        { data: { panel: 'you' } },
        mine ? row('Character', btn('Change', () => (play('pick'), changeWho(P)), '', { 'aria-label': 'Change your character, or make a new one' })) : '',
        // the film from the very beginning, with whoever you are and have now. It ends at home
        mine ? row('Opening', btn('Watch', () => (play('pick'), window.rip.go('opening', { replay: true })), '', { 'aria-label': 'Watch the opening' })) : '', // prettier-ignore
        window.rip?.dev ? row('Old progress', btn('Fill in', () => (play('pick'), openPast(P)), '', { 'aria-label': 'Fill in your old progress' })) : '',
        mine && save().reset ? row('Start over', btn('Erase', () => (play('tick'), startOver(P)), '', { 'aria-label': 'Start over' })) : '', // prettier-ignore
      ) : '',
      el(
        'div',
        { data: { panel: 'controls' } },
        el('h3', {}, 'Battle'),
        table(CONTROLS),
        triggerNote,
        el('h3', {}, 'Walking around'),
        table(ROAM_CONTROLS),
      ),
    ),
  );
  P.open(node);
  const offPad = onPadKind(() => {
    if (!node.isConnected) return offPad();
    drawPadCells();
  });
  tabs(node, 'settings', 'game');
}
