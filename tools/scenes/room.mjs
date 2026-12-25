// The room from above and from eye height, with a ring where the bowl stands and marks where the two Big Rippers stand
export default async ({ page, shot }) => {
  await page.play();
  const at = JSON.parse(process.env.AT || 'null');
  await page.eval(async (at) => {
    const { THREE } = await import('/js/render.js'), S = rip.square;
    if (at) Object.assign(S, { x: at[0], z: at[1], yaw: at[2] || 0 });
    rip.ui.replaceChildren();
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#ff00ff' });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.04, 8, 48), m); ring.rotation.x = Math.PI / 2; g.add(ring);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.3), m); p.position.set(0, 0.85, 2.35 * s); g.add(p); }
    g.position.set(S.x, S.y + 0.05, S.z); g.rotation.y = S.yaw; rip.scene.add(g); window.mark = g;
  }, at);
  const view = async (n, p, l, fov) => { await page.eval((p, l, fov) => { const S = rip.square; rip.R.setLens(fov, 0); rip.cam.position.set(S.x + p[0], S.y + p[1], S.z + p[2]); rip.cam.lookAt(S.x + l[0], S.y + l[1], S.z + l[2]); }, p, l, fov); await page.run(0.05); await shot('room-' + n); };
  await view('top', [0, 9, 0.1], [0, 0, 0], 60);
  for (const [i, a] of [0, 1.571, 3.1416, 4.712].entries()) await view('eye' + i, [Math.sin(a) * 3, 1.7, Math.cos(a) * 3.8], [0, 0.7, 0], 55);
};
