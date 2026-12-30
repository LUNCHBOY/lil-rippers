// The opening: once, after you have made yourself and your first Lil Ripper. 36 bars, 69 seconds, round the world and into the Hall of Rippers.
// The places, rivals and Riplords are a film (film.js). You and your own Lil Ripper are painted into it live, picture by picture, in the light of that
// place, so it is always you. The film's clock leads: nothing here moves unless a new picture of it has come.
//   app.go('opening', { next: 'home' | 'online' | 'server' })      then comes the tutorial battle (first.js), and after that: next
//   app.go('opening', { replay: true })                            only to see it again, from the settings: it ends at home
// Any key or a tap shows Skip. How the film is made: tools/opening/README.md
import { THREE } from '../../render.js';
import { L, SKY, relight } from '../../paint/light.js';
import { fsv } from '../../paint/post.js';
import { personOf } from '../../cast/index.js';
import { Person } from '../folk/person.js';
import { PACE } from '../folk/acts.js';
import { open as speaker, Take } from '../fx/speaker.js';
import { wipe } from '../roam/wipe.js';
import { el, btn, from } from '../ui/parts.js';
import { logo } from '../ui/logo.js';
import { calm } from '../ui/shell.js';
import { padPressed } from '../ui/pad.js';
import { creature, rivals, save } from '../ui/deps.js';
import { FLAG } from '../model/geo.js';
import { paint as cloth } from '../../paint.js';
import { fetchFilm, film } from './film.js';
import { firstFoe, played, tutorial } from './first.js';
import { carried, lie, poses } from './poses.js';
import { Duel } from './duel.js';
import { paint, BEAT, TITLE } from './fx.js';

/** the song, made for these 36 bars, and how loud it is played (it comes at -10.7 LUFS) */
const SONG = { file: 'opening-36a', loud: 0.31 };
/** these are filmed for somebody 1.7 m tall, and nobody else is in them: small and tall players fill the picture just as well */
const ALONE = /^(nose|alleyjump|roof|mexbus|surf|orca|balloon|sphinx|toe|giraffe|l7|l9|night|sun|friends|close)$/,
  /** nothing under your feet at all */
  AIR = /^balloon$/,
  /** a body that takes up a pose in fewer pictures than this overshoots, and turns head over heels */
  QUICK = 0.15,
  WIDEST = 0.42,
  TALL = 1.7,
  WIDE = 16 / 9,
  ROOM = ['uRoomA', 'uRoomB', 'uRoomC', 'uRoomL'];
/** what is heard besides the music: seconds in the shot, sound, how loud, how fast */
const BANG = [
    [0, 'smash', 0.8, 1],
    [0, 'steel', 0.4, 1],
  ],
  at = (t, l) => l.map(([d, ...q]) => [t + d, ...q]);
// prettier-ignore
const SOUNDS = {
  eyes: [[2 * BEAT, 'pop', 0.8, 1], [2 * BEAT, 'sparkle', 0.5, 1]],
  roof: [[0, 'whoosh', 0.6, 1], [TITLE.roof, 'slam', 0.9, 1], [TITLE.roof, 'shine', 0.5, 1]],
  alleyjump: [[0, 'whoosh', 0.6, 1.1]], mexbus: [[0, 'whoosh', 0.6, 1.2]], surf: [[0, 'splash', 0.7, 1]], orca: [[0, 'splash', 0.8, 0.85]], balloon: [[0, 'whoosh', 0.6, 0.9]],
  sphinx: [[0, 'swipe', 0.4, 1]], toe: [[0, 'whoosh', 0.5, 0.75]], giraffe: [[0, 'pop', 0.6, 1]], friends: [[2.5 * BEAT, 'sparkle', 0.6, 1]],
  riv: [[0, 'slam2', 0.6, 1], [BEAT, 'slam2', 0.6, 1.08], [2 * BEAT, 'slam2', 0.7, 1.16]],
  pull0: [[0.485, 'rip', 0.9, 1], [0.485, 'whoosh', 0.5, 1]], ana: [[0, 'steel', 0.3, 1.2]],
  l1: [[2 * BEAT, 'heavy', 0.7, 0.5]], l5: [[0.27, 'scrape', 0.6, 0.8]], l8: [[2.75 * BEAT, 'thud', 0.6, 0.9]],
  wake: [[2 * BEAT, 'sparkle', 0.4, 0.9]], sun: [[1.1 * BEAT, 'whoosh', 0.4, 1]],
  rip: [[BEAT, 'rip', 0.9, 1], [BEAT, 'blast', 0.6, 1]],
  charge: [[0, 'rush', 0.5, 1.1]],
  sig: [[0, 'whoosh', 0.7, 0.9], [0.3, 'blast', 0.6, 1]], ko: [[1.6, 'fans', 0.6, 1]],
  all: [[0, 'fans', 0.6, 1], [TITLE.all, 'slam', 0.9, 1], [TITLE.all, 'shine', 0.5, 1]],
};

const cut = /* glsl */ `
precision highp float; in vec2 v; out vec4 o; uniform sampler2D tA,tV; uniform highp sampler2D tD,tO; uniform float uDuel; uniform vec4 uBox; uniform vec2 uCut; uniform vec3 uBars;
void main(){
  vec2 p=(v-uBox.xy)/uBox.zw; if(p.x<0.||p.y<0.||p.x>1.||p.y>1.){ o=vec4(uBars,dot(uBars,vec3(.30,.55,.15))); return; }
  vec3 film=texture(tV,(p-.5)*uCut+.5).rgb; vec2 e=.5/vec2(textureSize(tD,0)); float k=0.; // somebody stands there, or nobody does
  // and the rim of the bowl in front of a top belongs to the film
  for(int i=0;i<4;i++){ vec2 q=v+e*vec2(i<2?-1.:1.,i%2==0?-1.:1.); float d=texture(tD,q).r; k+=step(d,.99999)*(uDuel>0.?step(d,texture(tO,q).r):1.)*.25; }
  vec3 c=mix(film,texture(tA,v).rgb,k); o=vec4(c,dot(c,vec3(.30,.55,.15))+.12*(c.r-c.b)); }`;

export default (app) => {
  const { R } = app;
  let root,
    fx,
    pen,
    name,
    skip,
    bar,
    vid,
    url = '',
    tracks,
    data,
    tex,
    mat,
    mixed,
    duel = null, // the two tops of a battle, and you with the cord in your hand
    cord = null,
    two = [], // you, twice: while one is in the picture the other gets ready for the next shot
    shot = -1,
    frame = -1,
    drawn = -1,
    heard = new Set(),
    A = null,
    song = null,
    was = null,
    box = [0, 0, 1, 1],
    size = '',
    asked = 0,
    waits = 0,
    still = 0,
    tries = 0, // how often a film that stood still was helped on
    calls = 0,
    blind = false,
    down = null, // the buttons of the controllers that were held in the last picture
    gone = false,
    held = false,
    replay = false,
    next = 'home';
  const V = new THREE.Vector3(),
    C = new THREE.Vector3(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    set = () => save().data.settings || {};

  // ---- the picture
  /** the film fills the window. Upright it would show next to nothing of its width: there it gets bars above and below */
  function fit() {
    const w = app.R.canvas.clientWidth || innerWidth,
      h = app.R.canvas.clientHeight || innerHeight,
      key = `${w} ${h} ${devicePixelRatio}`;
    if (key === size) return;
    size = key;
    const H = Math.min(h, Math.round(w / 1.25)),
      a = w / H,
      top = (h - H) / 2;
    box = [w, h, H, a];
    Object.assign(root.firstChild.style, { top: top + 'px', height: H + 'px' });
    const d = Math.min(2, devicePixelRatio || 1);
    fx.width = Math.round(w * d);
    fx.height = Math.round(H * d);
    const k = Math.max(fx.width / 1280, fx.height / 720);
    pen.setTransform(k, 0, 0, k, (fx.width - 1280 * k) / 2, (fx.height - 720 * k) / 2);
    mat.uniforms.uBox.value.set(0, top / h, 1, H / h);
    mat.uniforms.uCut.value.set(Math.min(1, a / WIDE), Math.min(1, WIDE / a));
    drawn = -1;
  }
  /** after the scene: the film behind, whoever was painted in front, and one smoothing over the seam */
  function together() {
    const { r, quad: q, smooth: s } = R;
    if (mixed.width !== R.W || mixed.height !== R.H) mixed.setSize(R.W, R.H);
    mat.uniforms.tA.value = R.last.texture;
    mat.uniforms.tD.value = R.rt.depthTexture;
    const fight = duel?.root.visible;
    mat.uniforms.uDuel.value = fight ? 1 : 0;
    if (fight) mat.uniforms.tO.value = duel.before(r, app.cam, R.W, R.H);
    q.material = mat;
    r.setRenderTarget(mixed);
    r.render(R.fsScene, R.fsCam);
    const A0 = s.uniforms.tA.value;
    s.uniforms.tA.value = mixed.texture;
    q.material = s;
    r.setRenderTarget(null);
    r.render(R.fsScene, R.fsCam);
    s.uniforms.tA.value = A0;
  }
  /** the light of a place, without the place */
  function light(l) {
    const { sun, ...o } = l.sky;
    Object.assign(SKY, o);
    SKY.sun.fromArray(sun);
    ROOM.forEach((k, i) => L[k].value.fromArray(l.room[i]));
    R.rich = l.rich;
    R.u.uBase.value = l.base;
    R.u.uExpo.value = l.expo;
    relight();
  }

  // ---- you
  /** the point between its eyes, as its head sees it: they sit at another height on every Lil Ripper */
  function eyesOf(c) {
    const sum = new THREE.Vector3();
    let n = 0;
    c.head.updateWorldMatrix(true, true);
    c.head.traverse((o) => {
      const { look, position: at } = o.geometry?.attributes || {};
      for (let i = 0; look && i < look.count; i++)
        if (look.getY(i) === FLAG.eye || look.getY(i) === FLAG.eyeR) sum.add(c.head.worldToLocal(V.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld))), n++;
    });
    return sum.divideScalar(n || 1);
  }
  /** close-ups are filmed for a cat. low, high: its eyes stay between these two heights in the picture, -1 is the bottom and 1 the top. Moved up
   *  or down for that and never made smaller: what comes at you has to grow */
  function inView({ c, eyes }, low, high, half) {
    const cam = app.cam;
    cam.updateMatrixWorld(true);
    c.root.updateMatrixWorld(true);
    cam.worldToLocal(c.head.localToWorld(V.copy(eyes)));
    const now = V.y / (-V.z * half),
      want = Math.max(low, Math.min(high, now));
    if (want === now) return;
    // how far up in the world is that much higher in the picture. The camera leans, so up is also a little nearer or further
    const m = cam.matrixWorld.elements;
    c.root.position.y += (-want * half * V.z - V.y) / (m[5] + want * half * m[9]);
  }
  function make() {
    const S = save(),
      who = personOf(S.data.who),
      rip = S.active();
    for (let i = 0; i < 2; i++) {
      const p = new Person(R, who, app.phys),
        c = creature(R, rip?.core || 'cat', { paint: rip?.paint });
      p.sharp = true;
      // the floor of the film, not that of the house: legs reach for whatever is under them
      p.floor = 0;
      p.actor.ctx.ground = () => p.floor;
      p.root.visible = c.root.visible = false;
      app.scene.add(p.root, c.root);
      // filmed with a slim cat: whoever is much wider (the crab is three times that) would stand in front of you
      const body = new THREE.Box3().setFromObject(c.root).getSize(V),
        wide = body.x / c.root.scale.x;
      two.push({ p, c, eyes: eyesOf(c), broad: body.x > body.y * 1.05, slim: Math.min(1, WIDEST / wide), for: -1, left: 0 });
    }
    const foe = firstFoe(S.data);
    duel = new Duel(app, who, rip, { person: foe, ripper: rivals.atHome(foe, rip).ripper });
    // what is left of the cord after the defeat
    const line = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.02, 0], [0.01, -0.09, 0.01], [-0.015, -0.24, 0], [0.012, -0.4, -0.01], [0, -0.52, 0]].map((v) => new THREE.Vector3(...v))), 24, 0.006, 6);
    cord = new THREE.Mesh(line, cloth({ color: '#fff1d6', kind: 'cloth', brush: 0 }));
    cord.visible = false;
    app.scene.add(cord);
  }
  /** all of the body at once: from the spot where it performs to where it is in the film, leaning over about its feet */
  function carry({ root }, from, to, over, side) {
    root.quaternion.setFromEuler(E.set(over, to[3], side, 'YXZ')).multiply(Q.setFromEuler(E.set(0, -from[3], 0, 'YXZ')));
    V.set(from[0], from[1], from[2]).applyQuaternion(root.quaternion);
    root.position.set(to[0], to[1], to[2]).sub(V);
    root.updateMatrixWorld(true);
  }
  /** picture i of a shot: where these two are in it, and what they do. dt: since the last one */
  function put(q, s, i, dt) {
    const { p, c } = q;
    if (s.h) {
      const row = s.h.slice(i * 6, i * 6 + 6),
        [x, y, z, yaw, vx, vz] = row,
        goes = !!(vx || vz),
        does = s.ha.findLast((a) => a[0] <= i)[1] || null;
      p.t += dt;
      if (does && i) PACE[does] = Math.min(s.pace[does] || 9, QUICK / dt);
      p.act(does);
      if (goes) {
        // the stones go by as fast as for somebody 1.7 m tall: whoever is smaller takes smaller steps, not faster ones. A toddler at that speed would
        // reel about and turn its back
        const { p0, fit, own } = p.actor.an,
          pace = s.k !== 'alleyrun' ? 1 : own ? (1.8 * fit.size) / Math.hypot(vx, vz) : Math.min(1, p.tall / TALL);
        if (pace < 1 && i) (p0[0] += ((x - p.s.x) * (1 - pace) * fit.m) / fit.size), (p0[2] += ((z - p.s.z) * (1 - pace)) / fit.size);
        p.floor = s.h[1];
        p.go(x, y, z, yaw, vx * pace, vz * pace);
        // whoever is to run is running already when the shot begins
        if (!i) (p0[0] -= (vx * pace * dt * fit.m) / fit.size), (p0[2] -= (vz * pace * dt) / fit.size);
        p.draw(dt, null);
        p.root.position.setScalar(0);
        p.root.quaternion.identity();
      } else {
        // they perform on one spot, with firm ground under them, and are carried from there as a whole. Moved step by step their legs would go
        // after the ground on every single picture, and tear at the body
        const from = s.h.slice(0, 4);
        p.floor = AIR.test(s.k) ? -99 : from[1];
        p.go(...from);
        p.draw(dt, null);
        carry(p, from, row, s.tip ? s.tip[i * 2] : 0, s.tip ? s.tip[i * 2 + 1] : 0);
        p.s.x = x;
        p.s.y = y;
        p.s.z = z;
      }
    }
    if (s.m) {
      const m = s.m.slice(i * 8, i * 8 + 8),
        [, does, face] = s.ma.findLast((a) => a[0] <= i);
      if (q.does !== does) c.act((q.does = does));
      if (q.face !== face) c.face((q.face = face));
      c.root.position.fromArray(m);
      c.root.quaternion.fromArray(m, 3);
      if (s.rest && q.broad) {
        // on its side a crab would stand on one claw: whoever is broader than tall sinks down where it is
        V.set(0, 0.62, 0).applyQuaternion(c.root.quaternion);
        if (s.k === 'wake') c.root.position.add(V.setY(0));
        E.setFromQuaternion(c.root.quaternion, 'YXZ');
        E.z *= 0.06;
        c.root.quaternion.setFromEuler(E);
      }
      c.root.scale.setScalar(m[7] * q.slim * (q.broad && s.k === 'wake' ? 0.62 : 1));
      c.update(dt);
      if (s.rest) lie(c.root, s.floor);
    }
  }
  /** before their shot these two take up its first pose, a little in every picture of the shot before */
  function ready(q, n) {
    const s = tracks.shots[n];
    Object.assign(q, { for: n, left: Math.max(4, Math.round(s.settle * 30)), does: '', face: null });
    q.p.faces = s.faces;
    q.p.look = s.look ? { x: s.look[0], y: s.look[1], z: s.look[2] } : null;
    if (s.h) q.p.cut();
  }
  const settle = (q, most) => {
    const s = tracks.shots[q.for];
    for (; q.left > 0 && most-- > 0; q.left--) put(q, s, 0, 1 / 30);
    q.p.root.visible = q.c.root.visible = false;
  };
  const mine = (n) => tracks.shots.findIndex((s, i) => i >= n && s.c && !s.duel);
  function begin(n) {
    shot = n;
    const s = tracks.shots[n];
    for (const q of two) q.p.root.visible = q.c.root.visible = false;
    duel.root.visible = !!s.duel;
    if (s.duel) duel.begin(s);
    if (s.c && !s.duel) {
      let q = two.find((o) => o.for === n);
      if (!q) ready((q = two[0]), n);
      settle(q, 99);
      Object.assign(PACE, s.pace);
    }
    if (s.c) {
      light(tracks.lights[s.light]);
      app.scene.background = new THREE.Color(s.avg).convertSRGBToLinear(); // what the finest edges of you fade into
    }
    // (in shots without you both are free, and one of them may be on it already)
    const soon = mine(n + 1);
    if (soon > 0 && !two.some((o) => o.for === soon)) ready(two.find((o) => o.for !== n), soon);
    // the name of the game stays only as long as its shot
    if (name && !TITLE[s.k]) name.remove(), (name = null);
  }
  function aim(s, i, q) {
    const c = s.c.slice(i * 8, i * 8 + 8),
      cam = app.cam,
      [w, h, H, a] = box;
    C.fromArray(c);
    if (s.h) {
      // seen from nearer or further off they are just as large in the picture, with their feet where the film has their shadow
      let k = ALONE.test(s.k) ? TALL / q.p.tall : 1;
      if (k !== 1) {
        V.set(q.p.s.x, q.p.s.y, q.p.s.z);
        C.sub(V).divideScalar(k).add(V);
        q.c.root.position.sub(V).divideScalar(k).add(V);
        q.c.root.scale.divideScalar(k);
      }
      // up from the ground and into your own arms, whatever size the two of you are
      if (s.rest) lie(q.c.root, s.floor), carried(q.c.root, q.p.actor.B, q.p.s.yaw, s.rest[i], q.p.tall / TALL, q.c.root.scale.x * 0.3);
    }
    cam.near = 0.05;
    cam.up.set(0, 1, 0);
    cam.position.copy(C);
    cam.quaternion.fromArray(c, 3);
    const half = Math.tan((c[7] * Math.PI) / 360) * Math.min(1, WIDE / a) * (h / H);
    R.setLens((Math.atan(half) * 360) / Math.PI, 0);
    if (s.k === 'eyes') inView(q, -0.2, 1, half);
    // it comes up from below, and only at the top its eyes could leave the picture
    if (s.k === 'sig') inView(q, -9, 0.52, half);
    const o = !q ? duel.root.position : s.h ? q.p.s : q.c.root.position;
    app.focus.position.set(o.x, o.y + 0.3, o.z);
  }

  // ---- what is heard
  async function tune() {
    A = speaker();
    if (!A) return;
    // the music of the house waits outside
    const M = A.music;
    // where the song was already started without the film, it begins again with it
    M.opening?.src?.stop();
    M.opening = null;
    // whoever sees it for the first time comes into the tutorial battle from here
    if (!replay && !played(save().data)) M.prepareBattle();
    M.mix = (place, battle) => Object.getPrototypeOf(M).mix.call(M, place, null, 0);
    const { file, loud } = SONG;
    const r = await fetch(new URL(`../../../audio/${file}.mp3`, import.meta.url));
    if (!r.ok) throw Error(file + ': ' + r.status);
    const buffer = await A.A.decodeAudioData(await r.arrayBuffer());
    if (gone) return;
    const gain = A.A.createGain();
    gain.gain.value = 0;
    gain.connect(A.out);
    song = { file, loud, buffer, gain, src: null, fade: null, from: 0, level: -1, starts: 0 };
  }
  function play(t) {
    if (!song || A.A.state !== 'running') return;
    const now = A.A.currentTime;
    // the film leads. The song starts with it, and again at the right place should the two ever come apart. A film takes a moment to get
    // going, so in the first second it is put right to the picture. One slides into the other, or it would click
    if (!song.src || Math.abs(now - song.from - t) > (t < 0.9 ? 0.02 : 0.09)) {
      if (song.src) song.fade.gain.setTargetAtTime(0, now, 0.012), song.src.stop(now + 0.08);
      song.fade = A.A.createGain();
      song.fade.gain.setValueAtTime(song.starts++ ? 0 : 1, now);
      song.fade.gain.setTargetAtTime(1, now, 0.012);
      song.fade.connect(song.gain);
      song.src = A.A.createBufferSource();
      song.src.buffer = song.buffer;
      song.src.connect(song.fade);
      song.src.start(0, Math.min(t + (A.A.outputLatency || 0), song.buffer.duration - 0.1)); // so that it is heard on time
      song.from = now - t;
    }
    const level = (set().music ?? 1) * song.loud;
    if (level !== song.level) song.gain.gain.setTargetAtTime((song.level = level), now, 0.004);
  }
  function noise(s, t) {
    const l = SOUNDS[s.k] || (s.k[0] === 'L' ? [[0, 'crack', 0.45, 0.9 + 0.04 * (s.at % 13)]] : s.k.endsWith('run') ? [[0, 'swipe', 0.4, 1]] : []);
    const all = s.hits ? [...l, ...s.hits.flatMap(([d, loud]) => at(d, BANG.map(([z, n, v, r]) => [z, n, v * loud, r]))), ...(s.broke ? [[s.broke, 'smash2', 0.9, 0.9]] : [])] : l;
    all.forEach(([d, what, loud, rate], i) => {
      const key = s.k + i;
      if (t < d || heard.has(key)) return;
      heard.add(key);
      if (t > d + 0.2 || A?.A.state !== 'running') return;
      new Take(A, 0.55).sample(what, loud, rate);
    });
  }

  // ---- the end of it
  function on() {
    if (gone) return;
    gone = true;
    const again = replay || played(save().data);
    // seen to its end it cuts from the bowl right into the battle at that bowl: its last picture stays until the first one of the battle is there
    if (!again && drawn >= tracks?.frames - 1) return into();
    wipe.cover('#fff6e0');
    // somebody who has played for long, and sees it for the first time, needs no tutorial. Whoever is new has not played it: start.js sees to that
    if (again) return app.go('hub', { at: 'home' });
    // however it ended: to its end, with Skip, or because there was no film
    tutorial(app, { next });
  }
  async function into() {
    const c = el('canvas.opening-last'),
      from = app.R.canvas;
    app.R.render(1e-4, app.focus);
    c.width = from.width;
    c.height = from.height;
    c.getContext('2d').drawImage(from, 0, 0);
    Object.assign(c.style, { position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: 5, pointerEvents: 'none' });
    document.body.append(c);
    const off = () => c.remove(),
      late = setTimeout(off, 15000);
    try {
      await tutorial(app, { next, ring: 1.4 });
      // the first picture of a place is the slow one
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    } finally {
      clearTimeout(late);
      off();
    }
  }
  /** the first key, tap or button shows what a second one does */
  function ask(e) {
    if (e?.target === skip || gone) return;
    if (e?.type === 'keydown') {
      if (e.repeat || /^(Shift|Control|Alt|Meta|Tab|F\d+)/.test(e.key)) return;
      e.preventDefault();
      e = { type: 'keydown', sure: /^(Escape|Enter)$/.test(e.key) };
    }
    // leaving takes a press that means it: Skip was there to be seen, and it is a key or button one says yes or away with. A controller in a bag, a
    // trigger that trembles or a hand resting on the keys must not end the film
    if (asked > 0 && asked < 2.6 && e?.sure) return on();
    if (asked > 0 && e?.type !== 'pointerdown') return;
    asked = 3;
    skip.hidden = false;
  }
  function learned() {
    const S = save();
    ((S.data.settings ||= {}).learned ||= {}).opening = 1;
    S.touch?.();
  }
  /** it goes on. A browser may refuse or break this off for a moment, for example when it saves power: then it is asked again, and nobody is sent away */
  function roll() {
    if (gone || held || !vid || vid.ended || calls > performance.now()) return;
    calls = performance.now() + 500;
    vid.play().catch((e) => gone || console.warn('the film waits:', e.message));
  }
  /** a new picture of the film */
  const came = (_, m) => {
    if (gone || blind || !vid) return;
    frame = Math.round(m.mediaTime * tracks.fps);
    vid.requestVideoFrameCallback(came);
  };
  const self = {
    /** tests: { film, frame } of now */
    get now() {
      return { shot: tracks?.shots[shot]?.k, frame, tracks, vid, box, song, two, duel };
    },
    async enter(o = {}) {
      next = o.next || 'home';
      replay = !!o.replay;
      poses();
      // it may appear right under a hand that is clicking: only a click on what one could see counts
      skip = btn('Skip', () => asked < 2.6 && on(), '.skip', { hidden: true });
      bar = el('i');
      fx = el('canvas');
      root = el('div.opening', {}, el('div.film', {}, fx), el('div.wait', { hidden: true }, bar), skip);
      pen = fx.getContext('2d');
      app.ui.replaceChildren(root);
      addEventListener('keydown', ask, true);
      root.addEventListener('pointerdown', ask);
      const f = (value) => ({ value });
      tex = new THREE.Texture();
      tex.minFilter = tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: fsv, fragmentShader: cut, depthTest: false, depthWrite: false, uniforms: { tA: f(null), tV: f(tex), tD: f(null), tO: f(null), uDuel: f(0), uBox: f(new THREE.Vector4(0, 0, 1, 1)), uCut: f(new THREE.Vector2(1, 1)), uBars: f(new THREE.Vector3(0.043, 0.039, 0.133)) } }); // prettier-ignore
      mixed = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); // prettier-ignore
      // the house is put away until this is over
      was = { expo: R.u.uExpo.value, room: ROOM.map((k) => L[k].value.toArray()), pace: { ...PACE }, near: app.cam.near };
      app.place.group.visible = false;
      R.dome.mesh.visible = false;
      make();
      const quiet = tune().catch((e) => console.warn('no song:', e.message));
      const asset = (p) => new URL('../../../' + p, import.meta.url);
      const readBlob = async (path, type) => {
        const r = await fetch(asset(path));
        if (!r.ok) throw Error(path + ': ' + r.status);
        const all = +r.headers.get('content-length') || 3e7,
          parts = [];
        let n = 0;
        if (!r.body?.getReader) parts.push(await r.arrayBuffer());
        else
          for (const q = r.body.getReader(); ; ) {
            const { done, value } = await q.read();
            if (done) break;
            parts.push(value);
            film.done = Math.min(0.99, (n += value.length) / all);
          }
        return new Blob(parts, { type });
      };
      const sources = window.desktop?.isDesktop
        ? [['video/opening.webm', 'video/webm'], ['video/opening.mp4', 'video/mp4']]
        : [['video/opening.mp4', 'video/mp4'], ['video/opening.webm', 'video/webm']];
      let nextSrc = 0;
      try {
        if (window.desktop?.isDesktop) {
          const t = await fetch(asset('data/opening.json')).then((r) => (r.ok ? r.json() : Promise.reject(Error('opening: ' + r.status))));
          let blob = null;
          while (nextSrc < sources.length && !blob) {
            const [p, m] = sources[nextSrc++];
            blob = await readBlob(p, m).catch(() => null);
          }
          if (!blob) throw Error('opening video missing');
          if (gone) return;
          tracks = t;
          film.done = 1;
          url = URL.createObjectURL(blob);
        } else {
          const got = await fetchFilm();
          if (gone) return;
          tracks = got.tracks;
          url = URL.createObjectURL(got.blob);
          nextSrc = 1;
        }
      } catch (e) {
        // fallback for web builds that only ship webm
        if (!window.desktop?.isDesktop) {
          try {
            const [t, blob] = await Promise.all([
              fetch(asset('data/opening.json')).then((r) => (r.ok ? r.json() : Promise.reject(Error('opening: ' + r.status)))),
              readBlob('video/opening.webm', 'video/webm'),
            ]);
            if (gone) return;
            tracks = t;
            film.done = 1;
            url = URL.createObjectURL(blob);
            nextSrc = sources.length;
          } catch {}
        }
        if (!url) {
          // without the film there is no opening. It will be asked for again another time
          console.warn(e.message);
          return on();
        }
      }
      await Promise.race([quiet, new Promise((r) => setTimeout(r, 4000))]);
      if (gone) return;
      const v = document.createElement('video');
      Object.assign(v, { muted: true, playsInline: true, preload: 'auto' });
      const waitLoad = (u) => {
        if (url && url !== u) URL.revokeObjectURL(url);
        url = u;
        v.src = u;
        return new Promise((r) => {
          const done = (ok) => (clearTimeout(timer), (v.onloadeddata = v.onerror = null), r(ok)),
            timer = setTimeout(() => done(false), 8000);
          v.onloadeddata = () => done(true);
          v.onerror = () => done(false);
        });
      };
      let loaded = await waitLoad(url);
      while (!loaded && !gone && nextSrc < sources.length) {
        const [p, m] = sources[nextSrc++];
        const blob = await readBlob(p, m).catch(() => null);
        if (!blob || gone) continue;
        loaded = await waitLoad(URL.createObjectURL(blob));
      }
      if (gone) return;
      if (!loaded || !v.videoWidth) {
        console.warn('the film does not play:', v.error?.message);
        return on();
      }
      v.onerror = () => (console.warn('the film does not play:', v.error?.message), on());
      v.onended = on;
      // three.js asks a video for its width as if it were a picture, and gets 0
      Object.assign(v, { width: v.videoWidth, height: v.videoHeight });
      tex.image = v;
      vid = v;
      fit();
      // both tops and the cord are painted once while nobody sees it, so that no battle waits for their paint
      const first = tracks.shots.filter((s, i, l) => s.duel && !l[i - 1]?.duel);
      for (const s of first) {
        duel.begin(s);
        // right before the camera, or it would not be painted at all
        app.cam.getWorldDirection(V);
        duel.root.position.copy(app.cam.position).addScaledVector(V, 4);
        duel.root.position.y -= 0.8;
        duel.root.visible = true;
        app.R.render(1e-4, app.focus);
        duel.root.visible = false;
      }
      ready(two[0], 0);
      settle(two[0], 99);
      const draw = R.render;
      R.render = function (dt, ball) {
        draw.call(R, dt, ball);
        if (shot >= 0) together();
      };
      held = !!o.hold;
      learned();
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(came);
      roll();
    },
    update(dt) {
      if (gone) return;
      if ((asked -= dt) <= 0) skip.hidden = true;
      // A, B and the two in the middle. What was held when the film began does not count
      const push = app.pads().flatMap((p) => [0, 1, 8, 9].map((i) => padPressed(p, i)));
      if (down && push.some((b, i) => b && !down[i])) ask({ type: 'pad', sure: true });
      down = push;
      if (gone) return;
      if (!vid) {
        // it says so only when it takes a while
        waits += dt;
        root.children[1].hidden = waits < 0.5;
        bar.style.transform = `scaleX(${film.done})`;
        return;
      }
      root.children[1].hidden = true;
      if (blind || !vid.requestVideoFrameCallback) frame = Math.floor(vid.currentTime * tracks.fps + 0.01);
      // a film that has stopped, for whatever reason, must not keep anybody here
      if (frame === drawn && !vid.paused && !document.hidden) still += dt;
      else still = 0;
      if (still > 3) {
        if (++tries > 6) return console.warn('the film stands still at', vid.currentTime), on();
        still = 0;
        // it runs, but does not tell of its pictures: then its clock says which one it is. Otherwise a small step gets it going
        if (Math.abs(vid.currentTime * tracks.fps - frame) > 30) blind = true;
        else vid.currentTime += 0.02;
      }
      if (vid.paused && !document.hidden) roll();
      fit();
      if (frame < 0 || frame === drawn) return;
      self.show(frame);
    },
    show(f) {
      f = Math.min(f, tracks.frames - 1);
      const n = tracks.shots.findLastIndex((s) => s.at <= f),
        gap = drawn < 0 ? 1 : Math.max(1, Math.min(6, f - drawn));
      if (n !== shot) begin(n);
      drawn = f;
      tex.needsUpdate = true;
      const s = tracks.shots[n],
        i = Math.min(f - s.at, s.n - 1),
        t = i / tracks.fps,
        q = s.c && !s.duel && two.find((o) => o.for === n);
      if (q) {
        // a picture the browser left out is still lived through: the body must not know how fast somebody's computer is
        for (let j = Math.max(0, i - gap + 1); j <= i; j++) put(q, s, j, 1 / tracks.fps);
        q.p.root.visible = !!s.h;
        q.c.root.visible = !!s.m;
        aim(s, i, q);
      }
      cord.visible = s.k === 'l7';
      if (cord.visible) {
        const p = q.p;
        cord.position.setFromMatrixPosition(p.actor.B.handR.matrixWorld);
        cord.position.y -= 0.05 * (p.tall / TALL);
        cord.scale.setScalar(p.tall / TALL);
        cord.rotation.set(0.1 * Math.sin(t * 2.3) * Math.exp(-t * 0.7), p.s.yaw, 0.14 * Math.sin(t * 2.9) * Math.exp(-t * 0.6));
      }
      if (s.duel) duel.put(i), aim(s, i);
      for (const o of two) if (o.for > n && o.left > 0) settle(o, 3);
      // colour goes out of the world with a defeat, and comes back
      const grey = /^l[1-6]$/.test(s.k) ? 0.3 : /^l[789]$/.test(s.k) ? 0.6 : s.k === 'night' ? 0.4 : s.k === 'wake' ? 0.4 * Math.max(0, Math.min(1, 3 - t / BEAT)) : 0;
      app.R.canvas.style.filter = grey > 0 ? `saturate(${1 - 0.6 * grey}) brightness(${1 - 0.26 * grey})` : '';
      const soft = set().flashes === 'soft';
      pen.save();
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, fx.width, fx.height);
      pen.restore();
      paint(pen, s.k, t, { calm: calm(), soft, hits: s.hits });
      if (TITLE[s.k] <= t && !name) {
        name = el('div.name.' + s.k, {}, from(logo()));
        root.firstChild.append(name);
      }
      play(f / tracks.fps);
      noise(s, t);
      if (f >= tracks.frames - 1) on();
    },
    leave() {
      gone = true;
      removeEventListener('keydown', ask, true);
      if (vid) (vid.onended = vid.onerror = null), vid.pause(), vid.removeAttribute('src'), vid.load();
      if (url) URL.revokeObjectURL(url);
      delete R.render;
      app.R.canvas.style.filter = '';
      if (song?.src) {
        const now = A.A.currentTime;
        // seen to the end, its last chord rings on in the house. Left early, it goes at once
        const rest = shot >= tracks.shots.length - 1;
        song.gain.gain.setTargetAtTime(0, now + (rest ? 0.8 : 0), rest ? 0.6 : 0.12);
        song.src.stop(now + (rest ? 3 : 0.7));
      }
      if (A) delete A.music.mix;
      two.forEach(({ p, c }) => (p.root.removeFromParent(), p.dispose(), c.dispose ? c.dispose() : c.root.removeFromParent()));
      two = [];
      duel?.dispose();
      cord?.removeFromParent();
      cord?.geometry.dispose();
      tex?.dispose();
      mat?.dispose();
      mixed?.dispose();
      app.scene.background = null;
      if (!was) return;
      // the house as it was
      Object.assign(PACE, was.pace);
      R.dome.mesh.visible = true;
      app.place.group.visible = true;
      R.setSky(app.place.sky);
      R.u.uExpo.value = was.expo;
      ROOM.forEach((k, i) => L[k].value.fromArray(was.room[i]));
      app.cam.near = was.near;
    },
  };
  return self;
};
