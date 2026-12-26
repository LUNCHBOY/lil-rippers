// Exercise the live mixer as well as the offline cue measurements in fx-sound.
import assert from 'node:assert/strict';
export default async ({ page, log }) => {
  await page.play('title');
  await page.eval(async () => {
    const { open } = await import('/js/rip/fx/speaker.js');
    const a = open();
    await a.A.resume();
    await a.ready;
  });
  const read = () =>
    page.eval(async () => {
      const { parts } = await import('/js/rip/fx/speaker.js');
      const a = parts();
      await Promise.all([a.music.region.ready, a.music.fight?.ready]);
      return [
        a.music.region.level,
        a.music.fight?.level ?? 0,
        a.loud,
        Object.keys(a.samples).length,
        a.battle?.hum?.length || 0,
      ];
    });
  const home = await read();
  log('title', home);
  assert(home[0] > 0 && !home[1] && home[3] >= 60);
  await page.play('battle', { seats: [{ person: 'p04' }, { person: 'p07' }], me: -1, seed: 11, skill: 0.8 });
  await page.run(5);
  const fight = await read();
  log('battle', fight);
  assert(!fight[0] && fight[1] > 0 && fight[4] === 2);
  await page.eval('rip.save.data.settings.music=0');
  await page.run(0.1);
  assert.deepEqual((await read()).slice(0, 3), [0, 0, 1]);
  await page.eval('rip.save.data.settings.music=1; rip.save.data.settings.sound=0');
  await page.play('title');
  const after = await read();
  log('returned', after);
  assert.deepEqual(after, [home[0], 0, 0, home[3], 0]);
  const report = await page.eval(async () => {
    const { parts } = await import('/js/rip/fx/speaker.js');
    const { CITIES } = await import('/js/rip/screens.js');
    const { battles, regionTrack } = await import('/js/rip/fx/music.js');
    const m = parts().music;
    const loaded = [];
    for (const city of CITIES) {
      m.mix(city, null, 1);
      await m.region.ready;
      if (!m.region.src?.loop || m.region.name !== regionTrack(city)) throw Error(city);
      loaded.push(m.region.name);
    }
    m.rotation.bag = [];
    for (let i = 0; i < battles.length; i++) {
      const match = {};
      m.mix('anatolia', match, 1);
      await m.fight.ready;
      const deck = m.fight;
      m.mix('anatolia', match, 1);
      if (!deck.src?.loop || m.fight !== deck || m.region.level !== 0) throw Error(deck.name);
      loaded.push(deck.name);
      m.mix('anatolia', null, 1);
    }
    // a place without a track of its own plays the one of the house
    return { loaded, want: new Set([...CITIES.map(regionTrack), ...battles]).size };
  });
  log('decoded loops', report.loaded);
  assert.equal(new Set(report.loaded).size, report.want);
  assert.equal(page.errors.length, 0);
};
