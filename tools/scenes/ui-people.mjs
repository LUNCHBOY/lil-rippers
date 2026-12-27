// All sixteen where you pick yourself, on the hub, and their portraits close by.  Clothes and hair must stay inside the picture
export default async ({ page, shot, wait }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  await page.play('start');
  await page.run(0.5);
  await wait(1500);
  for (let i = 0; i < (await page.eval("document.querySelectorAll('.names button').length")); i++) {
    await page.eval(`document.querySelectorAll('.names button')[${i}].focus()`);
    await wait(120);
    await page.run(0.9);
    await shot('people-' + String(i + 1).padStart(2, '0'));
  }
  await page.eval(`document.querySelector('.names').style.cssText='zoom:1.9;grid-template-columns:repeat(2,9.9rem);background:#1e1b45;z-index:9;top:0;left:0'`); // prettier-ignore
  await shot('people-faces');
};
