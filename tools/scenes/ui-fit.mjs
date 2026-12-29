// Does every menu fit? Opens each one, tries it at many window sizes with small and large text, and lists text that is cut off, runs out of its
// button, lies under something else or over other text.   node tools/look.mjs tools/scenes/ui-fit.mjs --out previews/fit
//   ONLY=bench,shop   some of them     SIZE=814x430   one size     KIND=phone | desk   half of the sizes     PICS=1  a picture of each page where something is wrong
const PHONE = [[814, 430], [734, 343], [844, 390], [667, 331], [932, 430]],
  DESK = [[1280, 720], [1280, 800], [1920, 1080], [2560, 1080], [1024, 768]];
const only = process.env.ONLY?.split(','),
  kind = process.env.KIND || 'phone',
  SIZES = (kind === 'phone' ? PHONE : DESK).filter((s) => !process.env.SIZE || process.env.SIZE.split(',').includes(s.join('x')));
/** in the page: what does not fit, as short lines */
function misfits() {
  const W = innerWidth, H = innerHeight, out = [],
    say = (e) => `${e.closest('button,a,h1,h2,h3,p,li,label,dt,dd,span,b')?.className || e.className || e.tagName}`.slice(0, 26),
    layers = [...document.querySelectorAll('#ui .sheet, #ui .halt, #ui .pg, #ui .nveil')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })),
    sheet = layers.filter((e) => e.matches('.sheet,.nveil')).at(-1) || layers.at(-1),
    root = sheet || document.querySelector('#ui'),
    chrome = [...document.querySelectorAll('#ui .waybar:not([hidden]), #ui .corner')].filter((e) => e.checkVisibility({ opacityProperty: true })),
    seen = [];
  const walk = (r) => {
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n.data.trim(), e = n.parentElement;
      if (!t || !e || e.closest('svg,script,style,[aria-hidden=true] .shout') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const g = document.createRange();
      g.selectNodeContents(n);
      for (const q of g.getClientRects()) if (q.width > 1 && q.height > 1) seen.push({ e, t, q });
    }
  };
  walk(root);
  // on purpose: words only a screen reader says, letters that jump on their own, names that hang over the edge of a card, the map you pull along
  const meant = '.sr, .shout, .tmap, .play .nm, .slab.nm';
  for (let i = seen.length; i--; ) if (seen[i].e.closest(meant)) seen.splice(i, 1);
  chrome.filter((c) => !root.contains(c)).forEach(walk);
  const add = (k, s, d = '') => { const l = `${k}: "${s.t.slice(0, 28)}" (${say(s.e)}) ${d}`; if (!out.includes(l)) out.push(l); };
  const shown = [];
  for (const s of seen) {
    const { e, q } = s;
    let gone = false, cut = 0;
    for (let a = e; a && a !== document.documentElement; a = a.parentElement) {
      const c = getComputedStyle(a), b = a.getBoundingClientRect();
      const x = c.overflowX !== 'visible', y = c.overflowY !== 'visible';
      if (!x && !y) continue;
      if (c.textOverflow === 'ellipsis' && a.scrollWidth > a.clientWidth + 1) add('shortened', s);
      const rolls = /auto|scroll/.test(c.overflowY);
      if (/auto|scroll/.test(c.overflowX) && a.scrollWidth > a.clientWidth + 1 && (q.right > b.right || q.left < b.left)) { gone = 'rolled'; break; } // a shelf you push sideways
      if (y && (q.bottom <= b.top + 2 || q.top >= b.bottom - 2)) { gone = rolls ? 'rolled' : 'hidden'; break; }
      if (y && !rolls) cut = Math.max(cut, b.top - q.top - q.height * 0.18, q.bottom - b.bottom - q.height * 0.18);
      if (y && rolls && (q.bottom > b.bottom || q.top < b.top)) gone = 'edge';
      if (x) { const o = Math.max(b.left - q.left, q.right - b.right); if (o > 1.5) add('cut sideways', s, Math.round(o) + 'px by ' + say(a)); }
    }
    if (gone === 'hidden') { add('hidden', s); continue; }
    if (gone) continue;
    if (cut > 1.5) add('cut', s, Math.round(cut) + 'px');
    const o = Math.max(-q.left, q.right - W, -q.top - q.height * 0.18, q.bottom - H - q.height * 0.18);
    if (o > 0.5) { add('off the window', s, Math.round(o) + 'px'); if (o > q.width) continue; }
    const b = e.closest('button');
    if (b) { const r = b.getBoundingClientRect(), d = Math.max(r.left - q.left, q.right - r.right, r.top - q.top - q.height * 0.25, q.bottom - r.bottom - q.height * 0.25); if (d > 3) add('out of its button', s, Math.round(d) + 'px'); }
    // something else lies on it
    for (const [x, y] of [[q.left + 3, 0.5], [(q.left + q.right) / 2, 0.5], [q.right - 3, 0.5]]) {
      const h = document.elementFromPoint(x, q.top + q.height * y);
      if (!h || h === e || h.contains(e) || e.contains(h) || (b && b.contains(h))) continue;
      const u = h.closest('button,a,input,.waybar,.corner,.purse,.slab');
      if (u && !u.contains(e) && root.contains(e)) { add('under', s, 'by ' + (u.textContent.trim().slice(0, 16) || u.className)); break; }
    }
    shown.push(s);
  }
  for (let i = 0; i < shown.length; i++)
    for (let j = i + 1; j < shown.length; j++) {
      const a = shown[i], b = shown[j];
      if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const w = Math.min(a.q.right, b.q.right) - Math.max(a.q.left, b.q.left), h = Math.min(a.q.bottom, b.q.bottom) - Math.max(a.q.top, b.q.top);
      if (w > 3 && h > Math.min(a.q.height, b.q.height) * 0.4) add('over', a, `and "${b.t.slice(0, 20)}"`);
    }
  // buttons that are partly outside of the window, and two that lie on each other
  const bs = [...root.querySelectorAll('button,input'), ...chrome.flatMap((c) => (c.matches('button') ? [c] : [...c.querySelectorAll('button')]))].filter((b) => b.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && b.getBoundingClientRect().width);
  const rolled = (b) => { for (let a = b.parentElement; a; a = a.parentElement) { const c = getComputedStyle(a); if (/auto|scroll/.test(c.overflowY + c.overflowX) || a.matches('.tmap')) return true; } };
  for (const [i, b] of bs.entries()) {
    const r = b.getBoundingClientRect(), s = { e: b, t: b.textContent.trim() || b.getAttribute('aria-label') || b.type };
    if (!rolled(b) && (r.right > W + 2 || r.left < -2 || r.bottom > H + 2 || r.top < -2)) add('button off the window', s, `${Math.round(Math.max(r.right - W, -r.left, r.bottom - H, -r.top))}px`);
    for (const c of bs.slice(i + 1)) {
      if (rolled(b) !== rolled(c) || b.contains(c) || c.contains(b)) continue;
      const q = c.getBoundingClientRect(), w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
      if (b.matches('.well') && c.matches('.well')) continue; // these are drawn in perspective: only their boxes meet
      if (w > 6 && h > 6) add('buttons touch', s, `and "${(c.textContent.trim() || c.getAttribute('aria-label') || c.className).slice(0, 18)}" `);
    }
  }
  return out;
}
export default async ({ page, shot, wait, log }) => {
  let bad = 0;
  const all = new Map(),
    set = (w, h) => page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: kind === 'phone' }),
    text = (z) => page.eval((z) => (document.documentElement.style.setProperty('--z', z), document.documentElement.classList.toggle('bigtext', z > 1)), z); // as shell.js does
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (kind === 'phone') await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.play('title');
  if (kind === 'phone') await page.eval(() => dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' })));
  await page.eval(async () => {
    const { save } = await import('/js/rip/ui/deps.js'),
      { SAMPLES } = await import('/js/rip/words.js');
    rip.save = null;
    const S = save();
    for (let i = 0; i < 5; i++) S.first('p02', { ...SAMPLES[i % SAMPLES.length], ...(i === 0 && { name: 'Señor Rebotee' }) });
    S.data.coins = 123456;
    Object.assign(S.data.settings, { learned: { lesson: 1, battle: 1, house: 1, journal: 1, door: 1 }, film: 1 });
  });
  const Z = [1, 1.3]; // Text size: normal and the largest (settings.js)
  const fits = async (name, f, secs = 1, ms = 500) => {
    if (only && !only.some((o) => name === o || (o.endsWith('*') && name.startsWith(o.slice(0, -1))))) return;
    try {
      await set(...SIZES[0]);
      await text(1);
      if ((await f()) === false) return log(name, '- not reached');
      await page.run(secs);
      await wait(ms);
      let pic = false;
      for (const z of Z)
        for (const [w, h] of SIZES) {
          await set(w, h);
          await text(z);
          await page.run(0.1);
          await wait(160);
          const l = await page.eval(misfits);
          if (l.length) {
            for (const x of l) { const k = `${name} | ${x.replace(/\d+px/, '').trim()}`; all.set(k, [...(all.get(k) || []), `${w}x${h}${z > 1 ? ' large' : ''}`]); }
            bad++;
            if (process.env.PICS && !pic) (pic = true), await shot(`${name}-${w}x${h}${z > 1 ? '-large' : ''}`);
          }
        }
    } catch (e) {
      log(name, 'failed:', e.message.slice(0, 160));
    }
  };
  const click = (t) => page.eval((t) => {
      const b = [...document.querySelectorAll('#ui button')].reverse().find((q) => q.offsetParent && (q.textContent.trim() === t || (t[0] === '.' && q.matches(t))));
      b?.click();
      return !!b;
    }, t);
  await fits('title', () => page.play('title'));
  await fits('settings', () => click('Settings'), 0.4);
  await fits('controls', () => click('Controls'), 0.3);
  await fits('profile', () => click('Profile'), 0.3);
  await fits('menu', () => page.play('menu'));
  await fits('ready', () => click('Battle'), 0.5);
  await fits('box', () => page.play('box'));
  await fits('bench', () => page.play('bench'));
  await fits('bench-core', () => click('.slot:nth-child(2)'), 0.4);
  await fits('bench-cord', () => click('.slot:nth-child(5)'), 0.4);
  await fits('bench-poor', async () => (await page.eval(() => (rip.save.data.coins = 12)), await page.play('bench')));
  // every region finished: the upgrade can be bought, at each rarity
  const steps = (n) => page.eval(async (n) => {
    const { REGIONS } = await import('/js/rip/tour/cities.js'), D = rip.save.data;
    D.coins = 123456;
    for (const id of REGIONS) D.tour.cities[id] = { been: 1, beat: { [id + '-riplord']: 1 }, found: 1, done: 1, paid: 1, ticket: 1 };
    for (const r of D.rippers) for (const k in D.steps) D.steps[k][r[k]] = n;
  }, n);
  for (const n of [0, 1, 2, 3, 9]) await fits('bench-open-' + n, async () => (await steps(n), await page.play('bench')));
  await fits('bench-paint', () => click('Paint'), 0.5);
  await fits('bench-sticker', () => click('.t-paint .slot:nth-child(3)'), 0.4);
  await fits('bench-name', () => click('Name'), 0.5);
  await fits('shop', async () => (await page.play('shop'), await page.run(6)), 3); // Pom may be showing something new first: the shelves are away then
  await fits('shop-looks', () => click('.side'), 1.5);
  await fits('cup', () => page.play('cup'));
  await fits('cup-board', () => page.eval(() => { const b = document.querySelector('.ccup:not(.shut)'); b?.click(); return !!b; }), 3);
  await fits('online', () => page.play('online'));
  await fits('ranked', () => page.play('ranked'), 1, 2000);
  await fits('ranked-rewards', () => click('Rewards'), 0.4, 900);
  await fits('ranked-profile', () => click('Profile'), 0.4, 900);
  await fits('tour', () => page.play('tour'), 3, 2500);
  await fits('journal', () => page.play('tour', { page: 'alley' }), 2);
  await fits('passport', () => page.play('tour', { page: 'me' }), 2);
  await fits('stand', () => page.play('tour', { stand: 'mexico' }), 2);
  await fits('who', () => page.play('start', { change: true }));
  await fits('new-character', () => click('New character'), 0.6);
  await fits('maker', () => click('Skip'), 1);
  await fits('roam-menu', async () => (await page.play('roam'), await page.run(1), await page.key('Escape')), 0.6);
  await fits('friends', async () => {
    await page.play('roam');
    await page.eval(async () => {
      const { openFriends } = await import('/js/rip/ui/friends.js'),
        f = (id, name, person, o) => ({ id, name, person, place: 'mexico', ...o });
      openFriends(rip, { net: { current: () => ({ code: 'ABCDE', shared: true }), friends: () => [f('a', 'Sixteen letters!', 'p03', { doing: 'walk' }), f('b', 'Lou', 'p05', { doing: 'battle', watch: true })] } });
    });
  }, 0.6);
  await fits('invite', () => click('Invite friends'), 0.4);
  await fits('battle', async () => (await page.play('battle'), await page.run(3)), 0.2);
  await fits('pause', () => page.key('Escape'), 0.4);
  await fits('pause-settings', () => click('Settings'), 0.4);
  for (const [k, v] of all) log(`${k}   [${v.length === SIZES.length * Z.length ? 'every size' : v.join(', ')}]`);
  log(all.size ? `${all.size} things do not fit, on ${bad} of the pages and sizes tried` : 'everything fits');
};
