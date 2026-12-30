// Gate E (part 2) — Properly loaded Passport (with tour.css), Marseille Ferry/Fort, and Sailport Hall at 1280x800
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

export default async ({ page, wait, log }) => {
  await page.until('window.rip?.ready', 90000);
  await page.eval('rip.hold = true');

  // 1. Passport Stamps via real `tour` screen (loads tour.css cleanly via styled())
  await page.eval(async () => {
    await window.rip.go('tour', { page: 'me' });
  });
  await page.until('document.querySelector(".tpass .tbk") && document.querySelectorAll(".ttabs button").length === 14', 20000);
  await page.run(0.6);

  const passportCheck = await page.eval(() => {
    const tbk = document.querySelector('.tbk');
    const ttabs = document.querySelector('.ttabs');
    const tpages = document.querySelector('.tpages');
    const tabs = [...document.querySelectorAll('.ttabs button')];
    const places = [...document.querySelectorAll('.tpass .place')];
    const badAngles = places
      .map((p) => ({ label: p.getAttribute('aria-label'), r: p.style.getPropertyValue('--r') }))
      .filter((x) => !x.r || /undefined/i.test(x.r));
    const tbkRect = tbk?.getBoundingClientRect();
    const tabsOut = tbkRect ? tabs.filter((t) => t.getBoundingClientRect().bottom > tbkRect.bottom + 2 || t.getBoundingClientRect().top < tbkRect.top - 2).length : -1;
    const stampsOut = tbkRect ? places.filter((p) => p.getBoundingClientRect().bottom > tbkRect.bottom + 2 || p.getBoundingClientRect().right > tbkRect.right + 2).length : -1;
    return {
      tabCount: tabs.length,
      placeCount: places.length,
      angles: places.map((p) => p.style.getPropertyValue('--r')),
      badAngles,
      tabsOutOfTbk: tabsOut,
      stampsOutOfTbk: stampsOut,
      tbkRect: tbkRect ? { w: Math.round(tbkRect.width), h: Math.round(tbkRect.height), top: Math.round(tbkRect.top), bottom: Math.round(tbkRect.bottom) } : null,
      tbkOverflow: tbk ? { sw: tbk.scrollWidth, cw: tbk.clientWidth, sh: tbk.scrollHeight, ch: tbk.clientHeight } : null,
      ttabsOverflow: ttabs ? { sw: ttabs.scrollWidth, cw: ttabs.clientWidth, sh: ttabs.scrollHeight, ch: ttabs.clientHeight } : null,
      tpagesOverflow: tpages ? { sw: tpages.scrollWidth, cw: tpages.clientWidth, sh: tpages.scrollHeight, ch: tpages.clientHeight } : null,
    };
  });
  log('PASSPORT STAMPS: ' + JSON.stringify(passportCheck));
  await savePng(page, 'passport-stamps');

  // 2. Marseille Ferry Helmsman & Fort Terrace (unlock via tour test hook & visit real city)
  await page.eval(async () => {
    await window.rip.visit('marseille');
    await window.rip.go('roam', { at: 'marseille' });
  });
  await page.until('window.rip?.place?.name === "marseille"', 45000);
  await page.run(1.0);

  const marsInfo = await page.eval(() => ({ place: window.rip.place?.name, cam: window.rip.cam?.position?.toArray() }));
  log('MARSEILLE LOADED: ' + JSON.stringify(marsInfo));

  // Clear any UI overlay so 3D scene is clearly visible
  await page.eval(() => {
    document.querySelector('#ui')?.style && (document.querySelector('#ui').style.opacity = '0');
    const cam = window.rip.cam;
    // FERRY lies along x=-8.5, z=-5.55..9.55, y=-0.12
    cam.position.set(-2.2, 2.3, -1.0);
    cam.lookAt(-8.5, 0.9, -4.5);
    cam.updateMatrixWorld(true);
    window.rip.R.render(window.rip.scene, cam);
  });
  await savePng(page, 'marseille-ferry');

  await page.eval(() => {
    const cam = window.rip.cam;
    // Fort Terrace: x0=-36.6, x1=-27, z0=-29.5, z1=-11.3, FORT=4.6
    cam.position.set(-19.0, 7.2, -7.5);
    cam.lookAt(-31.8, 4.9, -18.5);
    cam.updateMatrixWorld(true);
    window.rip.R.render(window.rip.scene, cam);
  });
  await savePng(page, 'marseille-fort');

  // 3. Sailport Championship Hall
  await page.eval(async () => {
    await window.rip.visit('sailport');
    await window.rip.go('roam', { at: 'sailport' });
  });
  await page.until('window.rip?.place?.name === "sailport"', 45000);
  await page.run(1.2);
  const sailInfo = await page.eval(() => ({ place: window.rip.place?.name, cam: window.rip.cam?.position?.toArray() }));
  log('SAILPORT LOADED: ' + JSON.stringify(sailInfo));

  await page.eval(() => {
    const cam = window.rip.cam;
    cam.position.set(0, 4.6, 15.5);
    cam.lookAt(0, 1.8, -2);
    cam.updateMatrixWorld(true);
    window.rip.R.render(window.rip.scene, cam);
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
