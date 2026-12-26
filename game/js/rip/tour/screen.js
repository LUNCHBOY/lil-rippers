// The tour as a screen. It covers everything, so the place you came from sleeps meanwhile.
//
//   app.go('tour')                               the map. { to: 'mexico' }: with that card in your hand
//   app.go('tour', { page: 'mexico', back })     the passport, open at a region, at 'me' or at 'creatures'. On to `back`, or to the map without one
//   app.go('tour', { page: 'alley', crest: true, back })   the crest of its Riplord comes down on it
//   app.go('tour', { stamp: 'mexico', back })    the stamp comes down. Then on to `back`, options for roam
//   app.go('tour', { stand: 'mexico', back })    the stand of a city
//   app.go('tour', { test: 'mexico' })           for whoever tests: that city is open, no battles needed. { riplord: true }: and its Riplord
//                                                waits at the bowl. As an address: /?screen=tour&opts={"test":"mexico","riplord":true}
import { shell } from '../ui/shell.js';
import { play } from '../ui/deps.js';
import { PLACES } from '../screens.js';
import { wipe } from '../roam/wipe.js';
import { arrive } from './arrive.js';
import { isCity, isRegion, test } from './cities.js';
import { load, tour } from './index.js';
import { styled } from './style.js';
import { attach } from './town.js';
export default (app) => {
  let P = null,
    M = null,
    B = null,
    slept = null,
    dead = false;
  const home = async (o) => {
    wipe.cover('#ffd56b');
    await app.go('roam', o || {});
    attach(app);
  };
  const screen = {
    async enter(o = {}) {
      if (o.test) test(o.test, o);
      await styled();
      // whom you have met is on the cards and in the passport
      await Promise.all([...new Set([...tour(app).stamps, tour(app).at, 'alley', o.stamp, o.stand, o.page, ...Object.keys(app.save?.data.tour.cities || {})])].filter(isRegion).map(load)); // prettier-ignore
      if (dead) return;
      slept = app.place;
      if (slept) slept.group.visible = false;
      P = shell(app, 'tour', { back: () => (M?.busy ? 0 : home(o.back)), over: true });
      P.root.classList.add('ttable');
      app.ui.replaceChildren(P.root);
      wipe.open(app);
      if (o.stand && isCity(o.stand)) {
        const m = await import('./stand.js');
        if (!dead)
          B = m.stand(app, P, {
            city: o.stand,
            things: o.goods,
            done: () => home(o.back || { at: o.stand, door: 'stand' }),
          });
        return;
      }
      if (o.stamp && isCity(o.stamp)) {
        const m = await import('./passport.js');
        if (!dead) B = m.passport(app, P, { page: o.stamp, stamp: true, done: () => home(o.back || { at: o.stamp }) });
        return;
      }
      if (o.page) await book(o.page, o);
      else await table(o.to || o.test);
    },
    update() {},
    leave() {
      dead = true;
      M?.leave();
      B?.leave?.();
      P?.leave();
      // the place comes back, unless another one has been put there meanwhile
      if (slept && app.place === slept) slept.group.visible = true;
    },
    get map() {
      return M;
    },
    get passport() {
      return B;
    },
  };
  async function table(to) {
    const m = await import('./map.js');
    if (dead) return;
    M = await m.map(app, P, { to, go, book: () => book() });
    P.on.alt = () => M.busy || book();
  }
  /** back: where whoever opened it stood. Without one it lies on the map. crest: it comes down now */
  async function book(page, { back, crest } = {}) {
    const m = await import('./passport.js');
    if (dead || B) return;
    play('open');
    B = m.passport(app, P, {
      page,
      crest,
      async done() {
        B?.leave?.();
        B = null;
        if (M) return M.focus();
        if (back) return home(back);
        await table();
      },
    });
  }
  /** the top has arrived. rect: where the postcard is */
  async function go(id, rect) {
    const T = tour(app),
      from = T.at;
    if (id === 'home') T.home();
    else if (!T.go(id).ok) return M.stay();
    const cover = arrive(app, id, rect);
    const place = id === 'home' ? 'alley' : id,
      // only fetched now, built when nothing is to be seen any more
      code = import(new URL(PLACES[place], new URL('../', import.meta.url))).catch(() => null);
    await cover.shut;
    await Promise.all([code, load(id)]);
    try {
      if (slept) slept.group.visible = true;
      slept = null;
      // unseen: a picture of it now would ask for all its paints one after the other. roam shows it when they are ready
      await app.visit(place, undefined, true);
    } catch (e) {
      console.warn(`${id}:`, e.message);
      if (from) app.save.data.tour.at = from;
      else T.home();
      slept = app.place;
      if (slept) slept.group.visible = false;
      cover.drop();
      if (!dead) M.stay();
      return;
    }
    if (dead) {
      // somebody else went on meanwhile: nobody would show it any more
      if (app.place) app.place.group.visible = true;
      return cover.drop();
    }
    await app.go('roam', { at: place });
    attach(app);
    wipe.gone();
    await cover.open();
  }
  return screen;
};
