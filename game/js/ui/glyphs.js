// The right button for what is in your hands. Everybody writes <kbd>Space</kbd> in their text; this draws it as a key,
// a controller button or a finger.
//
//   draw(html, device)     device: 'keys' | 'pad' | 'touch'.  For a pad, run pads.js inked() first: it knows which button is which
//   key('Space')           one key as a string
import { currentPadKind } from '../rip/ui/pad.js';
const svg = (d, o = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${o}>${d}</svg>`,
  I = '#1e1b45',
  P = '#fff1d6',
  O = '#f2552c';
// a cross with one arm painted
const arm = { '▲': 0, '▶': 90, '▼': 180, '◀': 270 },
  cross = (a) =>
    svg(
      `<path d="M8.2 1.6H15.8V8.2H22.4V15.8H15.8V22.4H8.2V15.8H1.6V8.2H8.2Z" fill="${P}" stroke="${I}" stroke-width="1.4"/><g transform="rotate(${a} 12 12)"><path d="M8.9 2.3H15.1V9L12 11.6 8.9 9Z" fill="${O}"/><path d="M12 3.6 14.2 6.6H9.8Z" fill="${I}"/></g>`,
    ),
  stick = (s) =>
    svg(
      `<circle cx="12" cy="13.4" r="9.6" fill="${I}"/><circle cx="12" cy="11.4" r="8" fill="${P}"/><path d="M12 19.4A8 8 0 0 0 20 11.4C17 16 9 17 5.6 16.2A8 8 0 0 0 12 19.4Z" fill="#d9c2df"/><text x="12" y="15" text-anchor="middle" font-family="Risky" font-size="9.6" fill="${I}">${s}</text>`,
    ),
  finger = (hold) =>
    svg(
      `${hold ? `<circle cx="12" cy="8.4" r="7" fill="none" stroke="${O}" stroke-width="2.4"/>` : `<path d="M12 .8V3M4.8 3.4 6.4 5M19.2 3.4 17.6 5" stroke="${O}" stroke-width="2.2"/>`}<path d="M9.8 8.6a2.2 2.2 0 0 1 4.4 0V13l4.3 1.2c1.2.4 1.7 1.3 1.5 2.4L18.9 22.6H9.7L5.7 16.5C5 15.3 6.5 14 7.7 14.8L9.8 16.2Z" fill="${P}" stroke="${I}" stroke-width="1.3"/>`,
    );
const mouse = svg(
  `<rect x="4.6" y="1.4" width="14.8" height="21.2" rx="7.4" fill="${P}" stroke="${I}" stroke-width="1.5"/><path d="M11.4 2V10.4H5.2V8.8A7 7 0 0 1 11.4 2Z" fill="${O}"/><path d="M12 2V10.4M5 10.4H19" stroke="${I}" stroke-width="1.5"/>`,
);
const PS_SVG = {
    A: svg(`<circle cx="12" cy="12" r="10.4" fill="${P}" stroke="${I}" stroke-width="1.6"/><path d="M7.8 7.8 16.2 16.2M16.2 7.8 7.8 16.2" stroke="${I}" stroke-width="2.6" stroke-linecap="round"/>`),
    B: svg(`<circle cx="12" cy="12" r="10.4" fill="${P}" stroke="${I}" stroke-width="1.6"/><circle cx="12" cy="12" r="5" fill="none" stroke="${O}" stroke-width="2.6"/>`),
    X: svg(`<circle cx="12" cy="12" r="10.4" fill="${P}" stroke="${I}" stroke-width="1.6"/><rect x="7.5" y="7.5" width="9" height="9" rx=".6" fill="none" stroke="${I}" stroke-width="2.4" stroke-linejoin="round"/>`),
    Y: svg(`<circle cx="12" cy="12" r="10.4" fill="${P}" stroke="${I}" stroke-width="1.6"/><path d="M12 6.8 17.2 16H6.8Z" fill="none" stroke="${I}" stroke-width="2.4" stroke-linejoin="round"/>`),
  },
  PAD_MAP = {
    xbox: { A: 'A', B: 'B', X: 'X', Y: 'Y', L: 'LB', LB: 'LB', R: 'RB', RB: 'RB', ZL: 'LT', LT: 'LT', ZR: 'RT', RT: 'RT', '+': 'Menu', Start: 'Menu', '−': 'View', View: 'View' },
    ps: { A: 'Cross', B: 'Circle', X: 'Square', Y: 'Triangle', L: 'L1', LB: 'L1', R: 'R1', RB: 'R1', ZL: 'L2', LT: 'L2', ZR: 'R2', RT: 'R2', '+': 'Options', Start: 'Options', '−': 'Create', View: 'Create' },
    nintendo: { A: 'B', B: 'A', X: 'Y', Y: 'X', L: 'L', LB: 'L', R: 'R', RB: 'R', ZL: 'ZL', LT: 'ZL', ZR: 'ZR', RT: 'ZR', '+': '+', Start: '+', '−': '−', View: '−' },
  },
  FACE = new Set(['A', 'B', 'X', 'Y']),
  MENU_BTN = new Set(['+', 'Start', '−', 'View']),
  SHOULDER = new Set(['L', 'R', 'ZL', 'ZR', 'LB', 'RB', 'LT', 'RT']),
  // what a finger does, for the keys people know
  TOUCH = { Space: 'tap', Click: 'tap', 'W A S D': 'stick' };
const sr = (t) => `<span class="sr">${t}</span>`;
export function key(k, device = 'keys', hold) {
  if (device === 'touch') {
    if (TOUCH[k] === 'stick') return `<kbd class="pic">${stick('')}${sr('Drag on the left')}</kbd>`;
    return `<kbd class="pic">${finger(hold)}${sr(hold ? 'Hold' : 'Tap')}</kbd>`;
  }
  if (k === 'Click') return `<kbd class="pic">${mouse}${sr('Click')}</kbd>`;
  if (k in arm) return `<kbd class="pic">${cross(arm[k])}${sr(k)}</kbd>`;
  if (k === 'Left stick') return `<kbd class="pic">${stick('L')}${sr('Left stick')}</kbd>`;
  if (k === 'Right stick') return `<kbd class="pic">${stick('R')}${sr('Right stick')}</kbd>`;
  if (device === 'pad') {
    const kind = currentPadKind(),
      map = PAD_MAP[kind] || PAD_MAP.xbox;
    if (k.includes(' ')) {
      const parts = k.split(/\s+/).filter(Boolean);
      if (parts.length > 1 && parts.every((p) => p in map)) return parts.map((p) => key(p, 'pad')).join('');
    }
    if (FACE.has(k)) {
      const label = map[k];
      if (kind === 'ps') return `<kbd class="gp face ps">${PS_SVG[k]}${sr(label)}</kbd>`;
      return `<kbd class="gp face">${label}</kbd>`;
    }
    if (SHOULDER.has(k)) return `<kbd class="gp sh">${map[k]}</kbd>`;
    if (MENU_BTN.has(k)) return `<kbd class="gp${kind === 'nintendo' ? ' face' : ''}">${map[k]}</kbd>`;
  }
  if (/^\S( \S)+$/.test(k))
    return `<kbd class="set">${k
      .split(' ')
      .map((q) => `<kbd class="k">${q}</kbd>`)
      .join('')}</kbd>`;
  if (k === '⌫')
    return `<kbd class="k">${svg('<path d="M8 5H22V19H8L2 12Z" fill="currentColor"/><path d="M11 9 18 15M18 9 11 15" stroke="var(--kb)" stroke-width="2.4"/>', 'style="width:1.5em"')}${sr('Backspace')}</kbd>`;
  return `<kbd class="k">${k}</kbd>`; // with a class, so nobody translates it a second time
}
// sprinting and sliding are written by name. keyed() and inked() know them once swarm/mover is merged; until then this does
const NAMED = { Sprint: ['Shift', 'ZL'], Slide: ['Q', 'B'], Sig: ['R', 'R'] };
export const draw = (html, device = 'keys') =>
  html
    ? html
        .replace(/<kbd>(Sprint|Slide|Sig)<\/kbd>/g, (m, k) => `<kbd>${NAMED[k][+(device === 'pad')]}</kbd>`)
        .replace(/<kbd>([^<]*)<\/kbd>(\s*)(Hold)?/g, (m, k, s, h) => key(k, device, !!h) + s + (h || ''))
    : html;
