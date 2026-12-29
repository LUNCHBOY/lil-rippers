// The Lil Ripper that turns on the stroke between two places. A strip of pictures side by side, made beforehand: moving a strip is something the
// browser does by itself, so it goes on turning while the next place is being built and nothing else can move.
//
//   const t = Turning.of(app, ripper)     always the same one for the same Lil Ripper
//   t.more()                              makes one more picture of it, a few milliseconds. false: all there
//   t.card()                              an element to put on the stroke, with the name. Not finished: it stands still
import { el } from '../../ui/el.js';
import { RipperMesh, thumb } from '../ui/deps.js';
import { shoot } from '../model/booth.js';
const N = 16, // pictures for once round
  PX = 224;
let last = null;
const keyOf = (r) => [r.core, r.crown, r.weight, r.tip, ...Object.values(r.paint || {})].join();
export class Turning {
  static of(app, ripper) {
    const key = keyOf(ripper);
    if (last?.key !== key) {
      last?.mesh?.dispose();
      last = new Turning(app, ripper, key);
    }
    last.name = ripper.name;
    return last;
  }
  constructor(app, ripper, key) {
    this.app = app;
    this.ripper = structuredClone(ripper);
    this.key = key;
    this.n = 0;
    this.strip = document.createElement('canvas');
    this.strip.width = PX * N;
    this.strip.height = PX;
    this.pen = this.strip.getContext('2d');
  }
  get done() {
    return this.n >= N;
  }
  more() {
    if (this.done) return false;
    const { R } = this.app;
    if (!this.mesh) {
      const m = (this.mesh = new RipperMesh(R, this.ripper));
      m.sweep.visible = m.fresh = false;
      m.t = 1;
      m.pose({ angle: 0, spin: 0 });
      for (let i = 0; i < 12; i++) m.update(0.05);
      return true;
    }
    const m = this.mesh;
    m.pose({ angle: (this.n / N) * Math.PI * 2, spin: 0 });
    m.update(1e-4);
    this.pen.drawImage(shoot(R, m.root, { px: PX, turn: 0.42, pitch: 0.5, middle: [0, 0.083, 0], radius: 0.166 }), PX * this.n++, 0); // prettier-ignore
    if (this.done) {
      m.dispose();
      this.mesh = null;
    }
    return true;
  }
  card() {
    const pic = this.done ? this.strip : thumb(this.app.R, this.ripper, PX);
    pic.className = this.done ? 'turns' : 'rocks';
    return el('div.mine', {}, el('div.win', {}, pic), el('b', {}, this.name || ''));
  }
}
