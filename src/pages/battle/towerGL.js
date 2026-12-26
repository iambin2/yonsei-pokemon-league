/* 도전의 탑's model (docs/design/PAGES.md "The tower", 2026-12-25): one game is one slab, five make a floor, and the stack twists as it
   rises. One slab mesh drawn as instances in one WebGL2 context, whose canvas goes to whichever scene is on the screen; the page shows
   through it. The scenes, the words and the public calls are tower.js. Every number here is the document's. */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// a slab's height, the gap over it, the foot's half width, how it narrows a game, how it turns a game, the first one's angle
const H = .22, GAP = .046, R0 = 1.14, TAPER = .0118, TWIST = 3.4 * Math.PI / 180, A0 = .6, TH = H - GAP;
const DIST = 26, PITCH = .16;   // the eye: far off through a long lens, looking down a little
export const yOf = k => k * H;
export const topY = k => k * H + TH / 2;
export const half = k => R0 * Math.exp(-Math.max(0, k) * TAPER);
/* how far the lit slab stands from showing its face to the eye */
export const faceOf = k => { const a = A0 + (k + .5) * TWIST; return a - Math.round(a / (Math.PI / 2)) * Math.PI / 2; };

/* ---------- colour: [the shaded plane, the light plane] of each state ---------- */
const PAL = {
  dark: { stone: ["#0B2147", "#3F66A8"], won: ["#7C95C1", "#FFFFFF"], live: ["#D48800", "#FFB21A"], hot: "#FFC246", core: ["#050F24", "#4A6494"], shade: "#020814", shadeA: .8, ghost: .42, spill: .5 },
  light: { stone: ["#AFC0DA", "#F3F6FB"], won: ["#050F26", "#234682"], live: ["#B87400", "#F0A010"], hot: "#F6AE2E", core: ["#8398BC", "#030A1A"], shade: "#3A5583", shadeA: .4, ghost: .6, spill: .3 },
  darkMore: { stone: ["#1E1E1E", "#7A7A7A"], won: ["#B4B4B4", "#FFFFFF"], live: ["#C2C200", "#FFFF00"], hot: "#FFFF66", core: ["#000000", "#5A5A5A"], shade: "#000000", shadeA: .8, ghost: .6, spill: .25 },
  lightMore: { stone: ["#9A9A9A", "#F2F2F2"], won: ["#000000", "#3C3C3C"], live: ["#6A4000", "#B87000"], hot: "#C47A00", core: ["#6A6A6A", "#000000"], shade: "#000000", shadeA: .4, ghost: .75, spill: .15 },
};
for (const p of Object.values(PAL)) for (const k of ["stone", "won", "live", "core"]) p[k] = p[k].map(rgb);
for (const p of Object.values(PAL)) { p.hot = rgb(p.hot); p.shade = rgb(p.shade); }
export function paletteOf() {
  const { theme, contrast } = document.documentElement.dataset, more = contrast === "more", cs = getComputedStyle(document.documentElement);
  const line = cs.getPropertyValue(more ? "--act" : "--lit").trim();
  return { ...PAL[(theme === "light" ? "light" : "dark") + (more ? "More" : "")], line: rgb(/^#[\da-f]{6}$/i.test(line) ? line : theme === "light" ? "#081C3D" : "#FFFFFF") };
}

/* ---------- one slab: a square with its corners rounded, its upper and lower edges eased; the core is what shows in the gaps ---------- */
function slab(core) {
  const RC = .012, SEG = 2, B = 2, ring = [];
  for (let q = 0; q < 4; q++) {
    const a = q * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), rot = (x, z) => [c * x + s * z, -s * x + c * z];
    ring.push({ p: rot(-1 + RC, 1), n: rot(0, 1) });
    for (let i = 0; i <= SEG; i++) { const t = i / SEG * Math.PI / 2, m = rot(Math.sin(t), Math.cos(t)), o = rot(1 - RC, 1 - RC); ring.push({ p: [o[0] + m[0] * RC, o[1] + m[1] * RC], n: m }); }
  }
  // [how far out, how far in from the edge, which face, how far off it, how the normal leans]
  let prof = [[1, 0, 0, 0, 0], [1, 0, 1, 0, 0]];
  if (!core) {
    prof = [[0, 0, 0, 0, -1], [1, 1, 0, 0, -1]];
    for (let i = 1; i <= B; i++) { const t = i / B * Math.PI / 2; prof.push([1, 1 - Math.sin(t), 0, 1 - Math.cos(t), -Math.cos(t)]); }
    for (let i = 0; i <= B; i++) { const t = i / B * Math.PI / 2; prof.push([1, 1 - Math.cos(t), 1, Math.sin(t) - 1, Math.sin(t)]); }
    prof.push([0, 0, 1, 0, 1]);
  }
  const V = [], put = (o, r) => V.push(...o.p, ...o.n, ...r);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    for (let j = 0; j < prof.length - 1; j++) { const p = prof[j], q = prof[j + 1]; put(a, p); put(b, p); put(b, q); put(a, p); put(b, q); put(a, q); }
  }
  return V;
}

/* ---------- shaders ---------- */
const f = x => (/[.e]/.test(String(x)) ? String(x) : `${x}.`);
const COMMON = `precision highp float;precision highp int;
uniform float uYaw,uRise,uNew,uGhostA,uOnly,uSpin,uGlow,uOpen,uCur,uTurnA,uTurnB,uTurn,uN,uTop;
const float H=${f(H)},GAP=${f(GAP)},TH=${f(TH)};
float gate(float k){return step(3.5,floor(k+.01)-5.*floor((k+.01)/5.));}
float spin(float k){float w=smoothstep(0.,1.,clamp((uSpin*1.62-k/uN)/.62,0.,1.));return 1.-(1.-w)*(1.-w);}
float y0(float k){k=floor(k+.01);return k*H+(k<uCur+.5?0.:uOpen);}
float halfW(float k){return ${f(R0)}*exp(-max(k,0.)*${f(TAPER)})*(1.+.06*gate(k));}
float turnOf(float k){if(k<uTurnA-.01||k>uTurnB+.99)return 0.;float s=uTurnB-uTurnA+1.,o=floor(k-uTurnA+.01)/s,t=clamp((uTurn-o*.42)/(s>1.5?.664:1.),0.,1.);return (1.-pow(1.-pow(t,1.7),3.4))*1.5707963;}
float ang(float k){return ${f(A0)}+uYaw+k*${f(TWIST)}*spin(k)+turnOf(k);}
vec2 rot(vec2 p,float a){float c=cos(a),d=sin(a);return vec2(c*p.x+d*p.y,-d*p.x+c*p.y);}`;
const SLAB_VS = `#version 300 es
${COMMON}
in vec2 q,m;in vec3 a;in vec2 b;uniform mat4 uVP,uSM;uniform float uCore,uK0,uShadowPass;
out vec3 vN,vP;out float vH;flat out float vK;
void main(){
 float g=float(gl_InstanceID)+uK0,k=g+.5,ya=y0(g);vec3 p,n;
 if(uCore>.5){float w=min(halfW(k),g<.5?9.:halfW(k-1.))*.86,lo=g<.5?0.:y0(g-1.)+TH-.01;p=vec3(0.,mix(lo,ya+.01,a.z),0.);p.xz=q*a.x*w;n=vec3(m.x,0.,m.y);}
 else{p.xz=q*a.x*halfW(k)-m*a.y*.005;p.y=ya+a.z*TH+b.x*.005;float c=sqrt(max(0.,1.-b.y*b.y));n=vec3(m.x*c,b.y,m.y*c);}
 float t=ang(k);p.xz=rot(p.xz,t);n.xz=rot(n.xz,t);vN=n;vP=p;vK=g;vH=a.z;
 if(uCore>.5&&uOpen>.001&&abs(g-uCur-1.)<.5)p=vec3(0.);
 gl_Position=(uShadowPass>.5?uSM:uVP)*vec4(p,1.);}`;
const GROUND_VS = `#version 300 es
${COMMON}
in vec2 q;uniform mat4 uVP;out vec3 vN,vP;out float vH;flat out float vK;
void main(){vK=-1.;vH=0.;vP=vec3(q.x*8.,0.,q.y*8.);vN=vec3(0.,1.,0.);gl_Position=uVP*vec4(vP,1.);}`;
const FS = `#version 300 es
${COMMON}
precision highp sampler2DShadow;precision highp sampler2D;
in vec3 vN,vP;in float vH;flat in float vK;out vec4 o;
uniform mat4 uSM;uniform vec3 uSun,uEye,uS0,uS1,uW0,uW1,uA0,uA1,uHot,uC0,uC1,uShade;
uniform float uCore,uGround,uGhost,uShadowPass,uShadeA,uAmber,uFoot,uSpill,uTexel,uDepth,uFade,uSkyPx,uPre,uWide;
uniform sampler2DShadow uMap;uniform sampler2D uRaw;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float sd(float k,vec2 p){float R=halfW(k),r=.012*R;vec2 d=abs(rot(p,-ang(k)))-(R-r);return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
/* the sun's shadow, sharp where it touches and soft where it falls far */
float sun(vec3 P,vec3 n,float size){vec3 s=(uSM*vec4(P+n*.018,1.)).xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.;
 float ph=ign(gl_FragCoord.xy)*6.2831853,bl=0.,bn=0.;
 for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.)*size*.055,t=float(i)*2.3999632+ph;float z=texture(uRaw,s.xy+r*vec2(cos(t),sin(t))).r;if(z<s.z-.0009){bl+=z;bn+=1.;}}
 if(bn<.5)return 1.;float pen=clamp((s.z-bl/bn)*uDepth*size*.16*uTexel,1.2/2048.,.05);float l=0.;
 for(int i=0;i<16;i++){float r=sqrt((float(i)+.5)/16.)*pen,t=float(i)*2.3999632+ph;l+=texture(uMap,vec3(s.xy+r*vec2(cos(t),sin(t)),s.z-.0009-pen*.02));}return l/16.;}
void main(){
 if(uShadowPass>.5||uPre>.5){o=vec4(1.);return;}
 float dn=(ign(gl_FragCoord.xy+17.)-.5)/255.;
 float gk=floor(uGlow+.0005),cy=mix(y0(gk),y0(gk+1.),uGlow-gk)+TH*.5;
 if(uGround>.5){float d=max(0.,sd(0.,vP.xz)),s=sun(vP,vec3(0.,1.,0.),1.),con=exp(-d*5.5)*.55+exp(-d*1.6)*.25;
  float edge=1.-smoothstep(1.3,4.6,length(vP.xz-vec2(.35,-.25))),a=clamp(1.-s*(1.-con),0.,1.)*uShadeA*edge;
  float g=uAmber*uSpill*.42*exp(-d*2.6)*exp(-cy*2.2);vec3 c=uShade*a*(1.-g)+uA1*g*.55*edge;
  o=vec4(c+dn*(a+.4*edge),a*(1.-g))*uFade*smoothstep(0.,uSkyPx*.09,gl_FragCoord.y)*smoothstep(0.,uWide*.14,min(gl_FragCoord.x,uWide-gl_FragCoord.x));return;}
 float g=vK,k=g+.5,hx=g+mix(.07,.93,vH),x=hx-uGlow;bool here=abs(g-uCur)<.5;vec3 n=normalize(vN);
 // the light: how much of this slab is the live one, and how much is won behind it
 float gl=uCore>.5?0.:smoothstep(-.06,0.,x)*smoothstep(-.06,0.,1.-x);
 float won=uCore>.5?smoothstep(g-.6,g-.1,uGlow):1.-smoothstep(-.06,0.,x);
 // what the slabs over and under it keep from it
 float up=sd(k+1.,vP.xz),dnk=sd(k-1.,vP.xz),hasUp=clamp(uTop-g,0.,1.);
 float topd=y0(g)+TH-vP.y+GAP+(here?uOpen:0.),botd=vP.y-y0(g)+(g<.5?0.:GAP+(abs(g-uCur-1.)<.5?uOpen:0.));
 float ov=max(0.,-up+.01),ov2=max(0.,-dnk+.01),sideAO=(1.-hasUp*.62*ov/(ov+topd*.9))*(1.-.34*ov2/(ov2+botd));
 float topAO=mix(1.,up<0.?.34*exp(up*16.):.34+.66*up/(up+.11),hasUp),botAO=dnk<0.?.3*exp(dnk*16.):.3+.4*dnk/(dnk+.12);
 float ao=mix(sideAO,n.y>0.?topAO:botAO,smoothstep(.2,.95,abs(n.y)))*mix(.6,1.,smoothstep(-.02,.34,vP.y));
 // what the live slab casts on its neighbours
 float dy=abs(vP.y-cy)-TH*.5,toward=clamp(-n.y*sign(vP.y-cy),0.,1.),dc=sd(uGlow+.5,vP.xz),op=vP.y>cy?min(uOpen*2.,1.):0.;
 float sp=uAmber*uSpill*((toward*1.5*exp(-max(dy,0.)*4.2)/(1.+max(0.,dc)*max(0.,dc)*30.))+.20*exp(-max(dy,0.)*5.5)*(1.-abs(n.y)))*(1.-gl);
 float nl=max(0.,dot(n,uSun)),s=nl>0.&&uCore<.5&&gl<.999?sun(vP,n,.8):0.;
 // two planes: one value between the shaded and the light
 float l=clamp((nl*s*.92+(.5+.5*n.y)*.10+max(0.,n.z)*.13+max(0.,n.x)*.03)*mix(.5,1.,ao),0.,1.);
 vec3 c=mix(mix(uS0,uS1,l),mix(uW0,uW1,pow(l,.72)),won);
 c=mix(c,uA1,clamp(sp*.55,0.,.6));
 if(uCore>.5)c=mix(mix(uC0,uC1,won),uA0,uAmber*uSpill*.8*exp(-max(dy,0.)*9.)*step(cy,vP.y));
 c=mix(c,uA1*(.72+.28*smoothstep(.1,-.6,dc)),uAmber*op*toward*exp(-max(dy-uOpen,0.)*3.));
 if(uCore<.5&&gl>0.){vec3 e=mix(uA0,uA1,smoothstep(.02,.36,l));e=mix(e,mix(uA1,uHot,smoothstep(-.05,-.8,dc)),max(0.,n.y));c=mix(c,e,uAmber*gl);}
 // taken out of the stack it is two flat tones, the ones the slab is laid down in (towerLand.js)
 bool lone=here&&uCore<.5;if(lone)c=mix(c,n.y>.5?uA1:uA0,uOnly);
 // over the month's best nobody has been: the stack goes into the ground
 float al=1.;if(uGhost>.5||g>uTop+.001){float t=clamp((k-uTop)/9.,0.,1.);al=uGhostA*pow(1.-t,1.7)*(1.-smoothstep(uSkyPx*.84,uSkyPx*.98,gl_FragCoord.y));if(uGhost<.5)al=mix(al,1.,uNew);}
 al*=(1.-smoothstep(uRise-9.,uRise,g+vH))*uFade*(lone?1.:1.-uOnly)*mix(1.,smoothstep(0.,max(1.,uFoot),gl_FragCoord.y),step(1.,uFoot));o=vec4((c+dn)*al,al);
}`;

/* ---------- the camera ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let i = 0; i < 4; i++) s += a[i * 4 + r] * b[c * 4 + i]; o[c * 4 + r] = s; } return o; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
const look = (e, t) => { const z = unit(e.map((x, i) => x - t[i])), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };
/* a scene's box: W and H its size, small the phone's measures, brk the break between games (the tower in the middle), best how high the
   month's best stands, col where the others' column begins (was, colWas: before they changed) */
export const at = (cam, box, x, y, z) => { const m = cam.VP, q = [0, 1, 3].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]); return [(q[0] / q[2] + 1) / 2 * box.W, (1 - q[1] / q[2]) / 2 * box.H]; };
// where the camera stands while the light is on game k
export function stand(k, box, best, col = box.col ?? box.W) {
  const tall = Math.max(yOf(Math.max(best, k + 1)) + 1.1, topY(k) + 2.55), view = clamp(tall, box.W < 320 ? 7.4 : box.small ? 6.4 : 6.8, 9), base = clamp(topY(k) - view / 2, 0, Math.max(0, tall - view));
  const mt = 4, mb = mix(box.small ? 26 : 40, 0, clamp(base / 1.2));
  const px = (box.H - mt - mb) / view, wide = half(base / H) * 1.4 * px;   // the tower stands in the middle, or aside of the others' column
  return { base, cy: base + view / 2, F: 2 * px * DIST / box.H, sx: Math.min(0, (col - 14 - wide) / box.W - .5), sy: (mb - mt) / box.H };
}
function viewOf(o, box) {
  const c = Math.cos(o.pitch), d = Math.sin(o.pitch), e = [0, o.cy + d * o.D, c * o.D], zn = Math.max(.05, o.D - 9), zf = 44;
  return { e, make: sy => mul([o.F * box.H / box.W, 0, 0, 0, 0, o.F, 0, 0, -2 * o.sx, -sy, -(zf + zn) / (zf - zn), -1, 0, 0, -2 * zf * zn / (zf - zn), 0], look(e, [e[0], e[1] - d, e[2] - c])) };
}
/* the rule always rests on a whole pixel: what a game's height misses by moves the whole picture */
function pin(k, box, best) {
  const r = stand(k, box, best), y = at({ VP: viewOf({ ...r, pitch: PITCH, D: DIST }, box).make(r.sy) }, box, 0, topY(k), 0)[1];
  return (y - Math.round(y)) * 2 / box.H;
}
/* A: the scene's values (tower.js REST); wins: the game stood on */
export function cameraOf(A, box, wins) {
  const g = A.glow, g0 = Math.floor(g), best = mix(box.was, box.best, A.best), r = stand(g, box, best, mix(box.colWas ?? box.W, box.col ?? box.W, A.best)), a = A.aim;
  const pinned = b => mix(pin(g0, box, b), pin(g0 + 1, box, b), g - g0);
  r.sy += A.best < 1 ? mix(pinned(box.was), pinned(box.best), A.best) : pinned(box.best); r.F *= A.near; r.top = Math.max(best - 1, g);
  if (a <= 0) { const v = viewOf({ ...r, pitch: PITCH, D: DIST }, box); return { ...r, VP: v.make(r.sy), e: v.e }; }
  /* going in: the lit slab comes to the middle of the scene, .6 of it wide, while the eye comes nearer and rises to look down on it as
     on a court; the way is even to the eye (log) */
  const NEAR = 10, RISE = .5, y0 = topY(wins), F = .6 * Math.min(box.W, box.H * 1.4) * NEAR / (box.H * half(wins)), log = (p, q) => Math.exp(mix(Math.log(p), Math.log(q), a));
  const v = viewOf({ cy: mix(r.cy, y0, a), pitch: mix(PITCH, RISE, a), D: log(DIST, NEAR), F: log(r.F, F), sx: r.sx * (1 - a) }, box);
  const y = 1 - at({ VP: v.make(0) }, box, 0, y0, 0)[1] / box.H * 2, from = 1 - at({ VP: viewOf({ ...r, pitch: PITCH, D: DIST }, box).make(r.sy) }, box, 0, y0, 0)[1] / box.H * 2;
  return { ...r, VP: v.make(from * (1 - a) - y), e: v.e };
}
/* the lit slab as it stands on the screen once it shows its face: its top's four corners (far left, far right, near right, near left) and
   its front's two feet (near right, near left), in the scene's pixels */
export function slabOf(A, box, wins, cam) {
  const w = half(wins + .5) * (wins % 5 === 4 ? 1.06 : 1), a = A0 + A.yaw + (wins + .5) * TWIST, c = Math.cos(a), s = Math.sin(a), y = yOf(wins);
  const p = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([x, z]) => [c * x + s * z, -s * x + c * z]).sort((m, n) => m[1] - n[1]);
  const [fl, fr] = p.slice(0, 2).sort((m, n) => m[0] - n[0]), [nl, nr] = p.slice(2).sort((m, n) => m[0] - n[0]), put = ([x, z], h) => at(cam, box, x, h, z);
  return { top: [fl, fr, nr, nl].map(q => put(q, y + TH)), foot: [nr, nl].map(q => put(q, y)) };
}

/* ---------- one context, its shaders compiled side by side while the page is idle ---------- */
const SZ = 2048, SUN = unit([-.62, .66, .74]);
let ctx = null, waiting = null, again = () => {};
// told when a lost context is back, to paint the scene on the screen
export const onRestored = fn => { again = fn; };
const pause = () => new Promise(done => setTimeout(done, 16));
function flat() { const canvas = document.createElement("canvas"); return { canvas, flat: canvas.getContext("2d") }; }
async function build(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return flat();
  const start = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
    ["q", "m", "a", "b"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return p;
  };
  const side = gl.getExtension("KHR_parallel_shader_compile"), made = [start(SLAB_VS, FS), start(GROUND_VS, FS)];
  while (side && !gl.isContextLost() && !made.every(p => gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR))) await pause();
  const [main, ground] = made.map(p => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn("tower", gl.getProgramInfoLog(p)); return null; }
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  });
  if (!main || !ground) return flat();
  const tex = gl.createTexture(), fb = gl.createFramebuffer(), raw = gl.createSampler(), edge = [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]];
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SZ, SZ);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], ...edge]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.NONE], ...edge]) gl.samplerParameteri(raw, a, b);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const mesh = (data, sizes) => {
    const vao = gl.createVertexArray(), stride = sizes.reduce((a, b) => a + b); let off = 0;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4); off += n; });
    return { vao, n: data.length / stride };
  };
  return { canvas, gl, main, ground, tex, fb, raw, body: mesh(slab(false), [2, 2, 3, 2]), core: mesh(slab(true), [2, 2, 3, 2]), quad: mesh([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], [2]), form: "" };
}
/* the model ready to draw. The canvas is one: a scene takes it as it paints */
export const towerReady = () => (ctx && !ctx.gl?.isContextLost() ? ctx : null);
export function readyTower() {
  return (waiting ||= (async () => {
    const canvas = document.createElement("canvas");
    canvas.addEventListener("webglcontextlost", e => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", async () => { ctx = await build(canvas); again(); });
    canvas.className = "tw-body"; canvas.setAttribute("aria-hidden", "true");
    ctx = await build(canvas);
    if (ctx.canvas !== canvas) { ctx.canvas.className = canvas.className; ctx.canvas.setAttribute("aria-hidden", "true"); }
    // a first drawing out of sight, so the driver has made its pipelines before a scene moves
    const box = { W: 64, H: 64, was: 0, best: 0 }, A = { glow: 0, spin: 1, rise: 99, yaw: 0, fade: 1, ground: 1, near: 1, amber: 1, open: 0, aim: 0, only: 0, rule: 0, ui: 0, best: 1, turn: 0, turnA: -9, turnB: -9, cur: 0 };
    draw(A, box, paletteOf(), 0, cameraOf(A, box, 0));
    return ctx;
  })());
}

/* ---------- one picture ---------- */
export function draw(A, box, pal, wins, cam) {
  const { canvas, gl } = ctx, dpr = clamp(window.devicePixelRatio || 1, 2, 3), w = Math.round(box.W * dpr), h = Math.round(box.H * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  if (ctx.flat) { drawFlat(A, box, pal, cam, dpr); return; }
  const top = Math.ceil(cam.top - .001), n = Math.max(top + 9, 34), hgt = yOf(top + 1) + A.open, cur = A.aim || A.open ? wins : A.cur;
  const rad = hgt / 2 + 1.7, mid = [0, hgt / 2, 0], deep = 2 * rad + 14, foot = clamp(cam.base / 1.2);
  const SM = mul([1 / rad, 0, 0, 0, 0, 1 / rad, 0, 0, 0, 0, -2 / deep, 0, 0, 0, -1, 1], look(mid.map((x, i) => x + SUN[i] * deep / 2), mid));
  const use = ({ p, u }) => {
    gl.useProgram(p);
    const one = {
      uSpin: A.spin, uYaw: A.yaw, uOnly: A.only, uRise: A.rise, uGlow: A.glow, uOpen: A.open, uCur: cur, uTurnA: A.turnA, uTurnB: A.turnB, uTurn: A.turn, uN: n, uTop: cam.top, uNew: top > cam.top ? ss(0, .7, cam.top - top + 1) : 1,
      uShadeA: pal.shadeA, uAmber: A.amber, uSpill: pal.spill, uTexel: 1 / (2 * rad), uDepth: deep, uFade: A.fade, uFoot: h * .24 * foot * (1 - A.aim), uPre: 0, uWide: w, uSkyPx: h, uGhost: 0, uGhostA: pal.ghost, uCore: 0, uGround: 0, uShadowPass: 0, uK0: 0,
    };
    const three = { uSun: SUN, uEye: cam.e, uS0: pal.stone[0], uS1: pal.stone[1], uW0: pal.won[0], uW1: pal.won[1], uA0: pal.live[0], uA1: pal.live[1], uHot: pal.hot, uC0: pal.core[0], uC1: pal.core[1], uShade: pal.shade };
    for (const k in one) if (u[k]) gl.uniform1f(u[k], one[k]);
    for (const k in three) if (u[k]) gl.uniform3fv(u[k], three[k]);
    gl.uniformMatrix4fv(u.uVP, false, cam.VP); if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, SM); gl.uniform1i(u.uMap, 0); gl.uniform1i(u.uRaw, 1);
    return u;
  };
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
  let u = use(ctx.main);
  for (const t of [gl.TEXTURE1, gl.TEXTURE0]) { gl.activeTexture(t); gl.bindTexture(gl.TEXTURE_2D, null); }
  // the shadow is drawn again only when the shape changes, not when the light or the camera moves
  const form = [A.spin, A.yaw, A.open, A.turn, A.turnA, cur, top].join();
  if (form !== ctx.form) {
    ctx.form = form; gl.bindFramebuffer(gl.FRAMEBUFFER, ctx.fb); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(ctx.body.vao); gl.uniform1f(u.uShadowPass, 1); gl.drawArraysInstanced(gl.TRIANGLES, 0, ctx.body.n, top + 1); gl.uniform1f(u.uShadowPass, 0);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ctx.tex); gl.bindSampler(1, ctx.raw); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ctx.tex);
  const floor = (1 - foot) * A.ground * A.fade * (1 - A.only);
  if (floor > 0) { const g = use(ctx.ground); gl.uniform1f(g.uGround, 1); gl.uniform1f(g.uFade, floor); gl.bindVertexArray(ctx.quad.vao); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.depthMask(true); }
  rule(A, box, pal, cam, w, h, dpr);
  // depth first, then only the faces that are seen are coloured
  u = use(ctx.main); gl.enable(gl.CULL_FACE);
  const slabs = (part, from, count) => { if (count <= 0) return; gl.uniform1f(u.uK0, from); gl.bindVertexArray(part.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, part.n, count); };
  const cores = count => { gl.uniform1f(u.uCore, 1); slabs(ctx.core, 0, count); gl.uniform1f(u.uCore, 0); };
  const both = all => { gl.uniform1f(u.uPre, 1); gl.colorMask(false, false, false, false); all(); gl.uniform1f(u.uPre, 0); gl.colorMask(true, true, true, true); gl.depthMask(false); all(); gl.depthMask(true); };
  // while the rest goes out the lit slab is drawn first, whole, so it shows through them as they fade
  if (A.only > 0) { both(() => slabs(ctx.body, wins, 1)); both(() => { cores(top + 1); slabs(ctx.body, 0, wins); slabs(ctx.body, wins + 1, top - wins); }); }
  else both(() => { cores(top + 1); slabs(ctx.body, 0, top + 1); });
  gl.uniform1f(u.uGhost, 1); both(() => slabs(ctx.body, top + 1, n - top - 1)); gl.disable(gl.CULL_FACE);
}
export const ruleY = (A, box, cam) => at(cam, box, half(A.glow) * 1.4, topY(A.glow), 0)[1];
/* the 2px rule, drawn from the tower out. While it moves the rows it half covers are drawn at half, so it slows without steps */
function rule(A, box, pal, cam, w, h, dpr) {
  const { gl } = ctx, al = A.ui * A.fade; if (al < .01 || A.rule <= 0) return;
  const m = at(cam, box, 0, topY(A.glow), 0)[0] / box.W, x0 = Math.round(w * m * (1 - A.rule)), x1 = Math.round(w * mix(m, 1, A.rule)), t = (ruleY(A, box, cam) - 1) * dpr, b = t + 2 * dpr, t1 = Math.ceil(t - .02), b1 = Math.floor(b + .02);
  const row = (p, q, a) => { if (q <= p || a < .02) return; gl.scissor(x0, h - q, x1 - x0, q - p); gl.clearColor(...pal.line.map(x => x * a), a); gl.clear(gl.COLOR_BUFFER_BIT); };
  gl.enable(gl.SCISSOR_TEST); row(t1 - 1, t1, al * (t1 - t)); row(t1, b1, al); row(b1, b1 + 1, al * (b - b1)); gl.disable(gl.SCISSOR_TEST);
}
/* without WebGL2: the same stack seen from straight ahead, in the same colours */
function drawFlat(A, box, pal, cam, dpr) {
  const g = ctx.flat, css = (c, a) => `rgb(${c.map(x => Math.round(x * 255)).join(" ")} / ${a})`, top = Math.ceil(cam.top - .001);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, box.W, box.H);
  if (A.rule > 0) { const m = at(cam, box, 0, topY(A.glow), 0)[0]; g.fillStyle = css(pal.line, A.ui * A.fade); g.fillRect(m * (1 - A.rule), Math.round(ruleY(A, box, cam)) - 1, mix(m, box.W, A.rule) - m * (1 - A.rule), 2); }
  for (let k = 0; k < top + 9; k++) {
    const r = half(k) * (k % 5 === 4 ? 1.06 : 1), lift = k > wrap(A) ? A.open : 0, a = at(cam, box, -r * 1.2, yOf(k) + TH + lift, 0), b = at(cam, box, r * 1.2, yOf(k) + lift, 0);
    const live = clamp(1 - Math.abs(k - A.glow)) * A.amber, c = k < A.glow ? pal.won[1] : pal.stone[1];
    g.fillStyle = css(c.map((x, i) => mix(x, pal.live[1][i], live)), A.fade * (k === wrap(A) ? 1 : 1 - A.only) * clamp((A.rise - k) / 9) * (k > top ? pal.ghost * (1 - (k - top) / 9) : 1)); g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
  }
}
const wrap = A => Math.floor(A.glow + .5);
