// The ten of the Riplords for the pictures: put among the others here, whether the game knows them already or not
import { setup } from './model-lib.mjs';
export const bosses = async (page) => {
  await page.play('none');
  await page.eval(() => window.L?.clear()); // when several scenes run one after the other
  await setup(page);
  await page.eval(async () => {
    const at = (f) => import(`/js/rip/model/${f}.js`),
      [G, K, C, S, H, B, D] = await Promise.all(['gear', 'boss-gear', 'boss-coats', 'skin', 'heads', 'bodies', 'dances'].map(at)); // prettier-ignore
    Object.assign(G.GEAR.crown, K.BOSS_CROWNS);
    Object.assign(G.TURNS, K.BOSS_TURNS);
    Object.assign(G.STROKES, K.BOSS_STROKES);
    Object.assign(S.STICK_AT, K.BOSS_STICK);
    Object.assign(L.C.COATS, C.BOSS_COATS);
    Object.assign(L.C.FACTORY.core, C.BOSS_FACTORY.core);
    Object.assign(L.C.FACTORY.crown, C.BOSS_FACTORY.crown);
    L.PAINT = C.BOSS_PAINT;
    L.CROWN = C.BOSS_CROWN;
    L.BOSSES = Object.keys(C.BOSS_CROWN);
    for (const [f, put] of [
      ['boss-heads', (m) => (Object.assign(H.HEADS, m.BOSS_HEADS), Object.assign(H.SEAT, m.BOSS_SEAT))],
      ['boss-bodies', (m) => Object.assign(B.BODIES, m.BOSS_BODIES)],
      ['boss-dances', (m) => (Object.assign(D.OWN, m.BOSS_OWN), Object.assign(D.DANCE, m.BOSS_DANCE))],
    ])
      await at(f).then(put, (e) => console.error(`${f}: ${e.message}`));
    // and the drawings the game shows on top of them again (model/new), or the pictures would be of the old ones
    const { over } = await at('new/index');
    for (const [all, what] of [[H.HEADS, 'head'], [H.SEAT, 'seat'], [L.C.COATS, 'coat'], [L.C.FACTORY.core, 'factory'], [B.BODIES, 'body'], [D.OWN, 'own'], [D.DANCE, 'dance']]) over(all, what); // prettier-ignore
    L.WEAR = { fox: ['feather', 'needle'], xolo: ['halo', 'marble'], cougar: ['brick', 'flat'], garibaldi: ['halo', 'marble'], kangal: ['cog', 'rubber'], elk: ['washer', 'cone'], pheasant: ['feather', 'needle'], crocodile: ['washer', 'flat'], rascasse: ['cog', 'cone'], heron: ['feather', 'needle'], griffin: ['drum', 'rubber'], tiger: ['drum', 'rubber'] }; // prettier-ignore
    // the paint of the rules (parts/riplords.js) where there is one, or the one I would give it: old = true
    const { BOSS_CORES } = await import('/js/rip/parts/riplords.js').catch(() => ({ BOSS_CORES: {} }));
    L.boss = (id, old = false) => ({ ...L.W.blank(), core: id, crown: L.CROWN[id], weight: L.WEAR[id][0], tip: L.WEAR[id][1], paint: (!old && BOSS_CORES[id]?.paint) || L.PAINT[id] }); // prettier-ignore
    // the graphics card may give up when many work at once. The game would then load itself anew, and nobody would know why there is no picture
    addEventListener('webglcontextlost', (e) => (e.stopImmediatePropagation(), console.error('the graphics card gave up'), (L.lost = true)), true); // prettier-ignore
    L.sheet = (w, h, colour = '#e9d3b4') => {
      const cv = document.createElement('canvas'),
        x = cv.getContext('2d');
      cv.width = w;
      cv.height = h;
      cv.style.cssText = 'position:fixed;left:0;top:0;';
      x.fillStyle = colour;
      x.fillRect(0, 0, w, h);
      x.imageSmoothingQuality = 'high';
      return [cv, x];
    };
  });
};
