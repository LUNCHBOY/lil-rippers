// The three who came first: standing, looking, answering
export default async ({ page, shot, log }) => {
  await page.play('empty');
  await page.eval(async () => {
    rip.ui.replaceChildren();
    const { Folk } = await import('/js/rip/folk/folk.js');
    window.me = { x: 0, y: 0, z: 1.5, yaw: Math.PI };
    window.folk = new Folk(rip, rip.place, { me: 'p01' });
    rip.R.setLens(50, 0);
    rip.cam.position.set(0, 1.5, 3.4);
    rip.cam.lookAt(0, 0.9, -1.5);
  });
  await page.run(1, 'folk.update(1/60, me)');
  await shot('first');
  log(await page.eval('JSON.stringify([folk.near({x:-1.2,z:-0.8,yaw:Math.PI}), folk.talk("p02")])'));
};
