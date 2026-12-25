// How many pictures from a key press to the first thing you see. The same battle is played twice, once with the key and once without: from the
// first picture on in which the two differ, the press is on the screen. Pictures are 1/60 s. The keys are real ones, sent to the browser.
//   node tools/look.mjs tools/scenes/stage-answer.mjs --out previews/stage
//   lean: more than 1 degree.   px: how far the Lil Ripper itself is from where it would have been, in a picture 1280 wide.   shape: squash, or the shield
const KEYS = { D: ['KeyD', 'd', 68], S: ['KeyS', 's', 83], Space: ['Space', ' ', 32], Shift: ['ShiftLeft', 'Shift', 16], E: ['KeyE', 'e', 69] }; // prettier-ignore
export default async ({ page, log, shot }) => {
  await page.play('title');
  await page.eval(`(async()=>{ const [{Local},{specOf},{SAMPLES}]=await Promise.all([import('/js/rip/sim/local.js'),import('/js/rip/parts/catalogue.js'),import('/js/rip/words.js')]);
    window.fresh=async()=>{ const seats=SAMPLES.slice(0,2).map((ripper,i)=>({person:['p01','p09'][i],ripper:{...ripper,bond:60}}));
      const s=new Local({seed:5,specs:seats.map(q=>specOf(q.ripper,{person:q.person,cord:'string'})),me:[0],bots:{}}); await rip.go('battle',{seats,session:s,me:0,seed:5,onEnd(){}}); };
    window.at=()=>{ const S=rip.screen.now,m=S.rippers[0],q=m.tilted.quaternion; return {x:m.root.position.x,z:m.root.position.z,tx:2*q.x,tz:2*q.z,sq:m.sq||0,ed:S.edges[0].mesh.scale.y,vx:S.session.battle.rippers[0].vx,vz:S.session.battle.rippers[0].vz}; };
    // into the middle of a fight: both in the bowl, far apart, this one with a run to the left
    window.set=(vx)=>{ const S=rip.screen.now,b=S.session.battle; for(let i=0;i<900&&!(b.phase===2&&b.phaseT>=30);i++) rip.step(1/60);
      const [r,o]=b.rippers; Object.assign(r,{x:-.1,z:-.3,vx,vz:0,y:b.land.y(-.1,-.3)}); Object.assign(o,{x:.2,z:.85,vx:0,vz:0,heat:0}); r.heat=.6; b.keepOld?.(); for(let i=0;i<6;i++) rip.step(1/60); }; })()`);
  const press = (type, [code, key, vk]) => page.send('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: vk, ...(type === 'keyDown' && key.length === 1 ? { text: key } : {}) }); // prettier-ignore
  const run = async (key, vx, pics) => {
    await page.eval('fresh()');
    await page.eval((v) => set(v), vx);
    const out = [];
    if (key) await press('keyDown', KEYS[key]);
    for (let i = 0; i < 24; i++) {
      out.push(await page.eval('rip.step(1/60),at()'));
      if (pics && [0, 1, 2, 4].includes(i)) await shot(`${pics}-${i + 1}`);
    }
    if (key) await press('keyUp', KEYS[key]);
    return out;
  };
  const still = { 0: await run('', 0), 1: await run('', 1.6) };
  const first = (f, a) => {
    const i = a.findIndex(f);
    return i < 0 ? '-' : i + 1;
  };
  for (const [name, key, k] of [
    ['steer', 'D', 0],
    ['steer against a run', 'D', 1],
    ['dash', 'Space', 0],
    ['guard', 'Shift', 0],
    ['special', 'E', 0],
  ]) {
    // prettier-ignore
    const a = await run(key, k * 1.6, process.env.PICS && k === 0 && name),
      d = a.map((q, i) => {
        const o = still[k][i];
        return { lean: Math.hypot(q.tx - o.tx, q.tz - o.tz) * 57.3, px: Math.hypot(q.x - o.x, q.z - o.z) * 520, shape: Math.abs(q.sq - o.sq) + Math.abs(q.ed - o.ed), v: Math.hypot(q.vx - o.vx, q.vz - o.vz) }; // prettier-ignore
      });
    log(name.padEnd(20), JSON.stringify({ lean: first((q) => q.lean > 1, d), px1: first((q) => q.px > 1, d), px5: first((q) => q.px > 5, d), px20: first((q) => q.px > 20, d), shape: first((q) => q.shape > 0.03, d), force: first((q) => q.v > 0.02, d), 'm/s after 6': +d[5].v.toFixed(2), 'after 21': +d[20].v.toFixed(2) })); // prettier-ignore
  }
};
