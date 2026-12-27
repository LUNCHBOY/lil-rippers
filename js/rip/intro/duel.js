// The battles of the opening. The film has the place, the bowl, the other one and everything that flies about, but neither of the two tops and not
// you: those are painted in live, so that it is your own Lil Ripper that fights. They were filmed from a real battle, and every single thing the battle
// told them is written down in the tracks. Here it is told to yours once more, picture by picture.
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { Bowl } from '../arena/bowl.js';
import { RipperMesh, part } from '../model/ripper.js';
import { BigRipper } from '../stage/people.js';

const MINE = '#f2552c',
  /** for so many pictures it still comes out of your own hand, however large you are */
  FREE = 9;

export class Duel {
  constructor(app, who, ripper) {
    const { R } = app;
    this.app = app;
    this.who = who;
    this.ripper = ripper;
    this.root = new THREE.Group();
    this.root.visible = false;
    app.scene.add(this.root);
    // the bowl is in the film already. This one is never drawn: only how far away it is counts, to know what its rim hides
    this.bowl = new Bowl({ arena: 'round' });
    this.bowl.mesh.visible = false;
    this.root.add(this.bowl.root);
    this.front = new THREE.Scene();
    this.wall = new THREE.Mesh(this.bowl.mesh.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }));
    this.wall.matrixAutoUpdate = false;
    this.front.add(this.wall);
    this.depth = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.tops = [new RipperMesh(R, ripper), null];
    this.bowl.inside.add(this.tops[0].root);
    this.foes = new Map();
    const gun = new THREE.Group(),
      own = part(R, 'cord', 'string', { a: MINE, b: '#fff1d6', c: '#1e1b45', pattern: 'plain', sticker: 'none' });
    own.position.y = -0.055;
    gun.add(own);
    this.me = new BigRipper({
      person: who,
      seat: 0,
      colour: MINE,
      launcher: gun,
      cord: paint({ color: '#fff1d6', kind: 'cloth', brush: 0 }),
      eye: app.cam.position,
      light: new THREE.MeshBasicMaterial({ color: R.ink('#fffdf6'), side: THREE.DoubleSide, fog: false }),
    });
    this.root.add(this.me.root);
    this.hand = new THREE.Vector3();
    this.gap = new THREE.Vector3();
  }
  /** the other top, made once for all shots it is in */
  foe(ripper) {
    const key = JSON.stringify(ripper);
    if (!this.foes.has(key)) {
      const m = new RipperMesh(this.app.R, ripper);
      this.foes.set(key, m);
      this.bowl.inside.add(m.root);
    }
    for (const m of this.foes.values()) m.root.visible = false;
    return this.foes.get(key);
  }
  /** a shot begins: everything as it was a quarter of a second before */
  begin(s) {
    const d = s.duel,
      p = this.me;
    this.s = s;
    this.at = -1;
    this.out = 99;
    this.root.position.fromArray(d.at);
    this.root.rotation.y = d.at[3];
    this.tops[1] = this.foe(d.foe);
    for (const m of this.tops) m.whole(), (m.root.visible = true);
    p.done?.();
    p.ready();
    if (d.ripped) p.rip();
    const o = { x: 0, y: 0.3, z: 0.4 };
    for (let k = 0; k < 40; k++) p.update(1 / 30, o, o);
    for (const row of d.pre) this.tell(row);
  }
  /** one picture of what the battle said */
  tell([a, b, you]) {
    const p = this.me;
    for (const [n, ...q] of you) n === 'update' ? p.update(q[0], { x: q[1], y: q[2], z: q[3] }, { x: q[4], y: q[5], z: q[6] }) : p[n](...q);
    [a, b].forEach(([x, y, z, size, hung, calls], i) => {
      const m = this.tops[i];
      m.root.position.set(x, y, z);
      if (!i && (hung || this.out < FREE)) {
        if (hung) {
          this.root.updateMatrixWorld(true);
          p.hand(this.hand).y -= this.bowl.lift;
          this.gap.copy(this.hand).sub(m.root.position);
          this.out = 0;
        } else this.out++;
        m.root.position.addScaledVector(this.gap, 1 - this.out / FREE);
      }
      m.root.scale.setScalar(size || 1);
      for (const [n, ...q] of calls) {
        if (n === 'pose') m.pose({ angle: q[0], spin: q[1], tilt: q[2], tiltX: q[3], tiltZ: q[4], r: { tiltX: q[5], tiltZ: q[6], alive: !!q[7] }, whole: q[8] });
        else if (n === 'clear') m.clear(this.bowl.shape);
        else if (n === 'explode') m.explode({ x: q[0], y: q[1], z: q[2] });
        else if (n === 'react') m.react(q[0], q.length > 1 ? { x: q[1], y: q[2], z: q[3] } : undefined);
        else m[n](...q);
      }
    });
  }
  /** as far as picture i. None is left out: a hit in it would never have happened */
  put(i) {
    while (this.at < i) this.tell(this.s.d[++this.at]);
  }
  /** how far away the bowl is, for the film to know what is behind it */
  before(r, cam, w, h) {
    if (this.depth.width !== w || this.depth.height !== h) this.depth.setSize(w, h);
    this.wall.matrixWorld.copy(this.bowl.mesh.matrixWorld);
    this.wall.matrixWorldAutoUpdate = false;
    r.setRenderTarget(this.depth);
    r.clear(true, true, false);
    r.render(this.front, cam);
    return this.depth.depthTexture;
  }
  dispose() {
    this.root.removeFromParent();
    this.me.dispose();
    this.bowl.dispose();
    this.depth.depthTexture.dispose();
    this.depth.dispose();
    for (const m of [this.tops[0], ...this.foes.values()]) m.dispose();
  }
}
