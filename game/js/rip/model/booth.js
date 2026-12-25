// The photo booth: a crisp cut-out picture of one thing, drawn between two frames of the game in the light the game has now.
import { THREE, G } from '../../render.js';
const HIGH = 300, // metres up, where nothing throws a shadow on it
  FOV = 14,
  AT = new THREE.Vector3(),
  COL = new THREE.Color();
let booth = null;
/** o: { px, turn, pitch: where you stand, middle, radius: what has to fit, dark: only its shape, in two dark tones } */
export function shoot(R, root, o) {
  const r = R.r,
    { px, turn = 0.4, pitch = 0.5, middle, radius, dark } = o;
  booth ||= {
    scene: new THREE.Scene(),
    cam: new THREE.PerspectiveCamera(FOV, 1, 0.1, 20),
    mask: new THREE.MeshBasicMaterial({ color: '#fff' }),
  };
  const { scene, cam, mask } = booth,
    size = Math.min(1024, px * 2), // twice as fine, then halved: small pictures need the cleanest edges
    rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace }),
    home = root.parent,
    keep = [root.position.clone(), root.rotation.y],
    old = [r.getRenderTarget(), r.getClearColor(COL).clone(), r.getClearAlpha(), r.shadowMap.needsUpdate],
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
  r.setClearColor(0, 0);
  r.shadowMap.needsUpdate = false;
  // once in colour and once in plain white: the paint keeps a note in the fourth number, so the second says where the thing is
  const [col, on] = [null, mask].map((m) => {
    scene.overrideMaterial = m;
    r.setRenderTarget(rt);
    r.clear();
    r.render(scene, cam);
    const d = new Uint8Array(size * size * 4);
    r.readRenderTargetPixels(rt, 0, 0, size, size, d);
    return d;
  });
  scene.overrideMaterial = null;
  r.setRenderTarget(old[0]);
  r.setClearColor(old[1], old[2]);
  r.shadowMap.needsUpdate = old[3];
  rt.dispose();
  root.removeFromParent();
  home?.add(root);
  root.position.copy(keep[0]);
  root.rotation.y = keep[1];
  const big = document.createElement('canvas'),
    x = big.getContext('2d'),
    im = x.createImageData(size, size);
  big.width = big.height = size;
  for (let y = 0; y < size; y++)
    for (let i = 0; i < size; i++) {
      const a = ((size - 1 - y) * size + i) * 4,
        b = (y * size + i) * 4,
        w = on[a];
      if (dark) {
        // the light side one step up from the dark side, and nothing else to see
        const l = w ? ((col[a] * 0.3 + col[a + 1] * 0.55 + col[a + 2] * 0.15) * 255) / w : 0,
          k = Math.min(1, Math.max(0, (l - 118) / 16));
        im.data[b] = 42 + 20 * k;
        im.data[b + 1] = 33 + 16 * k;
        im.data[b + 2] = 86 + 26 * k;
      } else for (let c = 0; c < 3; c++) im.data[b + c] = w ? Math.min(255, (col[a + c] * 255) / w) : 0;
      im.data[b + 3] = w;
    }
  x.putImageData(im, 0, 0);
  if (size === px) return big;
  const c = document.createElement('canvas'),
    q = c.getContext('2d');
  c.width = c.height = px;
  q.imageSmoothingQuality = 'high';
  q.drawImage(big, 0, 0, px, px);
  return c;
}
