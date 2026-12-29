// What an online battle has on top of it, and the two fields behind its pages. For rooms (screen.js) and ranked battles (ranked.js).
//   const note = above(app, { session, seats, me }, secs)      the connection, when it is bad, and whom we are waiting for. note(text): a line for a moment
//   field(a, b)      two fields that lean, and one stroke between them. b '': only the left one
import { el, from } from '../../ui/el.js';
import { pingBars } from '../../ui/lobby.js';
/** secs: so long somebody who is gone has to come back */
export function above(app, d, secs = 15) {
  // only what you need to know, and only then
  const ping = el('span.netping'),
    wait = el('p.netwait.slab', { role: 'status', hidden: true });
  app.ui.append(ping, wait);
  let bars = '',
    text = '',
    note = '',
    until = 0,
    was = -1,
    still = 0, // for how long the battle has really stood still, seconds
    t = 1;
  app.each((dt) => {
    // our own page may have stood still, and a late packet is no reason to say anything
    if (d.session.cur !== was) (was = d.session.cur), (still = 0);
    else still += Math.min(dt, 0.05);
    if ((t += dt) < 0.1) return;
    t = 0;
    const s = d.session,
      far = d.me < 0 ? null : d.seats[1 - d.me],
      ms = far && !far.bot ? Math.round(s.ping || 0) : 0,
      b = ms < 70 ? '' : ms <= 120 ? 'mid' : String(Math.round(ms / 20));
    if (b !== bars) {
      bars = b;
      ping.replaceChildren(...(b ? [pingBars(ms)] : []));
    }
    const w = s.waiting;
    let q = performance.now() < until ? note : '';
    if (still < 0.5);
    else if (w) q = `Waiting for ${d.seats[w.seat].name || 'them'} ${Math.max(0, secs - Math.floor(w.for))}`;
    else if (!s.ready) q = 'One moment';
    if (q === text) return;
    text = q;
    wait.hidden = !q;
    if (q) wait.textContent = q;
  });
  return (say) => {
    note = say;
    until = performance.now() + 2600;
  };
}
export const field = (a, b) =>
  from(`<svg class="nback" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M-900 0H${b ? '905L735 900' : '2500V900'}H-900Z" fill="${a}"/><path d="M-900 0H250L-120 900H-900Z" fill="#1e1b45" opacity=".22"/><path d="M470 0H740L460 900H-10Z" fill="#fff1d6" opacity=".1"/>
      ${b && `<path d="M905 0H2500V900H735Z" fill="${b}"/><path d="M1500 0H2500V900H1290Z" fill="#1e1b45" opacity=".22"/><path d="M1080 0H1290L1010 900H840Z" fill="#fff1d6" opacity=".1"/>
      <path d="M893 -20L926 -20L752 920L712 920Z" fill="#fff1d6"/><path d="M926 -20L948 -20L786 920L752 920Z" fill="#f2552c"/>`}</svg>`); // prettier-ignore
