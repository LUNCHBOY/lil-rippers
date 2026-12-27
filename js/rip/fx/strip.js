// The two strips that cut in, as paint. Drawn over the finished picture, in its own colours (fx/screen.js, `top`).
//   TORN    a wide piece of paper torn across the picture. In it, and jumping out over its upper edge, a creature
//   STROKE  one long wet brush stroke with a person's eyes in it
//   FACE    a small torn piece from the side of the picture with somebody's whole face, see faces.js
import { THREE } from '../../render.js';
import { bristles, flat, P } from '../../throwfx/ink.js';
import { BRUSH } from '../../throwfx/marks.js';
import { COLS, ROWS as GRID, WIDE } from './booth.js';
const v2 = (x = 0, y = 0) => new THREE.Vector2(x, y),
  u = (value) => ({ value });
/** needs: uniform float uEx,uCon,uLift; uniform vec3 uInk; */
export const FILM = /* glsl */ `float enc1(float c){ return c<=.0031308?c*12.92:1.055*pow(c,1./2.4)-.055; }
// what the renderer does to the scene at the very end, without its passing moods: a creature here has the colours it has in the bowl
vec3 film(vec3 c){ c*=uEx; float m=max(c.r,max(c.g,c.b)); if(m>.92){ float k=.92+.08*(1.-exp(-(m-.92)*2.2)); c=mix(c*(k/m),vec3(k),clamp((m-1.)*.12,0.,.6)); }
 c=clamp(c,0.,1.); c=vec3(enc1(c.r),enc1(c.g),enc1(c.b)); c=mix(c,c*c*(3.-2.*c),uCon); return mix(uInk,vec3(1.),clamp(mix(c,sqrt(c)*c,-uLift),0.,1.)); }
`;
const HEAD = /* glsl */ `precision highp float; in vec2 v; out vec4 o; ${BRUSH}
uniform vec2 uWH,uC,uDir,uFocus; uniform float uOut,uSplit,uCut,uFree; uniform float uHalf,uOpen,uIn,uSide,uSeed,uT,uFlash,uEx,uCon,uLift; uniform vec3 uA,uB,uE,uInk,uPaper,uGold;
${FILM}// along the strip and across it, in heights of the screen, from its middle. Always as if it came from the left
vec2 local(vec2 px){ vec2 d=(px-uC)/uWH.y; return vec2(dot(d,uDir)*uSide,dot(d,vec2(-uDir.y,uDir.x))); }
float jag(float x,float n,float s){ float q=x*n+97.,i=floor(q); return mix(h1(i+s),h1(i+1.+s),q-i)-.5; }
`;
const TORN = /* glsl */ `${HEAD}
uniform sampler2D tC,tM; uniform vec3 uBox,uGhost; uniform float uRich;
// how far inside the paper. Torn, not cut: long uneven steps with short ones on them
float paper(vec2 q){ float a=uHalf*uOpen,k=min(1.,uOpen*1.5); float up=a+(jag(q.x,5.,uSeed)*.075+jag(q.x,19.,uSeed+3.)*.026)*k-q.y,lo=q.y+a+(jag(q.x,4.,uSeed+7.)*.065+jag(q.x,17.,uSeed+11.)*.024)*k;
 return min(min(up,lo),uIn-q.x+jag(q.y,9.,uSeed+5.)*.16); }
// struck in two along a line: the halves slide off it. Changes q to where that piece of paper came from
float halves(inout vec2 q){ if(uSplit<=0.) return 9.; vec2 n=vec2(-sin(uCut),cos(uCut)); float x=dot(q,vec2(n.y,-n.x)),e=dot(q,n)+jag(x,11.,uSeed+31.)*.05,s=e<0.?-1.:1.; q-=n*s*uSplit; return abs(e)-uSplit; }
vec2 cut(vec2 px,vec2 off){ return ((px-uBox.xy-off)/uBox.z)*vec2(uSide,1.)*.5+.5; }
float has(vec2 t){ vec2 k=step(vec2(0.),t)*step(t,vec2(1.)); return texture(tM,t).r*k.x*k.y; }
void main(){ vec2 px=v*uWH,q=local(px),s=q-vec2(.008,-.02); float w=max(fwidth(q.y),1e-4); float g1=halves(q),g2=halves(s); float d=min(paper(q),g1),al=clamp(d/w+.5,0.,1.),sh=clamp(min(paper(s),g2)/w+.5,0.,1.);
 vec3 c=uInk; float a=sh; float rim=.013+.012*(jag(q.x,23.,uSeed+(q.y>0.?2.:9.))+.5);
 // paint: strokes that fly out from behind the creature
 vec2 f=q-uFocus; float r=length(f),an=atan(f.y,f.x)/6.2831853+.5; float st=texture(tN,vec2(r*.17-uT*.62+uSeed,an*3.)).g,n=38.,i=floor(an*n),e=abs(fract(an*n)-.5)*2.,h=h1(i+uSeed*17.);
 vec3 g=mix(uA,uB,edge((st-.53)*.5)); g=mix(g,uE,edge((r-mix(.34,.95,h))*.22-e*.5+.14*step(.5,h)-.2*step(h,.5)));
 // darker right behind it, so that it stands out whatever its own paint is
 g=mix(g,uB,edge(.20+.17*h-.10*e-r));
 if(uRich>0.) g=mix(g,uGold,clamp((.052+.02*jag(q.x,7.,uSeed+21.)-(d-rim))/w+.5,0.,1.));
 vec3 pap=mix(uPaper,g,clamp((d-rim)/w+.5,0.,1.)); c=mix(c,pap,al); a=max(a,al);
 // the creature: its feet stay behind the paper's lower edge, the rest may come out
 float lo=q.y+uHalf*uOpen+(jag(q.x,4.,uSeed+7.)*.065+jag(q.x,17.,uSeed+11.)*.024)-rim; float in1=max(clamp(lo/w+.5,0.,1.),uFree)*step(.001,uBox.z);
 if(uGhost.z>0.) for(int j=2;j>0;j--){ float m=smoothstep(.4,.6,has(cut(px,uGhost.xy*float(j))))*in1; vec3 gc=j==2?uB:uGold; c=mix(c,gc,m); a=max(a,m); }
 float ms=smoothstep(.4,.6,has(cut(px,vec2(-.018*uSide,-.014)*uWH.y)))*in1; c=mix(c,uInk,ms); a=max(a,ms);
 vec2 t=cut(px,vec2(0.)); float m=has(t)*in1; if(m>.004){ vec3 k=film(texture(tC,t).rgb/max(texture(tM,t).r,.004)); c=mix(c,k,m); a=max(a,m); }
 c=mix(c,vec3(1.,.98,.94),uFlash); if(a<.01) discard; o=vec4(c,a); }`;
const STROKE = /* glsl */ `${HEAD}
uniform sampler2D tV; uniform float uNear; uniform vec2 uPan,uCell;
void main(){ vec2 px=v*uWH,q=local(px); float L=uWH.x/uWH.y,x=(q.x+L*.5)/L,y=q.y/uHalf; vec2 k=vec2(x*.9+uSeed,y*.2+uSeed*3.);
 float st=texture(tN,k).g,wob=texture(tN,vec2(x*.5+uSeed,.3)).r-.5; y+=wob*.14;
 // laid down in one go: wet and full where it began, split into hairs where it ends
 float w=mix(.72,1.,smoothstep(0.,.25,x))*uOpen; float tip=(uIn-q.x-L*.0)*3.+(st-.5)*1.5; float d=min(w*.92-abs(y)+(st-.5)*.17,tip); d-=smoothstep(.70,1.08,x)*st*.85; float gone=(q.x-uOut)*3.+(st-.5)*1.6; d=min(d,gone);
 float back=min(w-abs(y+.055)+(st-.5)*.22,tip+.18)-smoothstep(.74,1.1,x)*st*.8; back=min(back,gone+.14); float al=edge(back*.7); if(al<.01) discard;
 // behind them it all flies past, flat and level
 float sp=texture(tN,vec2(x*.42-uT*1.15,y*.31+uSeed)).g; vec3 c=mix(uA,uB,edge((sp-.55)*.8)); c=mix(c,uE,edge((sp-.77)*.8));
 vec2 p=((q-uFocus)/uHalf+uPan)/uNear*vec2(${(1 / WIDE).toFixed(3)},1.)*.5+.5; vec2 in2=step(vec2(.002),p)*step(p,vec2(.998)); p.x=uSide>0.?p.x:1.-p.x; vec2 tp=(p+uCell)/vec2(${COLS}.,${GRID}.);
 vec4 t=texture(tV,tp); c=mix(c,film(t.rgb*t.rgb*2.),t.a*in2.x*in2.y); c=mix(uInk,c,edge(d*.7)); c=mix(c,vec3(1.,.98,.94),uFlash); o=vec4(c,al); }`;
const FACE = /* glsl */ `${HEAD}
uniform sampler2D tV; uniform vec3 uBox; uniform vec2 uCell; uniform float uStyle,uLean;
float piece(vec2 q){ float a=uHalf,k=uHalf*3.6; float up=a+(jag(q.x,6.,uSeed)*.075+jag(q.x,23.,uSeed+3.)*.026)*k-q.y,lo=q.y+a+(jag(q.x,5.,uSeed+7.)*.065+jag(q.x,21.,uSeed+11.)*.024)*k;
 return min(min(up,lo),uIn+uLean*q.y-q.x+jag(q.y,14.,uSeed+5.)*.07); }
float has(vec2 px){ vec2 t=(px-uBox.xy)/(uBox.z*vec2(${WIDE.toFixed(2)},1.))+.5,k=step(vec2(.002),t)*step(t,vec2(.998)); return texture(tV,(t+uCell)/vec2(${COLS}.,${GRID}.)).a*k.x*k.y; }
void main(){ vec2 px=v*uWH,q=local(px),s=q-vec2(.007,-.016); float w=max(fwidth(q.y),1e-4),d=piece(q),al=clamp(d/w+.5,0.,1.),a=clamp(piece(s)/w+.5,0.,1.); vec3 c=uInk;
 float rim=.008+.008*(jag(q.x,31.,uSeed+(q.y>0.?2.:9.))+.5); vec2 f=q-uFocus; float r=length(f),an=atan(f.y,f.x)/6.2831853+.5; vec3 g=uA;
 if(uStyle<.5){ float n=30.,i=floor(an*n),e=abs(fract(an*n)-.5)*2.,h=h1(i+uSeed*17.+floor(uT*14.)*.13); g=mix(uA,uE,edge((r-mix(.13,.34,h))*.5-e*.5+.1*step(.5,h))); g=mix(g,uB,edge(.09+.05*h-r)); } // rays all round
 else if(uStyle<1.5){ float n=11.,z=fract(an*n+uSeed),i=floor(an*n+uSeed),R=mix(.15,mix(.24,.34,h1(mod(i,n)+uSeed*9.)),pow(abs(z-.5)*2.,1.2)); g=mix(uB,uE,edge(R-r)); g=mix(g,uA,edge(R*.74-r)); } // seeing stars
 else if(uStyle<2.5){ float z=fract((q.x+q.y*.55-uT*.10)*4.2+uSeed); g=mix(uA,uB,edge((abs(z-.5)-.27)*.3)); g=mix(g,uE,edge((abs(z-.5)-.455)*.3)); } // calm bands
 else if(uStyle<3.5){ float n=26.,z=q.x*n+uSeed*9.,i=floor(z),h=h1(i+3.),l=uHalf*(1.05-1.5*h)-.05*sin(uT*9.+h*6.); g=mix(uE,uB,edge(min(q.y-l,(.5-abs(fract(z)-.5)-.06)/n*1.)*3.)); g=mix(g,uB,edge((q.y-uHalf*.62)*2.)); } // the blood runs out of them
 else if(uStyle<4.5){ g=mix(uE,uPaper,edge(.125-r)); g=mix(g,uPaper,edge(.16-abs(fract(an*12.)-.5))*step(.15,r)*step(r,.2+.02*sin(uT*9.))); } // the sun comes out
 else if(uStyle<5.5){ float z=q.x*17.+q.y*5.,i=floor(z),h=h1(i+uSeed*5.),y=fract(q.y*1.6+uT*(1.3+h)+h*7.); g=mix(uB,uA,edge(min(.13-abs(fract(z)-.5),.28-abs(y-.5))*.5)*step(.35,h)); } // rain
 else { float n=15.,z=q.y*n*3.,i=floor(z),h=h1(i+uSeed*5.+floor(uT*16.)*.31),x=fract(q.x*.8-uT*2.6+h*9.); g=mix(uA,uB,edge((.42-abs(fract(z)-.5))*.3)*step(.45,h)); g=mix(g,uE,edge((.34-abs(fract(z)-.5))*.3)*step(.8,h)*step(.35,x)); } // straight at each other
 c=mix(c,mix(uPaper,g,clamp((d-rim)/w+.5,0.,1.)),al); a=max(a,al);
 // the head may come out over the upper edge, everything else stays behind the paper
 float lo=min(q.y+uHalf+(jag(q.x,5.,uSeed+7.)*.065+jag(q.x,21.,uSeed+11.)*.024)*uHalf*3.6-rim,uIn+uLean*q.y-q.x+jag(q.y,14.,uSeed+5.)*.07-rim),in1=clamp(lo/w+.5,0.,1.)*step(.001,uBox.z);
 float ms=smoothstep(.4,.6,has(px+vec2(.012*uSide,.007)*uWH.y))*in1; c=mix(c,uInk,ms); a=max(a,ms);
 vec2 t=(px-uBox.xy)/(uBox.z*vec2(${WIDE.toFixed(2)},1.))+.5; float m=has(px)*in1; if(m>.004){ vec4 k=texture(tV,(t+uCell)/vec2(${COLS}.,${GRID}.)); c=mix(c,film(k.rgb*k.rgb*2.),m); a=max(a,m); }
 c=mix(c,vec3(1.,.98,.94),uFlash); if(a<.01) discard; o=vec4(c,a); }`;
/** kind: 'torn', 'stroke' or 'face' */
export function strip(R, kind) {
  const U = {
    tN: u(bristles()), tC: u(null), tM: u(null), tV: u(null),
    uWH: u(v2(1, 1)), uC: u(v2()), uDir: u(v2(1, 0)), uFocus: u(v2()), uPan: u(v2()),
    uHalf: u(0.2), uOut: u(-9), uSplit: u(0), uCut: u(0), uFree: u(0), uOpen: u(0), uIn: u(-9), uSide: u(1), uSeed: u(0), uT: u(0), uFlash: u(0), uRich: u(0), uNear: u(1),
    uEx: u(1), uCon: u(0), uLift: u(0),
    uBox: u(new THREE.Vector3()), uGhost: u(new THREE.Vector3()), uCell: u(v2()), uStyle: u(0), uLean: u(0),
    uA: u(flat(P.pink)), uB: u(flat(P.plum)), uE: u(flat(P.white)), uInk: u(flat(P.ink)), uPaper: u(flat(P.white)), uGold: u(flat(P.butter)),
  }; // prettier-ignore
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: { torn: TORN, stroke: STROKE, face: FACE }[kind],
      uniforms: U,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = { face: 0.5, torn: 1, stroke: 2 }[kind];
  /** the renderer's settled look, read each time: the room decides it, not the moment */
  m.look = () => {
    U.uWH.value.set(innerWidth, innerHeight);
    U.uEx.value = R.u.uExpo.value / (R.u.uBase.value || 1);
    U.uCon.value = m.con ?? 0;
    U.uLift.value = m.lift ?? 0;
  };
  m.u = U;
  return m;
}
