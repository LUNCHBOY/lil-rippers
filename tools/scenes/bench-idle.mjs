// The Lil Ripper on the bench while nobody touches anything: a picture every third of a second, and how far the head goes and how often it blinks in
// half a minute.   node tools/look.mjs tools/scenes/bench-idle.mjs --size 1280x720 --out previews/idle      CORES=cat,unicorn   N=10 pictures each
import assert from 'node:assert/strict';
export default async ({ page, shot, wait, log }) => {
  const cores = (process.env.CORES || 'unicorn,hippo,giraffe,bee,crocodile').split(',');
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.play('title');
  for (const core of cores) {
    await page.eval(async (core) => {
      const { save } = await import('/js/rip/ui/deps.js'), { blank } = await import('/js/rip/words.js');
      rip.save = null;
      const S = save(), { idle } = (window.RM ||= (await import('/js/rip/model/ripper.js')).RipperMesh).prototype;
      window.RM.prototype.idle = function (on) { window.M = this; idle.call(this, on); };
      S.first('p02', { ...blank(), name: 'Pickle' });
      S.data.rippers[0].core = core; // first() only gives one of the three to start with
      S.data.stats && (S.data.settings.learned = { lesson: 1, battle: 1, house: 1, journal: 1, door: 1 });
      await rip.go('bench', { id: S.data.active });
    }, core);
    await page.run(3);
    await wait(300);
    for (let i = 0; i < +(process.env.N || 10); i++) await page.run(0.33), await shot(`${core}-${String(i).padStart(2, '0')}`);
    const q = await page.eval(() => {
      const far = [0, 0, 0];
      let blinks = 0, shut = false, glad = 0, step = 0, was = M.life.yaw;
      for (let i = 0; i < 1800; i++) {
        rip.step(1 / 60);
        const l = M.life;
        [l.yaw, l.nod, l.roll].forEach((v, k) => (far[k] = Math.max(far[k], Math.abs(v))));
        if (l.shut && !shut) blinks++;
        shut = l.shut;
        glad += l.glad / 60;
        step = Math.max(step, Math.abs(l.yaw - was));
        was = l.yaw;
      }
      return { core: M.is.core, alive: M.alive, far: far.map((v) => +v.toFixed(2)), blinks, glad: +glad.toFixed(1), step: +step.toFixed(3), err: rip.err };
    });
    log(core, JSON.stringify(q));
    assert.ok(q.core === core && q.alive && q.blinks > 6 && q.far[0] > 0.3 && q.far[0] < 1 && q.step < 0.12);
  }
  assert.deepEqual(page.errors, []);
};
