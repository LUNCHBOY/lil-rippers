// Travels back and forth between places: only one city may stay loaded (the third number must not grow)
export default async ({ page, log }) => {
  await page.play('title');
  for (const id of ['alley', 'mexico', 'orem', 'mexico', 'alley', 'home', 'orem', 'mexico', 'orem']) {
    log(id, JSON.stringify(await page.eval(async (d) => {
      await rip.visit(d);
      await new Promise((f) => setTimeout(f, 300));
      const R = rip.R, i = (R.gl || R.renderer || R.three)?.info;
      return [rip.place.name, rip.place.group.parent === R.scene, R.scene.children.length, i?.memory?.geometries];
    }, id)));
    await page.run(0.1);
  }
};
