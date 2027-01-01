// Starts everything: the renderer, the room, the save, and whichever screen is on. Nothing here knows any rules.
//
//   app.R        the renderer (render.js)            app.scene, app.cam      its scene and camera
//   app.visit(id, spot = 'main')    be somewhere else: 'home' (a room) or 'alley' (outside). One place is shown at a time. Sets the next four:
//                                 app.visit(id, spot, true): it stays unseen, whoever asked shows it (roam.js, when everything in it is ready)
//   app.prepare(id)     builds a place without showing it, so that going there later is quick
//     app.place    { name, group, sky, room, spots, surf, col, more, dyn, ... } what the place's module gave: its default export, (R, app) => place
//     app.phys     the place as something solid (Physics)
//     app.square   { x, y, z, yaw } the spot on the ground where the bowl stands
//     app.room     { min, max } the space around that spot, in the world's coordinates. The battle's cameras stay in it. A spot may bring its own
//   app.go(name, { at: 'alley', spot: 'yard' })     a screen in a certain place. Without `at` see AT in screens.js
//   app.bowl     a group standing there, turned the right way: its own coordinates are the simulation's. Put bowl, rippers and people in it
//   app.ui       a <div> over the canvas, empty      app.save                see progress/save.js
//   app.go(name, opts)      another screen           app.each(f)             f(dt) every frame until the screen changes. Returns stop()
//   app.focus    { position, visible }: sharp shadows are drawn round this. Move it to what matters
//   app.keys     Set of KeyboardEvent.code held down    app.pads()           connected gamepads
import { THREE, Renderer, loadTextures, texturesReady } from '../render.js';
import { Physics } from '../physics.js';
import { install } from '../ui/shapes.js';
import { bodyReady } from '../body/body.js';
import { SCREENS, PLACES, DESTINATIONS, AT } from './screens.js';
import { BOWL } from './words.js';
import { mix, parts as speaker } from './fx/speaker.js';
import { idle } from './lean.js';
import { activePads } from './ui/pad.js';
import { mend } from './mend.js';
const $ = (s) => document.querySelector(s),
  q = new URLSearchParams(location.search),
  allowDev = q.has('dev') || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
install();
const reportError = (kind, e) => {
  const msg = String(e?.message || e?.reason?.message || e?.reason || e || kind).slice(0, 400);
  window.desktop?.logError?.(`${kind}: ${msg}`);
};
addEventListener('error', (e) => reportError('error', e.error || e.message));
addEventListener('unhandledrejection', (e) => reportError('unhandledrejection', e.reason));
const showBootError = (msg, quit) => {
  const lp = $('#load p');
  if (lp) {
    lp.replaceChildren(document.createTextNode(msg + ' '));
    const reload = document.createElement('a');
    reload.href = '';
    reload.textContent = 'Reload';
    lp.appendChild(reload);
    if (quit) {
      lp.appendChild(document.createTextNode(' · '));
      const qLink = document.createElement('a');
      qLink.href = '#';
      qLink.textContent = 'Quit';
      qLink.addEventListener('click', (ev) => (ev.preventDefault(), quit()));
      lp.appendChild(qLink);
    }
  }
  $('#load')?.classList.remove('gone');
};
let R = null;
try {
  R = new Renderer($('#c'));
} catch (e) {
  console.warn('renderer init retry:', e?.message || e);
  await new Promise((r) => setTimeout(r, 800));
  try {
    R = new Renderer($('#c'));
  } catch (e2) {
    console.error('renderer init failed:', e2);
    reportError('webgl-init', e2);
    showBootError('Graphics could not start. Please check your drivers and try again.', window.desktop?.quit);
  }
}
if (R) R.u.uExpo.value = 1.75;
export const app = (window.rip = {
  R,
  scene: R?.scene || null,
  cam: R?.cam || null,
  ui: $('#ui'),
  focus: { position: new THREE.Vector3(), visible: true },
  square: { x: 0, y: 0, z: 0, yaw: 0 },
  keys: new Set(),
  save: null,
  screen: null,
  name: '',
  dev: allowDev && (q.has('dev') || q.has('screen')),
  hold: false, // tests: true stops the clock, then app.step(dt) moves it
  lastRafAt: 0,
  pads: () => activePads(),
});
const load = (k, t) => {
  $('#load i').style.transform = `scaleX(${k})`;
  if (t) $('#load p').textContent = t;
  $('#load').classList.toggle('gone', k >= 1);
};
let loops = new Set(),
  going = 0;
app.each = (f) => (loops.add(f), () => loops.delete(f));
const sheet = (name, e) => {
  console.warn(`screen ${name}:`, e?.stack || e);
  app.ui.innerHTML = `<div class="notyet"><h2>${name}</h2><p>${String(e?.message || e).replace(/[<&]/g, '')}</p></div>`;
};
const places = {};
/** a city you have left: out of the scene and out of the graphics card. It is built again when you come back */
const forget = async (id) => {
  const q = places[id];
  places[id] = null;
  const p = await q.catch(() => null);
  if (!p || app.place === p) return;
  p.drop?.();
  const mats = new Set();
  p.group.traverse((o) => {
    o.geometry?.dispose();
    const ms = o.material;
    if (!ms) return;
    if (Array.isArray(ms)) {
      for (const m of ms) if (m) mats.add(m);
    } else mats.add(ms);
  });
  const lights = new Set();
  for (const m of mats) {
    if (m.isShaderMaterial) continue;
    if (m.map?.isCanvasTexture) m.map.dispose();
    if (m.lightMap && !lights.has(m.lightMap)) {
      lights.add(m.lightMap);
      m.lightMap.dispose();
    }
    m.dispose?.();
  }
  p.group.removeFromParent();
};
/** builds a place without showing it, so that it is there when somebody goes. A failed load is forgotten, so that it can be tried again */
app.prepare = (id) =>
  (places[id] ||= import(PLACES[id])
    .then((m) => m.default(R, app))
    .then((p) => {
      idle(p.group).visible = false;
      p.phys = new Physics(p, []);
      if (!p.group.parent) R.scene.add(p.group);
      return p;
    })
    .catch((e) => ((places[id] = null), Promise.reject(e))));
app.visit = async (id, spot = 'main', unseen = false) => {
  const p = await app.prepare(id);
  if (app.place !== p) {
    if (app.place) app.place.group.visible = false;
    app.place = p;
    app.phys = p.phys;
    p.group.visible = !unseen;
    R.setSky(p.sky);
    // home and alley stay, and the city you are in. Another city is let go
    for (const o of DESTINATIONS) if (o !== id && places[o] && places[id] && DESTINATIONS.includes(id)) forget(o);
  } else if (!unseen) p.group.visible = true;
  const c = p.spots[spot] || p.spots.main;
  app.room = c.room || p.room;
  Object.assign(app.square, {
    x: c.x,
    z: c.z,
    yaw: c.yaw,
    y: c.y ?? (p.phys.ground(c.x, (c.above ?? 1) + 1, c.z, 0, 'crew') || 0),
    r: BOWL.r,
  });
  app.bowl.position.set(app.square.x, app.square.y, app.square.z);
  app.bowl.rotation.y = c.yaw;
  app.focus.position.set(app.square.x, app.square.y + 0.3, app.square.z);
  steam?.updatePresence?.(app);
  return p;
};
app.go = async (name, opts = {}) => {
  if (name === 'title' && app.renew?.()) return; // there is a newer version of the game: it opens there (fresh.js)
  const n = ++going;
  try {
    app.screen?.leave?.();
  } catch (e) {
    console.error(e);
  }
  // on the way into a battle the music of the place is over, everywhere else it goes on
  speaker()?.music.expect(name === 'battle');
  loops.clear();
  app.screen = null;
  app.ui.replaceChildren();
  app.ui.className = `s-${name}`;
  app.name = name;
  R.setLens(50, 0);
  try {
    const at = PLACES[opts.at] ? opts.at : AT[name];
    if (at) await app.visit(at, opts.spot);
    if (n !== going) return;
    const m = await import(SCREENS[name] || `./${name}`);
    if (n !== going) return;
    const s = m.default(app);
    app.screen = s;
    await s.enter?.(opts);
    if (n === going) steam?.updatePresence?.(app);
  } catch (e) {
    if (n === going && (await mend(e, [SCREENS[name] || `./${name}`, PLACES[PLACES[opts.at] ? opts.at : AT[name]]].filter(Boolean)))) return;
    if (n === going) speaker()?.music.expect(false), sheet(name, e);
  }
};
addEventListener('keydown', (e) => app.keys.add(e.code));
addEventListener('keyup', (e) => app.keys.delete(e.code));
for (const t of ['blur', 'visibilitychange']) addEventListener(t, () => app.keys.clear());
// A phone that comes back to the game may tell of its new size too early, or not at all. So look, and tell everybody who waits for it
let lastW = 0,
  lastH = 0,
  lastD = 0;
const measure = () => {
  const w = innerWidth,
    h = innerHeight,
    d = devicePixelRatio;
  if (lastW && (w !== lastW || h !== lastH || d !== lastD)) dispatchEvent(new Event('resize'));
  lastW = w;
  lastH = h;
  lastD = d;
};
const opaque = () => {
  if (!app.screen) return false;
  const pg = app.ui.firstElementChild;
  if (!pg) return false;
  if (app.name === 'tour') return pg.classList.contains('ttable');
  const inner = pg.firstElementChild;
  if (!inner) return false;
  if (app.name === 'cup') return inner.classList.contains('cupb') && !inner.classList.contains('off');
  if (app.name === 'online' || app.name === 'ranked') return inner.classList.contains('nroom');
  return false;
};
const tickLoops = [];
app.step = (dt) => {
  measure();
  mix();
  try {
    app.screen?.update?.(dt);
    tickLoops.length = 0;
    for (const f of loops) tickLoops.push(f);
    for (let i = 0; i < tickLoops.length; i++) {
      const f = tickLoops[i];
      if (loops.has(f)) f(dt);
    }
    tickLoops.length = 0;
  } catch (e) {
    // once per message: a broken frame must not flood the console, and must be seen by the tests
    if (app.err !== e.message) console.error(e);
    app.err = e.message;
  }
  if (!document.hidden && !opaque()) R.render(dt, app.focus);
};
let steam = null;
const PACE = 1000 / 60;
let prev = 0,
  lastDraw = 0,
  debt = 0;
const frame = (t) => {
  requestAnimationFrame(frame);
  app.lastRafAt = t;
  if (document.hidden || app.hold) {
    prev = t;
    lastDraw = t;
    debt = 0;
    return;
  }
  const raw = prev ? t - prev : PACE;
  prev = t;
  if (raw > 250) {
    debt = PACE;
    lastDraw = 0;
  } else {
    debt += Math.max(0, raw);
  }
  if (debt + 0.5 < PACE) return;
  const dt = lastDraw ? Math.min(0.05, Math.max(0, (t - lastDraw) / 1000)) : 1 / 60;
  lastDraw = t;
  debt -= PACE;
  if (debt > PACE) debt = PACE;
  app.step(dt);
};
if (R)
  try {
    load(0.05, 'Paint');
    const [, , save] = await Promise.all([
      loadTextures(),
      document.fonts?.load('40px risky').catch(() => {}),
      import('./progress/save.js').then((m) => m.open()).catch((e) => (console.warn('no save yet:', e.message), null)),
    ]);
    app.save = save;
    import('./progress/steam.js')
      .then((m) => ((steam = m), m.initSteam?.(app)))
      .catch(() => {});
    if (window.desktop?.isSteam) {
      app.steamId = window.desktop.steamId || '';
      app.steamName = window.desktop.steamName || '';
      window.desktop.onSteamPersona?.((info) => {
        if (info?.steamId) app.steamId = info.steamId;
        if (info?.steamName) app.steamName = info.steamName;
      });
      import('./net/ladder.js')
        .then((m) => m.syncAccount?.(app.save))
        .catch(() => {});
    }
    load(0.3, 'Room');
    app.bowl = new THREE.Group();
    R.scene.add(app.bowl);
    await app.visit('home');
    load(0.75, 'People');
    await Promise.all([texturesReady(), bodyReady]);
    // /?room=BDKW: a link a friend sent. It opens that room
    const code = (q.get('room') || '')
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 5);
    if (code.length >= 4) await app.go('online', { code });
    else if (allowDev && q.get('screen')) await app.go(q.get('screen'), JSON.parse(q.get('opts') || '{}'));
    else await app.go('title', {});
    load(0.95, 'Light');
    // the alley and what walking about needs, while the loading picture is still up: the first Play must not wait for it
    const ahead = import('./roam/ahead.js').then((m) => m.begin(app)).catch((e) => console.warn('not ahead:', e.message));
    R.r.setRenderTarget(R.rt);
    const paints = R.r.compileAsync(R.scene, R.cam).catch(() => {});
    R.r.setRenderTarget(null);
    await Promise.all([Promise.race([paints, new Promise((r) => setTimeout(r, 8000))]), ahead]);
    app.ready = true;
    import('./fresh.js').then((m) => m.watch(app)).catch((e) => console.warn('not fresh:', e.message));
    const joinFromSteam = (roomCode) => {
      const clean = String(roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
      if (!/^[A-Z0-9]{4,5}$/.test(clean)) return;
      import('./net/screen.js')
        .then((m) => {
          const cur = m.current?.();
          if (cur?.code === clean && app.name === 'online') return;
          if (cur && cur.code !== clean) cur.leave?.();
          app.go('online', { code: clean });
        })
        .catch(() => app.go('online', { code: clean }));
    };
    window.desktop?.onJoinRoom?.(joinFromSteam);
    requestAnimationFrame(frame);
    load(1);
    if (window.desktop?.isDesktop ? !!window.desktop?.serverUrl : /^https?:/.test(location.protocol)) {
      setTimeout(() => import('./net/connect.js').then((m) => m.server?.()).catch(() => {}), 800);
    }
    // has a ranked season ended while we were away? Only asked by whoever has been to Ranked in this browser: that has left a key there
    let ranked = false;
    try {
      ranked = !!localStorage.getItem('lil-rippers-ranked');
    } catch {}
    if (ranked) setTimeout(() => import('./net/ranked.js').then((m) => m.home(app)).catch((e) => console.warn('ranked:', e.message)), 5000);
  } catch (e) {
    console.error(e);
    reportError('boot', e);
    load(0.99, 'Error: ' + e.message);
  }
