// Faces for the passport: sharper than those in the menus, one after the other, so that nothing has to wait for them.
//   const stop = photos(app, [person], got)     got(person, canvas): a canvas of your own each time
import { portrait } from '../../ui/figure.js';
import { Person } from '../ui/people.js';
const album = new Map(),
  SIZE = 300;
const copy = (c) => {
  const d = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height });
  d.getContext('2d').drawImage(c, 0, 0);
  return d;
};
export function photos(app, people, got) {
  const late = people.filter((p) => {
    if (album.has(p.id)) got(p, copy(album.get(p.id)));
    return !album.has(p.id);
  });
  const stop = app.each(() => {
    const p = late.shift();
    if (!p) return stop();
    // the figure wants a colour of somebody, people of the cities have none
    const f = new Person(app, { colour: '#ff7a59', ...p }, 'cool');
    f.root.visible = true;
    const c = portrait(app.R, f.f, SIZE);
    f.dispose();
    album.set(p.id, c);
    got(p, copy(c));
  });
  return stop;
}
