// Things to look at, laid out in the room where the bowl stands. Used by the other model-*.mjs scenes
export const setup = (page) =>
  page.eval(async () => {
    const { THREE } = await import('/js/render.js'),
      M = await import('/js/rip/model/ripper.js'),
      W = await import('/js/rip/words.js'),
      C = await import('/js/rip/model/colours.js'),
      { TOUR } = await import('/js/rip/model/tour-heads.js'),
      { DEEDS } = await import('/js/rip/model/deed-heads.js'),
      { WORLD } = await import('/js/rip/model/world-heads.js'),
      { BOSSES } = await import('/js/rip/model/boss-heads.js'),
      { HEADS } = await import('/js/rip/model/heads.js');
    const S = rip.square;
    rip.ui.replaceChildren();
    window.L = { THREE, M, W, C, all: [], S };
    // everybody there is, also those the rules do not know yet
    L.CORES = [...new Set([...W.IDS.core, ...TOUR, ...DEEDS, ...WORLD, ...BOSSES])].filter((id) => HEADS[id]);
    L.clear = () => (L.all.forEach((o) => (o.root || o).removeFromParent()), (L.all = []), rip.ui.replaceChildren());
    L.put = (o, x, y, z) => {
      const g = o.root || o;
      g.position.set(S.x + x, S.y + y, S.z + z);
      rip.scene.add(g);
      L.all.push(o);
      return o;
    };
    L.cam = (p, l, fov = 30) => {
      rip.R.setLens(fov, 0);
      rip.cam.position.set(S.x + p[0], S.y + p[1], S.z + p[2]);
      rip.cam.lookAt(S.x + l[0], S.y + l[1], S.z + l[2]);
      rip.cam.updateMatrixWorld();
      rip.focus.position.set(S.x + l[0], S.y + l[1], S.z + l[2]);
    };
    rip.each((dt) => L.all.forEach((o) => o.update?.(dt)));
    for (const e of document.querySelectorAll('.notyet')) e.remove();
  });
