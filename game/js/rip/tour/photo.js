// Faces for the passport: sharper than those in the menus, one after the other, so that nothing has to wait for them.
//   const stop = photos(app, [person], got, px)     got(person, canvas): a canvas of your own each time
import { portrait } from '../../ui/figure.js';
import { Person } from '../ui/people.js';
import { sew } from '../folk/wears.js';
const album = new Map(),
  SIZE = 300;
const copy = (c) => {
  const d = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height });
  d.getContext('2d').drawImage(c, 0, 0);
  return d;
};
export function photos(app, people, got, px = SIZE) {
  const key = (p) => `${p.id} ${px}`;
  const late = people.filter((p) => {
    if (album.has(key(p))) got(p, copy(album.get(key(p))));
    return !album.has(key(p));
  });
  const stop = app.each(() => {
    const p = late.shift();
    if (!p) return stop();
    // the figure wants a colour of somebody, people of the cities have none
    const f = new Person(app, { colour: '#ff7a59', ...p }, 'cool');
    f.root.visible = true;
    // hats, hair buns, scarves: what they wear out there they wear in the picture too
    const sewn = sew(f.f.body, p.wears);
    const c = portrait(app.R, f.f, px);
    for (const m of sewn) m.geometry.dispose();
    f.dispose();
    album.set(key(p), c);
    got(p, copy(c));
  });
  return stop;
}
