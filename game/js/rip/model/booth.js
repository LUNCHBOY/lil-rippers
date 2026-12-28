// The photo booth: a crisp cut-out picture of one thing, drawn between two frames of the game in the light the game has now.
import { THREE, G } from '../../render.js';
const HIGH = 300, // metres up, where nothing throws a shadow on it
  FOV = 14,
  AT = new THREE.Vector3(),
  COL = new THREE.Color();
const RESOLVE_V = 'void main(){ gl_Position=vec4(position.xy,0.,1.); }';
const RESOLVE_F = /* glsl */ `
precision highp float;
out vec4 o;
uniform sampler2D tCol, tMask;
uniform int uSize, uPx;
uniform float uDark;
float enc1(float v) { return v <= .0031308 ? v * 12.92 : 1.055 * pow(max(v, 1e-5), 1. / 2.4) - .055; }
vec3 enc3(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec4 sub(ivec2 p) {
  vec3 col = enc3(texelFetch(tCol, p, 0).rgb);
  float w = enc1(texelFetch(tMask, p, 0).r);
  if (w <= .001) return vec4(0.);
  vec3 rgb;
  if (uDark > .5) {
    float l = dot(col, vec3(.3, .55, .15)) * 255. / w;
    float k = clamp((l - 118.) / 16., 0., 1.);
    rgb = vec3(42. + 20. * k, 33. + 16. * k, 86. + 26. * k) / 255.;
  } else {
    rgb = min(vec3(1.), col / w);
  }
  return vec4(rgb, w);
}
void main() {
  int sx = int(gl_FragCoord.x);
  int sy = uPx - 1 - int(gl_FragCoord.y);
  if (uSize == uPx * 2) {
    int x0 = sx * 2, y0 = sy * 2;
    vec4 s0 = sub(ivec2(x0, y0));
    vec4 s1 = sub(ivec2(x0 + 1, y0));
    vec4 s2 = sub(ivec2(x0, y0 + 1));
    vec4 s3 = sub(ivec2(x0 + 1, y0 + 1));
    float a = (s0.a + s1.a + s2.a + s3.a) * .25;
    vec3 pm = (s0.rgb * s0.a + s1.rgb * s1.a + s2.rgb * s2.a + s3.rgb * s3.a) * .25;
    o = a > 1e-4 ? vec4(clamp(pm / a, 0., 1.), a) : vec4(0.);
  } else if (uSize == uPx) {
    o = sub(ivec2(sx, sy));
  } else {
    vec2 f = (vec2(sx, sy) + .5) * (float(uSize) / float(uPx)) - .5;
    ivec2 i0 = clamp(ivec2(floor(f)), ivec2(0), ivec2(uSize - 1));
    ivec2 i1 = min(i0 + 1, ivec2(uSize - 1));
    vec2 w = clamp(f - vec2(i0), 0., 1.);
    vec4 s0 = sub(i0), s1 = sub(ivec2(i1.x, i0.y)), s2 = sub(ivec2(i0.x, i1.y)), s3 = sub(i1);
    float w0 = (1. - w.x) * (1. - w.y), w1 = w.x * (1. - w.y), w2 = (1. - w.x) * w.y, w3 = w.x * w.y;
    float a = s0.a * w0 + s1.a * w1 + s2.a * w2 + s3.a * w3;
    vec3 pm = s0.rgb * (s0.a * w0) + s1.rgb * (s1.a * w1) + s2.rgb * (s2.a * w2) + s3.rgb * (s3.a * w3);
    o = a > 1e-4 ? vec4(clamp(pm / a, 0., 1.), a) : vec4(0.);
  }
}`;
let booth = null;
const srcPool = new Map(),
  outPool = new Map();
function pairFor(size) {
  let p = srcPool.get(size);
  if (!p) {
    const opt = {
      samples: 4,
      colorSpace: THREE.SRGBColorSpace,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    };
    p = [new THREE.WebGLRenderTarget(size, size, opt), new THREE.WebGLRenderTarget(size, size, opt)];
    srcPool.set(size, p);
  }
  return p;
}
function outFor(px) {
  let e = outPool.get(px);
  if (!e) {
    const rt = new THREE.WebGLRenderTarget(px, px, {
      samples: 0,
      depthBuffer: false,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });
    e = { rt, buf: new Uint8Array(px * px * 4), im: null };
    outPool.set(px, e);
  }
  return e;
}
/** o: { px, turn, pitch: where you stand, middle, radius: what has to fit, dark: only its shape, in two dark tones } */
export function shoot(R, root, o) {
  const r = R.r,
    { px, turn = 0.4, pitch = 0.5, middle, radius, dark } = o;
  if (!booth) {
    const u = {
        tCol: { value: null },
        tMask: { value: null },
        uSize: { value: 0 },
        uPx: { value: 0 },
        uDark: { value: 0 },
      },
      fsScene = new THREE.Scene(),
      quad = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3,
          vertexShader: RESOLVE_V,
          fragmentShader: RESOLVE_F,
          uniforms: u,
          depthTest: false,
          depthWrite: false,
          blending: THREE.NoBlending,
        }),
      );
    quad.frustumCulled = false;
    fsScene.add(quad);
    booth = {
      scene: new THREE.Scene(),
      cam: new THREE.PerspectiveCamera(FOV, 1, 0.1, 20),
      mask: new THREE.MeshBasicMaterial({ color: '#fff' }),
      fsScene,
      fsCam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
      u,
    };
  }
  const { scene, cam, mask, fsScene, fsCam, u } = booth,
    size = Math.min(1024, px * 2), // twice as fine, then halved: small pictures need the cleanest edges
    [rtCol, rtMask] = pairFor(size),
    out = outFor(px),
    home = root.parent,
    keep = [root.position.clone(), root.rotation.y],
    old = [r.getRenderTarget(), r.getClearColor(COL).clone(), r.getClearAlpha(), r.shadowMap.needsUpdate, r.autoClear],
    // the sun comes over your left shoulder
    from = Math.atan2(G.sun.value.x, G.sun.value.z) + 0.62,
    far = (radius * 1.04) / Math.sin((FOV * Math.PI) / 360);
  root.position.set(0, HIGH, 0);
  root.rotation.y = from - turn;
  scene.add(root);
  AT.set(middle[0], HIGH + middle[1], middle[2]);
  cam.position.set(
    AT.x + Math.sin(from) * Math.cos(pitch) * far,
    AT.y + Math.sin(pitch) * far,
    AT.z + Math.cos(from) * Math.cos(pitch) * far,
  );
  cam.lookAt(AT);
  r.autoClear = true;
  r.setClearColor(0, 0);
  r.shadowMap.needsUpdate = false;
  // once in colour and once in plain white: the paint keeps a note in the fourth number, so the second says where the thing is
  scene.overrideMaterial = null;
  r.setRenderTarget(rtCol);
  r.clear();
  r.render(scene, cam);
  scene.overrideMaterial = mask;
  r.setRenderTarget(rtMask);
  r.clear();
  r.render(scene, cam);
  scene.overrideMaterial = null;
  // resolve unpremultiply + optional dark silhouette + Y-flip + 2x2 downscale on GPU, then read back px x px once
  u.tCol.value = rtCol.texture;
  u.tMask.value = rtMask.texture;
  u.uSize.value = size;
  u.uPx.value = px;
  u.uDark.value = dark ? 1 : 0;
  r.setRenderTarget(out.rt);
  r.clear();
  r.render(fsScene, fsCam);
  r.readRenderTargetPixels(out.rt, 0, 0, px, px, out.buf);
  r.setRenderTarget(old[0]);
  r.setClearColor(old[1], old[2]);
  r.shadowMap.needsUpdate = old[3];
  r.autoClear = old[4];
  root.removeFromParent();
  home?.add(root);
  root.position.copy(keep[0]);
  root.rotation.y = keep[1];
  const c = document.createElement('canvas'),
    q = c.getContext('2d');
  c.width = c.height = px;
  out.im ||= q.createImageData(px, px);
  out.im.data.set(out.buf);
  q.putImageData(out.im, 0, 0);
  return c;
}
