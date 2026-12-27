// Three people the journal asks for, shoulder to shoulder, and you in front of them: turning the picture must be enough to choose, each of
// them must get their talk without a wait, and whoever stands closest to your back must not take it.
import { seed } from './ui-box.mjs';
export default async ({ page, shot, wait, log }) => {
  await page.play('title');
  await page.eval(`(async () => { await ${seed(3)}; const d = rip.save.data; d.stats.wins = 9; const l = (d.settings.learned ||= {}); l.lesson = l.house = l.door = 1; })()`);
  await page.play('roam', { at: 'alley' });
  for (let k = 0; k < 100 && !(await page.eval(`!!rip.screen?.town?.state && !!rip.screen.folk?.people.length && import('/js/rip/roam/wipe.js').then((m) => !m.wipe.on)`)); k++) await page.run(0.1), await wait(60); // prettier-ignore
  const who = await page.eval(() => {
    const s = rip.screen,
      { x, z } = s.me,
      a = s.view.yaw,
      marked = s.town.state.marks.map((m) => m.who).filter((w) => s.folk.of(w)),
      l = marked.slice(0, 3);
    s.body.put(x, s.me.y, z, a);
    // [how far, how far to the side in radians]: the one in the middle stands a step behind the other two
    [[1.05, 0.62], [1.45, 0], [1.05, -0.62]].forEach(([d, t], i) => {
      const p = s.folk.of(l[i]);
      p.staged = { id: 'staged', tag: 'idle', x: x + Math.sin(a + t) * d, y: s.me.y, z: z + Math.cos(a + t) * d, yaw: a + t + Math.PI, act: 'idle', t0: s.folk.now };
      p.new = true;
    });
    window.start = a;
    return l;
  }); // prettier-ignore
  log('three of them:', who.join(' '));
  await page.run(0.5);
  const at = () => page.eval(() => { const s = rip.screen; return `${s.near?.kind} ${s.near?.id} "${s.near?.words}" marks left ${s.town.state.marks.length}`; }); // prettier-ignore
  for (const [i, t] of [[0, 0.62], [1, 0], [2, -0.62]]) {
    // as a hand on the mouse does it: that also ends the camera's step aside after a talk
    await page.eval((t) => { const v = rip.screen.view; v.spin(start + t - v.yaw, 0); }, t); // prettier-ignore
    await page.run(0.8);
    const ok = await page.eval((w) => rip.screen.near?.id === w, who[i]);
    log(ok ? 'RIGHT' : 'WRONG', 'looked at', who[i], '->', await at());
    await shot('cluster-' + (i + 1));
    await page.key('KeyE');
    await page.key('KeyE', false);
    await page.run(0.3);
    log('   after E ->', await at());
  }
  log('errors', page.errors.length, page.errors.slice(0, 3).join(' | '));
};
