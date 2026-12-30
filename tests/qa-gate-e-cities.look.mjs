// Gate E (part 3) — Marseille Ferry Helmsman, Fort Terrace, and Sailport Championship Hall at 1280x800
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('previews/steam-qa');
fs.mkdirSync(outDir, { recursive: true });
const saved = [];

async function savePng(page, name) {
  const r = await page.send('Page.captureScreenshot', { format: 'png' });
  const f = path.join(outDir, `${name}.png`);
  fs.writeFileSync(f, Buffer.from(r.data, 'base64'));
  saved.push(f);
  console.log('SAVED PNG: ' + f);
}

async function arriveCity(page, cityId, log) {
  await page.eval((id) => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    rip.save.data.tour = {
      v: 1,
      at: id,
      cities: { [id]: { been: 1, found: 0, done: 0, beat: {} } },
    };
    window.T0 = performance.now();
    void rip.go('roam', { at: id });
  }, cityId);
  for (let i = 0; i < 400 && !(await page.eval(() => !!rip.screen?.me)); i++) await page.run(0.05);
  const covered = () => page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on);
  for (let i = 0; i < 400 && (await covered()); i++) await page.run(0.1);
  const t = await page.eval(() => Math.round(performance.now() - T0));
  log(`${cityId} arrived in ${t} ms`);
  await page.run(0.6);
}

export default async ({ page, log }) => {
  await page.play();

  // 1. Marseille Ferry Helmsman & Fort Terrace
  await arriveCity(page, 'marseille', log);
  await page.eval(async () => {
    const { body, view } = rip.screen;
    document.querySelector('#ui')?.style && (document.querySelector('#ui').style.opacity = '0');
    // Ferry & helmsman look (matching marseille-look.mjs)
    body.put(-3.4, 0, -10.2, 0);
    view.snap();
    for (let k = 0; k < 20; k++) rip.step(1 / 60);
    rip.R.setLens(46, 0);
    rip.cam.position.set(-4.2, 2.0, -8.8);
    rip.cam.lookAt(-8.5, 0.85, -5.4);
    rip.cam.updateMatrixWorld();
    rip.focus.position.set(-8.5, 0.85, -5.4);
    rip.R.render(0.0001, rip.focus);
  });
  await savePng(page, 'marseille-ferry');

  await page.eval(async () => {
    const { body, view } = rip.screen;
    // Fort terrace view
    body.put(-32.4, 4.6, -13.4, 0.9);
    view.yaw = 0.9;
    view.pitch = -0.05;
    view.snap();
    for (let k = 0; k < 20; k++) rip.step(1 / 60);
    rip.R.setLens(52, 0);
    rip.cam.position.set(-21.0, 7.6, -9.2);
    rip.cam.lookAt(-31.5, 4.9, -19.0);
    rip.cam.updateMatrixWorld();
    rip.focus.position.set(-31.5, 4.9, -19.0);
    rip.R.render(0.0001, rip.focus);
  });
  await savePng(page, 'marseille-fort');

  // 2. Sailport Championship Hall
  await arriveCity(page, 'sailport', log);
  await page.eval(async () => {
    const { body, view } = rip.screen;
    document.querySelector('#ui')?.style && (document.querySelector('#ui').style.opacity = '0');
    body.put(0, 0, 12.5, 0);
    view.snap();
    for (let k = 0; k < 25; k++) rip.step(1 / 60);
    rip.R.setLens(56, 0);
    rip.cam.position.set(0, 5.2, 16.0);
    rip.cam.lookAt(0, 1.8, -4.0);
    rip.cam.updateMatrixWorld();
    rip.focus.position.set(0, 1.8, -4.0);
    rip.R.render(0.0001, rip.focus);
  });
  await savePng(page, 'sailport-hall');

  const allExt = await page.eval(() =>
    performance
      .getEntriesByType('resource')
      .map((r) => r.name)
      .filter((u) => /^https?:\/\//i.test(u) && !/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\//i.test(u)),
  );
  log('ALL EXTERNAL REQUESTS: ' + JSON.stringify([...new Set(allExt)]));
  log('SAVED FILES: ' + JSON.stringify(saved));
};
