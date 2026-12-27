// a film set on a private copy of the live build
export const install = (page) => page.eval(async () => {
  const { THREE } = await import('/js/render.js'), { Person } = await import('/js/rip/folk/person.js'), { ACTS, HOLDS, PACE, EYES } = await import('/js/rip/folk/acts.js'),
    { pose, mirror } = await import('/js/anim/pose.js'), PS = await import('/js/anim/poses.js'), { creature } = await import('/js/rip/model/creature.js'), { personOf } = await import('/js/cast/index.js');
  // the clock of a place
  { const { Life } = await import('/js/rip/cities/kit/life.js'), was = Life.prototype.update; Life.prototype.update = function (...a) { F.life = this; return was.apply(this, a); }; }
  const fist = { curl: 1, point: 1, thumb: 0.7 }, open = { curl: 0, point: 0, thumb: 0 };
  const P = {
    dare: [{ hips: { down: 10, turn: -28, fwd: 6 }, chest: { turn: -22, bend: 4, lean: 6 }, head: { down: -4, tilt: 6 }, R: { fwd: 86, out: 8, elbow: 12, shrug: 8, push: 14, ...fist }, L: { fwd: -24, out: 34, elbow: 98, twist: 20, ...fist }, footL: { out: 14, fwd: 26 }, footR: { out: 18, fwd: -26, heel: 12 } }, 'happy'],
    ripit: [{ hips: { down: 24, turn: 30, tilt: 10 }, chest: { turn: 24, bend: 10 }, head: { down: 2 }, L: { fwd: 78, out: 6, elbow: 28, ...fist }, R: { fwd: 6, out: 74, elbow: 118, shrug: 8, ...fist }, footL: { out: 20, fwd: 34, knee: 14 }, footR: { out: 24, fwd: -34, knee: 18, heel: 14 } }, 'happy'],
    fist: [{ hips: { down: 6, turn: 14, lean: -6 }, chest: { turn: 10, bend: -10, lean: -6 }, head: { down: -10 }, R: { fwd: 164, out: 40, elbow: 6, shrug: 18, ...fist }, L: { fwd: -6, out: 30, elbow: 104, twist: 40, ...fist }, footL: { out: 20, fwd: 10 }, footR: { out: 20, fwd: -14, heel: 20 } }, 'grin'],
    wide: [{ hips: { down: 8, tilt: -6 }, chest: { bend: -12 }, head: { down: -4 }, arms: { fwd: 34, out: 78, elbow: 30, shrug: 6, palm: -50, ...open }, footL: { out: 24, fwd: 6 }, footR: { out: 24, fwd: -6 } }, 'grin'],
    akimbo: [{ hips: { down: 5, left: 5, lean: 5 }, chest: { bend: -8, lean: -5 }, head: { down: -6, tilt: 5 }, arms: { fwd: -14, out: 48, elbow: 104, twist: 52, ...fist }, footL: { out: 20, fwd: 4 }, footR: { out: 20, fwd: -4 } }, 'happy'],
    beckon: [{ hips: { down: 12, turn: -14 }, chest: { turn: -16, bend: 8, lean: 8 }, head: { down: 0, tilt: 9 }, R: { fwd: 70, out: 14, elbow: 58, palm: -80, wrist: 24, curl: 0.3, point: 0.1, thumb: 0 }, L: { fwd: -20, out: 40, elbow: 100, twist: 44, ...fist }, footL: { out: 16, fwd: 22 }, footR: { out: 18, fwd: -20 } }, 'happy'],
    low: [{ hips: { down: 42, tilt: 26, turn: 10 }, chest: { bend: 18 }, head: { down: -12 }, L: { fwd: 52, out: 40, elbow: 30, ...open }, R: { fwd: -30, out: 62, elbow: 60, ...fist }, footL: { out: 30, fwd: 26, knee: 24 }, footR: { out: 30, fwd: -28, knee: 26, heel: 18 } }, 'grin'],
    leap: [PS.AIR.leap, 'grin'], float: [PS.AIR.float, 'grin'], tuck: [PS.AIR.tuck, 'grin'], drop: [PS.AIR.drop, 'grin'], slide: [PS.SLIDE, 'grin'],
    star: [{ hips: { up: 6, tilt: -8 }, chest: { bend: -14 }, head: { down: -12 }, L: { fwd: 150, out: 40, elbow: 20, ...fist }, R: { fwd: 165, out: 34, elbow: 12, ...fist }, footL: { out: 16, up: 40, fwd: 26, heel: 10 }, footR: { out: 14, up: 20, fwd: -34, heel: 80 } }, 'grin'],
    surf: [{ hips: { down: 22, tilt: 8, turn: -66 }, chest: { bend: 10, turn: -8 }, head: { turn: -24, down: -4 }, L: { fwd: 30, out: 86, elbow: 22, ...open }, R: { fwd: -10, out: 92, elbow: 30, ...open }, footL: { out: 9, fwd: 32, knee: 16 }, footR: { out: 9, fwd: -32, knee: 16 } }, 'grin'],
sprint: [{ hips: { up: 2, tilt: 20, turn: -14 }, chest: { bend: 10, turn: 22 }, head: { down: -8 }, L: { shrug: 2, fwd: 46, out: 26, twist: 6, elbow: 92, ...fist }, R: { shrug: 2, fwd: -62, out: 34, elbow: 74, ...fist }, footR: { out: 7, up: 16, fwd: 56, heel: -22 }, footL: { out: 7, up: 34, fwd: -58, heel: 96 } }, 'grin'],
    // seen from far below: the legs stay behind, or they hide the face
    fly: [{ hips: { up: 2, tilt: -4, turn: 8 }, chest: { bend: -8 }, head: { down: 16 }, L: { fwd: 60, out: 96, elbow: 16, ...open }, R: { fwd: 168, out: 22, elbow: 8, shrug: 14, ...fist }, footL: { out: 14, up: 10, fwd: -30, heel: 50 }, footR: { out: 16, up: 34, fwd: -44, heel: 80 } }, 'grin'],
    kneel: [{ hips: { down: 52, tilt: 24 }, chest: { bend: 26 }, head: { down: 24 }, arms: { fwd: 52, out: 6, elbow: 74, palm: 60, curl: 0.4 }, footL: { out: 12, fwd: 22, knee: 14 }, footR: { out: 14, fwd: -34, heel: 60, knee: 20 } }, 'sad'],
    // belly down through the air, arms and legs wide
    dive: [{ hips: { up: 4, tilt: 6 }, chest: { bend: -22 }, head: { down: -34 }, arms: { fwd: 74, out: 78, elbow: 34, shrug: 6, ...open }, footL: { out: 20, up: 10, fwd: -40, heel: 60 }, footR: { out: 24, up: 16, fwd: -36, heel: 70 } }, 'grin'],
    // on one knee and one hip along the floor, one arm up
    skid: [{ hips: { down: 50, tilt: -22, turn: -24 }, chest: { bend: -6, turn: 10 }, head: { down: 4 }, L: { fwd: 158, out: 30, elbow: 14, ...fist }, R: { fwd: -40, out: 58, elbow: 20, ...open }, footL: { out: 12, fwd: 58, heel: -20 }, footR: { out: 26, fwd: 4, knee: 34, heel: 40 } }, 'grin'],
    // pointing far ahead
    point: [{ hips: { down: 12, turn: 16, fwd: 6, tilt: 6 }, chest: { turn: 14, bend: -4 }, head: { down: -8 }, R: { fwd: 98, out: 14, elbow: 4, shrug: 8, curl: 1, point: 0, thumb: 0.7 }, L: { fwd: -14, out: 44, elbow: 102, twist: 48, ...fist }, footL: { out: 14, fwd: 30, knee: 12 }, footR: { out: 18, fwd: -24 } }, 'grin'],
    // an arm held out with something in the hand
    feed: [{ hips: { down: 4, tilt: 10, turn: 10 }, chest: { bend: 4, turn: 10 }, head: { down: -14 }, R: { fwd: 96, out: 8, elbow: 16, palm: -70, shrug: 8, curl: 0.3, point: 0.2, thumb: 0.2 }, L: { fwd: 34, out: 26, elbow: 70, ...open }, footL: { out: 12, fwd: 12 }, footR: { out: 14, fwd: -16, heel: 14 } }, 'grin'],
    // heads together, a hand in the middle
    huddle: [{ hips: { down: 10, tilt: 30 }, chest: { bend: 18 }, head: { down: 12 }, R: { fwd: 84, out: 2, elbow: 14, palm: 20, ...open }, L: { fwd: 40, out: 70, elbow: 50, ...open }, footL: { out: 18, fwd: 14 }, footR: { out: 18, fwd: -16 } }, 'grin'],
  };
  for (const [k, [p, face]] of Object.entries(P)) { const q = p instanceof Float64Array ? p : pose(p); ACTS['f_' + k] = (o) => (o.set(q), F.faces[k] || face); PACE['f_' + k] = 60; EYES['f_' + k] = 1; }
  { const q = mirror(pose(P.sprint[0])); ACTS.f_sprintB = (o) => (o.set(q), 'grin'); PACE.f_sprintB = PACE.f_sprint = 15; EYES.f_sprintB = 1; }
  const F = (window.F = { THREE, PACE, DT: 1 / 60, T: 0, U: 0, mv: null, live: [], beasts: [], faces: {}, HOLDS, async lord(id) { return (await import(id === 'alley' ? '/js/rip/folk/neighbours.js' : `/js/rip/cities/${id}/people.js`)).RIPLORD; },
    async go(id) { if (rip.screen?.leave) rip.screen.leave(); await rip.visit(id); const w = console.warn; console.warn = () => {}; await rip.go('nobody', { at: id }); console.warn = w; F.clean(); },
    clean() { rip.ui.replaceChildren(); rip.bowl.visible = false; document.querySelectorAll('body > *').forEach((e) => { if (e.id !== 'c' && !e.contains(document.getElementById('c')) && e.tagName !== 'SCRIPT') e.style.display = 'none'; }); },
    who(w, act, x, y, z, yaw, look) { if (typeof w === 'string') w = personOf(w); const p = new Person(rip.R, w, rip.phys); rip.scene.add(p.root); p.go(x, y, z, yaw); p.act(act.startsWith('=') ? act.slice(1) : 'f_' + act, { t: 0.6, seat: 0, left: 9 }); if (look) p.look = look; F.live.push(p); p.kept = { x, y, z, yaw }; return p; },
    beast(core, paint, act, size, x, y, z, yaw, face) { const c = creature(rip.R, core, { paint }); c.root.scale.setScalar(size / 0.3); c.root.position.set(x, y, z); c.root.rotation.y = yaw; rip.scene.add(c.root); c.act(act); if (face) c.face(face); c.settle(); F.beasts.push(c); return c; },
    // the player's own person and their Lil Ripper: only their shadow is filmed. They themselves are painted in the game (js/rip/intro/)
    me(act, x, y, z, yaw, look) { const p = F.who('p04', act, x, y, z, yaw, look); p.sharp = true; return (F.hero = p); },
    pal(act, size, x, y, z, yaw, face) { const c = F.beast('cat', undefined, act, size, x, y, z, yaw, face), a = c.act, f = c.face; c.did = act; c.wears = face || ''; c.act = (n) => ((c.did = n), a(n)); c.face = (n) => ((c.wears = n || ''), f(n)); return (F.mate = c); },
    ghost() { F.ghost2(); F.ghost1(); },
    ghost1() { const g = (F.air ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); for (const q of [F.hero, F.mate]) q?.root.traverse((o) => { if (o.isMesh && o.material !== g && !F.see) o.material = g; }); if (F.hero?.held) F.hero.held.root && (F.hero.held.root.visible = false); },
    r: (v, n = 4) => +v.toFixed(n),
    rec() { if (F.bat) { const r = F.r, c = rip.cam; return { c: [...c.position.toArray().map((v) => r(v)), ...c.quaternion.toArray().map((v) => r(v, 6)), r(rip.R.lens.fov, 3)], h: null, m: null, d: F.film() }; } const r = F.r, c = rip.cam, h = F.hero, m = F.mate; return { c: [...c.position.toArray().map((v) => r(v)), ...c.quaternion.toArray().map((v) => r(v, 6)), r(rip.R.lens.fov, 3)], h: h && [r(h.s.x), r(h.s.y), r(h.s.z), r(h.s.yaw), r(h.s.vx, 2), r(h.s.vz, 2), h.what || '', h.tip ? h.tip.map((v) => r(v)) : 0, h.glide ? 1 : 0], m: m && [...m.root.position.toArray().map((v) => r(v)), ...m.root.quaternion.toArray().map((v) => r(v, 5)), r(m.root.scale.x), m.did, m.wears] }; },
    // ---- a real battle: the screen of the game itself at a certain tick of a certain fight, without anything that is written on it. Seat 0 is the player:
    // they and both tops are only shadows in the film. Every single thing they are told is written down, and the game tells it to yours (js/rip/intro/duel.js)
    async duel({ at, foe, me = {}, foeAs = {}, seed, from, skill = [0.8, 0.7], pre = 16 }) {
      const { Local } = await import('/js/rip/sim/local.js'), { Bot } = await import('/js/rip/cup/bot.js'), parts = await import('/js/rip/parts/catalogue.js'), W = await import('/js/rip/words.js');
      const mine = { ...W.blank(), core: 'cat', crown: 'trio', weight: 'washer', tip: 'marble', bond: 145, ...me }, Q = foe.rival, bot = (i) => new Bot({ seat: i, seed: seed + i, skill: skill[i], style: i ? Q.style : undefined });
      const session = new Local({ seed, specs: [parts.specOf(mine, {}), parts.specOf({ ...Q.ripper, ...foeAs }, {})], me: [], arena: 'round', bots: { 0: bot(0), 1: bot(1) } }), b = session.battle;
      F.where = ''; rip.bowl.visible = true;
      await rip.go('battle', { at, seats: [{ person: 'p04', ripper: mine, cord: 'string', name: 'You' }, { person: foe, ripper: Q.ripper, cord: Q.cord, name: '-' }], me: -1, session, lesson: false, onEnd() {} });
      const s = (F.bat = rip.screen.now), no = () => {};
      rip.ui.style.display = 'none'; s.fx.letters.say = no; s.fx.numbers.say = no; s.fx.faces.ask = no; for (const n of ['signature', 'ask', 'begin2']) if (s.fx.cuts[n]) s.fx.cuts[n] = no; s.fx.shake && Object.defineProperty(s.fx, 'shake', { get: () => ({ x: 0, y: 0, roll: 0, zoom: 0 }), set: no });
      for (const m of [s.cues.mesh, s.push.mesh]) m.layers.set(5), m.traverse((o) => o.layers.set(5));
      // our camera instead of theirs
      s.cam.update = () => { const [e, to, fov, roll] = F.eye || [[0, 2, -3], [0, 0.6, 0], 60, 0], V = new THREE.Vector3(), set = (o, v) => { V.set(...v); rip.bowl.localToWorld(V); o.x = V.x; o.y = V.y; o.z = V.z; }; set(s.cam.pos, e); set(s.cam.at, to); s.cam.fov = fov; s.cam.roll = roll; s.cam.shift.x = s.cam.shift.y = 0; };
      s.cam.shot = no;
      F.calls = [[], [], []];
      const num = (v) => (typeof v === 'number' ? F.r(v) : typeof v === 'boolean' ? +v : v), flat = (n, a) => (n === 'pose' ? [a[0].angle, a[0].spin, a[0].tilt, a[0].tiltX, a[0].tiltZ, a[0].r?.tiltX || 0, a[0].r?.tiltZ || 0, a[0].r && !a[0].r.alive ? 0 : 1, a[0].whole ?? 1].map((v) => F.r(v || 0, 3)) : n === 'clear' ? [] : a.flatMap((v) => (v && typeof v === 'object' ? ['x' in v ? F.r(v.x, 3) : 0, 'y' in v ? F.r(v.y, 3) : 0, 'z' in v ? F.r(v.z, 3) : 0] : v === undefined ? [] : [num(v)])));
      const spy = (o, i, names) => { let deep = 0; for (const n of names) { const f = o[n]; if (!f) continue; o[n] = function (...a) { if (!deep) F.calls[i].push([n, ...flat(n, a)]); deep++; try { return f.apply(o, a); } finally { deep--; } }; } };
      s.rippers.forEach((m, i) => spy(m, i, ['pose', 'ground', 'clear', 'stand', 'update', 'flash', 'land', 'explode', 'whole', 'react', 'wear', 'empty', 'puff', 'mood']));
      spy(s.people[0], 2, ['ready', 'pull', 'rip', 'hit', 'hurt', 'near', 'lock', 'update', 'joy', 'sorry']);
      // straight to the moment, unseen
      const E = [], off = session.on((e) => E.push(e)); while (b.tick < from - pre - 1) session.advance(1 / 60); off?.(); for (let k = 0; k < 70; k++) s.fx.update(1 / 20, session);
      for (const i of [0, 1]) { s.people[i].pull(b.rippers[i].pull); if (b.rippers[i].ripped) s.people[i].rip(); for (let k = 0; k < 40; k++) s.people[i].update(1 / 30, s.last[i], s.last[1 - i]); }
      F.calls[0].length = F.calls[1].length = 0; F.pre = []; F.at0 = from; F.was = b.rippers[0].ripped ? 1 : 0;
      F.battle = b; F.session = session; F.film = () => { const o = s.rippers.map((m, i) => [...m.root.position.toArray().map((v) => F.r(v)), F.r(m.root.scale.x, 3), s.hung[i] ? 1 : 0, F.calls[i].splice(0)]); o.push(F.calls[2].splice(0)); return o; };
      for (let k = 0; k < pre; k++) { F.after?.(); F.ghost(); rip.step(1 / 60); F.pre.push(F.film()); }
      return s;
    },
    ghost2() { const s = F.bat; if (!s || F.see) return; const g = (F.air ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); for (const q of [s.people[0].root, s.rippers[0].root, s.rippers[1].root]) q.traverse((o) => { if (o.isMesh && o.material !== g) o.material = g; }); },
    async light() { const { SKY, L } = await import('/js/paint/light.js'), R = rip.R, s = { ...SKY, sun: SKY.sun.toArray() }; return { sky: s, room: ['uRoomA', 'uRoomB', 'uRoomC', 'uRoomL'].map((k) => L[k].value.toArray()), rich: R.rich, base: R.u.uBase.value, expo: R.u.uExpo.value }; },
    async champ(id) { return (await import(`/js/rip/cities/${id}/people.js`)).HERO; },
    top(x, z, y) { const h = new THREE.Raycaster(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0)).intersectObject(rip.place.group, true).find((q) => q.object.visible && q.object.isMesh); return h ? h.point.y : 0; },
    /** a seat on the back of a Lil Ripper that lies on its belly, y up along its body, in its own measure. Found once, then it goes along with every move */
    back(c, y, who) { const body = c.root.children[0], seats = (c.seats ||= {}); c.root.updateMatrixWorld(true); if (!seats[who]) { const V = new THREE.Vector3(0, y + body.position.y, -1).applyMatrix4(c.root.matrixWorld), D = new THREE.Vector3(0, 0, 1).transformDirection(c.root.matrixWorld), h = new THREE.Raycaster(V, D).intersectObject(c.root, true).find((q) => q.object.visible); if (!h) return c.root.position.clone(); seats[who] = body.worldToLocal(h.point.clone()); } return body.localToWorld(seats[who].clone()); },
    /** nobody else on the water: the surfers of the place and their arms */
    alone() { rip.place.group.traverse((o) => { if (/^surfer /.test(o.name) || o.userData.s) o.traverse((q) => q.layers.set(5)); }); },
    /** the lowest point of somebody, in the world */
    low(root) { const V = (F.V2 ||= new THREE.Vector3()); let y = 1e9; root.updateMatrixWorld(true); root.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes.position) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 900)); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, V).applyMatrix4(o.matrixWorld); if (V.y < y) y = V.y; } }); return y; },
    /** how far its feet are over its own middle, at the lowest while it gets ready: so that it stands, and does not hang in the air. still: right now, no hopping */
    sole(c, still) { if (still) c.sole = F.low(c.root) - c.root.position.y; else if (!F.T) c.sole = Math.min(c.sole ?? 9, F.low(c.root) - c.root.position.y); return c.sole; },
    /** jumps on the beat and lands again: 0..1 */
    hop(t, every, air) { const u = t > 0 ? t % every : 0; return u < air ? Math.sin((Math.PI * u) / air) : 0; },
    wipe() { F.live.forEach((p) => p.dispose()); F.beasts.forEach((c) => c.dispose()); F.live = []; F.beasts = []; F.hero = F.mate = null; F.after = null; F.mv = null; if (F.bat) { F.bat = null; F.eye = F.rate = null; rip.ui.style.display = ''; } F.T = F.U = 0; (F.junk || []).forEach((o) => o.removeFromParent()); F.junk = []; },
    cam(at, to, fov, roll = 0, fish = 0) { F.shot = [at, to, fov, roll, fish]; F.aim(); },
    aim() { if (F.bat || !F.shot) return; let [at, to, fov, roll, fish] = F.shot; const m = F.mv; if (m) { const u = F.U, e = m.out ? 1 - (1 - u) ** 3 : u, k = (m.from || 0) + ((m.push || 0) - (m.from || 0)) * e, sh = (m.shake || 0) * Math.exp(-F.T * 7); at = at.map((v, i) => v + (to[i] - v) * k + (m.go ? m.go[i] * (e - .5) : 0) + sh * Math.sin(F.T * 60 + i * 2)); to = to.map((v, i) => v + (m.pan ? m.pan[i] * (e - .5) : 0)); roll += (m.roll || 0) * (e - .5); fov += (m.zoom || 0) * (e - .5); } rip.R.setLens(fov, fish); rip.cam.up.set(0, 1, 0); rip.cam.position.set(...at); rip.cam.lookAt(...to); rip.cam.rotateZ(roll); rip.focus.position.set(to[0], to[1] - 0.8, to[2]); },
    // tip: the whole body leans over about its feet. Its bones are in the world already, so the turn goes round that point
    tilt(p) { const { s, root, tip } = p, V = (F.V1 ||= new THREE.Vector3()), q = root.quaternion, Q = (F.Q1 ||= new THREE.Quaternion()), E = (F.E1 ||= new THREE.Euler()); q.setFromEuler(E.set(tip[0], s.yaw, tip[1], 'YXZ')).multiply(Q.setFromEuler(E.set(0, -s.yaw, 0, 'YXZ'))); V.set(s.x, s.y, s.z); root.position.copy(V).sub(V.clone().applyQuaternion(q)); root.updateMatrixWorld(true); },
    // glide: they are carried along, their legs know nothing of it. And who is to run is running already when the shot begins
    slip(p) { const { p0, fit } = p.actor.an, w = (p.was ||= [p.s.x, p.s.z, p.s.y]); if (p.glide) (p0[0] += ((p.s.x - w[0]) * fit.m) / fit.size), (p0[2] += (p.s.z - w[1]) / fit.size), (p0[1] += (p.s.y - w[2]) / fit.size); p.was = [p.s.x, p.s.z, p.s.y]; if (!F.T && !p.glide && (p.kept.vx || p.kept.vz)) (p0[0] -= (p.kept.vx * F.DT * fit.m) / fit.size), (p0[2] -= (p.kept.vz * F.DT) / fit.size); },
    // whoever stays on one spot of whatever carries them performs there, and is put into the picture as a whole: the same as in the game (put in intro/opening.js)
    carry(p) { const to = { ...p.s }, a = (p.from ||= { ...p.s }), g = p.actor.ctx.ground, { root } = p, V = (F.V1 ||= new THREE.Vector3()), Q = (F.Q1 ||= new THREE.Quaternion()), E = (F.E1 ||= new THREE.Euler()), [over, side] = p.tip || [0, 0]; if (!p.air) p.actor.ctx.ground = () => a.y; p.go(a.x, a.y, a.z, a.yaw); p.draw(F.DT, null); p.actor.ctx.ground = g; root.quaternion.setFromEuler(E.set(over, to.yaw, side, 'YXZ')).multiply(Q.setFromEuler(E.set(0, -a.yaw, 0, 'YXZ'))); V.set(a.x, a.y, a.z).applyQuaternion(root.quaternion); root.position.set(to.x, to.y, to.z).sub(V); root.updateMatrixWorld(true); Object.assign(p.s, to); },
    tick() { for (const p of F.live) { if (p === F.hero && !p.s.vx && !p.s.vz) { p.t += F.DT; F.carry(p); continue; } p.t += F.DT; if (p.s.vx || p.s.vz) p.go(p.s.x + (F.T ? p.s.vx * F.DT : 0), p.s.y, p.s.z + (F.T ? p.s.vz * F.DT : 0), p.s.yaw, p.s.vx, p.s.vz); F.slip(p); p.draw(F.DT, null); if (p.tip) F.tilt(p); } for (const c of F.beasts) c.update(F.DT); F.after?.(); F.aim(); } });
});
