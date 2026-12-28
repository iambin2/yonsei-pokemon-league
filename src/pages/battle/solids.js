/* 기술이 던지고 감고 세우는 단단한 것들의 형태 (matter.js의 FORMS에 더해진다): 돌과 보석과 동전, 몸을 감는 줄, 덩굴, 사슬, 거미줄,
   깃털과 꽃잎, 톱니바퀴, 화난 핏줄. 그림 조각이 아니라 픽셀마다 면의 방향을 구해 왼쪽 위에서 오는 빛으로 칠한다 */
const LIGHT = "const vec3 LT = vec3(-.45, -.66, .60);\n";
// a round cord's light: s across it (-1..1), nx its side's direction on the picture
const CORD = `${LIGHT}float cord(float s, vec2 side, out vec3 n){ n = vec3(side * s, sqrt(max(0., 1. - s * s))); return clamp(.5 + .5 * dot(n, LT), 0., 1.); }\n`;

export const SOLIDS = {
  /* a thing with faces, turning in space: a ray against its planes. k: which (0 rock, 1 gem, 2 coin, 3 seed, 4 spear along +x, 5 salt cube, 6 apple),
     how fast it turns, light of its own, how far gone */
  solid: `${LIGHT}vec3 h3(float n){ return fract(sin(vec3(n * 12.9898, n * 78.233 + 1.7, n * 39.425 + 4.1)) * vec3(43758.5453, 24634.6345, 56445.2345)); }
  mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
  mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
  mat3 rz(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
  float tN = -1e3, tN2 = -1e3, tF = 1e3; vec3 nN = vec3(0., 0., 1.), nN2 = vec3(0., 0., 1.), nF = vec3(0., 0., 1.);
  void cutBy(vec3 n, float d, vec3 ro, vec3 rd){ float k = dot(n, rd), t = (d - dot(n, ro)) / (abs(k) < 1e-4 ? 1e-4 : k); if (k < 0.) { if (t > tN) { tN2 = tN; nN2 = nN; tN = t; nN = n; } else if (t > tN2) { tN2 = t; nN2 = n; } } else if (t < tF) { tF = t; nF = n; } }
  void quad(vec3 sc, vec3 ro, vec3 rd){ vec3 o = ro * sc, r = rd * sc; float a = dot(r, r), b = dot(o, r), c = dot(o, o) - 1., q = b * b - a * c; if (q < 0.) { tN = 1e3; tF = -1e3; return; } q = sqrt(q); float t0 = (-b - q) / a, t1 = (-b + q) / a; if (t0 > tN) { tN = t0; nN = normalize((o + r * t0) * sc); } if (t1 < tF) tF = t1; }
  void main(){
    int w = int(uK.x + .5); float an = uT * uK.y, s0 = uSeed * 43.; mat3 R = w == 4 || w == 3 ? rx(an + s0) : w == 6 ? rz(sin(an) * .3) : rx(an * .73 + s0) * ry(an + s0 * 1.7) * rz(s0 * .6);
    vec3 ro = vec3(vP, 4.) * R, rd = vec3(0., 0., -1.) * R; float gloss = .1, grain = .34, edgeK = .16;
    if (w == 0) for (int i = 0; i < 15; i++) { float z = 1. - 2. * (float(i) + .5) / 15., a = float(i) * 2.39996; vec3 h = h3(float(i) + floor(uSeed * 97.)), n = normalize(vec3(cos(a) * sqrt(1. - z * z), sin(a) * sqrt(1. - z * z), z) + (h - .5) * .55); cutBy(n, mix(.66, .90, h.x), ro, rd); }
    else if (w == 1) { gloss = .8; grain = .08; edgeK = .34; for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472; cutBy(vec3(cos(a), 0., sin(a)), .52, ro, rd); a += .5236; cutBy(normalize(vec3(cos(a), .72, sin(a))), .74, ro, rd); cutBy(normalize(vec3(cos(a), -.72, sin(a))), .74, ro, rd); } }
    else if (w == 2) { gloss = .8; grain = .10; quad(vec3(1.1, 1.1, .001), ro, rd); cutBy(vec3(0., 0., 1.), .11, ro, rd); cutBy(vec3(0., 0., -1.), .11, ro, rd); }
    else if (w == 3) { gloss = .34; grain = .14; quad(vec3(1.04, 1.7, 1.7), ro, rd); }
    else if (w == 4) { gloss = .5; grain = .22; edgeK = .30; for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472; vec3 h = h3(float(i) + floor(uSeed * 61.)), n = normalize(vec3(.13 + h.x * .06, cos(a), sin(a))); cutBy(n, n.x * (1.5 + h.y * .40), ro, rd); } cutBy(normalize(vec3(-1., .4, .2)), 1.25, ro, rd); cutBy(normalize(vec3(-1., -.5, -.2)), 1.25, ro, rd); }
    else if (w == 5) { gloss = .45; grain = .16; edgeK = .28; for (int i = 0; i < 3; i++) { vec3 n = vec3(i == 0, i == 1, i == 2); cutBy(n, .60, ro, rd); cutBy(-n, .60, ro, rd); } for (int i = 0; i < 8; i++) cutBy(normalize(vec3(i & 1, (i >> 1) & 1, i >> 2) * 2. - 1.), .92, ro, rd); }
    else { gloss = .7; grain = .10; quad(vec3(1.08, 1.16, 1.08), ro, rd); }
    float cov = smoothstep(.0, .10, tF - tN); vec3 P = ro + rd * tN, n = nN; if (tN > 900.) P = vec3(0.);
    if (w == 6) { float d = length(P.xz); n = normalize(n + vec3(P.x, 0., P.z) / max(d, .05) * -1.3 * smoothstep(.42, .0, d) * step(P.y, 0.)); }
    if (w == 0) { n = normalize(mix(nN, nN2, .5 - .5 * smoothstep(.0, .30, tN - tN2))); n = normalize(n + P * .45); } vec3 q = P + uSeed * 9.; vec3 m = abs(nN); vec2 uv = m.x > m.y && m.x > m.z ? q.yz : m.y > m.z ? q.xz : q.xy; float g = N(uv * .34).r * .65 + N(uv * .9 + .3).r * .35 - .5; if (w == 0 || w == 4) n = normalize(n + vec3(g, N(uv * .5 + .6).r - .5, 0.) * .8); float crack = w == 0 ? smoothstep(.70, .90, N(uv * .30 + .17).g) * .20 : 0.;
    vec3 nw = R * n; float dif = clamp(.42 + .58 * dot(nw, LT), 0., 1.), sp = pow(clamp(dot(nw, normalize(LT + vec3(0., 0., 1.))), 0., 1.), 26.), edge = 1. - smoothstep(.0, w == 4 ? .03 : .09, tN - tN2), back = clamp(dot(nw, vec3(.5, .8, .2)), 0., 1.);
    float e = .06 - crack + dif * dif * .66 + g * grain + edge * (w == 0 ? .05 : edgeK) * (.4 + dif) + sp * gloss + back * .10;
    if (w == 1 || w == 4) { vec3 f = R * nF; e += pow(abs(dot(f, normalize(vec3(.3, .5, .8)))), 5.) * .28 * (w == 1 ? 1. : .4); }
    if (w == 2) { float r = length(P.xy); e += abs(nN.z) > .5 ? (smoothstep(.70, .73, r) * smoothstep(.80, .77, r) * -.26 + smoothstep(.80, .84, r) * .10 + smoothstep(.40, .36, max(abs(P.x), abs(P.y)) + min(abs(P.x), abs(P.y)) * .8) * .18) : sin(atan(P.y, P.x) * 40.) * .08; }
    if (w == 3) e += (smoothstep(.10, .0, abs(P.y - .10)) - .3) * .16;
    float stem = 0.; if (w == 6) { vec2 c = vP - vec2(.05 + (vP.y + .9) * -.25, 0.); stem = smoothstep(.075, .03, abs(c.x)) * step(vP.y, -.62) * smoothstep(-1.25, -1.2, vP.y); e = mix(e, .05, stem * step(cov, .5) + stem * smoothstep(-.70, -.76, vP.y)); cov = max(cov, stem); }
    e += uK.z * .35; put(e, cov * smoothstep(.0, .3, 1.3 * (1. - uK.w) - .3 * g), exp(-max(0., length(vP) - .75) * 3.2) * uK.z, nw.xy * .025); }`,
  /* a cord wound round a body: this quad is its near half or its far half. k: turns, how far it has wound, near 1 / far -1, thickness + 10 x (0 rope, 1 arm with suckers, 2 vine) */
  coil: `${CORD}void main(){
    float st = floor(uK.w * .1), w0 = uK.w - st * 10., H = uK.x * .52, pt = H / uK.x / 6.28318, bd = 1e3, bs = 0., bt = 0., bw = w0; vec2 side = vec2(0., 1.); float lo = uK.z > 0. ? 0. : 3.14159;
    for (int i = 0; i < 5; i++) { if (float(i) >= uK.x) break; float a = acos(clamp(vP.x, -1., 1.)), t = uK.z > 0. ? a : 6.28318 - a, base = -H * .5 + pt * 6.28318 * float(i); vec2 c, d; for (int j = 0; j < 4; j++) { t = clamp(t, lo, lo + 3.14159); c = vec2(cos(t), base + pt * t + sin(t) * .24); d = vec2(-sin(t), pt + cos(t) * .24); t += dot(vP - c, d) / dot(d, d); } t = clamp(t, lo, lo + 3.14159); c = vec2(cos(t), base + pt * t + sin(t) * .24); d = normalize(vec2(-sin(t), pt + cos(t) * .24));
      float U = (float(i) + t / 6.28318) / uK.x, w = w0 * smoothstep(-.02, .10, U) * smoothstep(1.02, .86, U) * smoothstep(uK.y, uK.y - .07, U); vec2 v = vP - c; float l = length(v); if (l - w < bd) { bd = l - w; bw = max(w, .001); bs = clamp(dot(v, vec2(-d.y, d.x)) / bw, -1., 1.); side = vec2(-d.y, d.x); bt = t + float(i) * 6.28318; } }
    float px = fwidth(vP.x) * 1.4; vec3 n; float lit = cord(bs, side, n), cov = smoothstep(px, -px, bd) * step(.004, bw), near = .5 + .5 * sin(bt), as = asin(bs);
    float g = N(vec2(bt * .16 + uSeed, bs * .12)).r - .5, e = .04 + lit * lit * .78 + g * .24; if (st < .5) e += (abs(fract(bt * 1.9 + as * .34) - .5) - .25) * .62; else if (st < 1.5) { vec2 c = vec2((fract(bt * 1.5) - .5) / 1.5, (bs - .42) * bw * 1.2); float r = length(c / (bw * .58)); e += (smoothstep(1., .82, r) * smoothstep(.45, .62, r) * .5 - smoothstep(.55, .3, r) * .34); } else e += smoothstep(.16, .0, abs(bs - .12)) * .16 + (fract(bt * .9) - .5) * .08;
    e += pow(clamp(dot(n, normalize(LT + vec3(0., 0., 1.))), 0., 1.), 22.) * .30; e *= uK.z > 0. ? .62 + .38 * near : .42; put(e, cov, 0., vec2(0.)); }`,
  /* a stem growing out of the floor, its foot at 0. k: height, how far grown, sway, thickness + 10 x (0 vine with leaves, 1 root with thorns) */
  vine: `${CORD}float cx(float y){ return uK.z * (sin(y * 2.1 + uSeed * 20.) * .62 + sin(y * 4.3 + uSeed * 33. + uT * .6) * .28 - sin(uSeed * 20.) * .62 - sin(uSeed * 33. + uT * .6) * .28); }
  void main(){
    float st = floor(uK.w * .1), w0 = uK.w - st * 10., y = -vP.y, top = uK.x * uK.y, px = fwidth(vP.x) * 1.4; float x0 = cx(y), sl = (cx(y + .02) - x0) / .02, k = 1. / sqrt(1. + sl * sl), d = (vP.x - x0) * k, w = w0 * pow(clamp(1. - y / max(top, .01), 0., 1.), .55) * (1. + .5 * exp(-y * 5.)); float foot = smoothstep(-.02, .05, y + .06 * (1. - d * d / (w0 * w0)));
    vec3 n; float s = clamp(d / max(w, .001), -1., 1.), lit = cord(s, vec2(k, sl * k), n), cov = smoothstep(px, -px, abs(d) - w) * foot * step(y, top); float g = N(vec2(y * .5 + uSeed, s * (st > .5 ? .30 : .1))).r - .5, g2 = N(vec2(s * .55 + y * .12, y * .16 + uSeed)).g; float e = .04 + lit * lit * .74 + g * .22 + (st > .5 ? (g2 - .5) * .5 : smoothstep(.2, .0, abs(s + .1)) * .14) + pow(clamp(dot(n, normalize(LT + vec3(0., 0., 1.))), 0., 1.), 18.) * .26;
    float gap = st > .5 ? .34 : .50; for (int j = 0; j < 3; j++) { float id = floor(y / gap) - float(j) + 1., yb = (id + .4) * gap, sg = mod(id, 2.) * 2. - 1., grow = smoothstep(0., .5, top - yb) * smoothstep(uK.x * 1.02, uK.x * .8, yb); if (yb < .12 || grow <= 0.) continue; vec2 q = vec2((vP.x - cx(yb)) * sg, y - yb);
      if (st > .5) { vec2 a = vec2(q.x * .80 + q.y * .60, -q.x * .60 + q.y * .80); float L = (w0 * 1.5 + .10) * grow, u = a.x / L, hw = .075 * grow * (1. - u) ; if (u > 0. && u < 1. && abs(a.y - u * u * .05) < hw) { cov = max(cov, smoothstep(0., px, hw - abs(a.y - u * u * .05))); e = .34 + u * .5 + (a.y > 0. ? .16 : -.14); } }
      else { vec2 a = vec2(q.x * .82 + q.y * .57, -q.x * .57 + q.y * .82); float L = .46 * grow, u = a.x / L, v = a.y - .07 * sin(u * 3.1) * grow, hw = .30 * L * pow(max(0., sin(3.14159 * pow(clamp(u, 0., 1.), .72))), .9); if (u > 0. && u < 1. && abs(v) < hw) { float c = smoothstep(0., px * 1.4, hw - abs(v)); float vein = smoothstep(.05, .0, abs(v) / L) * .20 + smoothstep(.12, .0, abs(fract(u * 5. - abs(v) / L * 3.) - .5)) * .07; float le = .40 + (v > 0. ? .20 : -.04) + vein + u * .12; e = mix(e, le, c); cov = max(cov, c); } } }
    put(e, cov, 0., vec2(0.)); }`,
  /* links of a chain along x, one a unit. k: how many, how far it has run out, how far gone, how it sags */
  chain: `${LIGHT}void main(){
    float u = vP.x / uK.x, y = vP.y - uK.w * 4. * u * (1. - u) - (N(vec2(vP.x * .05 + uSeed, uT * .4)).r - .5) * .12 * min(1., uK.w * 2.), px = fwidth(vP.x) * 1.4, r = .125, z = -1.; vec3 n = vec3(0., 0., 1.); float cov = 0., end = uK.x * uK.y; vec2 p = vec2(0., y);
    float c0 = floor(vP.x + .5); if (c0 > -.1 && c0 < end - .3) { p.x = vP.x - c0; vec2 q = vec2(p.x - clamp(p.x, -.25, .25), p.y); float l = length(q), d = l - .25; if (abs(d) < r + px) { cov = smoothstep(px, -px, abs(d) - r); z = sqrt(max(0., r * r - d * d)); n = vec3(q / max(l, .001) * d, z) / r; } }
    float c1 = floor(vP.x) + .5; if (c1 > 0. && c1 < end - .3) { p.x = vP.x - c1; vec2 q = vec2(p.x - clamp(p.x, -.36, .36), p.y); float l = length(q), c = smoothstep(px, -px, l - r), z1 = sqrt(max(0., r * r - l * l)) + .10; if (c > cov * .5 && z1 > z) { cov = max(cov, c); n = vec3(q, z1 - .10) / r; z = z1; } else cov = max(cov, c); }
    float dif = clamp(.42 + .58 * dot(n, LT), 0., 1.), sp = pow(clamp(dot(n, normalize(LT + vec3(0., 0., 1.))), 0., 1.), 20.); float sh = clamp(dot(n, vec3(.3, .9, .1)), 0., 1.);
    put(.05 + dif * dif * .66 + sp * .55 + sh * .16 + (N(vP * .3 + uSeed).r - .5) * .16, cov * (1. - uK.z) * smoothstep(-.3, 2.6, vP.x) * smoothstep(uK.x + .3, uK.x - 2.6, vP.x), 0., vec2(0.)); }`,
  /* a web hung on spokes, its threads sagging between them. k: how far open, how far gone, current running in it, - */
  web: `void main(){
    float r = length(vP), px = fwidth(vP.x), a = atan(vP.y, vP.x) / 6.28318 * 13. + uSeed * 13.; a += (N(vec2(floor(a) * .13 + uSeed, .5)).r - .5) * .3; float s = fract(a) - .5, id = floor(a), arc = 6.28318 / 13. * r; float far = uK.x * (1.0 + (N(vec2(floor(a + .5) * .17 + uSeed, .3)).r - .5) * .5);
    float dS = (.5 - abs(s)) * arc, rr = r / (1. - .17 * (1. - 4. * s * s)) + (N(vec2(id * .21, uSeed)).r - .5) * .05, g = pow(rr / max(.05, uK.x), .82) * 7., dT = abs(fract(g) - .5) / 7. * uK.x * 1.15; float inR = smoothstep(.93, .90, rr / max(.05, uK.x)) * step(.6, g);
    float w = .0085, thr = max(smoothstep(w + px, w - px * .3, dS) * smoothstep(far + .02, far - .02, r), smoothstep(w * .8 + px, w * .5, dT) * inR), near = max(exp(-dS * 26.) * smoothstep(far, far * .7, r), exp(-dT * 30.) * inR); float run = pow(N(vP * .55 + vec2(uT * .55, -uT * .4)).g, 4.), dew = smoothstep(.030 + px, .022, length(vec2(dS, dT))) * inR;
    float gone = smoothstep(0., .25, 1.2 * (1. - uK.y) - N(vP * .4 + uSeed).r * .7 * step(.01, uK.y)); put(.52 + run * mix(.7, 1.3, uK.z) + dew * .4, max(thr, dew) * gone, near * (.25 + run * (.5 + uK.z * 1.6)) * gone, vec2(0.)); }`,
  /* a light thing that falls turning, along x. k: which (0 feather, 1 petal, 2 leaf), how it faces, -, - */
  leaf: `${LIGHT}void main(){
    float px = fwidth(vP.x) * 1.3, f = uK.y, x = vP.x, u = (x + 1.) * .5; float bow = .16 * (x * x - .3) * (.5 + .5 * f), y = (vP.y - bow) / mix(.5, 1., abs(f)), v = 0., hw, e, cov; px /= mix(.5, 1., abs(f));
    if (uK.x < .5) { hw = .37 * pow(clamp((u - .16) / .84, 0., 1.), .42) * pow(clamp((1. - u) * 1.25, 0., 1.), .46); float n = N(vec2(u * .7 + uSeed, sign(y) * .3 + uSeed)).g; hw *= 1. - .30 * smoothstep(.62, .80, n) * smoothstep(.3, .9, u); v = y / max(hw, .001); float barb = N(vec2(u * 1.5 - abs(y) * 1.3 + uSeed, .2 + sign(y) * .2)).g; cov = smoothstep(px, -px, abs(y) - hw) * smoothstep(.12, .2, u); float rib = smoothstep(.026 * (1.2 - u) + px, .010, abs(y)); cov = max(cov, rib * step(0., u) * step(u, .97));
      e = .60 + (y * sign(f) < 0. ? .24 : -.06) + (barb - .5) * .34 - abs(v) * .10 - exp(-abs(y) * 40.) * .16 + rib * .30; }
    else if (uK.x < 1.5) { hw = .62 * pow(max(0., sin(3.14159 * pow(clamp(u, 0., 1.), 1.45))), .72) * smoothstep(0., .1, u); float notch = smoothstep(.13, .0, abs(y)) * .12; cov = smoothstep(px, -px, abs(y) - hw) * smoothstep(px, -px, x - 1. + notch * 1.6); float vein = N(vec2(y / (u + .3) * .9 + uSeed, u * .12)).g; e = .30 + u * .46 + (vein - .5) * .28 + (y * sign(f) < 0. ? .14 : -.02); }
    else { hw = .36 * pow(max(0., sin(3.14159 * pow(clamp(u, 0., 1.), .78))), .9); cov = smoothstep(px, -px, abs(y) - hw); float side = smoothstep(.10, .0, abs(fract(u * 7. - abs(y) * 5.) - .5)) * .10, mid = smoothstep(.035, .005, abs(y)); cov = max(cov, mid * step(-1.05, x) * step(x, 1.)); e = .38 + (y * sign(f) < 0. ? .22 : -.05) + side + mid * .24; }
    put(e, cov, 0., vec2(0.)); }`,
  /* the swollen vein of a temper: four curved welts round a cross. k: how full, how far gone, -, - */
  vein: `${LIGHT}float pad(vec2 p, out vec2 g){ vec2 v = .56 - abs(p); float r = .34, d = 9.; g = vec2(0.); if (v.x > 0. && v.y > 0.) { float l = length(v); d = l - r; g = -v / max(l, .001); } else if (v.y > 0.) { d = v.y - r; g = vec2(0., -1.); } else if (v.x > 0.) { d = v.x - r; g = vec2(-1., 0.); } g *= sign(p); return d; }
  void main(){
    vec2 p = vP + (vec2(N(vP * .16 + uSeed).r, N(vP * .16 + uSeed + .4).r) - .5) * .10, g; float d = pad(p, g), m = max(abs(p.x), abs(p.y)), w = .135 * uK.x * pow(clamp((1.04 - m) / .62, 0., 1.), .6), px = fwidth(vP.x) * 1.4, s = clamp(d / max(w, .001), -1., 1.); vec3 n = vec3(g * s, sqrt(max(0., 1. - s * s))); float cov = smoothstep(px, -px, abs(d) - w) * (1. - uK.y);
    float dif = clamp(.45 + .55 * dot(n, LT), 0., 1.), sp = pow(clamp(dot(n, normalize(LT + vec3(0., 0., 1.))), 0., 1.), 24.); put(.10 + dif * dif * .62 + sp * .5, cov, exp(-max(0., abs(d) - w) * 7.) * smoothstep(1.3, .8, m) * (1. - uK.y) * .8, vec2(0.)); }`,
  /* a machined wheel. k: teeth, turned by, how far gone, - */
  /* a small shape, puffed up and lit like enamel, and a sword. k: which (0 star, 1 heart, 2 note, 3 Z, 4 sword along +x), how much of its face shows,
     light of its own, how far the gleam has run along the blade */
  toy: `${LIGHT}float seg(vec2 p, vec2 a, vec2 b){ vec2 v = p - a, w = b - a; return length(v - w * clamp(dot(v, w) / dot(w, w), 0., 1.)); }
  float shape(vec2 p){ int w = int(uK.x + .5);
    if (w == 0) { p.y = -p.y; const vec2 a = vec2(.80902, -.58779), b = vec2(-.80902, -.58779); p.x = abs(p.x); p -= 2. * max(dot(a, p), 0.) * a; p -= 2. * max(dot(b, p), 0.) * b; p.x = abs(p.x); p.y -= .84; vec2 ba = .52 * vec2(.58779, .80902) - vec2(0., 1.); float h = clamp(dot(p, ba) / dot(ba, ba), 0., .84); return .12 - length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
    if (w == 1) { p = vec2(abs(p.x), .52 - p.y) * .62 + vec2(0., .22); if (p.y + p.x > 1.) return (.35355 - length(p - vec2(.25, .75))) / .62; vec2 u = p - vec2(0., 1.), v = p - .5 * max(p.x + p.y, 0.); return -sqrt(min(dot(u, u), dot(v, v))) * sign(p.x - p.y) / .62; }
    if (w == 2) { vec2 q = p - vec2(-.26, .56); q = vec2(q.x * .92 - q.y * .39, q.x * .39 + q.y * .92); float d = .27 - length(q * vec2(.80, 1.12)); d = max(d, .085 - seg(p, vec2(.0, .5), vec2(.0, -.74))); float t = clamp(p.x / .46, 0., 1.); return max(d, max(.13 - .05 * t - seg(p, vec2(.02, -.70), vec2(.24, -.42)), .09 - .04 * t - seg(p, vec2(.24, -.42), vec2(.40, -.06)))); }
    return .17 - min(min(seg(p, vec2(-.50, -.60), vec2(.50, -.60)), seg(p, vec2(.50, -.60), vec2(-.50, .60))), seg(p, vec2(-.50, .60), vec2(.50, .60))); }
  void main(){
    vec2 p = vP; float px = fwidth(vP.x) * 1.4;
    if (uK.x > 3.5) {
      float hw = .135 * smoothstep(1.62, 1.12, p.x), y = abs(p.y), blade = min(hw - y, p.x + .52), guard = .075 - max(abs(p.x + .56 + y * .10) - .015, y - .26), grip = min(.062 - y, min(p.x + .98, -.50 - p.x)), pom = .10 - length(p + vec2(1.03, 0.));
      float d = max(max(blade, guard), max(grip, pom)); vec3 n; float e;
      if (blade >= max(guard, max(grip, pom)) && p.x > -.50) { float full = smoothstep(.040, .026, y) * smoothstep(1.05, .85, p.x); n = normalize(vec3(0., sign(p.y) * mix(.85, -.5, full), .8)); float dif = clamp(.42 + .58 * dot(n, LT), 0., 1.); e = .20 + dif * dif * .62 + smoothstep(.035, .0, blade) * .22 + exp(-pow((p.x - mix(-1., 2.4, uK.w)) * 3.2, 2.)) * .75; }
      else { float t = clamp(d / .08, 0., 1.); n = normalize(vec3(0., p.y * 9. * (1. - t * .5), .7)); float dif = clamp(.42 + .58 * dot(n, LT), 0., 1.); e = .02 + dif * dif * .50 + (grip > max(guard, pom) ? (abs(fract(p.x * 9. + p.y * 3.) - .5) - .25) * .5 - .08 : 0.); }
      put(e, smoothstep(-px, px, d), exp(-max(0., y - .1) * 9.) * uK.z * step(-1.1, p.x) * step(p.x, 1.6), vec2(0.)); return; }
    p.x /= max(.22, uK.y); float d = shape(p), h = .012; vec2 g = vec2(shape(p + vec2(h, 0.)) - d, shape(p + vec2(0., h)) - d) / h; float W = uK.x < 1.5 ? .34 : .13, t = clamp(d / W, 0., 1.), up = sqrt(1. - (1. - t) * (1. - t));
    vec3 n = normalize(vec3(-g * (1. - t), .30 + up)); float dif = clamp(.42 + .58 * dot(n, LT), 0., 1.), sp = pow(clamp(dot(n, normalize(LT + vec3(0., 0., 1.))), 0., 1.), 30.);
    put(.10 + dif * dif * .66 + sp * .55 + (1. - t) * clamp(dot(n, vec3(.5, .8, .2)), 0., 1.) * .16, smoothstep(-px, px, d), exp(-max(0., -d) * 5.) * uK.z, n.xy * .01); }`,
  gear: `${LIGHT}float shape(vec2 p){ float r = length(p), a = atan(p.y, p.x) - uK.y, t = abs(fract(a / 6.28318 * uK.x) - .5) * 2.; float R = mix(.78, 1., smoothstep(.36, .60, t)); float d = min(R - r, r - .24); vec2 h = p; float b = 1.0472, k = floor(a / b + .5) * b + uK.y; h = vec2(cos(k) * p.x + sin(k) * p.y, -sin(k) * p.x + cos(k) * p.y) - vec2(.50, 0.); return min(d, length(h) - .105); }
  void main(){
    float px = fwidth(vP.x) * 1.4, d = shape(vP), h = .006; vec2 g = vec2(shape(vP + vec2(h, 0.)) - d, shape(vP + vec2(0., h)) - d) / h; float bev = smoothstep(.075, .0, d), r = length(vP), a = atan(vP.y, vP.x); vec3 n = normalize(vec3(-g * bev * 1.1, 1.));
    float ridge = smoothstep(.66, .64, r) * smoothstep(.62, .64, r) * -.9 + smoothstep(.36, .34, r) * .10, brush = N(vec2(r * 1.6 + uSeed, a * .02)).g - .5, sweep = pow(abs(cos(a - .9)), 6.) * .30 * (1. - bev); float dif = clamp(.42 + .58 * dot(n, LT), 0., 1.), sp = pow(clamp(dot(n, normalize(LT + vec3(0., 0., 1.))), 0., 1.), 16.);
    put(.10 + dif * dif * .52 + sp * .38 * bev + sweep + brush * .22 + ridge * .20, smoothstep(-px, px, d) * (1. - uK.z), 0., vec2(0.)); }`,
};
