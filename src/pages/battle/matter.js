/* 기술의 재질 (DESIGN.md "Battle"). 불, 물, 번개, 얼음 같은 것을 입자로 흩뿌리지 않고, 하나의 형태를 픽셀마다 계산해 그린다.
   형태(폭발, 줄기, 구체, 돌진, 베기...)와 재질(타입마다의 색과 흐름과 가장자리)을 나누어, 어느 형태든 어느 타입으로 선다.
   물은 뒤의 장면을 실제로 굴절시키는 제 셰이더(SHAPES)를 쓰고, 나머지는 재질의 표(MATTER)를 읽는 셰이더(FORMS)를 쓴다 */
import { compileStart, compileEnd, compiled } from "./gl.js";
import { SOLIDS } from "./solids.js";

const FULL = `#version 300 es
layout(location=0) in vec2 aQ; out vec2 vUv; void main(){ vUv = aQ * .5 + .5; gl_Position = vec4(aQ, 0., 1.); }`;
// four tiling fields in one picture: soft (r), threads (g), caustic net (b), fine foam (a)
const BAKE = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
vec2 h2(ivec2 c, int p, int s){ c = ((c % p) + p) % p; uvec2 q = uvec2(c.x + s * 57, c.y + s * 131) * uvec2(1597334677u, 3812015801u); uint n = (q.x ^ q.y) * 1597334677u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13; return vec2(float(n & 0xffffu), float(n >> 16)) / 65535.; }
float pn(vec2 x, int p, int s){ ivec2 i = ivec2(floor(x)); vec2 f = fract(x), u = f*f*f*(f*(f*6.-15.)+10.); 
  #define G(a,b) dot(normalize(h2(i + ivec2(a,b), p, s) - .5 + 1e-4), f - vec2(a,b))
  return mix(mix(G(0,0), G(1,0), u.x), mix(G(0,1), G(1,1), u.x), u.y) * 1.4; }
float worley(vec2 x, int p, int s){ ivec2 i = ivec2(floor(x)); vec2 f = fract(x); float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec2 g = vec2(z, y), q = g + h2(i + ivec2(z, y), p, s) - f; float d = dot(q, q); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
void main(){
  float r = 0., g = 0., am = .5, w = 0.; int p = 4;
  vec2 q = vUv + .02 * vec2(pn(vUv * 4., 4, 9), pn(vUv * 4., 4, 11));
  for (int i = 0; i < 6; i++) { r += am * pn(vUv * float(p), p, i); float t = 1. - abs(pn(q * float(p), p, i + 20)) * 1.6; g += am * clamp(t, 0., 1.) * clamp(t, 0., 1.); w += am; am *= .52; p *= 2; }
  vec2 cq = vUv + .03 * vec2(pn(vUv * 5., 5, 3), pn(vUv * 5., 5, 5));
  float c = 1. - smoothstep(0., .24, worley(cq * 7., 7, 1)), c2 = 1. - smoothstep(0., .2, worley(cq * 13., 13, 2));
  float a = .5 + .5 * (pn(vUv * 40., 40, 7) * .6 + pn(vUv * 90., 90, 8) * .5);
  o = vec4(.5 + r * .75, g / w, clamp(c * .75 + c2 * .4, 0., 1.), a);
}`;
const VS = `#version 300 es
layout(location=0) in vec2 aQ; uniform mat3 uView; uniform vec4 uBox; uniform vec4 uAx; out vec2 vP, vE;
// uBox: centre and half size in the shape's own units, uAx: origin on the stage, angle, unit
void main(){ vE = aQ; vP = uBox.xy + aQ * uBox.zw; float c = cos(uAx.z), s = sin(uAx.z); vec2 w = uAx.xy + mat2(c, s, -s, c) * vP * uAx.w; gl_Position = vec4((uView * vec3(w, 1.)).xy, 0., 1.); }`;
const HEAD = `#version 300 es
precision highp float; in vec2 vP; uniform sampler2D uN, uBg; uniform vec2 uRes; uniform float uT, uA, uSeed, uDay; uniform vec4 uK;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
const vec3 WHITE = vec3(.96, .99, 1.), AQUA = vec3(.36, .86, .98), MIST = vec3(.60, .72, .98), DEEP = vec3(.04, .34, .62);
vec4 N(vec2 p){ return texture(uN, p); }
vec3 bg(vec2 off){ return texture(uBg, gl_FragCoord.xy / uRes + off).rgb; }
// light: what the water gives off, body: how much of the picture behind it bends and tints, off: how far it bends
void put(vec3 light, float body, vec2 off, float glow){ body = clamp(body, 0., 1.) * uA; vec3 b = bg(off); light = (1. - exp(-1.15 * light)) * uA;
  vec3 thru = mix(b, b * vec3(.62, .90, 1.) + DEEP * .10, .75); thru = mix(thru, vec3(.07, .40, .80) + b * vec3(.0, .10, .16), uDay * body * .92); light *= 1. - uDay * vec3(.52, .40, .34) * smoothstep(1.0, .35, min(light.r, light.g)); float lift = clamp(max(light.r, max(light.g, light.b)), 0., 1.);
  float al = max(body, lift * .85); o0 = vec4(mix(b * (al - body), thru * body, step(1e-4, body)) * (1. - lift * mix(.5, .62, uDay)) + light, al); o0.rgb = min(o0.rgb, vec3(1.)); o1 = vec4(light * glow, al * .6); }
`;
const SHAPES = {
  // a jet flying in: a white heart in a cyan halo, drawn to a point at its head. k: length grown, thinness
  jet: `void main(){
    float u = vP.x, v = vP.y + uK.z * u * (1. - u); float w0 = uK.y;
    float n = textureLod(uN, vec2(u * .5 - uT * 1.7, uSeed), 2.).r - .5; v += n * .07 * (1. - u);
    float tail = smoothstep(uK.x, uK.x + .7, u), w = w0 * pow(max(0., 1. - u), .8) * tail + 1e-4;
    float d = abs(v) / w, th = N(vec2(u * .4 - uT * 2.4, v / w0 * .10 + uSeed)).g;
    float heart = exp(-d * d * 2.2), edge = 1. - smoothstep(.5, 1.5, d), halo = exp(-d * .9) * tail * step(u, 1.) * smoothstep(0., .15, 1. - u);
    put(WHITE * heart * (.9 + th) + AQUA * edge * (.35 + th * .7) + AQUA * halo * .30, edge * .6, vec2(0., v * .1), .22); }`,
  // the clear shell that closes round it. k: how closed, how full of light, how stretched
  dome: `void main(){
    vec2 p = vP; float a = atan(p.y, p.x) / 6.28318; 
    float an = a * 6.28318; vec2 wp = vec2(sin(an * 2. + uT * 5. + uSeed * 9.) * .5 + sin(an * 3. - uT * 7. + uSeed * 5.) * .3, cos(an * 2. - uT * 6. + uSeed * 3.) * .4 + sin(an * 4. + uT * 4.) * .16) * .22 * smoothstep(.15, .85, length(p)); p += wp * .42; float r = length(p), rr = r / max(.05, uK.x);
    float in1 = 1. - smoothstep(.95, 1.005, rr), shell = pow(clamp(rr, 0., 1.), 6.) * in1;
    // sheets of water sliding round the shell: broad and clear, a lit fold along each
    float tw = a * 2. + rr * .26 - uT * .8, mid = smoothstep(.10, .40, rr); float rb = N(vec2(tw, rr * .22 + uSeed)).g, rb2 = N(vec2(tw * 2. + .3, rr * .50 - uT * .2)).g;
    float side = .30 + .70 * smoothstep(.40, .75, rb), line = exp(-pow((rr - .955) / (.012 + .03 * side), 2.)) * side;
    float rib = mid * smoothstep(.55, .84, rb) * smoothstep(.45, 1., rr) * in1, thr = smoothstep(.76, .94, rb2) * smoothstep(.45, .95, rr) * in1;
    float cl = N(p * .26 + vec2(-uT * .5, uT * .22)).r, cl2 = N(p * vec2(.34, .52) + vec2(-uT * 1.0, .3)).g, net = smoothstep(.55, .92, N(vec2(p.x * .15 - uT * .9, p.y * .46 + p.x * p.x * .05 + uSeed)).g);
    float lvl = uK.y * 2.3 - 1.35 + p.y * .85; float full = smoothstep(-.25, .75, lvl + (cl - .5) * 2.4) * in1, hot = smoothstep(.1, 1.25, lvl + (cl2 - .6) * 2.2) * in1;
    float tear = N(vec2(p.x * .10 + uT * .4, p.y * .34 + uSeed)).g * .7 + cl * .3; in1 *= smoothstep(uK.z * 1.25 - .30, uK.z * 1.25 - .06, tear * (1. - .25 * uK.z) + .02); shell *= step(.001, in1); line *= in1; rib *= in1; thr *= in1; full *= in1; hot *= in1;
    vec3 L = MIST * shell * in1 * .55 + AQUA * line * .8 + mix(MIST, AQUA, .4) * rib * .75 + WHITE * thr * .6 + AQUA * full * (.30 + cl2 * .75) + WHITE * net * full * .7 + WHITE * hot * (.35 + cl2);
    put(L, in1 * (.45 + .45 * shell) * smoothstep(0., .25, uK.x), -p / max(r, .001) * pow(clamp(rr, 0., 1.), 4.) * .06 + wp * .03 * in1, .10); }`,
  // the body gone to water: a sharp nose, long threads swept back, the tail breaking to foam. k: how long, how full, how frayed
  comet: `void main(){
    float d = -vP.x; if (d < 0.) discard; float L = uK.x;
    float sway = textureLod(uN, vec2(d * .11 - uT * .9, .13), 2.).r - .5; float y = vP.y - sway * .55 * d * smoothstep(0., 1.6, d) / (1. + .5 * d);
    // a round-shouldered point; s is the stream a thread belongs to, and every stream leaves from the nose and curls a little as it goes
    float w = .50 * pow(d + .0005, .70) + .10 * d, s = y / w, as = abs(s), sd = sign(s);
    float curl = textureLod(uN, vec2(d * .16 - uT * 1.1, s * .10 + .3), 2.).r - .5; float st = s + curl * .55 * smoothstep(.1, 1.4, d);
    vec2 fl = vec2(d * .11 - uT * 1.35, st * .16 + .5);
    float t1 = N(fl).g, t2 = N(fl * vec2(1.6, 2.7) + vec2(-uT * .5, .37)).g, t3 = N(fl * vec2(2.4, 6.) + vec2(-uT * .9, .71)).g, soft = N(fl * vec2(1.3, 1.3) + .53).r;
    // the edge is water thrown off in sheets: it swells and tears as it runs back
    float bil = textureLod(uN, vec2(d * .17 - uT * 1.05, .22 + sd * .19), 1.5).r - .5, rag = N(vec2(d * .20 - uT * 1.3, st * .42 + .1)).g; float open = smoothstep(0., 1.1, d);
    float rim = max(.24, .66 + (bil * 1.25 + (rag - .62) * .85) * open); float env = 1. - smoothstep(rim * .60, rim * 1.12, as);
    float strand = smoothstep(.60, .88, N(vec2(d * .13 - uT * 1.2, st * .60 + .77)).g), wisp = strand * open * (1. - smoothstep(rim, rim + .75, as)) * (1. - env);
    float end = L * (.40 + .70 * N(vec2(st * .7 + .7, uT * .35)).g), tail = 1. - smoothstep(end * .30, end, d); float all = tail * smoothstep(0., .04, d);
    float lace = N(vec2(d * .30 - uT * 1.5, st * .50 + .2)).b, brk = smoothstep(.20, .90, d / L); env *= mix(1., smoothstep(.36, .74, lace * .45 + t1 * .66), brk * .85);
    // bow waves: sheets peeling back from the nose, one after another
    float bw = d * .42 + as * as * .34 * w - uT * 1.5, bow = smoothstep(.70, .93, N(vec2(bw, st * .05 + .9)).g) * smoothstep(.05, .5, d) * exp(-d * .5);
    float near = exp(-d * .55), core = exp(-st * st * 9.) * smoothstep(.02, .40, d) * exp(-d * .34);
    float l1 = smoothstep(.60, .90, t1), l2 = smoothstep(.62, .92, t2), l3 = smoothstep(.64, .94, t3);
    float skin = exp(-pow((as - rim * .78) / .11, 2.)) * exp(-d * .45), nose = exp(-d * 7.) * exp(-s * s * 1.6);
    float gap = .45 + .75 * smoothstep(.42, .78, t1 * .5 + t2 * .5); vec3 C = MIST * (.22 + .40 * soft) * gap + AQUA * near * .50 * gap + WHITE * (l1 * .55 + l2 * .85 + l3 * .62) * (.45 + .60 * near) + WHITE * lace * brk * .55 + WHITE * bow * (.35 + .5 * t2);
    C += AQUA * core * (.80 + 1.1 * l1 + .8 * l2) * gap + WHITE * core * core * (.22 + 1.5 * l2 + .7 * l3 + .6 * l1) + WHITE * skin * (.20 + .75 * t2) + WHITE * nose * 1.3;
    C = C * env + (MIST * .5 + WHITE * .4 * l3) * wisp;
    put(C * uK.y * all, (env * .8 + wisp * .3) * all, vec2(t1 - .6, soft - .5) * .06 * env, .12); }`,
  // the blow: a crown of water spikes round a white heart, turning to cold spray. k: size, age 0 to 1
  burst: `void main(){
    vec2 p = vP; float r = length(p), age = uK.y; float a = atan(p.y, p.x) / 6.28318; a += (textureLod(uN, p * .12 + uSeed, 2.).r - .5) * .06;
    float sp1 = N(vec2(a * 3. + uSeed, .21 + age * .05)).g, sp2 = N(vec2(a * 7. + uSeed, .63)).g, sp3 = N(vec2(a * 15., .37)).g;
    float R = uK.x * (.30 + .46 * pow(sp1, 2.4) + .42 * pow(sp2, 3.4) + .20 * pow(sp3, 4.)); float q = r / max(.02, R);
    float th = N(vec2(a * 8. + uSeed, r * .10 - age * .35)).g, th2 = N(vec2(a * 17., r * .16 - age * .55)).g, cl = N(p * .34 - age * .08).r, lace = N(p * .50 + vec2(uSeed, age * .1)).b;
    float gone = smoothstep(.18, 1., age), env = (1. - smoothstep(.55, 1.03, q)) * smoothstep(gone * 1.25 - .30, gone * 1.25 + .06, .18 + th * .62 + (cl - .5) * .9 - .12 * gone) * smoothstep(gone * 1.0 - .16, gone * 1.0 + .16, q);
    float hot = exp(-pow(r / (uK.x * .235), 2.)) * (1. - smoothstep(.04, .26, age)), glow = exp(-r / uK.x * 4.2) * (1. - smoothstep(.0, .5, age));
    float l1 = smoothstep(.58, .90, th), l2 = smoothstep(.60, .92, th2);
    vec3 C = (mix(AQUA, MIST, .25 + .4 * cl) * (.26 + .40 * th) + WHITE * (l1 * .60 + l2 * .55) + WHITE * lace * .5 * smoothstep(.1, .4, age)) * env + WHITE * hot * 1.6 + AQUA * glow * .6;
    put(C, env * .8, p / max(r, .01) * .05 * env * (1. - age), .16); }`,
  // its light on the floor: a caustic net lying in the court's perspective, foam at its rim. k: reach, strength
  floor: `void main(){
    float persp = 1. / (1. + .55 * vP.y); vec2 p = vec2(vP.x * persp, vP.y * 3.4 * persp); float r = length(p) / uK.x; vec2 q = p * .30 + (textureLod(uN, p * .1 + uT * .12, 2.).r - .5) * .22;
    float n = N(q + vec2(uT * .10, uT * .05)).b * .6 + N(q * 1.3 - vec2(uT * .09, -.4)).b * .6; float fall = exp(-r * r * 3.2) * smoothstep(-.9, -.3, vP.y) * smoothstep(1.3, .8, vP.y);
    put((AQUA * (.13 + pow(n, 2.) * .55) + WHITE * pow(n, 4.) * .22) * fall * uK.y, 0., vec2(0.), .05); }`,
};
// drops: small lenses, the scene upside down in each, a bright rim and one glint
const DVS = `#version 300 es
layout(location=0) in vec2 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aS; uniform mat3 uView; out vec2 vQ; out vec4 vS; 
void main(){ vQ = aQ * 1.15; vS = aS; vec2 ax = aP.zw, n = normalize(vec2(-ax.y, ax.x) + 1e-5) * aS.x; vec2 w = aP.xy + ax * vQ.x + n * vQ.y; gl_Position = vec4((uView * vec3(w, 1.)).xy, 0., 1.); }`;
const DFS = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vS; uniform sampler2D uBg; uniform vec2 uRes; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ float an = atan(vQ.y, vQ.x); float d = length(vQ) * (1. + .10 * sin(an * 2. + vS.z * 6.) + .06 * sin(an * 3. + vS.z * 17.)); float aa = max(fwidth(d), .02), in1 = 1. - smoothstep(1. - aa, 1., d); if (in1 <= 0.) discard;
  float big = vS.y, nz = sqrt(max(0., 1. - d * d)), rim = smoothstep(.55, .97, d) * (.25 + .75 * smoothstep(-.3, .9, dot(normalize(vQ + 1e-4), vec2(-.45, -.89)))) + smoothstep(.75, .97, d) * .35 * smoothstep(.2, 1., vQ.y); vec3 b = texture(uBg, gl_FragCoord.xy / uRes - vQ * .05 * big).rgb;
  vec2 g = vQ - vec2(-.22, -.42); float gl0 = exp(-dot(g, g) * 14.), low = smoothstep(.2, .9, vQ.y) * smoothstep(.98, .6, d);
  vec3 lens = b * (.70 + .3 * nz) + vec3(.03, .11, .17) + vec3(.80, .95, 1.) * rim * .85 + vec3(1.) * gl0 * .9 + vec3(.40, .82, 1.) * low * .38; vec3 dot0 = vec3(.86, .96, 1.);
  vec3 c = mix(dot0, lens, smoothstep(.15, .6, big)); float al = in1 * vS.w * mix(1., .55 + .45 * max(rim, gl0), smoothstep(.15, .6, big)); o0 = vec4(min(c, vec3(1.)) * al, al); o1 = vec4(vec3(.5, .8, 1.) * al * (rim * .10 + gl0 * .25), al * .5); }`;


/* ---------- the other matters: one body of glsl, a table of what each is made of ----------
   c: heart, light, body, edge. m: grain, threads over lobes, how ragged the edge, how soft it is. o: opacity, halo, bloom, spikes in a blow */
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
export const MATTER = {
  fire: { c: ["#FFFBE2", "#FFD43C", "#FF7412", "#A31A05"], m: [1, .22, .74, .16], o: [.96, .42, .22, .22] },
  water: { c: ["#F6FDFF", "#A6EAFF", "#2F9CF2", "#0B4BA0"], m: [.9, .62, .5, .22], o: [.82, .36, .16, .34] },
  grass: { c: ["#FCFFE2", "#D0F750", "#3EBB3A", "#0A5A2C"], m: [1, .7, .46, .24], o: [.9, .40, .18, .72] },
  electric: { c: ["#FFFFF0", "#FFF25C", "#FFB91A", "#B65800"], m: [1.2, .9, .6, .22], o: [.9, .50, .22, .95] },
  ice: { c: ["#FFFFFF", "#D3F7FF", "#6FCBF7", "#3A6CC6"], m: [.9, .45, .5, .42], o: [.86, .46, .14, .62] },
  fighting: { c: ["#FFF8DC", "#FFC44C", "#FF6A1C", "#A42006"], m: [1, .55, .58, .16], o: [.95, .36, .18, .85] },
  poison: { c: ["#FFEAFF", "#F293FF", "#A93EE2", "#471086"], m: [.9, .3, .6, .20], o: [.94, .36, .16, .5] },
  ground: { c: ["#FFF3CE", "#F4C062", "#BA7930", "#5A3210"], m: [1, .3, .66, .20], o: [.96, .24, .12, .6] },
  flying: { c: ["#FFFFFF", "#DBEEFF", "#8AB8F7", "#456AC2"], m: [1, .85, .5, .42], o: [.72, .30, .12, .8] },
  psychic: { c: ["#FFF2FB", "#FF92D4", "#F23B9C", "#7A1288"], m: [.9, .6, .44, .30], o: [.88, .46, .20, .5] },
  bug: { c: ["#FDFFE0", "#DFF45C", "#8FBE18", "#3E6408"], m: [1.1, .75, .5, .22], o: [.9, .36, .16, .85] },
  rock: { c: ["#FFF8E0", "#EACF8C", "#AA864A", "#524028"], m: [1, .35, .62, .18], o: [.97, .22, .12, .7] },
  ghost: { c: ["#F8EEFF", "#B892FF", "#6C3CD4", "#220A56"], m: [.8, .25, .8, .26], o: [.94, .40, .18, .45] },
  umbra: { c: ["#160630", "#4A1FA0", "#A97CF8", "#3C1690"], m: [.8, .3, .6, .2], o: [.98, .5, .2, .5] },
  dragon: { c: ["#F6F2FF", "#AEA0FF", "#5E46F4", "#2A1092"], m: [.95, .5, .62, .20], o: [.93, .42, .20, .6] },
  dark: { c: ["#FFE6EA", "#FF6E8A", "#8C1C4A", "#14050E"], m: [.85, .4, .8, .18], o: [.98, .30, .16, .8] },
  steel: { c: ["#FFFFFF", "#D3E6F2", "#82A6BE", "#3A556E"], m: [1.1, .85, .4, .22], o: [.88, .32, .16, .95] },
  fairy: { c: ["#FFFFFF", "#FFCBEF", "#FF72C8", "#AE2C98"], m: [.9, .55, .44, .34], o: [.86, .46, .20, .6] },
  normal: { c: ["#FFFEF2", "#FFE7A4", "#F2AC40", "#985818"], m: [1, .6, .5, .24], o: [.9, .34, .16, .85] },
  // not types: what is thrown up or breathed out
  gold: { c: ["#FFFBE0", "#FFE27A", "#F2AE22", "#8A5206"], m: [.8, .7, .55, .16], o: [.92, .4, .2, .9] },
  mud: { c: ["#F2E2C6", "#BC9360", "#7D5633", "#3A2415"], m: [1, .3, .66, .20], o: [.98, .10, .05, .5] },
  storm: { c: ["#8E9CC4", "#56648E", "#2E3A60", "#141B36"], m: [.8, 0, .9, .4], o: [.94, 0, 0, .2] },
  void: { c: ["#04010A", "#12062A", "#3A1C78", "#9A6CF0"], m: [.85, .4, .7, .16], o: [1, .3, .12, .75] },
  smoke: { c: ["#B4BACB", "#8890A6", "#5E667E", "#383F54"], m: [.8, 0, .9, .34], o: [.80, 0, 0, .2] },
  dust: { c: ["#F4E2C0", "#D9BC8C", "#AB8656", "#745634"], m: [.8, 0, .9, .34], o: [.86, 0, 0, .2] },
  mist: { c: ["#FFFFFF", "#EAF6FF", "#C2DDF6", "#8FB4DC"], m: [.7, 0, .9, .5], o: [.72, .05, .02, .2] },
  toxin: { c: ["#F3D2FF", "#C784E8", "#8442B4", "#421A6C"], m: [.8, 0, .9, .34], o: [.84, .05, .02, .2] },
  shadow: { c: ["#5A3F9A", "#2A1856", "#130A2C", "#05020C"], m: [.8, .1, .9, .26], o: [.95, .04, .02, .3] },
  cotton: { c: ["#FFFFFF", "#FFF9F2", "#EBDFE8", "#BBAAC6"], m: [.7, 0, .7, .22], o: [.95, 0, 0, .2] },
  // what the solid forms are made of (solids.js): lit, giving no light of their own
  stone: { c: ["#F7F0E2", "#C0B29A", "#857865", "#37302A"], m: [1, .35, .6, .18], o: [1, .2, .04, .7] },
  crag: { c: ["#EFE6D6", "#A2958A", "#5F5650", "#221E1F"], m: [1, .35, .6, .18], o: [1, .2, .04, .7] },
  frost: { c: ["#FFFFFF", "#C9F1FF", "#69BDF0", "#2B56B4"], m: [.9, .45, .5, .3], o: [.80, .4, .14, .6] },
  salt: { c: ["#FFFFFF", "#FBF6F0", "#D3CBDA", "#8B83A6"], m: [1, .3, .5, .2], o: [.97, .2, .10, .6] },
  seedling: { c: ["#FFF7D0", "#D9C06A", "#8F7A2C", "#3F3410"], m: [1, .3, .5, .2], o: [1, .2, .04, .6] },
  apple: { c: ["#FFF1E2", "#FF7A5C", "#D3202E", "#5E0A1E"], m: [1, .3, .5, .2], o: [1, .2, .06, .6] },
  vine: { c: ["#F6FFC8", "#A6DB4C", "#3F9A35", "#0E4423"], m: [1, .5, .5, .2], o: [1, .2, .04, .6] },
  root: { c: ["#F3E3B4", "#B08A4A", "#6C4A25", "#2A1A0E"], m: [1, .5, .5, .2], o: [1, .2, .04, .6] },
  rope: { c: ["#FFF6DF", "#E2BE86", "#A9793F", "#4E3015"], m: [1, .5, .5, .2], o: [1, .2, .04, .6] },
  arm: { c: ["#FFEBD6", "#F0926A", "#93405E", "#2C1233"], m: [1, .5, .5, .2], o: [1, .2, .04, .6] },
  iron: { c: ["#FFFFFF", "#C3D0DE", "#74869C", "#222C3E"], m: [1, .5, .5, .2], o: [1, .2, .12, .6] },
  hexed: { c: ["#FBEFFF", "#C58DF6", "#6E37BE", "#1E0B48"], m: [1, .5, .5, .2], o: [1, .3, .12, .6] },
  rose: { c: ["#FFFFFF", "#FFC4E6", "#F062B4", "#8A1E78"], m: [1, .5, .5, .2], o: [1, .3, .12, .6] },
  silk: { c: ["#FFFFFF", "#F6F8FF", "#C5CEE6", "#7B86AE"], m: [1, .5, .5, .2], o: [1, .28, .10, .6] },
  down: { c: ["#FFFFFF", "#F7FAFF", "#C6D4EE", "#7488B8"], m: [1, .5, .5, .2], o: [1, .1, .05, .6] },
  rage: { c: ["#FFE9DC", "#FF6A52", "#E01F2C", "#6B0618"], m: [1, .5, .5, .2], o: [1, .5, .22, .6] },
};
const GHEAD = HEAD.slice(0, HEAD.indexOf("const vec3 WHITE")) + `in vec2 vE; uniform vec3 uC[4]; uniform vec4 uM, uO;
vec4 N(vec2 p){ return texture(uN, p); }
vec3 ramp(float e){ vec3 c = mix(uC[3], uC[2], smoothstep(.02, .30, e)); c = mix(c, uC[1], smoothstep(.34, .66, e)); return mix(c, uC[0], smoothstep(.70, 1.02, e)); }
// what is behind, bent, where the matter is thin
vec3 bg(vec2 off){ return texture(uBg, gl_FragCoord.xy / uRes + off).rgb; }
/* d: 1 at the heart, 0 at the edge, under 0 outside. q: where on the flow. heat: light of its own on top. w: how much of the raggedness holds here */
float body(float d, vec2 q, float w, out float f){ vec2 s = q * uM.x; vec2 wp = vec2(N(s * .5 + .37).r, N(s * .5 + .11).r) - .5; float a = N(s * .8 + wp * .22).r, b = N(s * vec2(.9, 1.6) + wp * .30 + .5).g, c = N(s * 2.3 + wp * .4 + .23).r; f = mix(a * .72 + c * .28, b * .80 + c * .20, uM.y); return d + (f - .54) * uM.z * 1.9 * w; }
void put(float e, float cov, float halo, vec2 off){
  cov = clamp(cov, 0., 1.) * uA; halo = max(0., halo) * uO.y * uA * (1. - cov) * smoothstep(1., .62, abs(vE.x)) * smoothstep(1., .62, abs(vE.y)); vec3 c = ramp(e); float op = mix(uO.x, 1., smoothstep(.25, .8, e)); c = mix(bg(off) * mix(vec3(1.), uC[2], .55) + uC[3] * .10, c, op);
  // on a pale stage light alone would vanish: the halo is paint there, in the body's own colour
  vec3 h = mix(uC[2], uC[1], .35) * halo; o0 = vec4(c * cov + h * mix(1., .9, uDay), cov + halo * mix(.18, .62, uDay));
  o1 = vec4((c * cov * smoothstep(.35, 1., e) + h * .5) * uO.z * mix(1., .35, uDay), max(cov, halo) * .6); }
`;
const FORMS = {
  // a blow. k: size, age, how much of it is spikes (0: the matter's own), rays
  burst: `void main(){
    vec2 p = vP; float r = length(p), age = uK.y, sp = uO.w; float a = atan(p.y, p.x) / 6.28318; a += (textureLod(uN, p * .11 + uSeed, 2.).r - .5) * .05;
    float s1 = N(vec2(a * 3. + uSeed, .21 + age * .03)).g, s2 = N(vec2(a * 7. + uSeed, .63)).g, s3 = N(vec2(a * 17. + uSeed, .37)).g, l1 = N(vec2(a * 2. + uSeed, r * .10 - age * .5)).r, l2 = N(vec2(a * 5., r * .22 - age * .8 + uSeed)).r;
    float spikes = .30 + .50 * pow(s1, 2.6) + .55 * pow(s2, 3.6) + .34 * pow(s3, 4.4), lobes = .36 + .75 * (l1 - .25) + .34 * (l2 - .5); float R = max(.03, uK.x * mix(lobes, spikes, sp)), q = r / R;
    float f; vec2 fl = vec2(a * mix(3., 8., sp) + uSeed, r * mix(.55, .13, sp) - age * mix(.75, .45, sp)); float d = body((1. - q) * 1.15, fl, smoothstep(.0, .5, q) * mix(1., .55, sp), f);
    // it burns out from the middle: a hole opens in it, torn by the same grain, and the last of it is shards of the rim
    float gone = smoothstep(.14, 1., age), hole = gone * 1.25 + (f - .5) * 1.1 * gone + (s1 - .5) * .7 * gone; d = min(d, (q - hole) * 2.4 + 1.2 * (1. - smoothstep(.0, .22, gone))) - gone * .22; float cov = smoothstep(0., uM.w, d);
    float hot = exp(-pow(r / (uK.x * (.15 + .20 * mix(lobes, spikes, .75))), 2.)) * (1. - smoothstep(.05, .34, age)); float ry = pow(N(vec2(a * 26. + uSeed, .81)).g, 7.) * exp(-r / uK.x * 2.6) * (1. - smoothstep(.0, .42, age)) * uK.w * 2.4 * smoothstep(.02, .2, r);
    float e = d * mix(.95, .85, sp) + (f - .5) * mix(.75, 1.0, sp) + .18 - gone * .30 + hot * 1.2 + ry; cov = max(cov, max(hot, clamp(ry, 0., 1.)));
    put(e, cov, exp(-r / uK.x * 3.1) * (1. - smoothstep(.1, .8, age)) * 1.1, p / max(r, .01) * .03 * (1. - age)); }`,
  // a stream or a beam, from 0 to uK.x along its length. k: length, how far its head has come, how far its tail, flare at the far end
  beam: `void main(){
    float x = vP.x, L = uK.x, u = x / L; float w = mix(.34, 1., smoothstep(0., .10, u)) * mix(1., uK.w, u * u * .4 + u * .6); float sway = (textureLod(uN, vec2(x * .05 - uT * .9, uSeed), 2.).r - .5) * .5 * smoothstep(0., .25, u); float y = (vP.y - sway * w * .5) / w, ay = abs(y);
    float head = uK.y * L, tail = uK.z * L; float ends = min((head - x) * .7 / w + sqrt(max(0., 1. - ay * ay)) - 1. + .3, (x - tail) * mix(.9, .30, step(.01, tail)) / w + .3 * step(tail, .01) + sqrt(max(0., 1. - ay * ay)) * .5 - .45 * step(.01, tail) * (1. - N(vec2(y * .22 + uSeed, uT * .6)).g));
    float f; vec2 fl = vec2(x * .16 / mix(1., uK.w, .5) - uT * mix(1.5, 2.6, uO.w), y * .30 + uSeed); float d = body(min(1. - ay, ends), fl, smoothstep(.10, .85, ay) * .9 + .1, f); float cov = smoothstep(0., uM.w, d);
    float th = N(vec2(x * .10 - uT * 3.0, y * .22 + uSeed)).g, core = exp(-y * y * mix(3.2, 9., uO.w)) * smoothstep(-.1, .4, ends); 
    float coil = exp(-pow((y - sin(x * 1.5 - uT * 26.) * .78) / .10, 2.)) * uO.w * step(0., ends) * smoothstep(0., .1, u);
    float e = d * .62 + (f - .5) * .8 + core * mix(.42, .95, uO.w) * (1. - .55 * u * step(1.4, uK.w)) + smoothstep(.62, .95, th) * .34 + coil * .4;
    put(e, max(cov, core * uO.w), exp(-max(0., ay - .3) * 1.7) * smoothstep(tail - 1.2, tail + .6, x) * smoothstep(.6, -.2, x - head), vec2(0., y * .012) * cov); }`,
  // a ball in flight, its tail behind it. k: tail length, spin, rim, how full
  orb: `void main(){
    vec2 p = vP; float r = length(p), a = atan(p.y, p.x) / 6.28318; float x = -p.x, w = max(.02, 1. - x / max(.01, uK.x)); w = pow(w, .75) * step(0., x); float ay = abs(p.y) / max(.05, w * .92);
    float f, f2; float in0 = min(1. - ay, min((1. - x / max(.01, uK.x)) * 1.6, x * 2. + .1)); float dt = in0 < -.4 ? in0 : body(in0, vec2(-x * .22 - uT * 1.9, p.y * .42 + uSeed), smoothstep(.1, .9, ay), f2); 
    float z = sqrt(max(0., 1. - r * r)); vec2 sph = p / (1. + z) * 1.1; float an = uT * uK.y; sph = mat2(cos(an), sin(an), -sin(an), cos(an)) * sph; float ds = body(1. - r, sph * .55 + uSeed, .30, f);
    float cs = smoothstep(0., .10, ds), ct = smoothstep(0., uM.w, dt) * step(.01, uK.x) * step(-.02, x); float net = N(sph * .42 + vec2(uT * .3, 0.) + uSeed).g; float rim = smoothstep(.55, .98, r) * cs;
    float es = .30 + z * .55 + (f - .5) * 1.0 + smoothstep(.55, .9, net) * .45 - rim * .20 + exp(-r * r * 6.) * uK.w; float et = dt * .75 + (f2 - .5) * .9 + .12 + exp(-x * 1.2) * .25;
    float cov = max(cs, ct); put(mix(et, es, cs), cov, exp(-max(0., r - .7) * 1.9), -p * z * .02); }`,
  // a body on the run, wrapped in it: a rounded nose, everything swept back. k: length, fullness, -, -
  comet: `void main(){
    float d0 = -vP.x + .16; if (d0 < 0.) discard; float L = uK.x, sway = textureLod(uN, vec2(d0 * .10 - uT * .9, .13), 2.).r - .5; float y = vP.y - sway * .4 * smoothstep(0., 1.6, d0) * d0 / (1. + .5 * d0);
    float w = .74 * pow(d0 + .0005, .52) * (1. + .10 * d0), s = y / w, as = abs(s); float st = s + (textureLod(uN, vec2(d0 * .16 - uT * 1.1, s * .1 + .3), 2.).r - .5) * .5 * smoothstep(.1, 1.4, d0);
    float end = L * (.45 + .65 * N(vec2(st * .7 + .7, uT * .35)).g); float f; float d = body((1. - as) * 1.05 - smoothstep(end * .25, end, d0) * 1.1, vec2(d0 * .24 - uT * 1.9, st * .34 + .5), .25 + .75 * smoothstep(0., 1.2, d0), f);
    float cov = smoothstep(0., uM.w, d) * smoothstep(0., .05, d0), th = N(vec2(d0 * .13 - uT * 1.7, st * .30 + uSeed)).g, th2 = N(vec2(d0 * .2 - uT * 2.3, st * .9 + .2)).g; float near = exp(-d0 * .75), nose = exp(-d0 * 5.) * exp(-s * s * 1.4), core = exp(-st * st * 5.) * near, bow = exp(-pow((as - .82) / .13, 2.)) * exp(-d0 * .8);
    float e = d * .55 + (f - .5) * .95 + smoothstep(.60, .92, th) * .5 + smoothstep(.66, .95, th2) * .32 + core * .40 + nose * .75 + bow * .42;
    float wisp = smoothstep(.70, .93, th) * (1. - cov) * exp(-max(0., as - .9) * 3.) * smoothstep(.2, 1., d0) * smoothstep(end, end * .4, d0);
    put(max(e, wisp * .62), max(cov * uK.y, wisp * .75), exp(-max(0., as - .6) * 1.7) * near * 1.3, vec2(f - .5, st * .1) * .03 * cov); }`,
  // the matter called in: threads winding inward to a heart that fills. k: how far drawn in, how full, -, -
  gather: `void main(){
    vec2 p = vP; float r = length(p), a = atan(p.y, p.x) / 6.28318; float n = textureLod(uN, p * .16 + uT * .10, 1.5).r - .5; 
    float t1 = N(vec2(a * 2. + r * .34 + n * .16 + uT * .22, r * .22 + uT * .85 + uSeed)).g, t2 = N(vec2(a * 5. + r * .55 + uT * .30, r * .16 + uT * 1.3)).g, sm = N(vec2(a * 2. + r * .3, r * .5 + uT * .9)).r;
    float reach = mix(1.35, .55, uK.x), ring = smoothstep(reach, reach * .55, r) * smoothstep(.10, .34, r); float str = (smoothstep(.62, .90, t1) + smoothstep(.70, .95, t2) * .7) * ring, veil = smoothstep(.42, .72, sm) * ring * mix(.75, .30, uO.w);
    float R = .06 + .25 * uK.y, q = r / R; float f; float d = body(1. - q, p / R * .30 + vec2(uT * .5, uSeed), .55, f), ball = smoothstep(0., .18, d);
    float e = mix(.24 + str * .55 + veil * .2, d * .8 + .42 + (f - .5) * .8, ball); put(e, max(ball, clamp(str * .85 + veil * .55, 0., 1.) * (.35 + .65 * uK.x)), exp(-r * mix(4.6, 2.6, uK.y)) * (.4 + uK.y), p * .02 * str); }`,
  // flames, light or dust standing up off the floor. x across, y up from 0. k: height, hollow (1: only the sides), age out, spread
  plume: `void main(){
    float y = -vP.y, x = vP.x; float w = mix(1., uK.w, clamp(y / uK.x, 0., 1.)), ax = abs(x) / w; float n = textureLod(uN, vec2(x * .22 + uSeed, y * .13 - uT * .8), 1.5).r - .5; float tip = uK.x * (.50 + .85 * N(vec2(x * .30 / w + uSeed, uT * .22)).g * (1. - .35 * ax));
    float foot = y + .20 * sqrt(max(0., 1. - ax * ax)); float d0 = min(min((1. - ax) * 1.6, (1. - y / max(.05, tip)) * 1.1), foot * 1.7 - .22 + n * .5); float f; float d = body(d0, vec2((x + n * .3) / w * .42 + uSeed, y * .30 - uT * 1.25), smoothstep(-.35, .3, y) * .95, f); d -= uK.z * 1.3;
    float hol = uK.y * exp(-ax * ax * 5.) * smoothstep(-.1, .25, y); float cov = smoothstep(0., uM.w, d) * (1. - hol * .82); float th = N(vec2(x * .5 / w + n * .3 + uSeed, y * .12 - uT * 1.7)).g;
    float e = d * .60 + (f - .5) * .95 + smoothstep(.6, .92, th) * .45 + exp(-y * 1.7) * .34 * (1. - uK.z); put(e * (1. - hol * .3), cov, exp(-max(0., ax - .5) * 2.2) * smoothstep(tip * 1.2, 0., y) * smoothstep(-.25, .0, y) * (1. - uK.z) * .9, vec2(n * .02, 0.)); }`,
  // a cut: a crescent swept from one end to the other. k: how far the head, how far the tail, thickness, curve (the radius it is cut on)
  slash: `void main(){
    float R = uK.w; vec2 c = vec2(0., R), p = vP - c; float r = length(p), half0 = asin(min(1., 1. / R)), a = atan(p.x, -p.y) / half0; float u = a * .5 + .5; float span = smoothstep(uK.y, uK.y + .30, u) * smoothstep(uK.x + .015, uK.x - .05, u) * step(0., u) * step(u, 1.); float prof = pow(max(0., sin(3.14159 * clamp(u, 0., 1.))), .8);
    float w = uK.z * prof * (.35 + .65 * smoothstep(uK.y, uK.x, u)), v = (R - r) / max(.004, w); // 0 on the cutting edge, 1 at the back
    float f; float d = body(min(v * 5. + .35, 1. - v), vec2(u * .85 - uT * 1.3, v * .22 + uSeed), smoothstep(.15, 1., v), f); d = mix(-.5, d, span); float cov = smoothstep(0., uM.w * .8, d); float edge = exp(-pow((v - .06) / .11, 2.)) * span, head = exp(-pow((u - uK.x) / .10, 2.)) * span;
    float th = N(vec2(u * .45 - uT * 1.6, v * .42 + uSeed)).g; put(d * .45 + (f - .5) * .8 + edge * .85 + smoothstep(.6, .92, th) * .4 * (1. - v * .6) + head * .3, max(cov, edge), exp(-abs(v - .2) * 1.2) * span * .8, vec2(0., .012) * cov); }`,
  // lightning from [0,0] to [1,0]. k: thickness, how jagged, forks, how old
  bolt: `float path(float x, float s, float amp){ float e = smoothstep(0., .10, x) * smoothstep(1., .90, x); vec2 q = vec2(x * .42 + s * 3.7, s * 1.31); return ((textureLod(uN, q, 1.).r - .5) * 1.5 + (abs(fract(x * 7. + s * 5.) - .5) - .25) * .26 + (abs(fract(x * 17. + s * 9.) - .5) - .25) * .11 + (textureLod(uN, q * 5.3, 0.).r - .5) * .34) * amp * e; }
  void main(){
    float step0 = floor(uT * 17.) + uSeed * 31., x = vP.x, l = 0., g = 0.; float w = uK.x;
    for (int i = 0; i < 4; i++) { float fi = float(i), on = step(fi, uK.z + .5); if (on < .5) continue; float s = fract(step0 * .137 + fi * .271) * 9.; float y0, x0 = 0., wk = i == 0 ? 1. : .42;
      if (i == 0) y0 = path(x, s, uK.y); else { float a0 = .12 + .22 * fi + .1 * fract(s * 7.), L = .30; x0 = (x - a0) / L; float base = path(a0, fract(step0 * .137) * 9., uK.y); y0 = base + (x0 * L) * (fract(s * 3.) > .5 ? 1. : -1.) * (.5 + fract(s * 11.) * .7) + path(clamp(x0, 0., 1.), s, uK.y * .45); wk *= step(0., x0) * smoothstep(1., .2, x0); }
      float slope = (path(x + .004, s, uK.y) - path(x - .004, s, uK.y)) / .008; float d = abs(vP.y - y0) / sqrt(1. + slope * slope * .6) / (w * max(.05, wk)); float in1 = step(-.001, x) * step(x, 1.001) * step(.01, wk); l += in1 * exp(-d * d * 1.5) * (i == 0 ? 1.3 : 1.); g += in1 * exp(-d * .55) * wk * .8; }
    float fl = .72 + .28 * fract(sin(step0 * 91.7) * 437.5); l *= fl; put(l * 1.15 + g * .22, clamp(l * 1.4, 0., 1.), g * 1.5 * fl, vec2(0.)); }`,
  // a column of turning air, water or flame. x across, y up from 0. k: height, width at the top, width at the foot, how far risen
  vortex: `void main(){
    float y = -vP.y, h = clamp(y / uK.x, 0., 1.), w = mix(uK.z, uK.y, pow(h, .8)); float sway = sin(y * 1.6 - uT * 3.) * .10 * h; float x = (vP.x - sway) / w, ax = abs(x); float z = sqrt(max(0., 1. - x * x)), an = asin(clamp(x, -1., 1.)) / 6.28318;
    float tilt = z * .16; float f, f2; vec2 fr = vec2(an * 1.6 - uT * .95, (y + tilt) * .34 + uSeed), bk = vec2(an * 1.6 + uT * .95 + .5, (y - tilt) * .34 + uSeed); float ends = min(smoothstep(-.12, .06, y) , smoothstep(uK.w * uK.x, uK.w * uK.x - .55, y)); float d = body((1. - ax) * 1.5 * ends + ends * .15 - .15, fr, .9, f), d2 = body((1. - ax) * 1.2 * ends, bk, .9, f2);
    float s1 = N(vec2(an * .9 - uT * .8, (y + tilt) * .62 + uSeed)).g, s2 = N(vec2(an * 1.7 - uT * 1.35, (y + tilt) * 1.2 + .3)).g; float str = smoothstep(.55, .88, s1) * .6 + smoothstep(.62, .92, s2) * .5; float cf = smoothstep(0., .3, d) * (.30 + .70 * smoothstep(.35, .75, s1 + (f - .5))), cb = smoothstep(0., .4, d2) * .5;
    float rim = pow(ax, 3.) * step(ax, 1.); put(d * .30 + (f - .5) * .8 + str * .75 + rim * .25, max(cf, cb * .6) * step(ax, 1.) * ends, exp(-max(0., ax - .7) * 2.4) * ends * .7, vec2(x, 0.) * .02 * cf); }`,
  // a cloud: lit lobes rolling out and thinning. k: size, age, squash of its foot, how lit from inside
  cloud: `vec2 h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.xx + p.yx) * p.xy); }
  // heaped round lobes, each lit from the upper left: the nearest few balls melted into one skin
  void main(){
    vec2 p = vP; float age = uK.y; p.y *= p.y > 0. ? uK.z : 1.; float r = length(p) / uK.x; vec2 q = vP / uK.x * 1.9 * (1. - age * .2) + uSeed * 41.; q += (textureLod(uN, vP / uK.x * .22 + uSeed + uT * .03, 2.).rg - .5) * .9;
    vec2 c0 = floor(q); vec3 acc = vec3(0.); float wt = 1e-4;
    for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 c = c0 + vec2(i, j), h = h2(c + 7.), d = q - c - .5 - (h - .5) * .7; float R = .62 + .34 * h.x, z = R - dot(d, d) / R, w = exp(z * 7.); acc += w * vec3(d / R, max(z, .08)); wt += w; }
    float H = log(wt) / 7., n = clamp(H, 0., 1.), hot = step(.1, uO.y), fine = N(q * .16 + uT * .02).g - .5; float d = 1.0 - r + (n - .55) * 1.1 + fine * .16 - age * age * 1.35; float cov = smoothstep(0., uM.w * 1.3, d);
    vec3 nn = normalize(acc / wt + vec3(p / uK.x * .55, .25)); float lit = clamp(.46 + .50 * dot(nn, vec3(-.42, -.68, .60)) + fine * .12 + (n - .6) * .25, 0., 1.) * .92, burn = clamp(d * .62 + (n - .55) * .8 + .10 - age * .28, 0., 1.05);
    put(mix(lit, burn, hot) + uK.w * exp(-r * r * 3.), cov, hot * exp(-r * 2.2) * (1. - age), p * .01); }`,
  // a ball of glass: a bright rim, threads crawling over it, the scene bent inside. k: -, spin, how much light, -
  bubble: `void main(){
    vec2 p = vP; float r = length(p); float a = atan(p.y, p.x) / 6.28318; r += (textureLod(uN, vec2(a * 1. + uSeed, uT * .3), 2.).r - .5) * .06; float in1 = 1. - smoothstep(.985, 1.0, r); float z = sqrt(max(0., 1. - r * r)); vec2 s = p / (1. + z); float an = uT * uK.y; s = mat2(cos(an), sin(an), -sin(an), cos(an)) * s;
    float th = N(s * .55 + uSeed + uT * .05).g, th2 = N(s * 1.1 - uT * .08).b, rim = pow(clamp(r, 0., 1.), 5.) * in1, spec = exp(-dot(p - vec2(-.38, -.46), p - vec2(-.38, -.46)) * 70.); float l = smoothstep(.60, .92, th) * .55 + th2 * .16;
    float e = .30 + rim * .62 + l * .8 + spec * .7; put(e, in1 * clamp(rim * .92 + l * .6 * uK.z + spec * .8 + .10 * uK.z, 0., 1.), exp(-abs(r - 1.) * 5.) * .8 * uK.z, -p * z * .05 * in1); }`,
  // a voice: fronts of pressed air running out in a cone. k: length, head, spacing, how many
  sound: `void main(){
    vec2 p = vP; float r = length(p), a = atan(p.y, p.x); float n = N(vec2(a * .7 + uSeed, r * .10 - uT * .5)).r - .5, g = N(vec2(a * 2.2 + uSeed, r * .16 - uT * 1.1)).g; float head = uK.y * (uK.x + uK.z * uK.w), ph = (head - r + n * .09) / uK.z; float fr = fract(ph), id = floor(ph); float on = step(0., ph) * step(id, uK.w - .5) * smoothstep(uK.x * 1.15, uK.x * .95, r) * smoothstep(.1, .8, r);
    float cone = smoothstep(.62, .22, abs(a) + n * .30), lead = exp(-fr * 9.) * smoothstep(0., .06, fr), body1 = exp(-fr * 2.4) * smoothstep(0., .06, fr); float cov = on * cone * (lead * .62 + body1 * .42 * smoothstep(.30, .72, g)); put(.34 + lead * .62 + g * .25, cov, on * cone * body1 * .5, normalize(p + .001) * lead * .02 * on); }`,
  // its light on the floor. k: reach, strength, threads, -
  floor: `void main(){
    float persp = 1. / (1. + .55 * vP.y); vec2 p = vec2(vP.x * persp, vP.y * 3.4 * persp); float r = length(p) / uK.x, a = atan(p.y, p.x) / 6.28318; float th = N(vec2(a * 4. + uSeed, r * .28 - uT * .5)).g, n = N(p * .22 + uT * .06).r; float fall = exp(-r * r * 3.0) * smoothstep(-.9, -.3, vP.y) * smoothstep(1.3, .8, vP.y);
    float g = fall * uK.y * (.55 + .7 * smoothstep(.35, .75, n)), t = smoothstep(.62, .92, th) * fall * uK.y * uK.z * smoothstep(.06, .3, r); vec3 c = mix(uC[2], uC[1], clamp(t, 0., 1.)) * (g * .50 + t * .6) * uA; float al = clamp(g * mix(.20, .50, uDay) + t * .4, 0., 1.) * uA; o0 = vec4(c * mix(1., .75, uDay), al); o1 = vec4(c * uO.z * .5 * (1. - uDay), al * .3); }`,
  // wind made of it, over the whole field, running along x. k: how far through, how thick, half its width, -
  gust: `void main(){
    vec2 p = vP; float T = uT, wob = textureLod(uN, vec2(p.x * .045 - T * .30, uSeed), 2.).r - .5; p.y += wob * 1.5 + sin(p.x * .5 - T * 2.) * .10; float a = N(vec2(p.x * .040 - T * .62, p.y * .17 + uSeed)).r, b = N(vec2(p.x * .075 - T * 1.05, p.y * .40 + a * .15 + uSeed)).r, th = N(vec2(p.x * .030 - T * .95, p.y * .46 + uSeed)).g, fine = N(vec2(p.x * .055 - T * 1.7, p.y * 1.05 + .4)).g;
    float W = uK.z, rag = (a - .5) * 3.2 + (th - .5) * 2.4, front = mix(-W * 1.5, W * 2.6, uK.x), in0 = smoothstep(0., 2.6, front - p.x + rag) * smoothstep(0., 3.2, p.x + rag - (front - W * 3.0)); float d = a * .62 + b * .38, m = smoothstep(.46, .78, d + (th - .5) * .30) , s = smoothstep(.58, .90, th) * .75 + smoothstep(.64, .92, fine) * .40; float side = smoothstep(2.35, 1.5, abs(vP.y));
    float cov = in0 * side * clamp(m * .70 + s * .55, 0., 1.) * uK.y; put(.20 + (d - .45) * 1.5 + s * .55, cov, in0 * side * m * .30 * uK.y, vec2(wob, a - .5) * .03 * in0); }`,
  // a wall of it rolling over the court. x across, y up from the foot. k: height, age, -, foam
  wave: `float lob(vec2 q){ float a = abs(textureLod(uN, q, 1.).r * 2. - 1.), b = abs(textureLod(uN, q * 2.1 + .3, 1.).r * 2. - 1.); return a * .62 + b * .38; }
  void main(){
    float y = -vP.y, x = vP.x, roll = uT * .42; float sw = textureLod(uN, vec2(x * .030 + uSeed, uT * .05), 2.).r - .5; float top = uK.x * (.80 + sw * .85) + (textureLod(uN, vec2(x * .11 + uT * .08, uT * .10), 1.).r - .5) * .42; float under = top - y;
    // the face of the wave: water drawn up it in long smooth ribs, dark at the foot, thin and lit from behind near the top
    float bend = sw * .8 + under * .10; float rib = N(vec2(x * .30 + bend, y * .055 - roll)).r, rib2 = N(vec2(x * .70 + bend * 1.6, y * .10 - roll * 1.5 + .4)).r, fine = N(vec2(x * 1.3 + bend * 2., y * .16 - roll * 2.2)).r; float v = clamp(y / max(.1, top), 0., 1.);
    float face = .10 + .20 * v + (rib - .5) * .62 + (rib2 - .5) * .42 + (fine - .5) * .18 + smoothstep(.45, .95, v) * .16;
    // foam: a roll of round white lumps along the top, breaking down the face in shreds
    float l = lob(vec2(x * .16 - uT * .05, under * .22 - roll * .8 + uSeed)), l2 = lob(vec2(x * .16 - uT * .05 - .014, under * .22 - roll * .8 + uSeed - .022)); float roller = smoothstep(.62, .30, under + (l - .3) * .9), shred = smoothstep(.30, .62, l) * smoothstep(1.5, .35, under) * .65; float foam = clamp(max(roller, shred), 0., 1.) * uK.w; float lit = clamp(.74 + (l - l2) * 2.2 + (l - .3) * .35, .45, 1.05);
    float cov = smoothstep(0., .08, under + (l - .32) * .75) * smoothstep(-.25, .95, y + (rib - .5) * 1.0 + (l - .3) * .5); put(mix(clamp(face, 0., .72), lit, foam), cov, 0., vec2(rib - .5, rib2 - .5) * .05 * cov * (1. - foam)); }`,
  // a limb thrown at it, made of its matter: round forms joined, lit from above. k: which (0 fist, 2 open hand, 3 horn, 4 drill), how far gone, -, up
  limb: `float cap(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.), r = mix(ra, rb, h), d = length(pa - ba * h); return d < r ? sqrt(r * r - d * d) : (r - d) * 1.4; }
  float sx(float a, float b, float k){ float h = clamp(.5 + .5 * (a - b) / k, 0., 1.); return mix(b, a, h) + k * h * (1. - h); }
  float form(vec2 p){ float w = uK.x, z = -9.;
    if (w < .5) { z = cap(p, vec2(-1.5, .02), vec2(-.35, .0), .40, .36); z = sx(z, cap(p, vec2(-.26, -.12), vec2(-.20, .16), .46, .46), .12); for (int i = 0; i < 4; i++) { float fy = -.40 + float(i) * .27; z = sx(z, cap(p, vec2(-.10, fy), vec2(.36 - abs(float(i) - 1.3) * .05, fy), .150, .165), .035); } z = sx(z, .16 + cap(p, vec2(-.16, .50), vec2(.22, .34), .14, .13), .04); }
    else if (w < 2.5) { z = cap(p, vec2(-1.5, .04), vec2(-.55, .03), .25, .25); z = sx(z, cap(p, vec2(-.26, -.16), vec2(-.24, .18), .31, .29), .14); z = sx(z, cap(p, vec2(-.02, -.20), vec2(-.02, .18), .25, .23), .12); for (int i = 0; i < 4; i++) { float a = -.30 + float(i) * .17, l = .60 - abs(float(i) - 1.3) * .10; vec2 o = vec2(.10, -.30 + float(i) * .195), d = vec2(cos(a), sin(a)); z = sx(z, cap(p, o, o + d * l * .55, .125, .118), .05); z = sx(z, cap(p, o + d * l * .55, o + d * l, .118, .088), .02); } z = sx(z, cap(p, vec2(-.26, .28), vec2(.02, .56), .15, .13), .10); z = sx(z, cap(p, vec2(.02, .56), vec2(.24, .62), .125, .09), .03); }
    else { float r = .40 * clamp((.95 - p.x) / 2.1, 0., 1.), y = abs(p.y + (w < 3.5 ? .10 * (p.x + .2) * (p.x + .2) : 0.)); if (w > 3.5) r *= 1.12 + .13 * sin(6.28318 * (p.x * 2.6 + asin(clamp(p.y / max(.02, r), -1., 1.)) / 6.28318 - uT * 4.)); z = y < r ? sqrt(r * r - y * y) : (r - y) * 1.4; }
    return z; }
  // a horn's faint ridges, a drill's turning flutes
  float w4(float x, float y){ if (uK.x > 3.5) { float s = 6.28318 * (x * 2.6 + asin(y) / 6.28318 - uT * 4.); return sin(s + .8) * .22 + pow(max(0., sin(s + 1.6)), 8.) * .22 - .06; } float s = fract(x * 1.6 + asin(y) / 6.28318 * 1.6); return (smoothstep(.0, .12, s) * smoothstep(.55, .40, s) - .4) * .10; }
  void main(){
    vec2 p = vP; p.y *= uK.w; float e0 = .012; vec3 zs; for (int i = 0; i < 3; i++) zs[i] = form(p + vec2(i == 1 ? e0 : 0., i == 2 ? e0 : 0.)); float z = zs.x; vec2 g = (zs.yz - z) / e0; vec3 n = normalize(vec3(-g, 1.1)); float f; body(0., vec2(p.x * .30 - uT * .8, p.y * .36 + uSeed), 1., f);
    float back = smoothstep(-1.35, -.35, p.x + (f - .5) * 1.4), gone = uK.y * 1.5 + (f - .5) * uK.y * 1.6; float cov = smoothstep(.0, .05, z) * back * smoothstep(.0, .25, 1.05 - gone); float up = dot(n, normalize(vec3(-.35, -.75 * uK.w, .62))), rim = pow(1. - clamp(n.z, 0., 1.), 2.2);
    float e = .30 + clamp(up, 0., 1.) * .40 + (f - .5) * .50 + rim * .42; if (uK.x > 2.5) { float y = clamp(p.y / max(.02, .40 * (.95 - p.x) / 2.1), -1., 1.); e += w4(p.x, y); }
    put(e, cov * .96, exp(-max(0., -z) * 4.2) * back * (1. - uK.y), n.xy * .015); }`,
  // jaws of light closing: curved fangs above and below. k: how far open, how far gone, -, -
  jaw: `float fang(vec2 p, float L, float w, float lean, out float t){ t = p.y / L; float x = p.x - lean * t * t, hw = w * pow(max(0., 1. - t), .72) * smoothstep(-.55, .10, t); float r = hw - abs(x); return t > 1. ? -1. : r / max(.04, w); }
  void main(){
    float best = -9., bt = 0., bs = 0.; vec2 bp = vec2(0.);
    for (int s = 0; s < 2; s++) { float sg = s == 0 ? 1. : -1.; for (int i = 0; i < 5; i++) { if (s == 1 && i == 4) continue; float k = float(i) - (s == 0 ? 2. : 1.5), x = k * .43; bool big = s == 0 ? (i == 1 || i == 3) : (i == 0 || i == 3); float L = big ? 1.02 : .60, w = big ? .23 : .19; vec2 q = vec2(vP.x - x, (vP.y * sg + uK.x + .86 - x * x * .20)); float t, d = fang(q, L, w, -k * .11, t); if (d > best) { best = d; bt = t; bs = sg; bp = vec2(q.x / w, t); } } }
    float f; body(0., vP * vec2(.35, .3) + uSeed, 1., f); float cov = smoothstep(0., .14, best) * smoothstep(0., .25, 1.05 - uK.y * 1.5 - (f - .5) * uK.y * 1.6), root = smoothstep(.34, -.30, bt); cov *= 1. - smoothstep(-.05, -.5, bt);
    float side = clamp(.5 - bp.x * .42, 0., 1.); put(mix(.62 + side * .42 + (f - .5) * .12, .10 + f * .35, root), cov, exp(-max(0., -best) * 2.2) * step(-2., best) * .9 * (1. - uK.y), vec2(bp.x, 0.) * .02 * cov); }`,
  ...SOLIDS,
};
/* the forms that are several things in one (uK.x says which): a program to each thing, with the rest of the text cut away as it is built.
   In one program each, the driver held a phone for 250 ms at its first draw (2026-12-28). A new thing is added to its row here */
const KINDS = { solid: [0, 1, 2, 3, 4, 5, 6], limb: [0, 2, 3, 4], toy: [0, 1, 2, 3, 4] };
const programsOf = ([k, f]) => (KINDS[k] ? KINDS[k].map(w => [`${k}.${w}`, [VS, GHEAD + f.replaceAll("uK.x", `${w}.`)]]) : [[k, [VS, GHEAD + f]]]);
export function matterOf(e) {
  const gl = e.gl;
  if (e.water) return e.water;
  const W = e.water = { list: [], drops: [], p: {} };
  /* the programs are asked for one a frame, once the stage has come up, and built by the driver beside the page; each is taken when it is
     ready, or when a move needs it. All asked for and waited on as the stage came up, they held a phone for 780 ms as the tower's slab
     landed (2026-12-28) */
  const SRC = Object.fromEntries([...Object.entries(FORMS).flatMap(programsOf), ...Object.entries(SHAPES).map(([k, f]) => ["w." + k, [VS, HEAD + f]]), ["drop", [DVS, DFS]], ["bake", [FULL, BAKE]]]);
  const asked = {}, ask = k => asked[k] ||= compileStart(gl, ...SRC[k]), waiting = Object.keys(SRC), born = performance.now();
  const get = k => W.p[k] ||= compileEnd(gl, ask(k));
  // the fields, painted once by the GPU, in the middle of the scene's own drawing
  let tex = null;
  const field = () => {
    const S = 512, fb = gl.createFramebuffer(), bake = get("bake"); tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.viewport(0, 0, S, S); gl.disable(gl.BLEND);
    gl.useProgram(bake.p); gl.bindVertexArray(e.quadVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND); gl.bindVertexArray(null); gl.deleteFramebuffer(fb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, e.sceneRT.fb); gl.viewport(0, 0, e.sw, e.sh);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  const CAP = 900, buf = gl.createBuffer(), vao = gl.createVertexArray(), data = new Float32Array(CAP * 8);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, e.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (const i of [0, 1]) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(1 + i, 1); } gl.bindVertexArray(null);
  let copy = null;
  // the picture so far, half size, for the water to bend
  const snap = () => {
    const w = e.sw >> 1, h = e.sh >> 1;
    if (!copy || copy.w !== w || copy.h !== h) { if (copy) { gl.deleteTexture(copy.t); gl.deleteFramebuffer(copy.fb); } const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); copy = { t, fb: f, w, h }; }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, e.sceneRT.fb); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, copy.fb); gl.blitFramebuffer(0, 0, e.sw, e.sh, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, e.sceneRT.fb);
  };
  const common = P => { if (!tex) field(); gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); if (P.u.uN) gl.uniform1i(P.u.uN, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, copy.t); if (P.u.uBg) gl.uniform1i(P.u.uBg, 1); if (P.u.uRes) gl.uniform2f(P.u.uRes, e.sw, e.sh); };
  // add({ kind, layer, t0, dur, at(k, ms) → { x, y, ang, unit, box: [cx, cy, hw, hh], k: [4], a } })
  W.add = s => { W.list.push({ layer: 1, seed: Math.random(), of: "water", ...s, t0: (s.t0 ?? e.T) + (s.delay || 0) }); };
  /* a driver builds a program for good at its first draw, 30 to 250 ms each: each is drawn once with nothing to show, one a frame, while
     nothing on the page moves (a choice is waited for), before any move asks for it */
  const cold = Object.keys(SRC).filter(k => k !== "drop");
  const still = () => !e.tweens.length && !W.list.length && !document.getAnimations().some(a => a.playState === "running" && a.effect?.getComputedTiming().endTime !== Infinity);
  W.draw = (view, layer) => {
    if (waiting.length && layer === 1 && performance.now() - born > 900) ask(waiting.pop());
    else if (cold.length && !waiting.length && layer === 1 && still()) {
      const i = cold.findIndex(k => W.p[k] || compiled(gl, asked[k])), k = cold[i];
      if (k) { cold.splice(i, 1); if (k === "bake") { if (!tex) field(); } else { snap(); const P = get(k); common(P); gl.uniformMatrix3fv(P.u.uView, false, view); gl.uniform4f(P.u.uBox, 0, 0, 0, 0); gl.bindVertexArray(e.quadVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null); } }
    }
    W.list = W.list.filter(s => e.T < s.t0 + s.dur);
    const mine = W.list.filter(s => s.layer === layer && e.T >= s.t0).sort((a, b) => (a.z || 0) - (b.z || 0));
    if (mine.length) {
      snap(); gl.bindVertexArray(e.quadVao);
      for (const s of mine) {
        const ms = e.T - s.t0, o = s.at(ms / s.dur, ms), P = o && get(s.of === "water" && SHAPES[s.kind] ? "w." + s.kind : KINDS[s.kind] ? `${s.kind}.${o.k[0]}` : s.kind);
        if (!o || (o.a ?? 1) < .004) continue;
        common(P); gl.uniformMatrix3fv(P.u.uView, false, view); gl.uniform4f(P.u.uBox, ...o.box); gl.uniform4f(P.u.uAx, o.x, o.y, o.ang || 0, o.unit); gl.uniform4f(P.u.uK, ...o.k);
        if (P.u.uC) { const m = MATTER[s.of] || MATTER.normal; m.f ||= new Float32Array(m.c.flatMap(hx)); gl.uniform3fv(P.u.uC, m.f); gl.uniform4f(P.u.uM, ...m.m); gl.uniform4f(P.u.uO, ...m.o); }
        if (P.u.uDay) gl.uniform1f(P.u.uDay, e.light ? 1 : 0); if (P.u.uT) gl.uniform1f(P.u.uT, e.T / 1000 + s.seed * 7); if (P.u.uA) gl.uniform1f(P.u.uA, o.a ?? 1); if (P.u.uSeed) gl.uniform1f(P.u.uSeed, s.seed);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.bindVertexArray(null);
    }
    if (layer !== 1 || !W.drops.length) return;
    const dt = Math.min(.05, Math.max(0, (e.T - (W.last ?? e.T)) / 1000)); W.last = e.T; let n = 0;
    W.drops = W.drops.filter(d => e.T < d.t0 + d.life);
    for (const d of W.drops) {
      if (e.T < d.t0 || n >= CAP) continue;
      const age = (e.T - d.t0) / d.life, f = Math.exp(-d.drag * dt); d.vx *= f; d.vy = d.vy * f + d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.floor && d.y > d.floor) { d.life = 0; continue; }
      const sp = Math.hypot(d.vx, d.vy) || 1, st = Math.min(d.len, 1 + sp * d.st), r = d.r * (1 - age * .35), al = Math.min(1, (1 - age) * 3) * Math.min(1, age * 14 + .2);
      data.set([d.x, d.y, d.vx / sp * r * st, d.vy / sp * r * st, r / Math.sqrt(Math.sqrt(st)), d.big, d.seed, al * d.a], n * 8); n++;
    }
    if (!n) return;
    const D = get("drop"); snap(); common(D); gl.uniformMatrix3fv(D.u.uView, false, view); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 8); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null);
  };
  W.spray = (n, make) => { if (!W.drops.length) W.last = e.T; for (let i = 0; i < n; i++) W.drops.push({ t0: e.T, life: 500, g: 0, drag: 1.5, st: .0012, len: 3.5, a: 1, seed: Math.random(), big: 0, ...make(i, n) }); };
  return W;
}
