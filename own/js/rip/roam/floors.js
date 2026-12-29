// How a floor sounds under a foot. Which one: the surface you stand on says so. A place may name it itself in its `surf`,
//   carpet: { label: 'the carpet', mat: 'cloth', floor: 'carpet' }
// and otherwise its material tells (MATS in physics.js).
import { MATS } from '../../physics.js';
/** the thud [Hz, how loud], the scuff [Hz, how sharp, how loud, seconds], dust: how much comes up */
export const FLOORS = {
  stone: { thud: [150, 0.35], scuff: [1500, 0.8, 0.5, 0.05], dust: 1 },
  slate: { thud: [185, 0.4], scuff: [1900, 1.3, 0.42, 0.04], dust: 0 },
  wood: { thud: [118, 0.8], scuff: [620, 1.6, 0.5, 0.06], dust: 0 },
  tile: { thud: [250, 0.35], scuff: [2300, 1.8, 0.55, 0.045], dust: 0.5 },
  carpet: { thud: [84, 0.62], scuff: [430, 0.6, 0.3, 0.085], dust: 0 },
  tin: { thud: [205, 0.75], scuff: [2700, 2.4, 0.4, 0.05], dust: 0 },
};
const BY = { stone: 'stone', plaster: 'stone', wood: 'wood', plastic: 'wood', cloth: 'carpet', snow: 'carpet', tin: 'tin', metal: 'tin', glass: 'tile' }; // prettier-ignore
/** the finished sound of a step there, 'steps/..' in fx/bank.js, or nothing: then the old one plays. A place knows its sand, its shore and its meadow
 *  better: tread(x, z, y, what one stands on) in its map.js */
const TREAD = { stone: 'stone', tile: 'stone', wood: 'hollow-wood', carpet: 'carpet' };
export function treadAt(phys, place, x, y, z) {
  const h = phys.near(x, y + 0.04, z, phys.now || 0, 'crew'),
    own = place?.tread?.(x, z, y, h.d < 0.4 ? h.s : null);
  if (own) return own;
  const f = floorAt(phys, x, y, z);
  // the boards at home lie on the ground, they are not hollow
  return f === 'wood' && !place?.tread ? null : TREAD[f];
}
/** the name of the floor at somebody's feet */
export function floorAt(phys, x, y, z) {
  const h = phys.near(x, y + 0.04, z, phys.now || 0, 'crew'),
    s = h.d < 0.4 ? h.s : null,
    own = s && phys.surf[s];
  if (own?.floor && FLOORS[own.floor]) return own.floor;
  if (own?.mat === 'tiles') return 'tile';
  return BY[(MATS[own?.mat] || MATS.stone).tone] || 'stone';
}
