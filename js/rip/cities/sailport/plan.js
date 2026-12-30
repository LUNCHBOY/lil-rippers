// Measures that more than one page needs. Pure.
/** the two big screens over the side doors of the hall: x (left and right), the middle's height, width and height */
export const SCREEN = { x: 11.1, y: 4.35, w: 6.1, h: 3.1 };
/** the hall under its floodlights: lit from all sides, while it is night outside */
export const INDOOR = { from: [-12.4, -1, -12.4], to: [12.4, 7.6, 12.4], at: [0, 16, 0], fill: [1.1, 1.02, 1.1] };
/** the palms on the quay: x, z, height, how far the top leans */
export const PALMS = [
  [-7.7, 28, 4.9, [0.25, 0.1]], [7.7, 28, 4.5, [-0.1, 0.25]], [-7.7, 21, 4.4, [-0.2, 0.15]], [7.7, 21, 5.1, [0.2, -0.1]],
  [-14, 33, 4.6, [0.1, -0.25]], [14, 33, 5.0, [-0.25, -0.1]], [-7.7, -21, 4.7, [-0.15, 0.2]], [7.7, -21, 4.4, [0.2, 0.15]],
]; // prettier-ignore
