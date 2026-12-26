// Play the same notes the player sees on the card. Each strike uses
// either the numbered shortcut or a real pointer event on a projected bar.
export default async ({ page, log, shot }) => {
  await page.play();
  await page.eval(async () => {
    if (!rip.save.data.rippers.length) rip.save.first('p04', { core: 'cat', name: 'Biscuit' });
    await rip.go('roam', { at: 'met' });
  });
  await page.run(0.7);
  await page.eval(async () => {
    const g = rip.place.secrets.list.find(q => q.id === 'met.tune');
    const [x, y, z] = g.o.at;
    rip.screen.body.put(x, y - 0.8, z, 0);
    const { PLACE } = await import('/js/rip/cities/met/tune.js');
    window.recital = { g, place: PLACE, heard: [], round: 0, taps: 0, wait: 0 };
    g.begin();
  });
  await page.run(1.1);
  await shot('listen');
  for (let i = 0; i < 4; i++) {
    const state = await page.eval(async () => {
      const q = window.recital, g = q.g;
      const names = ['cat','goose','top','owl','fish','horse'];
      for(let f=0; f<720 && g.on && !g.api.over; f++) {
        const card = document.querySelector('.round').innerText;
        const match = /Watch · (\d)\/\d · (\w+)/.exec(card);
        if(match && +match[1] > q.heard.length) q.heard.push(names.indexOf(match[2]));
        if (g.text === 'Strike' && --q.wait <= 0 && q.heard.length) {
          const i = q.heard.shift();
          if (i < 0) throw Error(card);
          if (q.round % 2) {
            const p = rip.cam.position.clone().set(q.place.x + (2.5 - i) * 0.33, q.place.y + 0.74, q.place.z).project(rip.cam);
            const data = {bubbles:true, cancelable:true, pointerType:'touch', pointerId:45, clientX:(p.x+1)*innerWidth/2, clientY:(1-p.y)*innerHeight/2};
            const cv = rip.R.r.domElement;
            for (const t of ['pointerdown','pointerup']) cv.dispatchEvent(new PointerEvent(t, data));
          } else for (const t of ['keydown','keyup']) dispatchEvent(new KeyboardEvent(t, {code:'Digit'+(i+1), bubbles:true}));
          q.wait = 17;
          q.taps++;
        }
        rip.step(1 / 60);
        if(f%25===24) await new Promise(r=>setTimeout(r));
        if (q.taps === [3,7,12,18][q.round]) { q.round++; break; }
      }
      return [q.taps, g.api?.points, g.api?.won, document.querySelector('.round')?.innerText];
    });
    log('reply', state);
    if (state[0] !== state[1] || state[0] !== [3,7,12,18][i] || (i === 3 && !state[2])) throw Error('Recital input');
    if(i===0 || i===3) await shot('reply-'+i);
  }
};