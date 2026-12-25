// stage-film.mjs with the toys told how they stand. Only needed as long as stage/battle.js does not call stand() itself: then use stage-film.mjs
import film from './stage-film.mjs';
export default (o) => {
  const page = Object.create(o.page),
    send = o.page.eval.bind(o.page);
  page.eval = async (f, ...a) => {
    const r = await send(f, ...a);
    if (f.name === 'begin')
      await send(() => {
        const s = rip.screen.now;
        s.rippers.forEach((m, i) => {
          const pose = m.pose.bind(m);
          m.pose = (v) => {
            pose(v);
            const b = s.session.battle,
              A = s.last[i],
              B = s.last[1 - i];
            m.stand(b.phase === 2 && b.rippers[i].alive ? b.brace(i) : -1, B.x - A.x, B.z - A.z, !!b.rippers[i].stun);
          };
        });
      });
    return r;
  };
  page.send = o.page.send.bind(o.page);
  return film({ ...o, page });
};
