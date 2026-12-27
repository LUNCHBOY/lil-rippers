// The drawings of the 30 creatures that came last (19 to own, 11 of the Riplords), and of the things their moves need. shapes.js puts them on its
// sheet. The same pencil: 200 units a picture, BODY the whole shape, LIT its lit plane, INK the details. Everybody here is having a good day.
export const more = ({ LIT, BODY, INK, fill, round, line, lit, eye }) => {
  /** the right half from the top down, the left half is the same mirrored */
  const sym = (l) => {
      const o = [...l];
      for (let i = l.length - 1; i > 0; i--) {
        const p = l[i],
          q = l[i - 1].slice(-2);
        o.push(p.length === 4 ? [-p[0], p[1], -q[0], q[1]] : [-q[0], q[1]]);
      }
      return o;
    },
    TOP = (y, bend = 14) => [[-110, -112], [110, -112], [110, y - bend], [0, y + bend, -110, y]], // prettier-ignore
    both = (f) => (f(1), f(-1)),
    /** a happy mouth: a line with corners up */
    smile = (x, y, w, d, c = INK, thick = 7) => line(x, c, thick, [[-w, y], [0, y + d * 2, w, y]]), // prettier-ignore
    /** and an open one, with the tongue in it */
    laugh = (x, y, w, d) => {
      fill(x, INK, [[-w, y], [0, y + d * 0.35, w, y], [w * 0.8, y + d * 1.25, 0, y + d * 1.3], [-w * 0.8, y + d * 1.25, -w, y]]); // prettier-ignore
      round(x, BODY, 0, y + d * 0.92, w * 0.4, d * 0.27);
    },
    nose = (x, y, w, h = w * 0.7) => round(x, INK, 0, y, w, h);
  return {
    frog(x) {
      const p = sym([[0, -40], [20, -40, 28, -48], [32, -94, 64, -90], [98, -84, 88, -36], [112, 4, 86, 42], [58, 80, 0, 80]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, TOP(6));
      both((s) => eye(x, 58 * s, -52, 15, s));
      both((s) => round(x, INK, 9 * s, -8, 4));
      laugh(x, 18, 56, 34);
    },
    hedgehog(x) {
      const p = [];
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI * 2 - Math.PI / 2,
          r = i % 2 ? 76 : 100;
        p.push([Math.cos(a) * r, Math.sin(a) * r * 0.96]);
      }
      fill(x, BODY, p);
      both((s) => round(x, BODY, 50 * s, -34, 17));
      const f = sym([[0, -16], [30, -50, 56, -18], [72, 12, 52, 44], [28, 72, 0, 72]]); // prettier-ignore
      fill(x, LIT, f);
      both((s) => eye(x, 28 * s, 6, 12, s));
      nose(x, 32, 13);
      smile(x, 48, 19, 8);
    },
    raccoon(x) {
      const p = sym([[0, -62], [28, -64, 38, -60], [56, -98, 84, -88], [94, -60, 76, -30], [104, 10, 92, 30], [60, 50, 34, 74], [0, 92, 0, 86]]); // prettier-ignore
      fill(x, BODY, p);
      both((s) => fill(x, INK, [[54 * s, -58], [64 * s, -78, 76 * s, -76], [78 * s, -58, 68 * s, -40]])); // prettier-ignore
      fill(x, LIT, sym([[0, -48], [40, -52, 62, -28], [40, -34, 14, -22], [8, -8, 0, -8]])); // prettier-ignore
      fill(x, LIT, sym([[0, 8], [20, 14, 30, 34], [56, 34, 82, 30], [52, 46, 32, 66], [0, 84, 0, 78]])); // prettier-ignore
      both((s) => {
        round(x, LIT, 38 * s, 0, 17, 18);
        round(x, INK, 37 * s, 1, 12, 14);
        round(x, LIT, 33 * s, -5, 5);
      });
      nose(x, 32, 14);
      laugh(x, 48, 20, 16);
    },
    // to the right, its house on its back
    snail(x) {
      const p = [[-98, 80], [-84, 56, -40, 60], [20, 64, 30, 20], [30, -14, 62, -16], [98, -14, 98, 24], [96, 84, 30, 84]]; // prettier-ignore
      both((s) => {
        line(x, BODY, 11, [[64 + 16 * s, -8], [64 + 18 * s, -40, 64 + 22 * s, -58]]); // prettier-ignore
        round(x, BODY, 64 + 22 * s, -64, 17);
        round(x, LIT, 64 + 22 * s, -64, 13);
        round(x, INK, 67 + 22 * s, -63, 7, 9);
      });
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [110, -110], [110, 10], [60, 60, -110, 64]]); // prettier-ignore
      round(x, BODY, -24, -4, 68, 64);
      round(x, LIT, -29, -11, 54, 49);
      line(x, INK, 9, [[-76, 10], [-66, -50, -26, -50], [16, -46, 14, -8], [8, 26, -28, 24], [-52, 16, -48, -8], [-40, -28, -20, -20], [-10, -10, -22, -4]]); // prettier-ignore
      line(x, INK, 6, [[58, 28], [72, 48, 88, 26]]); // prettier-ignore
    },
    bat(x) {
      both((s) => {
        const p = [[30 * s, 0], [50 * s, -40, 92 * s, -50], [104 * s, -8, 96 * s, 42], [84 * s, 22, 68 * s, 30], [60 * s, 50, 50 * s, 60], [40 * s, 40, 24 * s, 40]]; // prettier-ignore
        fill(x, BODY, p);
        line(x, INK, 5, [[90 * s, -44], [76 * s, -10, 68 * s, 26]]); // prettier-ignore
      });
      const p = sym([[0, -50], [18, -52, 24, -48], [30, -92, 54, -98], [68, -60, 54, -22], [66, 20, 44, 46], [24, 66, 0, 66]]); // prettier-ignore
      fill(x, BODY, p);
      both((s) => fill(x, INK, [[32 * s, -50], [38 * s, -76, 50 * s, -82], [56 * s, -56, 46 * s, -34]])); // prettier-ignore
      fill(x, LIT, sym([[0, -22], [24, -44, 42, -18], [54, 16, 36, 36], [20, 54, 0, 54]])); // prettier-ignore
      both((s) => eye(x, 20 * s, 2, 12, s));
      nose(x, 20, 7);
      laugh(x, 30, 17, 13);
    },
    // two great horns, a beard
    goat(x) {
      both((s) => {
        line(x, INK, 23, [[22 * s, -50], [34 * s, -104, 70 * s, -80], [98 * s, -56, 82 * s, -22]]); // prettier-ignore
        line(x, BODY, 5, [[44 * s, -92], [48 * s, -80]]); // prettier-ignore
        line(x, BODY, 5, [[66 * s, -86], [62 * s, -72]]); // prettier-ignore
        line(x, BODY, 5, [[90 * s, -62], [78 * s, -54]]); // prettier-ignore
        fill(x, BODY, [[34 * s, -22], [66 * s, -28, 92 * s, 0], [62 * s, 16, 32 * s, 0]]); // prettier-ignore
      });
      fill(x, INK, [[-18, 60], [18, 60], [16, 88, 0, 102], [-16, 88, -18, 60]]); // prettier-ignore
      const p = sym([[0, -62], [42, -62, 46, -22], [46, 10, 34, 40], [28, 74, 0, 74]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [110, -110], [60, -20], [20, 0, 16, 30], [0, 44, -110, 40]]); // prettier-ignore
      both((s) => eye(x, 25 * s, -14, 11, s));
      both((s) => round(x, INK, 9 * s, 36, 5, 4));
      smile(x, 50, 18, 8);
    },
    // steamed, with its folds on top
    dumpling(x) {
      const p = sym([[0, -88], [16, -94, 22, -72], [96, -50, 98, 20], [98, 80, 0, 80]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [60, -110], [90, 10, 40, 56], [0, 74, -110, 56]]); // prettier-ignore
      for (const [a, b] of [[-46, -62], [-18, -28], [18, 28], [46, 62]]) line(x, INK, 6, [[a * 0.22, -76], [a * 0.8, -62, b, -28 - Math.abs(b) * 0.1]]); // prettier-ignore
      both((s) => eye(x, 34 * s, 12, 13, s));
      both((s) => round(x, BODY, 60 * s, 34, 12, 8));
      laugh(x, 30, 19, 17);
    },
    dragon(x) {
      both((s) => {
        fill(x, INK, [[24 * s, -56], [26 * s, -90, 52 * s, -102], [56 * s, -74, 46 * s, -46]]); // prettier-ignore
        fill(x, BODY, [[54 * s, -34], [80 * s, -52, 102 * s, -46], [90 * s, -24], [100 * s, -4], [82 * s, 4], [84 * s, 24], [56 * s, 16]]); // prettier-ignore
      });
      const p = sym([[0, -66], [54, -68, 62, -22], [64, 6, 56, 16], [78, 40, 58, 64], [40, 86, 0, 86]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, TOP(8, 12));
      for (const [a, b] of [[-62, 16], [-42, 12], [-24, 9]]) fill(x, INK, [[-b * 0.6, a + b], [0, a - b * 0.5], [b * 0.6, a + b]]); // prettier-ignore
      both((s) => eye(x, 33 * s, -12, 14, s));
      both((s) => round(x, INK, 22 * s, 32, 7, 5));
      laugh(x, 46, 34, 24);
    },
    // sits up and looks round, two teeth in front
    marmot(x) {
      both((s) => round(x, BODY, 56 * s, -58, 20));
      both((s) => round(x, INK, 56 * s, -56, 10));
      const p = sym([[0, -78], [58, -78, 70, -26], [94, 6, 82, 40], [66, 76, 0, 76]]); // prettier-ignore
      fill(x, BODY, p);
      fill(x, LIT, sym([[0, -66], [48, -64, 56, -22], [30, -34, 10, -6], [0, 6, 0, 2]])); // prettier-ignore
      fill(x, LIT, sym([[0, 8], [30, 0, 66, 14], [68, 52, 34, 62], [0, 66, 0, 66]])); // prettier-ignore
      both((s) => eye(x, 34 * s, -14, 12, s));
      nose(x, 14, 15, 10);
      line(x, INK, 6, [[-30, 30], [-14, 44, 0, 30], [14, 44, 30, 30]]); // prettier-ignore
      fill(x, INK, [[-16, 38], [16, 38], [14, 66], [-14, 66]]); // prettier-ignore
      both((s) => fill(x, LIT, [[2 * s, 41], [12 * s, 41], [11 * s, 61], [2 * s, 61]])); // prettier-ignore
    },
    macaque(x) {
      both((s) => round(x, BODY, 78 * s, -8, 22));
      both((s) => round(x, INK, 79 * s, -7, 12));
      const p = sym([[0, -88], [16, -104, 24, -84], [82, -76, 80, -4], [82, 82, 0, 82]]); // prettier-ignore
      fill(x, BODY, p);
      fill(x, LIT, sym([[0, -30], [28, -58, 54, -24], [58, 0, 48, 20], [66, 68, 0, 72]])); // prettier-ignore
      both((s) => eye(x, 24 * s, -10, 12, s));
      both((s) => round(x, INK, 6 * s, 16, 3.5, 5));
      laugh(x, 30, 32, 24);
    },
    panda(x) {
      both((s) => round(x, INK, 62 * s, -62, 27));
      const p = sym([[0, -76], [90, -76, 92, 4], [90, 78, 0, 78]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [70, -110], [96, 20, 40, 62], [0, 72, -110, 60]]); // prettier-ignore
      both((s) => {
        round(x, INK, 38 * s, -4, 22, 27, 0.5 * s);
        round(x, LIT, 35 * s, -6, 12, 14);
        round(x, INK, 34 * s, -4, 8, 10);
        round(x, LIT, 31 * s, -8, 3.5);
      });
      nose(x, 26, 13, 9);
      laugh(x, 40, 20, 17);
    },
    hippo(x) {
      both((s) => round(x, BODY, 52 * s, -78, 15, 19));
      both((s) => round(x, INK, 52 * s, -76, 7, 10));
      const p = sym([[0, -76], [54, -76, 56, -28], [58, -10, 70, -4], [104, 14, 98, 48], [92, 88, 0, 88]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, TOP(28, 20));
      both((s) => eye(x, 34 * s, -40, 13, s));
      both((s) => round(x, INK, 40 * s, 10, 9, 7));
      line(x, INK, 8, [[-80, 38], [-40, 66, 0, 60], [40, 66, 80, 38]]); // prettier-ignore
      both((s) => fill(x, LIT, [[20 * s, 60], [38 * s, 58], [36 * s, 76], [22 * s, 77]])); // prettier-ignore
    },
    elephant(x) {
      both((s) => {
        const p = [[34 * s, -58], [74 * s, -94, 98 * s, -44], [106 * s, 14, 74 * s, 40], [48 * s, 40, 36 * s, 14]]; // prettier-ignore
        fill(x, BODY, p);
        fill(x, INK, [[48 * s, -44], [74 * s, -66, 84 * s, -32], [88 * s, 6, 70 * s, 20], [52 * s, 18, 48 * s, -44]]); // prettier-ignore
      });
      const p = [[0, -82], [50, -80, 50, -26], [50, 6, 26, 20], [18, 46, 26, 62], [34, 74, 50, 64], [66, 62, 64, 78], [44, 104, 14, 88], [-14, 66, -18, 28], [-50, 12, -50, -26], [-50, -80, 0, -82]]; // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [110, -110], [54, -26], [20, 0, 4, 20], [2, 60, 14, 76], [-60, 60]]); // prettier-ignore
      both((s) => eye(x, 27 * s, -22, 11, s));
      for (const y of [22, 38, 54]) line(x, INK, 5, [[-10, y], [4, y + 5, 16, y - 2]]); // prettier-ignore
      both((s) => line(x, INK, 6, [[32 * s, 12], [42 * s, 14, 45 * s, 4]])); // prettier-ignore
    },
    // wings folded behind it, eyes far apart, a drum for a belly
    cicada(x) {
      both((s) => {
        const p = [[16 * s, -40], [72 * s, -30, 98 * s, 70], [96 * s, 98, 76 * s, 90], [36 * s, 70, 14 * s, 20]]; // prettier-ignore
        fill(x, BODY, p);
        lit(x, p, s < 0 ? [[-110, -60], [0, -60], [-20, 20], [-84, 100]] : [[0, -60], [70, -60], [70, 30], [40, 40]]); // prettier-ignore
        line(x, INK, 4, [[18 * s, -28], [60 * s, 0, 86 * s, 84]]); // prettier-ignore
        line(x, INK, 4, [[34 * s, -6], [42 * s, 30, 66 * s, 74]]); // prettier-ignore
      });
      const p = sym([[0, -84], [40, -84, 44, -50], [36, -14, 36, 10], [34, 66, 0, 92]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, TOP(-22, 10));
      for (const y of [16, 36, 56]) line(x, INK, 7, [[-24 + (y - 16) * 0.2, y], [0, y + 8, 24 - (y - 16) * 0.2, y]]); // prettier-ignore
      both((s) => {
        round(x, BODY, 46 * s, -58, 22);
        eye(x, 46 * s, -58, 14, s);
      });
      laugh(x, -44, 19, 15);
    },
    // to the right
    sardine(x) {
      const p = [[-62, 0], [-96, -44], [-90, -2], [-98, 40], [-60, 6], [-10, 44, 46, 32], [84, 22, 98, 0], [84, -26, 40, -34], [-14, -44, -62, 0]]; // prettier-ignore
      fill(x, INK, [[-20, -30], [2, -62, 30, -52], [26, -32]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, 2], [0, 8, 60, 2], [110, 0], [110, 60], [-110, 60]]); // prettier-ignore
      for (let i = 0; i < 4; i++) round(x, INK, -34 + i * 21, -10 - (i % 3 ? 3 : 0), 5);
      line(x, INK, 5, [[42, -24], [32, 0, 42, 22]]); // prettier-ignore
      eye(x, 64, -6, 11, 0);
      line(x, INK, 5, [[70, 17], [82, 18, 90, 7]]); // prettier-ignore
    },
    // on its back, both paws on its chest
    otter(x) {
      both((s) => round(x, BODY, 62 * s, -54, 15));
      const p = sym([[0, -84], [60, -84, 70, -34], [90, 0, 72, 28], [54, 54, 0, 54]]); // prettier-ignore
      fill(x, BODY, p);
      fill(x, LIT, sym([[0, -8], [36, -20, 62, 6], [62, 40, 30, 44], [0, 48, 0, 48]])); // prettier-ignore
      both((s) => eye(x, 34 * s, -30, 12, s));
      nose(x, -2, 17, 12);
      laugh(x, 16, 24, 18);
      both((s) => {
        line(x, INK, 4, [[44 * s, 8], [70 * s, 2, 94 * s, 6]]); // prettier-ignore
        line(x, INK, 4, [[44 * s, 20], [70 * s, 20, 90 * s, 28]]); // prettier-ignore
        round(x, BODY, 26 * s, 76, 21, 19);
        round(x, LIT, 24 * s, 72, 14, 11);
        line(x, INK, 5, [[20 * s, 80], [20 * s, 90]]); // prettier-ignore
        line(x, INK, 5, [[32 * s, 80], [32 * s, 90]]); // prettier-ignore
      });
    },
    // out of the water, to the right
    orca(x) {
      const p = [[-98, 66], [-74, 62, -62, 78], [-54, 50, -56, 30], [-50, -14, -14, -36], [-26, -74, -8, -98], [14, -76, 24, -46], [70, -42, 92, -6], [98, 12, 88, 22], [50, 50, 6, 44], [-20, 52, -34, 66], [-28, 88, -44, 100], [-58, 84, -98, 66]]; // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[96, 8], [60, 14, 30, 16], [0, 26, -30, 60], [0, 60], [60, 60], [110, 30]]); // prettier-ignore
      round(x, LIT, 40, -16, 19, 10, 0.24);
      eye(x, 62, -5, 12, 0);
      line(x, INK, 6, [[92, 8], [74, 24, 50, 18]]); // prettier-ignore
      fill(x, INK, [[4, 38], [-10, 70, 4, 88], [30, 72, 32, 42]]); // prettier-ignore
    },
    fox(x) {
      const p = sym([[0, -44], [22, -50, 34, -54], [50, -96, 80, -98], [96, -50, 80, -12], [94, 14, 78, 26], [40, 40, 18, 74], [8, 86, 0, 86]]); // prettier-ignore
      fill(x, BODY, p);
      both((s) => fill(x, INK, [[48 * s, -54], [58 * s, -76, 74 * s, -82], [82 * s, -52, 70 * s, -30]])); // prettier-ignore
      fill(x, LIT, sym([[0, 20], [12, 2, 36, 16], [60, 26, 80, 22], [44, 32, 20, 62], [8, 78, 0, 78]])); // prettier-ignore
      fill(x, LIT, sym([[0, -34], [12, -30, 10, -10], [4, 6, 0, 6]])); // prettier-ignore
      both((s) => eye(x, 35 * s, -10, 13, s));
      nose(x, 36, 12);
      laugh(x, 50, 18, 15);
    },
    // no hair, only the tuft between two tall ears
    xolo(x) {
      both((s) => {
        fill(x, BODY, [[20 * s, -36], [40 * s, -96, 72 * s, -104], [88 * s, -56, 52 * s, -10]]); // prettier-ignore
        fill(x, INK, [[36 * s, -42], [50 * s, -76, 67 * s, -86], [72 * s, -54, 50 * s, -26]]); // prettier-ignore
      });
      const p = sym([[0, -54], [46, -56, 54, -14], [52, 14, 32, 30], [34, 76, 0, 80]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [110, -110], [50, -10], [18, 10, 20, 60], [0, 84, -110, 50]]); // prettier-ignore
      fill(x, INK, [[-20, -48], [-26, -78, -12, -90], [-8, -76], [2, -100], [8, -78], [24, -86], [20, -64, 20, -48], [0, -36, -20, -48]]); // prettier-ignore
      both((s) => eye(x, 28 * s, -8, 12, s));
      nose(x, 34, 14, 10);
      laugh(x, 50, 20, 17);
    },
    // ears with a rounded tip, a broad muzzle with a dark patch on either side, whiskers, and the long tail up behind it
    cougar(x) {
      line(x, BODY, 19, [[40, 70], [104, 74, 96, 20], [88, -14, 100, -34]]); // prettier-ignore
      line(x, INK, 21, [[96, -26], [98, -44, 90, -54]]); // prettier-ignore
      both((s) => {
        fill(x, BODY, [[18 * s, -56], [30 * s, -96, 48 * s, -102], [72 * s, -98, 72 * s, -30]]); // prettier-ignore
        fill(x, INK, [[34 * s, -58], [40 * s, -82, 50 * s, -86], [62 * s, -80, 62 * s, -44]]); // prettier-ignore
      });
      const p = sym([[0, -70], [48, -72, 66, -36], [88, 4, 72, 34], [56, 70, 0, 78]]); // prettier-ignore
      fill(x, BODY, p);
      both((s) => round(x, LIT, 30 * s, -46, 12, 6));
      both((s) => round(x, LIT, 31 * s, -12, 18, 20));
      both((s) => fill(x, INK, [[22 * s, 20], [46 * s, 14, 52 * s, 32], [48 * s, 46, 34 * s, 48]])); // prettier-ignore
      fill(x, LIT, sym([[0, 16], [30, 12, 41, 36], [42, 64, 22, 72], [12, 84, 0, 84]])); // prettier-ignore
      both((s) => (line(x, LIT, 4, [[50 * s, 36], [80 * s, 30]]), line(x, LIT, 4, [[48 * s, 46], [76 * s, 50]]))); // prettier-ignore
      both((s) => eye(x, 32 * s, -11, 13, s));
      nose(x, 21, 13, 9);
      laugh(x, 41, 22, 19);
    },
    // to the right, round and proud of it
    garibaldi(x) {
      fill(x, BODY, [[-48, -6], [-88, -60, -98, -52], [-90, -20, -78, 0], [-90, 26, -98, 56], [-80, 60, -46, 12]]); // prettier-ignore
      fill(x, BODY, [[-40, -40], [-30, -88, 18, -84], [44, -80, 50, -50]]); // prettier-ignore
      fill(x, BODY, [[-34, 40], [-30, 86, 6, 86], [22, 74, 18, 50]]); // prettier-ignore
      const p = [[-58, 0], [-40, -66, 28, -64], [86, -58, 96, 6], [84, 60, 24, 62], [-38, 62, -58, 0]]; // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [60, -110], [84, -20, 30, 6], [-20, 16, -110, 10]]); // prettier-ignore
      line(x, INK, 5, [[-20, -70], [-12, -56]]); // prettier-ignore
      line(x, INK, 5, [[12, -76], [14, -58]]); // prettier-ignore
      fill(x, INK, [[2, 6], [-20, 0, -34, 14], [-22, 38, 4, 30]]); // prettier-ignore
      eye(x, 50, -14, 14, 0);
      line(x, INK, 7, [[56, 28], [76, 34, 88, 16]]); // prettier-ignore
    },
    // a big sheepdog with a dark face, tongue out
    kangal(x) {
      const p = sym([[0, -82], [58, -84, 68, -34], [84, 10, 62, 44], [36, 84, 0, 84]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, TOP(10, 12));
      both((s) => fill(x, INK, [[44 * s, -74], [82 * s, -78, 98 * s, -30], [98 * s, 10, 78 * s, 14], [66 * s, -10, 58 * s, -30]])); // prettier-ignore
      fill(x, INK, sym([[0, 2], [30, 0, 44, 26], [40, 58, 0, 58]])); // prettier-ignore
      both((s) => eye(x, 31 * s, -20, 12, s));
      round(x, LIT, -4, 13, 7, 4);
      line(x, LIT, 6, [[-30, 32], [-14, 48, 0, 34], [14, 48, 30, 32]]); // prettier-ignore
      fill(x, BODY, [[-13, 44], [13, 44], [16, 78, 0, 82], [-16, 78, -13, 44]]); // prettier-ignore
      line(x, INK, 4, [[0, 50], [0, 68]]); // prettier-ignore
    },
    elk(x) {
      both((s) => {
        line(x, INK, 13, [[14 * s, -28], [28 * s, -52, 54 * s, -54], [90 * s, -58, 94 * s, -98]]); // prettier-ignore
        line(x, INK, 11, [[30 * s, -46], [24 * s, -76, 34 * s, -96]]); // prettier-ignore
        line(x, INK, 11, [[60 * s, -56], [54 * s, -80, 64 * s, -98]]); // prettier-ignore
        fill(x, BODY, [[26 * s, -20], [56 * s, -40, 82 * s, -24], [62 * s, 0, 28 * s, -2]]); // prettier-ignore
      });
      const p = sym([[0, -40], [36, -40, 38, -6], [38, 24, 27, 48], [26, 90, 0, 90]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [110, -110], [40, -4], [12, 14, 12, 50], [0, 60, -110, 56]]); // prettier-ignore
      both((s) => eye(x, 22 * s, 2, 10, s));
      nose(x, 54, 17, 11);
      smile(x, 70, 14, 6, INK, 6);
    },
    // to the right, its tail far behind it
    pheasant(x) {
      for (const [a, b] of [
        [-92, -78],
        [-102, -38],
        [-100, 4],
      ]) {
        // prettier-ignore
        line(x, BODY, 21, [[0, 40], [(a - 10) / 2 - 8, 52, a, b]]); // prettier-ignore
        line(x, INK, 5, [[-14, 40], [(a - 10) / 2 - 8, 52, a, b]]); // prettier-ignore
      }
      const p = [[-34, 40], [-30, 0, 14, -8], [8, -60, 50, -66], [92, -62, 90, -24], [84, 4, 70, 16], [72, 74, 14, 76], [-24, 74, -34, 40]]; // prettier-ignore
      fill(x, INK, [[26, -52], [-8, -70, -14, -100], [16, -92, 32, -98], [52, -94, 58, -64]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-60, 60], [20, 60, 48, 10], [40, -20, 60, -70], [0, -110], [-60, -40]]); // prettier-ignore
      round(x, LIT, 64, -30, 20, 17);
      fill(x, INK, [[84, -40], [106, -30, 100, -12], [90, -16, 82, -18]]); // prettier-ignore
      eye(x, 64, -30, 10, 0);
      for (const [a, b] of [[4, 26], [24, 40], [0, 48], [44, 22]]) line(x, INK, 5, [[a - 8, b], [a, b + 9, a + 8, b]]); // prettier-ignore
    },
    // straight at you, and very pleased
    crocodile(x) {
      const p = sym([[0, -46], [16, -46, 22, -52], [28, -92, 52, -86], [74, -78, 66, -42], [78, -10, 66, 10], [74, 50, 50, 76], [28, 90, 0, 90]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [110, -110], [66, -36], [40, -20, 34, 14], [28, 40, 0, 40], [-28, 40, -34, 14], [-50, -14, -110, 0]]); // prettier-ignore
      both((s) => eye(x, 46 * s, -56, 13, s));
      both((s) => round(x, INK, 15 * s, 22, 7, 6));
      line(x, INK, 8, [[-66, 22], [-52, 64, 0, 62], [52, 64, 66, 22]]); // prettier-ignore
      both((s) => {
        round(x, LIT, 24 * s, 66, 6, 7);
        round(x, LIT, 46 * s, 53, 6, 7);
      });
      for (const y of [-34, -14, 4]) both((s) => round(x, INK, 9 * s, y, 4, 3));
    },
    rascasse(x) {
      for (let i = -3; i < 4; i++) fill(x, INK, [[i * 15 - 9, -50], [i * 27, -100 + Math.abs(i) * 9], [i * 15 + 9, -46]]); // prettier-ignore
      both((s) => {
        const p = [[58 * s, 4], [84 * s, -36], [88 * s, -14], [104 * s, -8], [92 * s, 10], [104 * s, 32], [84 * s, 34], [78 * s, 56], [54 * s, 40]]; // prettier-ignore
        fill(x, BODY, p);
        line(x, INK, 5, [[62 * s, 16], [84 * s, 8]]); // prettier-ignore
        line(x, INK, 5, [[60 * s, 26], [80 * s, 30]]); // prettier-ignore
      });
      const p = sym([[0, -66], [54, -66, 66, -22], [78, 20, 62, 50], [44, 84, 0, 84]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, TOP(12, 12));
      both((s) => eye(x, 34 * s, -26, 14, s));
      for (const [a, b] of [[0, -46], [-12, 0], [14, 2]]) round(x, INK, a, b, 5, 4); // prettier-ignore
      laugh(x, 22, 48, 36);
    },
    // to the right, its neck an S
    heron(x) {
      fill(x, INK, [[14, -80], [-40, -86, -72, -56], [-30, -66, 16, -62]]); // prettier-ignore
      const p = [[-60, 98], [-64, 40, -14, 30], [22, 20, 8, -14], [-16, -48, 0, -72], [20, -96, 48, -78], [60, -68, 56, -52], [40, -46, 30, -40], [34, -20, 46, 2], [58, 40, 22, 62], [4, 74, 6, 98]]; // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[60, -110], [60, -50], [26, -44], [28, -14, 36, 8], [40, 36, 10, 52], [-10, 64, -12, 110], [60, 110], [110, 0]]); // prettier-ignore
      fill(x, INK, [[46, -76], [76, -66, 106, -48], [76, -48, 50, -50]]); // prettier-ignore
      eye(x, 34, -64, 9, 0);
      line(x, INK, 4, [[46, -52], [40, -45, 32, -46]]); // prettier-ignore
      for (const [a, b] of [[-40, 60], [-26, 74], [-44, 84]]) line(x, INK, 5, [[a - 8, b], [a, b + 10, a + 12, b + 6]]); // prettier-ignore
    },
    // the little blue hippo, a lotus painted on its brow
    faience(x) {
      both((s) => round(x, BODY, 50 * s, -74, 16, 18));
      both((s) => round(x, INK, 50 * s, -72, 7, 9));
      const p = sym([[0, -78], [58, -78, 60, -24], [64, -4, 74, 2], [98, 20, 90, 52], [80, 90, 0, 90]]); // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, TOP(20, 18));
      both((s) => eye(x, 38 * s, -30, 13, s));
      for (const a of [-1, -0.5, 0, 0.5, 1]) {
        const [u, v] = [Math.sin(a), -Math.cos(a)];
        fill(x, INK, [[u * 5, -44 + v * 5], [u * 20 - v * 6, -44 + v * 20 + u * 6, u * 32, -44 + v * 32], [u * 20 + v * 6, -44 + v * 20 - u * 6, u * 5, -44 + v * 5]]); // prettier-ignore
      }
      both((s) => round(x, INK, 34 * s, 16, 8, 6));
      laugh(x, 42, 44, 28);
    },
    unicorn(x) {
      // curls to one side
      for (const [a, b, r] of [[-46, -60, 24], [-64, -26, 25], [-70, 14, 24], [-62, 50, 21]]) round(x, BODY, a, b, r); // prettier-ignore
      for (const [a, b, r] of [[-64, -26, 11], [-70, 14, 11], [-62, 50, 9]]) round(x, INK, a, b, r); // prettier-ignore
      both((s) => fill(x, BODY, [[24 * s, -56], [38 * s, -86, 56 * s, -90], [60 * s, -64, 48 * s, -40]])); // prettier-ignore
      const p = sym([[0, -62], [44, -62, 50, -28], [52, 4, 36, 40], [36, 82, 0, 84]]); // prettier-ignore
      fill(x, BODY, p);
      fill(x, LIT, sym([[0, -54], [36, -54, 42, -28], [44, 4, 28, 40], [26, 74, 0, 74]])); // prettier-ignore
      fill(x, BODY, [[-15, -50], [2, -112], [17, -50]]); // prettier-ignore
      fill(x, LIT, [[-9, -54], [1, -98], [4, -54]]); // prettier-ignore
      for (const [b, w] of [[-60, 12], [-74, 9], [-87, 6]]) line(x, INK, 4, [[-w, b + 3], [w, b - 5]]); // prettier-ignore
      both((s) => eye(x, 26 * s, -14, 12, s));
      both((s) => round(x, INK, 13 * s, 44, 4, 5));
      smile(x, 56, 17, 8);
      fill(x, BODY, [[-9, 80], [0, 84], [9, 80], [6, 96, 14, 106], [-4, 104, -9, 80]]); // prettier-ignore
    },
    redpanda(x) {
      both(s=>fill(x,BODY,[[28*s,-40],[68*s,-94],[79*s,-18]]));
      round(x,BODY,0,0,82,66);
      both(s=>{round(x,LIT,42*s,9,34,25);eye(x,34*s,-6,12,s);});
      round(x,INK,0,13,12,8);smile(x,23,18,9);
    },
    giraffe(x) {
      both(s=>{line(x,BODY,12,[[s*18,-42],[s*27,-86]]);round(x,BODY,s*27,-86,10);round(x,BODY,s*52,-34,26,13);});
      round(x,BODY,0,0,54,68);round(x,LIT,0,41,52,31);
      both(s=>{eye(x,s*26,-10,11,s);round(x,INK,s*15,32,5);});smile(x,49,18,7);
    },
    tiger(x) {
      both(s=>round(x,BODY,s*53,-48,27));
      round(x,BODY,0,0,81,69);
      both(s=>{fill(x,INK,[[s*13,-64],[s*39,-58],[s*14,-25]]);eye(x,34*s,-9,13,s);round(x,LIT,19*s,25,27,19);});
      round(x,INK,0,13,13,8);smile(x,26,22,9);
    },
    // all eyebrows and moustache, and one ear that has heard something
    schnauzer(x) {
      const p = sym([[0, -58], [26, -60, 38, -54], [48, -104], [102, -88], [96, -44, 78, -24], [82, 4, 72, 22], [58, 40, 0, 40]]); // prettier-ignore
      fill(x, BODY, p);
      both((s) => fill(x, INK, [[48 * s, -99], [101 * s, -84], [100 * s, -50, 84 * s, -16], [62 * s, -48, 48 * s, -99]])); // folded over

      // the beard, square, and the moustache over it, out to both sides
      fill(x, LIT, sym([[0, 24], [36, 24, 44, 40], [50, 66, 42, 94], [32, 92, 28, 82], [20, 96, 12, 102], [6, 98, 0, 88]])); // prettier-ignore
      both((s) => fill(x, LIT, [[0, 12], [26 * s, -2, 46 * s, 16], [66 * s, 32, 88 * s, 36], [72 * s, 58, 44 * s, 50], [16 * s, 50, 0, 32]])); // prettier-ignore
      both((s) => {
        round(x, LIT, 29 * s, -14, 17, 18);
        round(x, INK, 27 * s, -13, 11, 13.5);
        round(x, LIT, 27 * s - 4, -19, 4.4);
        fill(x, LIT, [[9 * s, -36], [22 * s, -60, 44 * s, -46], [58 * s, -38, 68 * s, -20], [46 * s, -34, 9 * s, -36]]); // prettier-ignore
      });
      nose(x, 8, 15, 11);
      laugh(x, 48, 17, 17);
    },
    griffin(x) {
      const p = sym([[0, -48], [16, -52, 26, -50], [40, -84, 66, -100], [80, -70, 66, -30], [76, 0, 66, 22], [92, 30, 98, 50], [80, 50, 72, 56], [80, 72, 78, 88], [58, 78, 46, 78], [40, 94, 28, 100], [10, 88, 0, 96]]); // prettier-ignore
      fill(x, BODY, p);
      both((s) => fill(x, INK, [[42 * s, -50], [50 * s, -72, 62 * s, -80], [66 * s, -58, 56 * s, -40]])); // prettier-ignore
      fill(x, LIT, sym([[0, -30], [44, -40, 54, -8], [54, 26, 26, 46], [12, 56, 0, 56]])); // prettier-ignore
      both((s) => eye(x, 29 * s, -6, 14, s));
      // a hooked beak: broad between the eyes, its point far down over the chin, and the corners of a smile behind it
      line(x, INK, 5, [[-38, 26], [-26, 40, 0, 38], [26, 40, 38, 26]]); // prettier-ignore
      fill(x, INK, sym([[0, -16], [22, -10, 27, 12], [28, 34, 10, 52], [6, 64, 0, 78]])); // prettier-ignore
      fill(x, BODY, sym([[0, -9], [17, -4, 21, 14], [22, 32, 6, 47], [3, 56, 0, 68]])); // prettier-ignore
      fill(x, LIT, [[-13, 2], [-6, -4, 0, -3], [-4, 20, -8, 38], [-19, 24, -13, 2]]); // prettier-ignore
      // where it was broken
      line(x, INK, 5, [[4, -48], [-6, -38], [4, -28], [-4, -18]]); // prettier-ignore
      line(x, INK, 5, [[72, 10], [58, 24], [64, 38], [50, 52]]); // prettier-ignore
    },
    // ---- things
    // a piece of marble, broken off, with gold where it will be put together again
    shard(x) {
      const p = [[-62, 70], [-78, 4], [-40, -58], [8, -84], [30, -40], [74, -26], [66, 40], [28, 78]];
      fill(x, BODY, p);
      fill(x, LIT, [[-52, 34], [-64, 2], [-32, -48], [2, -70], [18, -30], [-8, 6], [4, 40]]); // prettier-ignore
      line(x, INK, 11, [[8, -80], [22, -40], [0, 4], [16, 40], [-4, 74]]); // prettier-ignore
      line(x, INK, 9, [[2, 6], [34, 4], [68, 14]]); // prettier-ignore
    },
    // a flower seen from the front: six petals and a heart
    bloom(x) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        round(x, BODY, Math.sin(a) * 52, Math.cos(a) * 52, 40);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        round(x, LIT, Math.sin(a) * 50, Math.cos(a) * 50, 27);
      }
      round(x, INK, 0, 0, 25);
    },
    lantern(x) {
      line(x, INK, 6, [[0, -100], [0, -78]]); // prettier-ignore
      fill(x, INK, [[-30, -80], [30, -80], [30, -64], [-30, -64]]); // prettier-ignore
      const p = sym([[0, -64], [30, -64], [74, -50, 74, 0], [74, 50, 30, 64], [0, 64]]); // prettier-ignore
      fill(x, BODY, p);
      round(x, LIT, -6, 0, 46, 52);
      for (const y of [-34, -10, 14, 38]) line(x, BODY, 6, [[-60, y], [0, y + 14, 60, y]]); // prettier-ignore
      fill(x, INK, [[-30, 64], [30, 64], [30, 78], [-30, 78]]); // prettier-ignore
      line(x, INK, 6, [[0, 78], [0, 100]]); // prettier-ignore
    },
    candle(x) {
      fill(x, BODY, [[-26, 98], [-26, -4], [0, -14, 26, -4], [26, 98]]); // prettier-ignore
      fill(x, LIT, [[-18, 92], [-18, 0], [2, -4], [4, 92]]); // prettier-ignore
      fill(x, BODY, [[0, -96], [46, -40, 0, -16], [-46, -40, 0, -96]]); // prettier-ignore
      fill(x, LIT, [[0, -70], [22, -38, 0, -24], [-22, -38, 0, -70]]); // prettier-ignore
      line(x, INK, 6, [[0, -24], [0, -8]]); // prettier-ignore
    },
    feather(x) {
      const p = [[-6, 78], [-58, 20, -26, -60], [-10, -92, 14, -98], [48, -50, 38, 10], [26, 54, 6, 76]]; // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [20, -110], [8, 0, 0, 80], [-110, 80]]); // prettier-ignore
      line(x, INK, 6, [[10, -70], [6, 20, -2, 98]]); // prettier-ignore
      round(x, INK, 6, -46, 13, 17);
      round(x, LIT, 6, -46, 6, 9);
    },
    // a sound that is seen
    note(x) {
      fill(x, BODY, [[-32, -84], [58, -98], [58, 44], [40, 44], [40, -56], [-14, -46], [-14, 64], [-32, 64]]); // prettier-ignore
      both((s) => round(x, BODY, s > 0 ? 34 : -38, s > 0 ? 46 : 66, 27, 21, -0.3));
      both((s) => round(x, LIT, s > 0 ? 30 : -42, s > 0 ? 42 : 62, 16, 11, -0.3));
    },
    kelp(x) {
      line(x, BODY, 14, [[0, 104], [-24, 50, 0, 0], [22, -50, 0, -100]]); // prettier-ignore
      for (const [a, b, s] of [
        [-10, 62, 1],
        [-8, 30, -1],
        [4, -4, 1],
        [10, -36, -1],
        [6, -68, 1],
      ]) {
        // prettier-ignore
        const p = [[a, b], [a + 34 * s, b - 40, a + 82 * s, b - 34], [a + 60 * s, b + 6, a, b]]; // prettier-ignore
        fill(x, BODY, p);
        fill(x, LIT, [[a + 8 * s, b - 5], [a + 36 * s, b - 32, a + 72 * s, b - 31], [a + 44 * s, b - 14, a + 8 * s, b - 5]]); // prettier-ignore
      }
    },
    // of a bin
    lid(x) {
      line(x, INK, 13, [[-24, -34], [-22, -66, 0, -66], [22, -66, 24, -34]]); // prettier-ignore
      const p = [[-98, 22], [-84, -38, 0, -40], [84, -38, 98, 22], [0, 52, -98, 22]]; // prettier-ignore
      fill(x, BODY, p);
      lit(x, p, [[-110, -110], [60, -110], [20, 0, -20, 24], [-110, 16]]); // prettier-ignore
      line(x, INK, 6, [[-74, 6], [0, 26, 74, 6]]); // prettier-ignore
    },
  };
};
