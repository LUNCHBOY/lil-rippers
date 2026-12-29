// The show in the Hall of Rippers: what makes it the biggest evening of the year. All of it happens where the lens of a match looks: at the bowl,
// on the floor, along the boards, in the stands.
//
//   const s = show(L, seats)      L: life. seats: who sits where (hall.js)
//   s.heard(e)                    an event of the battle (stage/battle.js): the hall answers it
//   s.versus([{ name, colour, face }, x2])      who plays: on the two big screens. face: a canvas, or nothing. versus(null): nobody
//
// Every piece is one draw, moved by the graphics card. Nothing big flashes: broad lights go slowly, only sparks as small as a phone twinkle.
import { THREE } from '../../../render.js';
import { fill, word } from '../kit/signs.js';
import { NEON } from './festival.js';
import { SCREEN } from './plan.js';
import { calm } from '../../ui/shell.js';
const { sin, cos, PI, min, max } = Math,
  INK = '#1d2152',
  FAR = -99;

/** what all of them know: the time, how loud the hall is (0..1), and when the last cue came */
const HEAD = `uniform float uT, uUp, uJet, uPop; uniform vec3 uC[6];
  float h1(float n) { return fract(sin(n * 91.73) * 4375.55); }
  vec3 neon(float k) { k = mod(k, 6.); vec3 c = uC[0]; for (int i = 1; i < 6; i++) c = mix(c, uC[i], smoothstep(float(i) - .5, float(i) + .5, k)); return mix(c, uC[0], smoothstep(5.5, 6., k)); }
`,
  // the lamps up on the rim, and where each of them points: slowly round over the floor, never into the bowl
  AIM = `vec3 lamp(float i) { float a = (i + .5) / 8. * 6.28318; return vec3(sin(a) * 12.4, 7.3, cos(a) * 12.4); }
  vec3 aim(float i) { float w = mod(i, 2.) * 2. - 1., a = (i + .5) / 8. * 6.28318 + 3.1416 + w * uT * (.24 + .16 * uUp) + .7 * sin(uT * .31 + i * 1.7), r = 5.1 + 2. * sin(uT * .43 + i * 2.3); return vec3(sin(a) * r, .05, cos(a) * r); }
`,
  END = `
    #include <colorspace_fragment>
  }`;

const geo = (o) => {
    const g = new THREE.BufferGeometry();
    for (const [k, [a, n]] of Object.entries(o)) k === 'index' ? g.setIndex(a) : g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    return g;
  },
  many = (base, n, o) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    for (const [k, [a, m]] of Object.entries(o)) g.setAttribute(k, new THREE.InstancedBufferAttribute(Float32Array.from(a), m));
    g.instanceCount = n;
    return g;
  };

/** the floor: rings of light run outwards from the bowl, and thirteen fields of colour turn round it */
function floor(U) {
  return [
    new THREE.RingGeometry(1.2, 9.55, 96, 1).rotateX(-PI / 2).translate(0, 0.045, 0),
    {
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `${HEAD} varying vec2 vP;
        void main() {
          float r = length(vP), a = atan(vP.x, vP.y), w = max(fwidth(r), .004);
          // the white of the floodlights in the middle
          vec3 c = vec3(1., .93, .8) * .1 * (1. - smoothstep(2.6, 5.4, r));
          // fields of colour, every one with a clean edge
          float f = a / 6.28318 * 12. + uT * .22, e = abs(fract(f) - .5), d = max(fwidth(f), .002);
          if (d > .2) d = .002;
          float on = smoothstep(.36 + d, .36 - d, e) * step(4.75, r) * step(r, 6.9);
          c += neon(floor(f) * 1. + uT * .1) * on * (.2 + .3 * uUp);
          // rings that run outwards
          float q = r * .42 - uT * (.42 + .2 * uUp), k = fract(q), l = max(fwidth(q), .002);
          if (l > .2) l = .002;
          float ring = smoothstep(.0, l * 1.5, k) * smoothstep(.17 + l * 1.5, .17, k);
          c += neon(floor(q) * 2. + 1.) * ring * (.42 + .4 * uUp) * smoothstep(9.5, 6., r) * smoothstep(1.3, 2., r);
          // the last hit runs through the floor
          float s = r - (uT - uPop) * 9.;
          c += vec3(1., .9, .7) * .6 * smoothstep(.9, 0., abs(s + .5)) * step(uT - uPop, 1.2);
          gl_FragColor = vec4(c, 1.);${END}`,
    },
    'light on the floor',
  ];
}

/** eight floodlights on the bowl (white, they stand still) and eight in colours that wander over the floor */
function shafts(U, small) {
  // the white ones end over everybody's heads: what they light is lit already, and a match must stay clear to see
  const n = small ? 10 : 16,
    tube = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, 0.5, 0);
  return [
    many(tube, n, { id: [Array.from({ length: n }, (_, i) => (small ? (i < 6 ? i + 8 : i - 6) : i)), 1] }),
    {
      uniforms: U,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `${HEAD}${AIM} attribute float id; varying float vB, vE, vA; varying vec3 vC;
        void main() {
          bool white = id < 8.; float i = mod(id, 8.);
          vec3 a = lamp(i), b = white ? vec3(a.x * .16, 2.9, a.z * .16) : aim(i);
          if (white) { a.xz *= .87; a.y = 9.1; }
          vec3 d = normalize(b - a), s = normalize(cross(d, vec3(0., 1., 0.))), t = cross(s, d);
          float h = position.y, r = mix(white ? .3 : .12, white ? 1.75 : 1.05, h);
          vec3 n = s * position.x + t * position.z, p = mix(a, b, h) + n * r;
          vC = white ? vec3(1., .95, .84) : mix(uC[int(mod(i * 5. + 1., 6.))], vec3(1.), .12);
          vA = white ? .3 + .1 * uUp : .32 + .2 * uUp;
          vB = white ? 1. - h : 1. - .5 * h; vec3 v = cameraPosition - p; vE = abs(dot(n, normalize(v))); vA *= smoothstep(4., 7.5, length(v)); // never between the lens and the faces
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `varying float vB, vE, vA; varying vec3 vC;
        void main() { gl_FragColor = vec4(vC, vA * pow(clamp(vE, 0., 1.), 1.8) * vB);${END}`,
    },
    'floodlights',
  ];
}

/** where the coloured ones meet the floor */
function pools(U) {
  return [
    many(new THREE.CircleGeometry(1, 32).rotateX(-PI / 2), 8, { id: [[0, 1, 2, 3, 4, 5, 6, 7], 1] }),
    {
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `${HEAD}${AIM} attribute float id; varying vec2 vP; varying vec3 vC;
        void main() {
          vec3 a = lamp(id), b = aim(id); vec2 d = normalize(b.xz - a.xz); vP = position.xz;
          vec3 p = b; p.y = .06; p.xz += d * position.z * 1.5 + vec2(-d.y, d.x) * position.x * 1.05;
          vC = uC[int(mod(id * 5. + 1., 6.))]; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `varying vec2 vP; varying vec3 vC; void main() { float r = length(vP), w = max(fwidth(r), .003); gl_FragColor = vec4(mix(vC, vec3(1.), .2), .5 * smoothstep(1., 1. - w * 2., r) + .3 * smoothstep(.72, .72 - w * 2., r));${END}`,
    },
    'spots on the floor',
  ];
}

/** the boards round the floor and the ribbon under the roof: one long screen, with writing that runs */
const LINE = ['WORLD CHAMPIONSHIP', 'READY? RIP!', 'HALL OF RIPPERS', 'SAILPORT'];
function boards(U, bays) {
  const P = [],
    A = [],
    I = [];
  for (const [z, y0, y1, own] of [[9.71, 0.37, 1.2, 0], [12.84, 6.98, 7.84, 1]])
    for (const i of bays(own)) {
      const w = z * Math.tan(PI / 32) + 0.01,
        a = (i / 32) * PI * 2,
        e = P.length / 3;
      for (const s of [-1, 1]) for (const y of [y0, y1]) P.push(s * w * cos(a) + z * sin(a), y, -s * w * sin(a) + z * cos(a)), A.push(-(i + s * 0.5) / 8, (y - y0) / (y1 - y0), own); // prettier-ignore
      I.push(e, e + 1, e + 2, e + 2, e + 1, e + 3);
    }
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 112;
  const x = c.getContext('2d');
  fill(x, 2048, 112, '#000000');
  LINE.forEach((t, i) => word(x, t, [330, 880, 1330, 1800][i], 58, 78, '#ffffff', { max: [590, 300, 410, 290][i], space: 0.03 }));
  for (const k of [680, 1078, 1590, 2000]) x.fillStyle = '#ffffff', x.beginPath(), x.moveTo(k - 12, 30), x.lineTo(k + 8, 56), x.lineTo(k - 12, 82), x.fill(); // prettier-ignore
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return [
    geo({ position: [P, 3], at: [A, 3], index: [I] }),
    {
      uniforms: { ...U, uM: { value: map } },
      side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 at; varying vec3 vA; void main() { vA = at; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `${HEAD} uniform sampler2D uM; varying vec3 vA;
        void main() {
          float u = vA.x, v = vA.y, t = uT, m = mod(t * .11 + vA.z * .5, 3.), go = t * (.035 + .02 * uUp);
          // one picture pushes the next one out, all the way round
          float x = fract(-u * .25), p = floor(m + step(x, smoothstep(.9, 1., fract(m)))); p = mod(p, 3.);
          float g = u * 8. - t * .8 - abs(v - .5) * 1.1, i = floor(g * .5);
          vec3 a = neon(floor(u * 2. - t * .1) + 0.), c;
          if (p < .5) { float w = texture2D(uM, vec2(u + go, v)).r; c = mix(neon(u * 1.5 - t * .15) * .8, vec3(1., .98, .9), w); }
          else if (p < 1.5) { c = step(.5, fract(g * .5)) * neon(i) + step(fract(g * .5), .5) * neon(i + 3.) * .3; }
          else { float w = texture2D(uM, vec2(u - go, v)).r; c = mix(vec3(.05, .05, .2), neon(u * 3. + t * .3), w); c += neon(u * 2. - t * .2) * step(abs(abs(v - .5) - .46), .04); }
          // who is loud makes it brighter
          gl_FragColor = vec4(c * (1. + .35 * uUp), 1.);${END}`,
    },
    'boards',
    () => map.dispose(),
  ];
}

/** everybody in the stands. They sway, wave their sticks of light, and jump up when something happens */
function crowd(U, seats, R) {
  const P = [],
    N = [],
    K = [],
    add = (g, k, x, y, z) => {
      const q = g.index ? g.toNonIndexed() : g;
      q.translate(x, y, z);
      P.push(...q.attributes.position.array);
      N.push(...q.attributes.normal.array);
      for (let i = 0; i < q.attributes.position.count; i++) K.push(k);
      q.dispose();
    };
  // 0 body, 1 head and neck, 3 and 4 the arms (from the shoulder, straight up), 5 the stick, 6 and 7 the hands
  // hair: 10 short, 11 down to the shoulders, 12 a bun, 13 a cap. Everybody has one of them
  add(new THREE.LatheGeometry([[0.14, 0], [0.18, 0.36], [0.145, 0.45], [0.055, 0.49]].map((p) => new THREE.Vector2(...p)), 6).scale(1.08, 1, 0.72), 0, 0, 0, 0); // prettier-ignore
  add(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 5, 1, true), 1, 0, 0.5, 0);
  add(new THREE.SphereGeometry(0.15, 8, 6).scale(0.94, 1.08, 0.94), 1, 0, 0.66, 0);
  const top = () => new THREE.SphereGeometry(0.182, 8, 3, 0, PI * 2, 0, PI * 0.62).rotateX(0.62);
  for (const k of [10, 11, 12]) add(top(), k, 0, 0.685, 0.02);
  add(new THREE.CylinderGeometry(0.175, 0.2, 0.32, 6, 1, true, -PI * 0.6, PI * 1.2), 11, 0, 0.56, 0.02);
  add(new THREE.IcosahedronGeometry(0.085, 0), 12, 0, 0.88, 0.09);
  add(new THREE.SphereGeometry(0.17, 8, 2, 0, PI * 2, 0, PI * 0.48), 13, 0, 0.69, 0);
  add(new THREE.BoxGeometry(0.2, 0.022, 0.14), 13, 0, 0.705, -0.2);
  for (const s of [3, 4]) add(new THREE.CylinderGeometry(0.034, 0.05, 0.32, 4, 1, true), s, 0, 0.16, 0);
  for (const s of [6, 7]) add(new THREE.IcosahedronGeometry(0.05, 0), s, 0, 0.35, 0);
  add(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 4), 5, 0, 0.58, 0);
  const n = seats.length,
    ink = (c) => R.ink(c).toArray();
  return [
    many(geo({ position: [P, 3], normal: [N, 3], kind: [K, 1] }), n, {
      at: [seats.flatMap((s) => [...s.at, s.yaw]), 4],
      cA: [seats.flatMap((s) => ink(s.body)), 3],
      cB: [seats.flatMap((s) => ink(s.skin)), 3],
      cD: [seats.flatMap((s) => ink(s.hair)), 3],
      own: [seats.flatMap((s) => [s.r, s.size, s.stick]), 3],
    }),
    {
      uniforms: U,
      vertexShader: `${HEAD} attribute float kind; attribute vec4 at; attribute vec3 cA, cB, cD, own; varying vec3 vC, vL; varying float vG, vS;
        void main() {
          vS = own.x; float a = atan(at.x, at.z), id = own.x, beat = uT * (4.6 + id) + id * 40.;
          // a wave goes round the hall now and then, and everybody is up while it is loud
          float wave = smoothstep(.86, 1., cos(a - uT * 1.1)) * smoothstep(.1, .5, sin(uT * .21));
          float up = clamp(max(wave, uUp * (.55 + .6 * h1(id * 7.))), 0., 1.), hop = abs(sin(beat)) * (.05 + .2 * up) * step(.25, up + id * .3) + .1 * up;
          vec3 p = position, n = normal; float lift = smoothstep(.0, 1., up + own.z * .75 + .15);
          vL = kind == 1. ? position : vec3(9.);
          // one haircut each
          if (kind > 9.5 && kind - 10. != floor(fract(id * 13.7) * 4.)) p *= 0.;
          if (kind > 2.5 && kind < 9.5) {
            float s = kind == 4. || kind == 7. ? -1. : 1., w = mix(2.75, .32 + .28 * sin(beat * .7 + id * 9.), s > 0. ? lift : up) * s, c = cos(w), q = sin(w);
            if (kind == 5. && own.z < .5) p *= 0.;
            mat2 m = mat2(c, q, -q, c); p.xy = m * p.xy; n.xy = m * n.xy; p += vec3(-.18 * s, .4, -.02);
          }
          p.x += .05 * sin(beat * .5) * p.y; p *= own.y; p.y += hop;
          float c = cos(at.w), s = sin(at.w); mat2 y = mat2(c, -s, s, c); p.xz = y * p.xz; n.xz = y * n.xz; p += at.xyz;
          vec3 to = normalize(vec3(-at.x, 7., -at.z)); float lit = step(.12, dot(n, to));
          vec3 col = kind == 0. || kind == 3. || kind == 4. ? cA : kind > 9.5 ? cD : cB;
          // light that wanders over the stands
          float f = smoothstep(.55, .95, cos(a * 3. - uT * .5) * cos(a * 2. + uT * .31 + at.y * .3));
          vec3 g = neon(floor(a * 1.9 + 9.) + 2.);
          col *= mix(vec3(.5, .44, .78), vec3(1.06, 1., .96), lit); col = mix(col, col * .5 + g * .55, f * .7);
          vG = kind == 5. ? 1. : 0.; vC = mix(col, neon(floor(id * 37.)) * 1.15 + .12, vG);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `varying vec3 vC, vL; varying float vG, vS; void main() {
          vec3 c = vC;
          // two eyes, and a laugh or a closed smile
          if (vL.z < -.06) {
            vec2 e = (vec2(abs(vL.x), vL.y) - vec2(.052, .665)) / vec2(.017, .028), m = (vL.xy - vec2(0., .612)) / vec2(.05, .034);
            if (dot(e, e) < 1.) c = vec3(.012, .008, .03);
            bool laugh = fract(vS * 7.3) < .5; float r = dot(m, m);
            if (m.y < .15 && r < 1. && (laugh || r > .45)) c = laugh ? vec3(.3, .02, .05) : c * vec3(.45, .28, .3);
          }
          gl_FragColor = vec4(c, 1.);${END}`,
    },
    'crowd',
  ];
}

/** small lights of telephones in the stands. Points, each for itself, a few at a time */
function flashes(U, seats) {
  const l = seats.filter((_, i) => i % 3 === 1);
  return [
    geo({ position: [l.flatMap((s) => [s.at[0], s.at[1] + 0.72, s.at[2]]), 3], id: [l.map((s) => s.r), 1] }),
    {
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `${HEAD} uniform float uH; attribute float id; varying float vA;
        void main() {
          float L = 5. + 7. * h1(id), t = mod(uT + id * 53., L), n = floor((uT + id * 53.) / L);
          vA = smoothstep(0., .05, t) * smoothstep(.32, .08, t) * step(h1(n + id * 9.), .45 + .55 * uUp);
          vec4 e = viewMatrix * vec4(position * vec3(.985, 1., .985), 1.); gl_Position = projectionMatrix * e; gl_PointSize = vA > .01 ? clamp(uH * .55 / max(-e.z, 1.), 5., 46.) : 0.;
        }`,
      fragmentShader: `varying float vA; void main() { vec2 p = abs(gl_PointCoord - .5) * 2.; float k = smoothstep(.34, .2, length(p)) + smoothstep(1., .0, p.x) * smoothstep(.1, .02, p.y) + smoothstep(1., .0, p.y) * smoothstep(.1, .02, p.x);
          if (k * vA < .02) discard; gl_FragColor = vec4(1., .98, .92, min(k, 1.) * vA);${END}`,
    },
    'telephones',
  ];
}

/** fountains of sparks round the floor. They go up on a cue */
const JETS = [40, 72, 108, 140, 220, 252, 288, 320];
function jets(U) {
  const P = [],
    D = [],
    n = 90;
  JETS.forEach((a, j) => {
    for (let i = 0; i < n; i++) P.push(sin((a * PI) / 180) * 7.6, 0.05, cos((a * PI) / 180) * 7.6), D.push(i / n, (i * 0.618) % 1, (i * 0.381 + j * 0.2) % 1, j); // prettier-ignore
  });
  return [
    geo({ position: [P, 3], way: [D, 4] }),
    {
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `${HEAD} uniform float uH; attribute vec4 way; varying vec4 vC;
        void main() {
          float t = uT - uJet - mod(way.w, 2.) * .12, life = .95, b = floor((t - way.x * life) / life) * life + way.x * life, s = t - b;
          float on = step(0., b) * step(b, 1.35), a = way.y * 6.28318, r = way.z;
          vec3 v = vec3(cos(a) * (.25 + .75 * r), 6.6 + 1.5 * h1(way.y + r), sin(a) * (.25 + .75 * r)), p = position + v * s; p.y -= 5.2 * s * s;
          float k = s / life; vC = vec4(mix(vec3(1., .9, .55), mix(vec3(1., .5, .12), neon(way.w), .4), smoothstep(0., .8, k)), on * (1. - k * k));
          vec4 e = viewMatrix * vec4(p, 1.); vC.a *= smoothstep(2.5, 4.5, -e.z); gl_Position = projectionMatrix * e;
          gl_PointSize = vC.a > .01 ? clamp(uH * .17 * (1.25 - .8 * k) / max(-e.z, 1.), 3., 34.) : 0.;
        }`,
      fragmentShader: `varying vec4 vC; void main() { float k = smoothstep(.5, .2, length(gl_PointCoord - .5)); if (k * vC.a < .01) discard; gl_FragColor = vec4(vC.rgb, k * vC.a);${END}`,
    },
    'sparks',
  ];
}

/** paper: a little of it always in the air round the floor, and a great deal when somebody has won. None of it over the bowl */
function paper(U, small) {
  const a = small ? 50 : 90,
    n = a + (small ? 170 : 380),
    D = Array.from({ length: n }, (_, i) => [(i * 0.618) % 1, (i * 0.381) % 1, (i * 0.271) % 1, i < a ? 0 : 1]).flat();
  return [
    many(new THREE.PlaneGeometry(0.1, 0.065), n, { way: [D, 4] }),
    {
      uniforms: U,
      side: THREE.DoubleSide,
      vertexShader: `${HEAD} attribute vec4 way; varying vec3 vC;
        void main() {
          float t = way.w > .5 ? uT - uPop - way.y * .5 : mod(uT + way.y * 16., 16.), a = way.x * 6.28318, r, y, k = 1.;
          if (way.w > .5) { // out of the floor's edge, up, and slowly down again
            float up = 3.4 + 4.4 * way.z; r = 8.6 - (5.8 - 3. * way.z) * (1. - exp(-1.5 * max(t, 0.)));
            y = up * (1. - exp(-3.2 * max(t, 0.))) - .75 * max(t - .5, 0.); k = step(0., t) * step(.03, y);
          } else { r = 2.4 + 6.6 * sqrt(way.z); y = 8. - .5 * t; }
          a += .1 * sin(t * 1.3 + way.z * 9.);
          float w = t * (2.5 + 3. * way.z) + way.x * 20., c = cos(w), s = sin(w); vec3 q = position;
          q.yz = mat2(c, s, -s, c) * q.yz; q.xz = mat2(cos(a * 3.), sin(a * 3.), -sin(a * 3.), cos(a * 3.)) * q.xz;
          vec3 p = vec3(sin(a) * r, y, cos(a) * r); k *= step(2.2, distance(p, cameraPosition));
          vC = neon(floor(way.x * 47.)) * (.72 + .4 * abs(c)); gl_Position = projectionMatrix * viewMatrix * vec4(p + q * k * (1. + .5 * way.w), 1.);
        }`,
      fragmentShader: `varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.);${END}`,
    },
    'paper',
  ];
}

/** the two big screens over the side doors: who plays, or the name of the evening */
function screens(U) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 520;
  const x = c.getContext('2d'),
    map = new THREE.CanvasTexture(c),
    { x: X, y: Y, w, h } = SCREEN,
    P = [],
    V = [],
    I = [];
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  for (const s of [-1, 1]) {
    const e = P.length / 3;
    for (const a of [-1, 1]) for (const b of [-1, 1]) P.push(s * (X - (b > 0 ? 0.35 : 0)), Y + (b * h) / 2, (a * s * w) / 2), V.push((a + 1) / 2, (b + 1) / 2);
    I.push(e, e + 1, e + 2, e + 2, e + 1, e + 3);
  }
  const draw = (two) => {
    const half = (i, colour) => {
      x.fillStyle = colour;
      x.beginPath();
      if (i) x.moveTo(560, 0), x.lineTo(1024, 0), x.lineTo(1024, 520), x.lineTo(464, 520);
      else x.moveTo(0, 0), x.lineTo(560, 0), x.lineTo(464, 520), x.lineTo(0, 520);
      x.fill();
    };
    if (!two) {
      fill(x, 1024, 520, INK);
      for (let i = 0; i < 24; i += 1) {
        x.fillStyle = i % 2 ? '#2f3a94' : NEON[(i >> 1) % 6];
        x.globalAlpha = i % 2 ? 1 : 0.85;
        x.beginPath();
        x.moveTo(512, 260);
        x.lineTo(512 + cos((i / 24) * PI * 2) * 900, 260 + sin((i / 24) * PI * 2) * 900);
        x.lineTo(512 + cos(((i + 1) / 24) * PI * 2) * 900, 260 + sin(((i + 1) / 24) * PI * 2) * 900);
        x.fill();
      }
      x.globalAlpha = 1;
      fill(x, 0, 0, INK);
      x.fillStyle = INK;
      x.fillRect(0, 130, 1024, 260);
      word(x, 'WORLD CHAMPIONSHIP', 512, 205, 104, '#ffc64a', { max: 940, space: 0.02 });
      word(x, 'READY? RIP!', 512, 320, 110, '#fff6db', { max: 900, space: 0.03 });
    } else {
      two.forEach((p, i) => {
        half(i, p.colour);
        x.save();
        x.beginPath();
        i ? (x.moveTo(566, 0), x.lineTo(1024, 0), x.lineTo(1024, 400), x.lineTo(490, 400)) : (x.moveTo(0, 0), x.lineTo(554, 0), x.lineTo(482, 400), x.lineTo(0, 400));
        x.clip();
        x.globalAlpha = 0.2;
        x.fillStyle = '#ffffff';
        const m = i ? 765 : 255;
        for (let k = 0; k < 12; k += 2) x.beginPath(), x.moveTo(m, 220), x.lineTo(m + cos((k / 12) * PI * 2) * 700, 220 + sin((k / 12) * PI * 2) * 700), x.lineTo(m + cos(((k + 1) / 12) * PI * 2) * 700, 220 + sin(((k + 1) / 12) * PI * 2) * 700), x.fill(); // prettier-ignore
        x.globalAlpha = 1;
        if (p.face) x.drawImage(p.face, m - 215, -15, 430, 430);
        x.restore();
      });
      x.fillStyle = INK;
      x.fillRect(0, 398, 1024, 122);
      two.forEach((p, i) => word(x, p.name.toUpperCase(), i ? 768 : 256, 460, 76, '#fff6db', { max: 450, space: 0.02 }));
      x.fillStyle = '#fff6db';
      x.beginPath(), x.moveTo(572, 0), x.lineTo(556, 0), x.lineTo(468, 400), x.lineTo(484, 400), x.fill();
      word(x, 'VS', 520, 220, 150, '#ffd64a', { max: 200 });
    }
    map.needsUpdate = true;
  };
  draw(null);
  return [
    geo({ position: [P, 3], uv: [V, 2], index: [I] }),
    {
      uniforms: { ...U, uM: { value: map } },
      side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `${HEAD} uniform sampler2D uM; varying vec2 vU;
        void main() { vec3 c = texture2D(uM, vU).rgb; float g = fract(vU.x * .7 + vU.y * .25 - uT * .09); c += vec3(1.) * .16 * step(.93, g);
          gl_FragColor = vec4(c * 1.08, 1.);${END}`,
    },
    'big screens',
    () => map.dispose(),
    draw,
  ];
}

export function show(L, { seats, bays }) {
  const R = L.app.R,
    small = innerWidth < 900,
    v = (value) => ({ value }),
    U = { uT: v(40), uUp: v(0), uJet: v(FAR), uPop: v(FAR), uH: v(900), uC: v(NEON.map((c) => R.ink(c))) },
    Q = new THREE.Vector2(),
    screen = screens(U),
    lively = [flashes(U, seats), jets(U), paper(U, small)],
    all = [boards(U, bays), crowd(U, seats, R), floor(U), pools(U), shafts(U, small), screen, ...lively],
    moving = [];
  // whoever asked for less movement, on the device or in the settings: the same lights, and they stand still
  let still = calm(),
    asked = 0,
    was = 0,
    want = 0,
    next = 52;
  const jet = () => ((U.uJet.value = U.uT.value), (next = U.uT.value + 15)),
    beat = (r) => {
      const n = performance.now(),
        dt = min(0.05, max(0, (n - was) / 1000));
      if (dt < 0.002) return;
      was = n;
      if (n - asked > 500) (asked = n), (still = calm()), moving.forEach((m) => (m.visible = !still));
      if (still) return;
      const T = (U.uT.value += dt);
      want = max(0, want - dt * 0.3);
      U.uUp.value += (min(1, want) - U.uUp.value) * min(1, dt * (want > U.uUp.value ? 7 : 1.6));
      U.uH.value = r.getDrawingBufferSize(Q).y;
      // nobody has done anything for a while: the hall keeps itself warm
      if (T > next) jet(), (want = max(want, 0.6));
    };
  all.forEach(([g, m, name, drop], i) => {
    const mesh = new (/telephones|sparks/.test(name) ? THREE.Points : THREE.Mesh)(g, new THREE.ShaderMaterial(m));
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.renderOrder = m.transparent ? 3 : 0;
    if (!i) mesh.onBeforeRender = beat; // the one that is always drawn keeps the clock, in a battle as well
    if (lively.includes(all[i])) moving.push(mesh), (mesh.visible = !still);
    L.group.add(mesh);
    L.done.push(() => (g.dispose(), mesh.material.dispose(), drop?.()));
  });
  const loud = (k) => (want = max(want, k));
  return {
    heard(e) {
      if (still) return;
      if (e.type === 'rip') loud(0.8);
      else if (e.type === 'fight') loud(1), jet();
      else if (e.type === 'hit') loud(e.force > 0.62 ? 1.1 : e.force > 0.35 ? 0.65 : 0), e.force > 0.62 && U.uT.value - U.uJet.value > 5 && jet();
      else if (e.type === 'lock' || e.type === 'edge' || e.type === 'last') loud(0.9);
      else if (e.type === 'sudden') loud(1.3), jet();
      else if (e.type === 'come') loud(1.6), jet(), (U.uPop.value = U.uT.value - 0.4);
      else if (e.type === 'won') loud(3.4), jet(), (U.uPop.value = U.uT.value);
      else if (e.type === 'finish') loud(2.2), jet(), (U.uPop.value = U.uT.value);
    },
    versus: screen[4],
  };
}
