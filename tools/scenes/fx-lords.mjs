// The name of every Riplord across the picture, at the moment it is read, and how much air there is between its lines (pixels between the letters).
//   node tools/look.mjs tools/scenes/fx-lords.mjs --out previews/fx/lords        SIZE of the picture: --size 844x390
import { again } from './fx-again.mjs';
export default again(async ({ page, shot, log }, done) => {
  await page.play();
  const all = [['alley', 'Tomoe Hayashi'], ['malibu', 'Marisol Reyes'], ['cuando', 'Inonge Mubita'], ['orem', 'Dale Whitlock'], ['mexico', 'Xóchitl Ibarra'], ['anatolia', 'Nermin Usta'], ['marseille', 'Zohra Benali']]; // prettier-ignore
  for (const [place, name] of all) {
    if (done.has(place)) continue;
    await page.eval(
      async (place, name) => {
        const { blank } = await import('/js/rip/words.js'),
          { region } = await import('/js/rip/tour/cities.js'),
          person = (await import('/js/rip/folk/neighbours.js')).RIPLORD,
          R = region(place),
          ripper = { ...blank(), id: 'Two', core: 'fox', name: 'Yoimatsuri' };
        await rip.go('battle', { seats: [{ person: 'p01', ripper: { ...blank(), id: 'One', core: 'cat' } }, { person, name, ripper }], me: 0, seed: 5, skill: 0, arena: R.arena, riplord: { place, region: R.name, name, colour: R.colour, person } }); // prettier-ignore
        window.S = rip.screen.now;
      },
      place,
      name,
    );
    await page.run(1.45);
    log(place, name, await page.eval(() => JSON.stringify(S.fx.letters.all.filter((w) => w.on).map((w) => { const q = [...w.root.querySelectorAll('i')].map((e) => e.getBoundingClientRect()); return { text: w.root.textContent, top: Math.round(Math.min(...q.map((r) => r.top))), bottom: Math.round(Math.max(...q.map((r) => r.bottom))), left: Math.round(Math.min(...q.map((r) => r.left))), right: Math.round(Math.max(...q.map((r) => r.right))) }; })))); // prettier-ignore
    await shot('.' + place);
    done.add(place);
  }
});
