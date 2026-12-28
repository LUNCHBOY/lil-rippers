// The twelve Riplords, each before the landmark of their own region. One beat each.
// e: where the camera stands [x, height over the ground there, z] · a: which way it looks, degrees (0 south, 90 east, 180 north) · p: up · f: lens · r: roll
// L: the Riplord [to the right, ahead, pose, turned by, height over the ground] · B: the creature [right, ahead, what it does, size, turned by, leaning back, height]
export const SPOT = {
  alley: { e: [0.3, 0.85, 8.8], a: 180, p: 18, f: 68, r: 0.07, L: [-0.72, 1.65, 'akimbo', 0], B: [1.25, 3.5, 'happy', 2.4, -0.1, 0.1] },
  mexico: { e: [0.2, 0.85, -2.2], a: 180, p: 18, f: 68, r: -0.08, L: [0.78, 1.7, 'fist', 0], B: [-1.45, 3.6, 'happy', 2.5, 0.15, 0.1] },
  orem: { e: [0.1, 0.9, -33.7], a: 226, p: 18, f: 78, r: 0.08, L: [-1.0, 1.45, 'dare', 0], B: [1.45, 3.0, 'attack', 2.1, -0.1, 0.1] },
  malibu: { e: [-3.0, 0.8, -3.6], a: 219, p: 14, f: 62, r: -0.09, L: [0.85, 1.75, 'fist', 0], B: [-1.75, 4.2, 'attack', 2.3, 0.1, 0.1] },
  anatolia: { e: [3.2, 0.8, 4.0], a: 244, p: 18, f: 72, r: 0.08, L: [-0.98, 1.65, 'beckon', 0], B: [1.4, 2.7, 'idle', 2.0, -0.1, 0.12] },
  timp: { h: 34.4, e: [-22.6, 0.75, 4.6], a: 241, p: 12, f: 62, r: -0.08, L: [0.85, 1.75, 'dare', 0], B: [-1.75, 4.0, 'attack', 2.3, 0.1, 0.06] },
  leshan: { e: [-6, 0.8, 15.05], a: 180, p: 35, f: 86, r: 0.05, L: [0.82, 1.25, 'wide', 0], B: [-1.45, 2.8, 'attack', 2.1, 0.1, 0.2] },
  cuando: { e: [3.2, 0.85, 0.5], a: 249, p: 6, f: 48, r: -0.07, L: [-1.0, 2.1, 'wide', 0], B: [1.15, 3.1, 'idle', 1.75, -0.1, 0.02] },
  marseille: { e: [7.3, 0.95, -4.2], a: 330.5, p: 12, f: 41, r: 0.07, L: [0.8, 2.6, 'ripit', 0], B: [-1.5, 4.5, 'attack', 2.2, 0.1, 0.1] },
  seattle: { e: [-0.4, 0.95, 4.4], a: 188, p: 5.5, f: 22, r: -0.06, L: [-1.0, 5.0, 'dare', 0], B: [1.55, 7.6, 'idle', 2.1, -0.1, 0.1] },
  met: { e: [22, 0.85, -0.3], a: 90, p: 14, f: 70, r: 0.08, L: [0.72, 1.7, 'akimbo', 0], B: [-1.7, 5.0, 'attack', 2.4, 0.1, 0.1] },
  cincinnati: { e: [0, 0.85, -5.2], a: 180, p: 16, f: 70, r: -0.08, L: [-0.8, 1.7, 'ripit', 0], B: [1.55, 3.7, 'attack', 2.4, -0.1, 0.1] },
};
export const code = (id, o) => `const o=${JSON.stringify(o)}; const L=await F.lord('${id}'),q=L.rival.ripper,A=o.a*Math.PI/180,S=Math.sin(A),C=Math.cos(A);
  const G=(x,z)=>{ const near=rip.phys.ground(x,(o.h??rip.square.y??0)+1.6,z,0,'crew'); if(o.h!==undefined) return F.top(x,z,o.h+4); return near>-90?near:F.top(x,z,2); }, at=(r,f)=>[o.e[0]+S*f-C*r,o.e[2]+C*f+S*r];
  const [px,pz]=at(o.L[0],o.L[1]),[bx,bz]=at(o.B[0],o.B[1]),gy=G(px,pz)+(o.L[4]||0),by=G(bx,bz)+(o.B[6]||0),ey=gy+o.e[1],P=o.p*Math.PI/180,D=8;
  rip.place.group.traverse((m)=>{ if(m.name==='birds') m.layers.set(5); }); const face=(x,z)=>Math.atan2(o.e[0]-x,o.e[2]-z);
  const p=F.who(L,o.L[2],px,gy,pz,face(px,pz)+o.L[3]),b=F.beast(q.core,q.paint,o.B[2],o.B[3],bx,by,bz,0); b.root.rotation.set(o.B[5],face(bx,bz)+o.B[4],0,'YXZ');
  F.cam([o.e[0],ey,o.e[2]],[o.e[0]+S*D*Math.cos(P),ey+D*Math.sin(P),o.e[2]+C*D*Math.cos(P)],o.f,o.r); F.mv={push:.04,roll:.04};
  F.after=()=>{ rip.place.group.children.find((g)=>g.name==='life')?.children.forEach((g)=>{ if(g.position.distanceTo(rip.cam.position)<1.2) g.traverse((m)=>m.layers.set(5)); }); const k=4.2*Math.max(0,1-Math.max(0,F.T+.07)*9)**2; b.root.position.y=by-('${id}'==='malibu'?.1:F.sole(b,1))+k; F.info=[gy,by,ey]; }`;
export const LORDS = Object.fromEntries(Object.entries(SPOT).map(([id, o]) => [id, [id, 1, code(id, o), 1]]));
