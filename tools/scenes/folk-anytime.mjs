// Whoever you need can always be spoken to: with a bowl of noodles, with incense in their hands, and in the middle of a battle at the bowl.
import { seed } from './ui-box.mjs';
export default async ({ page, shot, wait, log }) => {
  await page.play('title');
  await page.eval(`(async () => { await ${seed(3)}; const d = rip.save.data; d.stats.wins = 9; const l = (d.settings.learned ||= {}); l.lesson = l.house = l.door = 1; })()`);
  await page.play('roam', { at: 'alley' });
  for (let k = 0; k < 100 && !(await page.eval(`!!rip.screen?.town?.state && !!rip.screen.folk?.people.length && import('/js/rip/roam/wipe.js').then((m) => !m.wipe.on)`)); k++) await page.run(0.1), await wait(60); // prettier-ignore
  const tap = async () => (await page.key('KeyE'), await page.key('KeyE', false)),
    state = (w) => page.eval((w) => { const s = rip.screen, p = s.folk.of(w); return { near: s.near?.id, words: s.near?.words, what: p.what, held: p.held?.name || p.held?.what || '', duel: p.duel, tick: s.folk.duel?.tick, on: s.folk.duel?.on, behind: +p.behind.toFixed(1) }; }, w), // prettier-ignore
    face = (w, back) => page.eval((w, back) => {
      // in front of them, or behind their shoulder, wherever there is room
      const s = rip.screen, p = s.folk.of(w).s, P = rip.phys;
      for (const t of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2, 3.1]) {
        const a = p.yaw + (back ? Math.PI : 0) + t, x = p.x + Math.sin(a) * 1.25, z = p.z + Math.cos(a) * 1.25, y = P.ground(x, (p.y || 0) + 0.6, z, 0, 'crew');
        if (Math.abs(y - (p.y || 0)) > 0.3 || Math.min(...[0.5, 1, 1.5].map((h) => P.near(x, y + h, z, 0, 'crew').d)) < 0.3) continue;
        s.body.put(x, y, z, a + Math.PI); s.view.yaw = a + Math.PI; s.view.snap();
        return true;
      }
      return false;
    }, w, back), // prettier-ignore
    say = async (name, w) => {
      await page.run(0.4);
      const a = await state(w);
      await tap();
      await page.run(1.2);
      const b = await state(w);
      log(a.near === w && a.words.startsWith('Talk') && /^Battle|^Talk/.test(b.words || '') ? 'RIGHT' : 'WRONG', name, w, JSON.stringify(a), '-> after E', JSON.stringify(b)); // prettier-ignore
      await shot('any-' + name);
    };
  // ---- the bowl, in the middle of the battle: the clock is put there
  const d = await page.eval(() => {
    const f = rip.screen.folk;
    for (let t = 0; t < 4000; t++) {
      const d = f.day.duel(f.now + t);
      if (d && d.t > 14 && d.t < 18) return (f.now += t), f.people.forEach((p) => ((p.behind = 0), (p.new = true))), d;
    }
  });
  await page.run(1);
  await face(d.a, true);
  await say('duel', d.a);
  const t0 = (await state(d.a)).tick;
  await page.run(1);
  const t1 = await state(d.a);
  log(t1.tick - t0 > 40 && t1.what === 'duel' ? 'RIGHT' : 'WRONG', 'their battle goes on:', t1.tick - t0, 'steps in a second,', t1.what);
  // ---- away for a whole battle, and back: not stuck at the bowl
  await page.eval((w) => { const f = rip.screen.folk; f.talking = null; f.now += 60; f.of(w).behind = 60; }, d.a); // prettier-ignore
  await page.run(0.5);
  const back = await state(d.a);
  log(back.behind > 50 && back.what !== 'duel' ? 'RIGHT' : 'WRONG', 'back after 60 s, not at an empty bowl:', JSON.stringify(back));
  await page.run(5);
  const s = await state(d.a);
  log(s.behind < back.behind - 8 ? 'RIGHT' : 'WRONG', 'they catch up:', JSON.stringify(s));
  // ---- noodles and incense, where you stand
  for (const act of ['slurp', 'incense']) {
    const w = await page.eval((act) => {
      const s = rip.screen, f = s.folk, p = f.people.find((q) => q.id === (act === 'slurp' ? 'n1' : 'n4')), spot = rip.place.spawn || rip.place.spots.main, a = spot.yaw || 0;
      f.talking = null;
      s.body.put(spot.x, rip.phys.ground(spot.x, 1.5, spot.z, 0, 'crew'), spot.z, a); s.view.yaw = a; s.view.snap();
      f.people.forEach((q) => (q.staged = null));
      p.behind = 0;
      p.staged = { id: 'staged', tag: 'idle', x: s.me.x + Math.sin(a) * 1.3, y: s.me.y, z: s.me.z + Math.cos(a) * 1.3, yaw: a + Math.PI, act, t0: f.now };
      p.new = true;
      return p.id;
    }, act); // prettier-ignore
    await page.run(2.2);
    await say(act, w);
  }
  log('errors', page.errors.length, page.errors.slice(0, 3).join(' | '));
};
