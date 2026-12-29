/* 날씨와 필드, 룸이 바꾸는 땅과 공기 (DESIGN.md "Battle", The stage). 코트와 같은 카메라(hall.js P3)로 화면의 한 점이 바닥의 어디인지, 공기의 어디인지 구해
   한 번에 칠한다. 땅은 코트 밖으로 풀리며 페이지의 바탕으로 사라지고 공기도 위와 옆에서 사라져, 무대가 상자로 보이지 않는다. 늘 포켓몬의 뒤다.
   A kind's program is built the first time it is on the stage, beside the page, and its ground comes in when it is there. */
import { ACROSS, F, VP, Z_FAR } from "./hall.js";
import { reduced } from "../../components/common/motion.js";
import { compileStart, compileEnd, compiled, lerp, clamp } from "./gl.js";

const VS = `#version 300 es
layout(location=0) in vec2 aQ; uniform mat3 uView; uniform vec2 uR; out vec2 vP;
void main(){ vP = (aQ * .7 + .5) * uR; gl_Position = vec4((uView * vec3(vP, 1.)).xy, 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float;
in vec2 vP; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform sampler2D uN; uniform vec2 uR; uniform float uT, uL, uK, uS, uD, uX; uniform vec3 uC[4];
#define PI 3.14159265
float n1(vec2 p){ return texture(uN, p).r; }
float fb(vec2 p){ return n1(p) * .6 + n1(p * 2.17 + .37) * .27 + n1(p * 4.6 + .71) * .13; }
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 41.7)); }
vec3 dn(vec3 a, vec3 b){ return mix(a, b, uL); }
// hy: how far under the horizon, in stage heights; w: the floor point in the camera's heights; X: across, the side lines at 1; fp: a pixel on the floor
float hy, Z, X; vec2 w, fp;
float air, floorA;
vec3 G = vec3(0.);
void place(){
  hy = vP.y / uR.y - ${VP}; Z = hy > .02 ? ${F} / hy : 70.; w = vec2((vP.x - uR.x * .5) / (${F} * uR.y) * Z, Z); X = w.x / ${ACROSS};
  fp = vec2(Z, Z * Z) / (${F} * uR.y * uD);
  // on a wide stage the sides go out into the page; on a phone the stage is the screen's width and they run off it
  float side = mix(1., smoothstep(0., .16, min(vP.x, uR.x - vP.x) / uR.x), clamp((uR.x / uR.y - 1.4) / .6, 0., 1.)), top = smoothstep(0., .34, vP.y / uR.y);
  floorA = smoothstep(10., 5.4, Z) * smoothstep(1.95, 1.1, abs(X)) * mix(1., side, smoothstep(.95, 1.3, abs(X))); air = side * top;
}
float ln(float d, float hw, float f){ hw = max(hw, .7 * f); return 1. - smoothstep(hw - f * .5, hw + f * .5, abs(d)); }
// the court's own lines, painted in whatever the ground has become
float lines(){
  float in1 = step(abs(X), 1.004), nz = step(Z, ${Z_FAR + .01}), r = length(w - vec2(0., 2.9)), rf = mix(fp.x, fp.y, abs(w.y - 2.9) / max(r, .01));
  float a = ln((abs(X) - 1.) * ${ACROSS}, .006, fp.x) * nz; a = max(a, ln(Z - ${Z_FAR}, .006, fp.y) * in1); a = max(a, ln(Z - 2.9, .006, fp.y) * in1 * step(.08, abs(w.x)));
  a = max(a, ln(r - .26, .006, rf)); return max(a, ln(r - .08, .006, rf));
}
// what lies over the scene: a colour that covers, and G, light that adds and blooms
void put(vec3 c, float a){ a = clamp(a, 0., 1.) * uK; o0 = vec4(c * a + G * uK * (1. - .75 * uL), a); o1 = vec4(G * uK * .8 * (1. - uL), a * .6); }
// a terrain spreads over the court from its centre, a bright front running ahead of it
float rim;
float spread(){ float d = length((w - vec2(0., 2.9)) * vec2(1., .7)) + (fb(w * .11) - .5) * .5, R = uS * 6.; rim = exp(-pow((d - R) * 5., 2.)) * (1. - smoothstep(.75, 1., uS)); return smoothstep(R + .02, R - .35, d); }
vec3 over(vec3 under, vec3 c, float a){ return mix(under, c, clamp(a, 0., 1.)); }
void sum(vec3 airC, float airA, vec3 flC, float flA){ airA *= air; flA *= floorA; float a = flA + airA * (1. - flA); put(a > .001 ? (flC * flA + airC * airA * (1. - flA)) / a : flC, a); }
`;

const BODY = {
  /* 비: 하늘이 닫히고 코트가 젖는다. 물 위에 하늘이 비치고, 빗방울마다 고리가 번진다 */
  rain: `
void main(){ place(); vec2 q = vP / uR.y;
  float roll = fb(vec2(q.x * .16 + uT * .008, q.y * .5 - uT * .003)), roll2 = fb(vec2(q.x * .3 - uT * .013, q.y * .9 + .4));
  float lit = smoothstep(.34, .72, roll * .6 + roll2 * .5), mist = exp(-abs(hy - .22) * 7.);
  float bolt = uX * step(.8, h1(vec2(floor(uT * .2), 3.))) * exp(-fract(uT * .2) * 14.);
  vec3 a = mix(dn(vec3(.055, .085, .15), vec3(.53, .60, .70)), dn(vec3(.20, .28, .41), vec3(.80, .85, .91)), lit) + mist * dn(vec3(.07, .10, .15), vec3(.10)) + bolt * vec3(.35, .4, .5);
  for (int i = 0; i < 2; i++) { float k = i == 0 ? 95. : 52., sp = i == 0 ? 1.7 : 2.5, x = (q.x + q.y * .16) * k, id = floor(x), h = h1(vec2(id, float(i) + 2.)), f = fract(q.y * (i == 0 ? .95 : .7) - uT * sp * (.85 + h * .3) + h * 9.);
    a += smoothstep(.5, .1, abs(fract(x) - .5)) * smoothstep(.62, 1., f) * step(.35, h) * dn(vec3(.13, .17, .23), vec3(-.13, -.11, -.08)); }
  // the wet floor
  vec2 rip = vec2(0.); float crest = 0.;
  for (int i = 0; i < 3; i++) { vec2 g = w * (2.6 + float(i) * 1.3) + float(i) * 7.3, id = floor(g), h = h2(id + float(i) * 19.); float t = fract(uT * (.9 + h.x * .5) + h.y * 5.); vec2 r = fract(g) - .5 - (h - .5) * .4; float d = length(r), s = d - t * .44;
    float e = exp(-s * s * 900.) * (1. - t) * smoothstep(.5, .36, d); rip += r / max(d, .02) * e; crest += e; }
  float pud = smoothstep(.45, .6, fb(w * .1 + 3.1)), graze = smoothstep(1.5, 5.4, Z);
  // the sky in the water, drawn down the floor as wet ground draws it
  float refl = fb(vec2((vP.x / uR.y) * .5 + rip.x * .06 + (n1(w * .7 + uT * .02) - .5) * .05, .3 + uT * .004 + q.y * .06));
  vec3 fl = mix(dn(vec3(.035, .07, .14), vec3(.52, .60, .70)), dn(vec3(.28, .39, .56), vec3(.88, .92, .96)), clamp(.08 + graze * .45 + pud * .2 + (refl - .45) * 1.3 * (.5 + pud * .5) + rip.y * .3, 0., 1.));
  fl += crest * dn(vec3(.20, .26, .34), vec3(.12)) * smoothstep(7., 3., Z); fl = over(fl, dn(vec3(.62, .73, .88), vec3(.98)), lines() * .6);
  G = dn(vec3(.10, .15, .22), vec3(0.)) * (mist * .5 * air + crest * floorA * .5) + bolt * .3;
  sum(clamp(a, 0., 1.), dn(vec3(.9), vec3(.85)).x, clamp(fl, 0., 1.), .97); }`,
  /* 쾌청: 왼쪽 위에서 쏟아지는 빛. 공기가 금빛으로 차고 바닥에 빛이 고인다. 해는 그리지 않는다 */
  sun: `
void main(){ place(); vec2 q = vP / uR.y, s = q - vec2(-.05 * uR.x / uR.y, -.22); float d = length(s), an = atan(s.y, s.x);
  float ray = pow(n1(vec2(an * 1.35, uT * .010)) * n1(vec2(an * 2.6 + .4, -uT * .014 + .2)) * 3.2, 2.4), glare = exp(-d * 2.1), beam = min(ray, 1.4) * exp(-d * .75);
  vec3 a = mix(dn(vec3(.34, .15, .05), vec3(1., .90, .68)), dn(vec3(.98, .68, .30), vec3(1., .97, .82)), clamp(glare * .85 + beam * .50, 0., 1.));
  // the floor: baked, with the light lying on it in moving pools and the air above it trembling at the far line
  float grain = fb(w * .5), ca = 1. - abs(2. * fb(w * .16 + vec2(uT * .012, uT * .007) + (n1(w * .31 - uT * .01) - .5) * .12) - 1.), pool = smoothstep(.72, 1., ca);
  float hot = smoothstep(2.6, -1.6, w.x * .8 + (Z - 3.) * -.3);
  vec3 fl = mix(dn(vec3(.42, .20, .06), vec3(.95, .74, .40)), dn(vec3(.86, .55, .19), vec3(1., .90, .62)), clamp(hot * .34 + (grain - .3) * .5 + beam * .42, 0., 1.)) + pool * dn(vec3(.16, .10, .03), vec3(.06, .06, .08));
  float shim = exp(-pow((hy - .265 - (n1(vec2(q.x * .8, uT * .12)) - .5) * .03) * 40., 2.)); fl += shim * dn(vec3(.20, .13, .05), vec3(.12)); a += shim * dn(vec3(.20, .13, .05), vec3(.1));
  fl = over(fl, dn(vec3(1., .88, .62), vec3(1.)), lines() * .85);
  G = vec3(1., .66, .26) * (glare * .20 + beam * .13 + pool * floorA * .04 + shim * .05) * air * (1. + uX * .35);
  sum(clamp(a, 0., 1.), dn(vec3(.62 + .3 * clamp(glare * 1.5 + beam * .4, 0., 1.)), vec3(.9)).x, clamp(fl, 0., 1.), .96); }`,
  /* 모래바람: 바닥은 바람결이 난 모래밭, 공기는 옆으로 달리는 모래의 겹 */
  sand: `
void main(){ place(); vec2 q = vP / uR.y; float wob = (n1(vec2(q.x * .2 - uT * .05, q.y * .4)) - .5) * .12;
  float a1 = fb(vec2(q.x * .13 - uT * .085, q.y * .55 + wob)), a2 = fb(vec2(q.x * .3 - uT * .21, q.y * 1.5 + wob + .4)), a3 = n1(vec2(q.x * .35 - uT * .55, q.y * 5. + wob * 4.));
  float den = smoothstep(.36, .68, a1 * .62 + a2 * .42), gust = smoothstep(.54, .78, a3) * smoothstep(.36, .6, a2);
  vec3 a = mix(dn(vec3(.20, .11, .05), vec3(.80, .62, .38)), dn(vec3(.70, .47, .23), vec3(.97, .87, .68)), den) + gust * dn(vec3(.16, .11, .05), vec3(.08));
  float dune = fb(w * .07 + 1.7), ph = w.x * 15. + w.y * 5. + fb(w * .11) * 20., k = smoothstep(.10, .02, fp.x + fp.y * .33), r = (1. - abs(sin(ph * .5))) * 1.5 - .6;
  float blow = smoothstep(.52, .74, n1(vec2(w.x * .16 - uT * .30, w.y * .8 + wob))) * smoothstep(.35, .6, n1(vec2(w.x * .05 - uT * .12, w.y * .2)));
  vec3 fl = mix(dn(vec3(.33, .20, .09), vec3(.80, .62, .36)), dn(vec3(.76, .54, .28), vec3(.98, .88, .67)), clamp(.44 + (dune - .5) * 1.5 + r * .42 * k, 0., 1.)) + blow * dn(vec3(.24, .19, .12), vec3(.09, .1, .12));
  fl = over(fl, dn(vec3(.98, .88, .70), vec3(1.)), lines() * (.25 + .6 * smoothstep(.60, .40, dune + blow * .2)));
  float low = exp(-abs(hy - .26) * 6.); fl = mix(fl, a, low * .5 * den);
  sum(clamp(a, 0., 1.), .62 + .33 * den, clamp(fl, 0., 1.), .97); }`,
  /* 눈: 코트에 눈이 쌓여 굴곡이 생기고, 가루눈이 바닥을 스친다 */
  snow: `
float hgt(vec2 p){ p.y += (n1(p * .05) - .5) * 2.; return n1(p * vec2(.028, .075)) * 1.7 + n1(p * vec2(.10, .19) + .3) * .32 + n1(p * .8) * .035; }
void main(){ place(); vec2 q = vP / uR.y;
  float c = fb(vec2(q.x * .12 + uT * .006, q.y * .4)), hz = exp(-abs(hy - .2) * 4.);
  vec3 a = mix(dn(vec3(.10, .16, .27), vec3(.70, .81, .92)), dn(vec3(.44, .56, .73), vec3(.90, .95, .99)), clamp(c * .75 + hz * .55 - .12, 0., 1.));
  for (int i = 0; i < 3; i++) { float k = 9. + float(i) * 8.; vec2 g = vec2(q.x + sin(uT * .5 + q.y * 3. + float(i)) * .02 + uT * .012, q.y - uT * (.13 - float(i) * .025)) * k, id = floor(g), h = h2(id + float(i) * 31.); vec2 r = fract(g) - .5 - (h - .5) * .6; float fl = smoothstep(.15 + .08 * h.x, .03, length(r)) * step(.45, h.y);
    a = over(a, dn(vec3(.96, .98, 1.), vec3(1.)), fl * (.75 - float(i) * .18)); }
  float e = .05 + Z * .012, dh = hgt(w) - hgt(w + vec2(-e, e * .8)), sh = smoothstep(.0, .85, .66 + dh * 6.5), blow = smoothstep(.55, .8, n1(vec2(w.x * .1 + uT * .05, w.y * .5))) * .5;
  vec3 fl = mix(dn(vec3(.42, .54, .74), vec3(.68, .79, .92)), dn(vec3(.86, .92, .98), vec3(.985, .995, 1.)), sh); fl = mix(fl, dn(vec3(.52, .65, .84), vec3(.80, .89, .97)), smoothstep(3.6, 6.5, Z) * .55) + blow * .10;
  vec2 g = w * 26., id = floor(g); float sp = step(.985, h1(id)) * smoothstep(.35, .05, length(fract(g) - .5)) * pow(.5 + .5 * sin(uT * 2. + h1(id + 5.) * 40.), 6.) * smoothstep(4.2, 2.2, Z);
  fl = over(fl, dn(vec3(.42, .54, .74), vec3(.50, .62, .78)), lines() * .5 * smoothstep(.72, .40, hgt(w) * .5));
  G = vec3(.7, .85, 1.) * sp * floorA * .8;
  sum(clamp(a, 0., 1.), .86, clamp(fl, 0., 1.), .98); }`,
  /* 일렉트릭필드: 코트 밑으로 전류가 흐른다. 격자 위를 빛이 달리고 번개 줄기가 바닥을 기어간다 */
  electricterrain: `
void main(){ place(); float m = spread(), near = smoothstep(7., 3., Z);
  vec2 u = vec2(w.x + w.y, w.x - w.y) * 1.7; vec2 c = abs(fract(u) - .5), f = fp * 1.9; float gx = ln(.5 - c.x, .012, f.x + f.y * .7), gy = ln(.5 - c.y, .012, f.x + f.y * .7);
  vec2 id = floor(u + .5); float run = pow(n1(vec2(u.y * .06 - uT * .16, id.x * .137)), 3.) * gx + pow(n1(vec2(u.x * .06 + uT * .14, id.y * .173 + .5)), 3.) * gy;
  float v = 0.; for (int i = 0; i < 3; i++) { float fi = float(i), tk = floor(uT * (5. + fi)); vec2 p = w * (.11 + fi * .05) + vec2(uT * .01 * (fi - 1.), fi * .31) + (n1(w * .9 + tk * .13) - .5) * .022; float r = abs(fb(p) - .5), on = smoothstep(.52, .66, n1(vec2(tk * .071 + fi * .3, w.x * .05 + .1)));
    v += on * (.0032 / (r + .0032)) * smoothstep(.07, .0, r); } v = min(v, .9);
  float pulse = .5 + .5 * sin(length(w - vec2(0., 2.9)) * 5. - uT * 3.), body = fb(w * .13 + uT * .01);
  vec3 fl = mix(dn(vec3(.10, .115, .045), vec3(.93, .85, .42)), dn(vec3(.48, .43, .05), vec3(1., .96, .66)), clamp(body * .9 + pulse * .12 - .1, 0., 1.));
  fl = over(fl, dn(vec3(.88, .82, .22), vec3(.78, .60, .02)), max(gx, gy) * .22); fl = over(fl, dn(vec3(1., .97, .55), vec3(.86, .62, .0)), run * 2.2); fl = over(fl, dn(vec3(1., 1., .82), vec3(.80, .52, .0)), v * .9); fl = over(fl, dn(vec3(1., .96, .62), vec3(1.)), lines() * .9);
  float up = exp(-abs(hy - .27) * 9.) * (.65 + .35 * n1(vec2(vP.x / uR.y * .5, uT * .15)));
  G = vec3(1., .86, .22) * ((run * .7 + v * .8 + rim) * floorA * near * m + up * air * .20 * uS);
  sum(dn(vec3(.55, .48, .10), vec3(1., .93, .55)), up * .55 * uS, fl, .95 * m); }`,
  /* 그래스필드: 풀이 자란다. 원근을 따라 줄지어 선 잎 위로 바람이 물결친다 */
  grassyterrain: `
void main(){ place(); float m = spread(); const float S = .0105;
  float wind = sin(w.x * 1.3 + w.y * .9 - uT * 1.5 + fb(w * .08) * 7.) * .5 + .5, patch_ = fb(w * .10 + .2);
  vec3 lo = mix(dn(vec3(.02, .13, .07), vec3(.20, .52, .26)), dn(vec3(.05, .22, .09), vec3(.30, .62, .30)), patch_), hi = mix(dn(vec3(.12, .47, .20), vec3(.45, .78, .38)), dn(vec3(.42, .72, .24), vec3(.70, .90, .48)), clamp(patch_ * .7 + wind * .5, 0., 1.));
  vec3 fl = mix(lo, hi, .30); float lz = floor(log(Z) / S), xs = (vP.x - uR.x * .5) / (${F} * uR.y), sp = uS;
  for (int i = 0; i < 11; i++) { float li = lz - float(i), zr = exp(li * S), x = xs * zr * 46. + h1(vec2(li, 1.)) * 9., id = floor(x), h = h1(vec2(id, li)); float y = 1. - zr / Z, hb = (.045 + .055 * h) * sp, u = y / hb; if (u >= 1.) continue;
    float b = (wind - .35) * .9 * u * u + (h - .5) * .5 * u, d = abs(fract(x) - .5 - b * .6), c = 1. - smoothstep(.40 * (1. - u), .40 * (1. - u) + .22, d); fl = mix(fl, mix(lo * .8, hi * (.82 + .36 * h), u * .85 + .12), c); }
  fl = mix(fl, dn(vec3(.10, .36, .20), vec3(.56, .82, .50)), smoothstep(4., 7., Z) * .5); fl += pow(wind, 5.) * dn(vec3(.07, .12, .03), vec3(.05));
  fl = over(fl, dn(vec3(.80, .95, .78), vec3(1.)), lines() * .5);
  float up = exp(-abs(hy - .27) * 8.);
  G = vec3(.5, 1., .5) * rim * floorA * m * .5;
  sum(dn(vec3(.10, .34, .18), vec3(.80, .95, .76)), up * .42 * uS, fl, .97 * m); }`,
  /* 미스트필드: 분홍 안개가 바닥에 고여 천천히 감긴다. 높이가 다른 세 겹이라 깊이가 있다 */
  mistyterrain: `
void main(){ place(); float m = spread();
  vec3 fl = mix(dn(vec3(.20, .11, .28), vec3(.84, .62, .86)), dn(vec3(.42, .24, .48), vec3(.95, .80, .94)), fb(w * .10)); fl = over(fl, dn(vec3(1., .84, .97), vec3(1.)), lines() * .7);
  float a = 0.; vec3 col = fl;
  for (int i = 0; i < 4; i++) { float fi = float(i), y = .02 + fi * .13; if (hy < .03) break; float zp = ${F} * (1. - y) / hy; vec2 p = vec2((vP.x - uR.x * .5) / (${F} * uR.y) * zp, zp); vec2 cu = vec2(n1(p * .06 + uT * .006), n1(p * .06 + .5 - uT * .005)) - .5;
    float d = fb(p * vec2(.075, .10) + cu * .55 + vec2(uT * (.006 + fi * .003), fi * .23)), k = smoothstep(.40 + fi * .035, .72, d) * smoothstep(13., 6., zp) * smoothstep(1.2, 2., zp) * smoothstep(3.2, 1.6, abs(p.x)) * (.85 - fi * .12);
    vec3 mc = mix(dn(vec3(.74, .48, .82), vec3(.96, .80, .95)), dn(vec3(1., .86, .97), vec3(1., .97, 1.)), smoothstep(.45, .75, d)); col = mix(col, mc, k * uS); a = a + k * uS * (1. - a); }
  float up = exp(-abs(hy - .27) * 6.5), al = max(.93 * m * floorA, a * air);
  G = vec3(1., .6, .92) * (a * .10 * air + rim * floorA * m * .6);
  float ha = up * .45 * uS * air; put((col * al + dn(vec3(.52, .30, .56), vec3(.98, .86, .96)) * ha * (1. - al)) / max(al + ha * (1. - al), .001), al + ha * (1. - al)); }`,
  /* 사이코필드: 바닥이 물처럼 휘고 색의 띠가 흘러 나간다 */
  psychicterrain: `
void main(){ place(); float m = spread(); vec2 p = w * .5; vec2 s = vec2(n1(p * .16 + uT * .011), n1(p * .16 + .5 - uT * .009)) - .5; p += s * 1.1; s = vec2(n1(p * .21 - uT * .008), n1(p * .21 + .3)) - .5; p += s * .5;
  float ph = length(p - vec2(0., 1.45)) * 9. - uT * .7 + n1(p * .09) * 6., t = .5 + .5 * sin(ph), t2 = .5 + .5 * sin(ph * .5 + 1.3), fz = fp.y * 4.5, th = smoothstep(1.2, .2, fz);
  vec3 fl = mix(dn(vec3(.13, .04, .27), vec3(.80, .66, .96)), dn(vec3(.62, .12, .50), vec3(1., .68, .86)), t); fl = mix(fl, dn(vec3(.18, .20, .66), vec3(.66, .78, 1.)), t2 * .55);
  float g = pow(.5 + .5 * sin(ph + .9), 26.) * th; fl = over(fl, dn(vec3(1., .72, .95), vec3(1.)), g * .8); fl = over(fl, dn(vec3(1., .84, .98), vec3(1.)), lines() * .85);
  float up = exp(-abs(hy - .27) * 5.), cur = smoothstep(.3, .75, fb(vec2(vP.x / uR.y * .22 + uT * .008, vP.y / uR.y * .12 - uT * .012)));
  G = vec3(1., .36, .82) * (g * .28 * floorA * m + rim * floorA * m + up * cur * air * .16 * uS);
  sum(mix(dn(vec3(.32, .12, .52), vec3(.92, .80, 1.)), dn(vec3(.80, .26, .66), vec3(1., .80, .93)), cur), up * (.30 + .5 * cur) * uS, fl, .95 * m); }`,
  /* 룸: 코트를 둘러싼 상자의 안. 정사각 타일이 바닥에서 벽, 천장으로 이어지고 줄마다 서로 다른 쪽으로 미끄러진다 */
  room: `
void main(){ place(); vec3 d = vec3((vP.x - uR.x * .5) / (${F} * uR.y), -hy / ${F}, 1.); const vec3 B = vec3(2.112, 2.6, 6.1);
  float tx = B.x / max(abs(d.x), 1e-4), ty = d.y < 0. ? 1. / -d.y : (B.y - 1.) / max(d.y, 1e-4), tz = B.z, t = min(tx, min(ty, tz)); vec3 h = vec3(0., 1., 0.) + d * t; vec2 u; float wall = 0.;
  if (t == tz) { u = vec2(h.x, h.y); wall = 1.; } else if (t == tx) { u = vec2(h.z, h.y); wall = 2.; } else { u = vec2(h.x, h.z); wall = d.y < 0. ? 0. : 3.; }
  u /= .704; u += vec2(0., .5 * step(.5, wall)); float row = floor(u.y); u.x += uT * .10 * (mod(row, 2.) * 2. - 1.) * step(.5, wall);
  vec2 id = floor(u), f = abs(fract(u) - .5); float hh = h1(id + wall * 17.), born = smoothstep(0., .25, uS * 1.3 - hh * .55 - t * .06), wave = .5 + .5 * sin(uT * 1.1 + hh * 6.283 + id.x * .5);
  float px = (wall < .5 || wall > 2.5 ? fp.y : t * t / (${F} * uR.y * uD)) / .704, e = max(f.x, f.y), edge = smoothstep(.5 - max(.022, px * .8) - px * .5, .5 - max(.012, px * .4), e), inner = smoothstep(.10, .5, e);
  vec3 c = hh < .25 ? uC[0] : hh < .5 ? uC[1] : hh < .75 ? uC[2] : uC[3]; c = mix(c * dn(vec3(.20), vec3(.0)) + uL * mix(vec3(1.), c, .22), mix(c, vec3(1.), uL * .55), clamp(.14 + wave * .34 + inner * .22, 0., 1.));
  c = over(c, dn(vec3(1.), uC[0]), edge * dn(vec3(.55), vec3(.45)).x); if (wall < .5) c = over(c, dn(vec3(.95), vec3(1.)), lines() * .8);
  float gl = smoothstep(.075, .0, length(.5 - f)) * pow(.5 + .5 * sin(uT * 1.7 + h1(floor(u + .5)) * 30.), 5.);
  G = (mix(uC[0], vec3(1.), .4) * edge * .16 + vec3(1.) * gl * .8) * born * air;
  float fade = wall < .5 ? smoothstep(-.02, .1, hy) : 1.;
  put(clamp(c, 0., 1.), born * air * fade * (wall < .5 ? .82 : .74)); }`,
};
// the rooms' four tones, a pane each
const TONES = {
  trickroom: ["#8A6BFF", "#5A86FF", "#D48AFF", "#4A44C8"], magicroom: ["#D08AFF", "#FF7AC8", "#A06BFF", "#8A34B0"], wonderroom: ["#5AA8FF", "#3AD0B0", "#8AC0FF", "#2A72C0"],
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const ORDER = kind => (kind === "room" ? 2 : /terrain$/.test(kind) ? 1 : 0);

/* a ground of the field: which kind, which of the engine's groups fades it, and how much stronger (a harsh sun, a heavy rain). draw goes over the court,
   under the shadows and the Pokémon */
export function groundsOf(e) {
  const gl = e.gl, list = new Set(), asked = {}, built = {}, vao = e.quadVao;
  const ready = kind => built[kind] || (compiled(gl, asked[kind] ||= compileStart(gl, VS, HEAD + BODY[kind])) ? (built[kind] = compileEnd(gl, asked[kind])) : null);
  return {
    has: kind => kind in BODY,
    add(kind, { group, strong = 0, tone = null, since = null }) { ready(kind); const s = { kind, group, strong, tone: tone && new Float32Array(TONES[tone].flatMap(rgb)), t0: since }; list.add(s); return s; },
    drop: s => list.delete(s),
    draw(view, back) {
      for (const s of [...list].sort((a, b) => ORDER(a.kind) - ORDER(b.kind))) {
        const P = ready(s.kind), k = e.groups[s.group] * back;
        if (!P || k < .004) continue;
        s.t0 ??= e.T;
        const u = P.u, calm = reduced(), q = calm ? 1 : clamp((e.T - s.t0) / 1100), on = (n, ...v) => u[n] && gl[`uniform${v.length}f`](u[n], ...v);
        gl.useProgram(P.p); gl.uniformMatrix3fv(u.uView, false, view); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.noise); gl.uniform1i(u.uN, 0);
        // the clock starts over long before a phone's floats lose the small steps
        on("uR", e.W, e.H); on("uT", calm ? 40 : (e.T / 1000) % 3600); on("uL", e.light ? 1 : 0); on("uK", k); on("uS", lerp(q, 1 - (1 - q) ** 3, .6)); on("uD", e.dpr); on("uX", s.strong);
        if (u.uC && s.tone) gl.uniform3fv(u.uC, s.tone);
        gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
      }
    },
  };
}
