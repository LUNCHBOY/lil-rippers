// Travels from one place to the next in one session and takes a picture in each: whatever only breaks on the second one is seen here.
//   AT=seattle,cincinnati node tools/look.mjs tools/scenes/two-places.mjs --out previews/two-places
import { arrive } from './timp-look.mjs';
export default async ({ page, shot, log }) => {
  for (const [i, id] of (process.env.AT || 'seattle,cincinnati').split(',').entries()) {
    await arrive(page, log, id);
    await page.run(2);
    await shot(i + '-' + id);
    log(id, 'errors so far:', page.errors.length, JSON.stringify(page.errors.slice(0, 1)).slice(0, 300));
  }
};
