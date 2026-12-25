// What moving everybody costs in a place: script time a picture, time for one new pose, and how often each person in the picture gets one.
//   AT=alley node tools/look.mjs tools/scenes/anim-cost.mjs        SECS=10: how long to measure
// The people share a purse of milliseconds (SPEND in rip/folk/folk.js): when a pose gets dearer there are fewer of them, not more milliseconds
export default async ({ page, log }) => {
  const at = process.env.AT || 'alley';
  await page.play();
  await page.eval(async () => {
    const S = rip.save;
    if (!S.data.rippers.length) S.first('p01', { core: 'cat', name: 'Biscuit' });
    S.data.settings.folk = {};
    const { Animator } = await import('/js/anim/animator.js'),
      { Person } = await import('/js/rip/folk/person.js'),
      A = (window.A = { on: false, pose: [0, 0], asked: 0, got: 0, each: new Map(), ms: [], bones: [0, 0] }),
      timed = (o, k, sum) => {
        const f = o[k];
        o[k] = function (...a) {
          if (!A.on) return f.apply(this, a);
          const t = performance.now(),
            r = f.apply(this, a);
          sum[0] += performance.now() - t;
          sum[1]++;
          return r;
        };
      };
    timed(Animator.prototype, 'update', A.pose);
    window.bones = (p) => timed(Object.getPrototypeOf(p), 'update', A.bones);
    const f = Person.prototype.turnFor;
    Person.prototype.turnFor = function (purse) {
      const r = f.call(this, purse);
      if (A.on) {
        const e = A.each.get(this) || A.each.set(this, { got: 0, of: 0, last: 0, gap: 0 }).get(this);
        e.of++;
        if (r) e.got++, (e.gap = Math.max(e.gap, e.of - e.last)), (e.last = e.of);
      }
      return r;
    };
  });
  await page.eval((at) => void rip.go('roam', { at }), at);
  for (let i = 0; i < 200 && !(await page.eval((at) => rip.place?.name === at && !!rip.screen?.me, at)); i++) await page.run(0.05); // prettier-ignore
  for (let i = 0; i < 400 && (await page.eval(async () => (await import('/js/rip/roam/wipe.js')).wipe.on)); i++)
    await page.run(0.05);
  await page.run(1.5);
  await page.run(4, 'rip.screen.view.yaw += 0.027');
  log(
    at,
    await page.eval(
      (n) => {
        const s = rip.screen,
          fo = s.folk,
          up = fo.update;
        let skin = null;
        rip.scene.traverse((o) => (skin ||= o.isSkinnedMesh && o.skeleton));
        if (skin) window.bones(skin);
        fo.update = function (...a) {
          const t = performance.now();
          up.apply(this, a);
          A.ms.push(performance.now() - t);
        };
        A.on = true;
        for (let i = 0; i < n; i++) (s.view.yaw += 0.01), rip.step(1 / 60);
        A.on = false;
        delete fo.update;
        const m = [...A.ms].sort((a, b) => a - b),
          q = (k) => m[Math.floor((m.length - 1) * k)].toFixed(2),
          e = [...A.each.values()].filter((x) => x.of > 30),
          r = e.map((x) => x.got / x.of).sort((a, b) => a - b),
          near = (x) => (x * 100).toFixed(0) + '%';
        return `${fo.people.length} people, ${n} pictures. All of them, ms a picture: mean ${(m.reduce((a, b) => a + b, 0) / n).toFixed(2)} middle ${q(0.5)} worst in 20 ${q(0.95)} | one pose ${(A.pose[0] / A.pose[1]).toFixed(3)} ms, ${(A.pose[1] / n).toFixed(2)} poses a picture (you too) | bones for drawing ${(A.bones[0] / A.bones[1]).toFixed(3)} ms, ${(A.bones[1] / n).toFixed(1)} a picture | in the picture a person gets a new pose in ${near(e.reduce((a, x) => a + x.got, 0) / e.reduce((a, x) => a + x.of, 0))} of the pictures; the ones worst off ${r.slice(0, 3).map(near).join(' ')}; longest wait ${Math.max(...e.map((x) => x.gap))} pictures | purse says ${fo.purse.cost.toFixed(2)}`;
      },
      60 * +(process.env.SECS || 10),
    ),
  );
};
