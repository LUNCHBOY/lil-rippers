// What lives and moves in the museum. animals(L) once, when the place is built.
export function animals(L) {
  // asleep on the restorers' crate, on the roof of the temple
  const cat = L.cat({ at: [32.75, 6.03, -2.55], yaw: 1.1, c: '#f0a25a', c2: '#fff4e2', dark: '#c9713a', loaf: 1, collar: '#2f9aa0' }); // prettier-ignore
  L.zones.things('egypt', cat.m);
  // pigeons that know where bread is eaten
  L.flock({ at: [36.0, -1.9], r: 0.75, n: 5, y: 5.58, shy: 2.2, perch: [[28.5, 5.26, 1.9, 0.5, 0.4], [37.6, 5.0, -13.4, 1.2, 0.2]] });
}
