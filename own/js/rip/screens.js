// Every screen of the game, by name. A screen is a module with a default export:
//   export default (app) => ({ enter(opts), update(dt), leave() })      each may be missing. enter may be async
// app.go('shop', { ... }) leaves the old one and enters the new one. In the browser: /?screen=shop
// A module that is not there yet, or that breaks, shows a plain sheet that says so, and nothing else stops working.
export const SCREENS = {
  title: './ui/title.js', // logo, Play, Online, Settings
  start: './ui/start.js', // the very first time: who are you, make a Lil Ripper, name it
  opening: './intro/opening.js', // once, straight after that: the film of what is to come, with you in it. { next }
  hub: './roam/roam.js', // where the game is at home: walking about, { at: 'alley' | 'home' | a city, door }. Esc opens the quick menu
  roam: './roam/roam.js', // the same screen by its own name
  menu: './ui/hub.js', // the same things as one plain page, without walking
  box: './ui/box.js', // every Lil Ripper you own
  bench: './ui/bench.js', // swap parts, paint, name: { id }
  shop: './shop/shop.js',
  battle: './stage/battle.js', // { session, seats: [{ person, blade, cord, name }, ..], me, onEnd(result) }
  finals: './tour/finals.js', // the World Championship in Sailport
  cup: './cup/screen.js', // { cup: 'alley' }
  online: './net/screen.js',
  ranked: './net/ranked.js', // the two leagues: standings, and looking for a battle
  tour: './tour/screen.js', // the map of the world: { to: 'mexico' }. See docs/TOUR.md
};
/** the cities of the World Tour, in the order they are printed on the map. Only one of them is kept in memory */
export const CITIES = ['mexico', 'orem', 'malibu', 'anatolia', 'timp', 'leshan', 'cuando', 'marseille', 'seattle', 'met', 'cincinnati'];
/** where you can be: modules with a default export (R, app) => place. See app.visit in main.js */
// Sailport hosts the championship. Only the qualifying cities have local journal pages.
export const FINAL = 'sailport';
export const DESTINATIONS = [...CITIES, FINAL];
export const PLACES = {
  home: './home/home.js',
  alley: './alley/alley.js',
  ...Object.fromEntries(DESTINATIONS.map((id) => [id, `./cities/${id}/city.js`])),
};
/** screens that always happen in one place. The others stay where you are, or go where { at } says */
export const AT = { title: 'home', start: 'home', opening: 'home', menu: 'home', box: 'home', bench: 'home' };
