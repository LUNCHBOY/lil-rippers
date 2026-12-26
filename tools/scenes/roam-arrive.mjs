// How long from the map until you stand in a city, over a line like a friend's: everything has to be fetched, and it is far away.
//   AT=mexico,cuando LOOK=600 NET=150,1200 node tools/look.mjs tools/scenes/roam-arrive.mjs
// LOOK: how long the postcard is looked at before Go, in ms. NET: milliseconds there and back, and KB/s. Nothing of the game is kept by the browser.
// Counted from Go: `cover` the postcard is all there is, `files` the last file is here, `built` the place stands, `there` the picture opens.
// still: the longest time without a new picture while the top runs over the map, and after the picture has opened
import fs from 'node:fs';
import { far } from './tour-map.mjs';
const list = (process.env.AT || 'mexico').split(','),
  LOOK = +(process.env.LOOK ?? 600),
  [LAG, KBS] = (process.env.NET || '150,1200').split(',').map(Number);
export default async ({ page, log, shot, wait }) => {
  const t0 = Date.now(),
    tell = (t) => process.env.TELL && log(`${((Date.now() - t0) / 1000).toFixed(1)} ${t}`);
  for (const [n, at] of list.entries()) {
    await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await page.send('Network.enable');
    await page.send('Network.clearBrowserCache');
    // the server takes us for somebody from outside: small files, as friends get them
    await page.send('Network.setExtraHTTPHeaders', {
      headers: { 'x-forwarded-for': '10.1.1.1' },
    });
    await page.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); // prettier-ignore
    await page.goto('/?n=' + n);
    await page.until('window.rip?.ready', 90000);
    tell('ready');
    await page.eval(far(4));
    tell('save');
    await page.eval(`rip.save.data.tour.at = '${at === 'mexico' ? 'orem' : 'mexico'}'`);
    await page.eval(`rip.go('tour', {})`);
    await page.until(`rip.screen?.map && !document.querySelector('.roam-wipe')`);
    tell('map');
    await wait(2500);
    await page.send('Network.emulateNetworkConditions', { offline: false, latency: LAG, downloadThroughput: KBS * 1024, uploadThroughput: KBS * 1024 }); // prettier-ignore
    if (process.env.PROF) await page.send('Profiler.enable'), await page.send('Profiler.setSamplingInterval', { interval: 1000 }), await page.send('Profiler.start'); // prettier-ignore
    const got = await page.eval(
      async (at, LOOK, all) => {
        const now = () => performance.now(),
          M = {},
          mark = (k) => (M[k] ??= now()),
          pics = [],
          visit = rip.visit;
        performance.setResourceTimingBufferSize(3000);
        performance.clearResourceTimings();
        rip.visit = async (...a) => (mark('ask'), await visit(...a), mark('built'));
        let on = true;
        const beat = (t) => (pics.push(now()), on && requestAnimationFrame(beat));
        requestAnimationFrame(beat);
        const card = document.querySelector(`.tcard[data-id="${at}"]`);
        card.focus({ preventScroll: true });
        await new Promise((r) => setTimeout(r, LOOK));
        mark('go');
        const see = new MutationObserver(() => {
          const a = document.querySelector('.tarrive');
          if (a) mark('cover');
          if (a?.classList.contains('in')) mark('there');
        });
        see.observe(document.body, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['class'],
        });
        rip.screen.map.travel(at);
        while (!M.there && now() - M.go < 45000) await new Promise((r) => setTimeout(r, 30));
        await new Promise((r) => setTimeout(r, 1800));
        on = false;
        see.disconnect();
        rip.visit = visit;
        const L = performance
            .getEntriesByType('resource')
            .filter((e) => e.startTime < M.there && !/^data:|^blob:/.test(e.name)),
          still = (a, b) => {
            let m = 0;
            for (let i = 1; i < pics.length; i++)
              if (pics[i] > a && pics[i - 1] < b) m = Math.max(m, pics[i] - pics[i - 1]);
            return Math.round(m);
          },
          code = L.filter((e) => /\.js/.test(e.name));
        // steps of the chain: a file asked for only after another one had come
        let steps = 0,
          t = 0;
        for (const e of [...code].sort((a, b) => a.startTime - b.startTime)) if (e.startTime >= t - 1) steps++, (t = Math.min(...code.filter((q) => q.startTime >= e.startTime - 1).map((q) => q.responseEnd))); // prettier-ignore
        const s = (k) => +((M[k] - M.go) / 1000).toFixed(2);
        return { place: rip.place?.name, seen: rip.place?.group.visible, cover: s('cover'), files: +((Math.max(M.go, ...code.map((e) => e.responseEnd)) - M.go) / 1000).toFixed(2), ask: s('ask'), built: s('built'), there: s('there'), n: code.length, steps, others: L.length - code.length, kb: Math.round(L.reduce((a, e) => a + e.transferSize, 0) / 1024), way: still(M.go, M.cover), open: still(M.there, M.there + 1500), names: (all === 'all' ? L : code).map((e) => [Math.round(e.startTime - M.go), Math.round(e.responseEnd - M.go), e.name.replace(/^.*\/js\//, '')]) }; // prettier-ignore
      },
      at,
      LOOK,
      process.env.FILES || '',
    );
    if (process.env.PROF)
      fs.writeFileSync(`${process.env.PROF}-${at}.json`, JSON.stringify((await page.send('Profiler.stop')).profile));
    const { names, ...g } = got;
    log(at.padEnd(10), `there ${g.there.toFixed(2)} s  cover ${g.cover}  files ${g.files}  ask ${g.ask}  built ${g.built}  code ${g.n} in ${g.steps} steps, others ${g.others}, ${g.kb} KB  still ${g.way} / ${g.open} ms  ${g.place} ${g.seen}`); // prettier-ignore
    if (process.env.FILES) for (const f of names) log('  ', f.join(' '));
    if (process.env.PIC) await shot(`arrive-${at}`);
  }
};
