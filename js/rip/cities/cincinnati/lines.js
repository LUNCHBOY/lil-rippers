// A lap of the grounds and a second route over the viewing platform.
import { RUN } from './secrets.js';
export const LINES = {
  express: { from: [RUN.from[0], RUN.from[2], 0], go: RUN.gates.map(([x, y, z]) => [x, z, y]) },
  lookout: {
    from: [11.5, 5.2, 0],
    go: [
      [11.5, 2.7, 0],
      [11.5, -3, 2.88],
      [11.5, -8, 2.88],
      [11.5, -10.98, 1.92],
      [11.5, -12.85, 0.96],
      [11.5, -14.42, 0],
    ],
  },
};
