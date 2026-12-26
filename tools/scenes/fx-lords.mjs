// The name of every Riplord across the picture, at the moment it is read, and how much air there is between its lines (pixels between the letters).
//   node tools/look.mjs tools/scenes/fx-lords.mjs --out previews/fx/lords        SIZE of the picture: --size 844x390
import { again } from './fx-again.mjs';
export default again(async ({ page, shot, log }, done) => {
  await page.play();
  const all = await page.eval(async () => ['alley', ...(await import('/js/rip/tour/cities.js')).CITIES]);
  for (const place of all) {
    if (done.has(place)) continue;
    const name = await page.eval(
      async (place) => {
        const { blank } = await import('/js/rip/words.js'),
          { region } = await import('/js/rip/tour/cities.js'),
          path = place === 'alley' ? 'folk/neighbours' : 'cities/' + place + '/people',
          person = (await import('/js/rip/' + path + '.js')).RIPLORD,
          name = person.name,
          R = region(place),
          ripper = person.rival.ripper;
        await rip.go('battle', { seats: [{ person: 'p01', ripper: { ...blank(), id: 'One', core: 'cat' } }, { person, name, ripper }], me: 0, seed: 5, skill: 0, arena: R.arena, riplord: { place, region: R.name, name, colour: R.colour, person } }); // prettier-ignore
        window.S = rip.screen.now;
        return name;
      },
      place,
    );
    await page.run(1.45);
    log(place, name, await page.eval(() => JSON.stringify(S.fx.letters.all.filter((w) => w.on).map((w) => { const q = [...w.root.querySelectorAll('i')].map((e) => e.getBoundingClientRect()); return { text: w.root.textContent, top: Math.round(Math.min(...q.map((r) => r.top))), bottom: Math.round(Math.max(...q.map((r) => r.bottom))), left: Math.round(Math.min(...q.map((r) => r.left))), right: Math.round(Math.max(...q.map((r) => r.right))) }; })))); // prettier-ignore
    await shot('.' + place);
    done.add(place);
  }
});
