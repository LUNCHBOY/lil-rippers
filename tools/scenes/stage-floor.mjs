// stage-film.mjs with a ruler: how deep does the rim of a Lil Ripper cut into the bowl, and how far does it lean from the ground it stands on? It never may
// cut in while it spins. Everything stage-film.mjs takes, this takes too.
import film from './stage-film.mjs';
export default async (o) => {
  const page = Object.create(o.page),
    send = o.page.eval.bind(o.page);
  let on = false;
  page.eval = async (f, ...a) => {
    const r = await send(f, ...a);
    if (!on && f.name === 'begin') {
      on = true;
      await send(async () => {
        const { THREE } = await import('/js/render.js'),
          R = rip.R,
          was = R.render.bind(R),
          P = new THREE.Vector3(),
          U = new THREE.Vector3(),
          F = (window.FLOOR = { n: 0, cut: 0, worst: 0, lean: 0, sum: 0, where: '' }),
          g = { gx: 0, gz: 0 };
        R.render = (...q) => {
          const s = rip.screen?.now,
            b = s?.session?.battle;
          if (b?.phase === 2)
            s.rippers.forEach((m, i) => {
              if (m.bits || !b.rippers[i].alive || !b.rippers[i].flown || b.rippers[i].stuck) return;
              let deep = 0;
              for (let k = 0; k < 32; k++) {
                const a = (k / 32) * Math.PI * 2;
                P.set(Math.cos(a) * 0.147, 0.066, Math.sin(a) * 0.147).multiply(m.body.scale).applyQuaternion(m.tilted.quaternion).add(m.tilted.position).multiplyScalar(m.root.scale.x).add(m.root.position); // prettier-ignore
                deep = Math.max(deep, s.land.y(P.x, P.z) - P.y);
              }
              s.land.slope(m.root.position.x, m.root.position.z, g);
              U.set(0, 1, 0).applyQuaternion(m.tilted.quaternion);
              const l = Math.hypot(g.gx, 1, g.gz),
                lean = (Math.acos(Math.min(1, (-g.gx * U.x + U.y - g.gz * U.z) / l)) * 180) / Math.PI;
              F.n++;
              F.sum += lean;
              F.lean = Math.max(F.lean, lean);
              if (deep > 0.004) F.cut++;
              if (deep > F.worst) (F.worst = deep), (F.where = `tick ${b.t ?? b.bag.allT}, ${Math.hypot(m.root.position.x, m.root.position.z).toFixed(2)} m out`); // prettier-ignore
            });
          return was(...q);
        };
      });
    }
    return r;
  };
  page.send = o.page.send.bind(o.page);
  await film({ ...o, page });
  const F = await send(() => window.FLOOR);
  o.log(`rim in the bowl by more than 4 mm: ${((F.cut / F.n) * 100).toFixed(1)}% of ${F.n} pictures, at worst ${(F.worst * 1000).toFixed(0)} mm (${F.where}). Lean from the ground: ${(F.sum / F.n).toFixed(0)} degrees, at most ${F.lean.toFixed(0)}`); // prettier-ignore
};
