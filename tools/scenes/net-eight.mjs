// A full room: one whole game and seven more real players of the room, each with a connection of their own but without a picture (net-three.mjs).
// All walk about, two battle while the others are there, a ninth is turned away, one leaves and another gets their place. URL=https://... plays it on
// a server that is running already.   AT=alley
// RELAY=1: no straight connection is allowed, as between strict home networks and phones: everything goes through the server.
export default async ({ page, shot, log, wait }) => {
  const AT = process.env.AT || 'alley';
  let bad = 0;
  const ok = (x, what) => (log(x ? 'yes ' : 'NO  ', what), x || bad++, x),
    till = (code, ms, what) => page.until(code, ms).then(() => ok(true, what), () => ok(false, what)); // prettier-ignore
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (process.env.RELAY) await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const R = RTCPeerConnection; window.RTCPeerConnection = class extends R { constructor(o) { super({ ...o, iceServers: [], iceTransportPolicy: 'relay' }) } } }` }); // prettier-ignore
  if (process.env.URL) await page.send('Page.navigate', { url: process.env.URL });
  await page.until('window.rip?.ready', 60000);
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'), { SAMPLES } = await import('/js/rip/words.js'), net = await import('/js/rip/net/screen.js'); // prettier-ignore
    rip.save = rip.save || null;
    if (!save().data.rippers.length) save().first('p04', { ...SAMPLES[0] });
    window.room = net.current;
    rip.hold = false;
    await rip.go('online');
    document.querySelector('[data-k=open]').click();
  });
  await page.until(`document.querySelector('.ncode') && room()?.code`, 45000);
  await page.eval(`void rip.go('roam', { at: '${AT}' })`);
  await page.until(`rip.name === 'roam' && rip.screen?.parts?.mates && rip.screen.me && !rip.hold`, 40000);
  const speed = () => page.eval(async () => {
    const ts = [], gl = rip.R.r.getContext(), px = new Uint8Array(4);
    for (let i = 0; i < 150; i++) { const a = performance.now(); rip.step(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - a); if (i % 5 === 4) await new Promise((f) => setTimeout(f)); } // prettier-ignore
    ts.splice(0, 30); ts.sort((a, b) => a - b);
    return `${ts[60].toFixed(1)} ms, slowest of twenty ${ts[114].toFixed(1)}`;
  }); // prettier-ignore
  await wait(1500);
  log('a picture alone:', await speed());
  await page.eval(async (AT) => {
    const { joinRoom } = await import('/js/rip/net/connect.js'), { SAMPLES } = await import('/js/rip/words.js'), { Bot } = await import('/js/rip/cup/bot.js'), { putStroll } = await import('/js/rip/net/stroll.js'), { putBout } = await import('/js/rip/net/bout.js'), { bowlOf } = await import('/js/rip/roam/bouts.js'); // prettier-ignore
    const bowl = (window.bowl = bowlOf(rip.place, 'p04')), who = ['p02', 'p05', 'p01', 'p03', 'p06', 'p07', 'p08', 'p10', 'p11'];
    window.all = [];
    window.actor = async (n) => {
      const r = await joinRoom(room().code, { name: 'P' + (n + 2), person: who[n], ripper: { ...SAMPLES[n % 3], bond: 145 }, cord: 'string' }),
        a = { r, n, on: null, gone: false, s: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, move: 0 } }; // prettier-ignore
      r.o.spot = () => ({ at: AT, x: a.s.x, y: a.s.y, z: a.s.z, yaw: a.s.yaw });
      r.o.busy = () => !!a.on;
      r.on((what, d) => {
        if (what === 'battle') (a.on = d), (a.brain = new Bot({ seat: Math.max(0, d.me), seed: 5 + n, skill: 0.4, style: 'rusher' }));
        if (what === 'quiet') a.on = null;
        if (what === 'end') a.end = d?.why || 'end';
        if (what === 'dare' && d.how === 'ask') setTimeout(() => r.dare(d.id), 700);
      });
      all.push(a);
      return a;
    };
    let was = performance.now(), n = 0;
    window.beat = setInterval(() => {
      const now = performance.now(), dt = Math.min(0.25, (now - was) / 1000); // prettier-ignore
      was = now;
      n++;
      for (const a of all) {
        if (a.gone) continue;
        const w = now / 2600 + a.n * 0.9, d = a.on ? 2.6 : 3 + (a.n % 3) * 0.5, s = a.s, px = s.x, pz = s.z; // prettier-ignore
        if (!a.on) (s.x = bowl.x + Math.cos(w) * d), (s.z = bowl.z + Math.sin(w) * d), (s.vx = (s.x - px) / (dt || 1)), (s.vz = (s.z - pz) / (dt || 1)), (s.yaw = Math.atan2(s.vx, s.vz)); // prettier-ignore
        else s.vx = s.vz = 0;
        s.y = bowl.y || 0;
        const f = a.on?.session;
        if (f && !f.closed) {
          const I = [];
          if (a.on.me >= 0) I[a.on.me] = a.brain.think(f.battle);
          f.advance(dt, I);
          if (!f.over) a.ping = f.ping;
          if (n % 6 === 0 && a.on.me === 0) a.r.show(putBout(AT, f.battle, (k) => f.view(k), now));
          if (f.over && !a.ends) a.ends = setTimeout(() => ((a.ends = 0), (a.done = f.battle.points + ''), a.r.stop()), 1500);
        }
        if (n % 3 === 0) a.r.whereabouts({ at: AT, do: a.on ? 'battle' : 'walk' }), a.r.tick(), a.on || a.r.stroll(putStroll(AT, s, now));
      }
    }, 16);
  }, AT);
  for (let i = 0; i < 7; i++) ok(await page.eval((i) => actor(i).then(() => true, (e) => String(e?.message || e)), i) === true, `player ${i + 2} is in`); // prettier-ignore
  await till(`room().doc.people.filter((p) => p.here).length === 8`, 10000, 'the host counts eight');
  await till(`all.every((a) => a.r.doc.people.filter((p) => p.here).length === 8)`, 10000, 'and so does each of the other seven');
  if (process.env.RELAY) ok(await page.eval(`all.every((a) => a.r.up?.l.far === true)`), 'all seven through the server');
  await wait(2500);
  log('there and back, ms:', await page.eval(`JSON.stringify(room().pings)`));
  if (process.env.RELAY) await till(`all.every((a) => a.r.wires.size === 6 && [...a.r.wires.values()].every((w) => w.l.open && w.l.far))`, 15000, 'every guest reaches every other one without the host'); // prettier-ignore
  log('from guest to guest, ms:', await page.eval(`JSON.stringify([...all[0].r.wires.values()].map((w) => Math.round(w.l.trip)))`));
  await till(`[...rip.screen.parts.mates.by.values()].filter((m) => m.w).length === 7`, 15000, 'seven friends are seen walking about');
  await page.eval(() => { const me = rip.screen.me, a = bowl.yaw + 0.6; rip.screen.parts.body.put(bowl.x + Math.sin(a) * 6.4, bowl.y || 0, bowl.z + Math.cos(a) * 6.4, a + Math.PI); rip.screen.view.yaw = a + Math.PI; return me.x; }); // prettier-ignore
  await wait(1500);
  log('a picture with eight:', await speed());
  await shot('eight-walk');
  const ninth = await page.eval(() => actor(7).then(() => 'came in', (e) => String(e?.why || e?.code || e?.message || e))); // prettier-ignore
  ok(ninth !== 'came in', 'a ninth is turned away: ' + ninth);
  await page.eval(`all[0].r.dare(all[1].r.id)`);
  await till(`all[0].on && all[1].on`, 12000, 'two of them battle');
  await till(`all[0].on?.session.battle.phase === 2`, 25000, 'their tops are in the bowl');
  await wait(1200);
  await shot('eight-battle');
  await till(`all[0].done && all[1].done`, 100000, 'and they get to the end');
  log('in the battle, ms:', await page.eval(`JSON.stringify([all[0], all[1]].map((a) => Math.round(a.ping || 0)))`));
  log('points', await page.eval(`JSON.stringify([all[0].done, all[1].done])`));
  ok(await page.eval(`room().doc.people.filter((p) => p.here).length === 8`), 'everybody is still there');
  await page.eval(`(all[6].gone = true), all[6].r.leave(), void 0`); // finish('gone') would be a crash: their seat is kept for them (SEAT in net/room.js)
  await till(`room().doc.people.filter((p) => p.here).length === 7`, 15000, 'one leaves');
  const next = await page.eval(() => actor(7).then(() => 'in', (e) => String(e?.message || e)));
  ok(next === 'in', 'somebody new gets their place: ' + next);
  log(bad ? `${bad} WRONG` : 'ALL RIGHT', JSON.stringify(page.errors.slice(0, 4)));
};
