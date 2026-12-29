// The shop has its own evening. This puts it on and gives back exactly what was there before, whatever place that was:
//   const undo = shopLight(R, at);  ...  undo()
// It writes to SKY directly and not through R.setSky(): that would paint a whole new sky, twice, for a room without a view.
import { SKY, L, relight, lampRoom } from '../../paint/light.js';
const DEG = Math.PI / 180;
export const EVENING = {
  sun: [-38, 41], // over the camera's left shoulder: compass degrees and height
  lit: '#ffeccd',
  shade: '#fff0e4',
  haze: 0,
  lamps: 0,
  open: 0.05,
  snowlight: 0,
  depth: 0.72,
  hue: 0.8,
  hi: '#6a6fb8',
  mid: '#c9a6c8',
  lo: '#ffc98f',
  rich: 0.55,
};
export function shopLight(R, at, box, lamp, look = EVENING) {
  const was = { ...SKY, sun: SKY.sun.clone() },
    rich = R.rich,
    dome = R.dome.mesh.visible,
    room = [L.uRoomA, L.uRoomB, L.uRoomL, L.uRoomC].map((u) => u.value.toArray());
  const { sun, rich: r, ...o } = look,
    [a, e] = sun.map((v) => v * DEG);
  Object.assign(SKY, o);
  SKY.sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  R.rich = r;
  R.dome.mesh.visible = false;
  lampRoom({
    from: box[0].map((v, i) => v + at[i]),
    to: box[1].map((v, i) => v + at[i]),
    at: lamp.map((v, i) => v + at[i]),
  });
  relight();
  R.shadows.again();
  return () => {
    const { sun: s, ...rest } = was;
    Object.assign(SKY, rest);
    SKY.sun.copy(s);
    R.rich = rich;
    R.dome.mesh.visible = dome;
    lampRoom({ from: room[0], to: room[1], at: room[2], fill: room[3] });
    relight();
    R.shadows.again();
  };
}
