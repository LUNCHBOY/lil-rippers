// The big moments in one run, for a quick look at everything: title, hub, first spin, bench.
import start from './ui-start.mjs';
import menu from './ui-menu.mjs';
import saves from './ui-save.mjs';
import box from './ui-box.mjs';
const WHICH = { start, menu, saves, box };
export default async (o) => {
  for (const n of (process.env.PAGES || 'saves,menu,start,box').split(',')) await WHICH[n](o);
};
