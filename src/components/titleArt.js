/* ============================== 칭호 소인의 그림 (DESIGN.md "Titles and hall of fame", 2026-12-24) ==============================
   모든 칭호는 소인(postmark)이다: 잉크 하나와 파낸 바탕뿐이고, 가운데 톤이 필요하면 한 굵기의 줄(H)로 새긴다. 120 상자, 중심 60.
   여기는 무엇을 새기는지만 적는다. 그림은 짧은 표기(<path d fill stroke/> 와 포켓몬 새김 <eng/>, 타입 기호 <sym/>, 장식 <dev/>)의
   문자열이고, 캔버스에 찍는 일은 titleMedal.js 가 한다. I 는 잉크, N 은 바탕(파내기), H 는 줄 무늬.
   작은 판(small)은 작은 활자를 따로 깎듯 다시 짠 것이다: 테두리의 글자와 잔선을 덜고 남은 선을 굵히며, 포켓몬은 얼굴로 다가간다. */

const I = "I", N = "N", H = "H", LW = 1.5, C = 60;
let SMALL = false, LIGHT = false;

const sw = w => SMALL && w < 3 ? +(w * 1.25).toFixed(2) : w;
const line = (d, w = LW, c = I, x = "") => `<path d="${d}" stroke="${c}" stroke-width="${sw(w)}" ${x}/>`;
const fill = (d, c = I) => `<path d="${d}" fill="${c}"/>`;
const cut = (d, w = 1.6) => line(d, w, N);
const dot = (x, y, r, c = I) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const ring = (x, y, r, w = LW, c = I) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="${sw(w)}"/>`;
const box = (x, y, w, h, c = I) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const grp = (x, y, s, b) => `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`;
/* a body with the ground cut round it first, so nothing behind touches it */
const lifted = (d, w, f = I) => `<path d="${d}" fill="${f}" stroke="${N}" stroke-width="${w}" stroke-linejoin="round" lift="1"/>`;
const pill = (x, y, r, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${I}" stroke="${N}" stroke-width="${w}" lift="1"/>`;
const mid = d => fill(d, N) + fill(d, H);
const solid = d => lifted(d, 2.6);
const say = (s, x, y, size, c = I, font = "Albert Sans", track = 0) => `<text s="${s}" x="${x}" y="${y}" size="${size}" font="${font}" track="${track}" fill="${c}"/>`;
const star4 = (x, y, s) => fill(`M${x} ${y - s}Q${x + s * .16} ${y - s * .16} ${x + s} ${y}Q${x + s * .16} ${y + s * .16} ${x} ${y + s}Q${x - s * .16} ${y + s * .16} ${x - s} ${y}Q${x - s * .16} ${y - s * .16} ${x} ${y - s}Z`);
const polar = (r, a) => [C + r * Math.sin(a), C - r * Math.cos(a)].map(v => v.toFixed(2));
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const rows = (from, to, gap, f) => { let o = "", k = 0; for (let y = from; y <= to; y += gap) o += f(y, k++); return o; };
const wave = (y, amp, len, ph = 0) => { let d = `M${10 - len * ph} ${y}`; for (let x = 0; x < 130; x += len) d += `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`; return d; };
const rays = (x, y, a, b, n, w = LW, from = 0, to = 2 * Math.PI) => {
  if (SMALL) n = Math.round(n * .5);
  let d = "";
  for (let k = 0; k < n; k++) {
    const t = from + (to - from) * (k + (to - from > 6.2 ? 0 : .5)) / n, s = Math.sin(t), c = -Math.cos(t);
    d += `M${(x + a * s).toFixed(1)} ${(y + a * c).toFixed(1)}L${(x + b * s).toFixed(1)} ${(y + b * c).toFixed(1)}`;
  }
  return line(d, w);
};

/* ---------- 타입: 게임의 기호는 그대로, 둘레는 그 타입의 결 ---------- */
function voronoi(seed, n) {
  const r = rnd(seed), P = [...Array(n)].map((_, k) => { const a = k * 2.39996, q = 50 * Math.sqrt((k + .5) / n); return [60 + q * Math.cos(a) + r() * 5, 60 + q * Math.sin(a) + r() * 5]; });
  let d = "";
  for (const p of P) {
    let poly = [[5, 5], [115, 5], [115, 115], [5, 115]];
    for (const q of P) {
      if (p === q) continue;
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], v = [q[0] - p[0], q[1] - p[1]], s = z => (z[0] - m[0]) * v[0] + (z[1] - m[1]) * v[1], o = [];
      poly.forEach((A, k) => {
        const B = poly[(k + 1) % poly.length], a = s(A), b = s(B);
        if (a <= 0) o.push(A);
        if (a * b < 0) { const t = a / (a - b); o.push([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]); }
      });
      poly = o;
    }
    d += "M" + poly.map(z => z.map(v => v.toFixed(1)).join(" ")).join("L") + "Z";
  }
  return d;
}

const GRAIN = {
  normal: () => [27.5, 31.6, 35.7, 39.8].map(r => ring(60, 60, r)).join(""),
  fire: () => rows(20, 128, 8.6, (y, k) => { let d = `M${-2 - (k % 2) * 6} ${y}`; for (let x = 0; x < 11; x++) d += "c1.5 -5 6.5 -5 5 -14c5 4 7 8.5 7 14"; return `<path d="${d}V140H-10Z" fill="${N}" stroke="${I}" stroke-width="${LW}" stroke-linejoin="round"/>`; }),
  water: () => line(rows(14, 110, 5.6, y => wave(y, 6, 20)), 1.7),
  electric: () => line(rows(14, 116, 6.4, y => { let d = `M8 ${y}`; for (let k = 0; k < 13; k++) d += "l4 -5l4 5"; return d; })),
  grass: () => { let d = "", f = ""; for (let k = 0; k < 9; k++) { const x = 12 + k * 12; d += `M${x} 10V110`; for (let y = 14 + (k % 2) * 5; y < 112; y += 10) f += `M${x} ${y + 5}q5.2 -.6 5.4 -7q-5 .6 -5.4 7ZM${x} ${y + 5}q-5.2 -.6 -5.4 -7q5 .6 5.4 7Z`; } return line(d, 1.1) + fill(f); },
  ice: () => { let d = ""; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, u = [Math.sin(a), -Math.cos(a)], P = (r, w) => `${(60 + u[0] * r - u[1] * w).toFixed(1)} ${(60 + u[1] * r + u[0] * w).toFixed(1)}`; d += `M${P(18, 0)}L${P(44, 0)}`; for (const r of [21, 27, 33, 39]) { const w = r * .42; d += `M${P(r + w * .58, -w)}L${P(r, 0)}L${P(r + w * .58, w)}`; } } return line(d); },
  fighting: () => { let d = ""; for (let k = 0; k < 40; k++) { const a = k / 40 * 2 * Math.PI, r = k % 2 ? 29 : 23, w = .042; d += `M${polar(r, a)}L${polar(46, a - w)}L${polar(46, a + w)}Z`; } return fill(d); },
  poison: () => [[25, 45, 6], [36, 30, 7.5], [52, 24, 5], [66, 23, 3.4], [79, 27, 7], [92, 38, 4.6], [96, 53, 7.5], [98, 70, 4.2], [88, 83, 6.8], [74, 95, 5.4], [58, 98, 7], [42, 94, 4.4], [31, 83, 7.6], [22, 68, 4.8], [21, 57, 3], [45, 38, 2.6], [84, 44, 2.4], [82, 72, 2.6], [36, 70, 2.4], [66, 87, 2.4], [47, 85, 2], [70, 33, 1.8], [33, 53, 2]].map(([x, y, r], k) => k % 3 === 1 ? dot(x, y, r) + (r > 4 ? line(`M${x - r * .5} ${y - r * .1}a${r * .5} ${r * .5} 0 0 1 ${r * .5} ${-r * .45}`, 1.4, N) : "") : ring(x, y, r)).join(""),
  ground: () => rows(24, 104, 13, (y, k) => { const r = rnd(k * 53 + 5), h = [0, 1, 2, 3, 4, 5, 6].map(() => r() * 6 - 3), d = `M8 ${y + h[0]}` + h.slice(1).map((v, j) => `L${8 + (j + 1) * 17.5} ${(y + v).toFixed(1)}`).join(""); let o = `<path d="${d}V130H8Z" fill="${N}"/>` + line(d, 2.2); for (let j = 0; j < 26; j++) { const x = 12 + r() * 96, z = y + 5 + r() * 7; o += k % 2 ? dot(x.toFixed(1), z.toFixed(1), .95) : j < 13 ? line(`M${x.toFixed(1)} ${z.toFixed(1)}h${(3 + r() * 6).toFixed(1)}`, 1.3) : ""; } return o; }),
  flying: () => line(rows(6, 146, 6.2, (y, k) => k % 3 ? `M8 ${y}C36 ${y - 16} 74 ${y + 2} 112 ${y - 26}` : `M8 ${y}C30 ${y - 13} 40 ${y - 10} 50 ${y - 10}M70 ${y - 11}C86 ${y - 14} 100 ${y - 20} 112 ${y - 26}`)),
  psychic: () => { let d = ""; for (let a = 0; a < 47; a += .12) { const r = 1 + a * .96; d += `${d ? "L" : "M"}${(60 + r * Math.cos(a)).toFixed(2)} ${(60 + r * Math.sin(a)).toFixed(2)}`; } return line(d, 2); },
  bug: () => { let d = ""; const s = 6.4, w = s * Math.sqrt(3); for (let j = -1; j < 13; j++) for (let k = -1; k < 11; k++) { const x = 10 + k * w + (j % 2 ? w / 2 : 0), y = 12 + j * s * 1.5; d += `M${x} ${y + s}V${y + s}L${(x - w / 2).toFixed(2)} ${y + s / 2}V${y - s / 2}L${x.toFixed(2)} ${y - s}`; } return line(d); },
  rock: () => line(voronoi(7, 46)),
  ghost: () => line([...Array(17)].map((_, k) => `M${12 + k * 6} 8` + "q5 9 0 18t0 18t0 18t0 18t0 18t0 18").join(""), 1.7),
  dragon: () => [...Array(17)].map((_, k) => { const y = 112 - k * 6.4; let d = `M${-4 - (k % 2) * 6} ${y - 8}`; for (let x = 0; x < 11; x++) d += "c0 5 2.5 9 6 11c3.5 -2 6 -6 6 -11"; return `<path d="${d}V-20H-10Z" fill="${N}" stroke="${I}" stroke-width="${LW}" stroke-linejoin="round"/>`; }).join(""),
  dark: () => line([14, 21, 28, 35, 42].map((h, k) => `M${60 - 24 - k * 7} 60Q60 ${60 - h * 1.62} ${84 + k * 7} 60Q60 ${60 + h * 1.62} ${36 - k * 7} 60Z`).join("")),
  steel: () => { let d = ""; for (let j = 0; j < 13; j++) for (let k = 0; k < 13; k++) { const x = 13 + k * 8, y = 13 + j * 8; d += (j + k) % 2 ? `M${x - 2.6} ${y + 2.6}l5.2 -5.2` : `M${x - 2.6} ${y - 2.6}l5.2 5.2`; } return line(d, 2, I, 'stroke-linecap="round"'); },
  fairy: () => { let o = ""; const r = rnd(5); for (let j = 0; j < 9; j++) for (let k = 0; k < 9; k++) { const x = 16 + k * 11.5 + (j % 2 ? 5.7 : 0), y = 16 + j * 11; o += (j + k * 2) % 3 === 0 ? star4(x, y, 5.6) : (j + k) % 2 ? dot(x, y, 1.3) : star4(x, y, 3); } return o; },
};

/* ---------- 풍경의 부품 ---------- */
const wedges = (x, y, a, b, n, h, from = 0, to = 2 * Math.PI) => { let d = ""; for (let k = 0; k < n; k++) { const t = from + (to - from) * k / (to - from > 6.2 ? n : n - 1), P = (r, u) => `${(x + r * Math.sin(u)).toFixed(1)} ${(y - r * Math.cos(u)).toFixed(1)}`; d += `M${P(b, t)}L${P(a, t - h)}L${P(a, t + h)}Z`; } return fill(d); };
const sea = (y0, y1, seed = 3, gap = 4.6) => { const r = rnd(seed * 991); let d = ""; for (let y = y0, k = 0; y <= y1; y += gap, k++) { let x = 14 + r() * 10; while (x < 106) { const l = 9 + r() * 22; d += `M${x.toFixed(1)} ${y.toFixed(1)}h${l.toFixed(1)}`; x += l + 4 + r() * 9; } } return line(d, 1.6); };
const cloud = (x, y, s, f = N) => grp(x, y, s, `<path d="M-13 5H12a5 5 0 0 0 .6 -9.9A7.4 7.4 0 0 0 -1 -9.4A6 6 0 0 0 -10.4 -4.6A4.9 4.9 0 0 0 -13 5Z" fill="${f}" stroke="${f === N ? I : N}" stroke-width="${(f === N ? 1.6 : 2.4) / s}" stroke-linejoin="round" ${f === N ? "" : 'lift="1"'}/>`);
const flag = (x, y, s = 1, dir = 1) => fill(`M${x - .8} ${y}V${y - 11 * s}h1.6l${8 * s * dir} ${3 * s}l${-8 * s * dir} ${3 * s}V${y}Z`);
const roof = (y, w) => solid(`M${60 - w} ${y + 5}Q${60 - w * .6} ${y + 4} ${60 - w * .52} ${y - 2.4}H${60 + w * .52}Q${60 + w * .6} ${y + 4} ${60 + w} ${y + 5}L${60 + w - 3} ${y + 7.4}H${60 - w + 3}Z`);
const palm = (x, y, s, lean) => grp(x, y, s, solid(`M-2.4 0Q${lean * .3 - 2} -16 ${lean - 1} -31L${lean + 1.6} -31Q${lean * .3 + 2.6} -16 2.4 0Z`) + [[-17, -26, -9, -42], [-13, -17, -11, -34], [15, -22, 9, -41], [14, -15, 10, -32], [-3, -46, -9, -42], [11, -45, 6, -46]].map(([ex, ey, qx, qy]) => solid(`M${lean} -32Q${lean + qx} ${qy + 1} ${lean + ex} ${ey}Q${lean + qx * .55} ${qy + 8} ${lean} -30Z`)).join(""));
const G = (x, y, w, h) => box(x, y, w, h, N);
const out = d => fill(d, N) + line(d, 1.4, I, 'stroke-linejoin="round"');
const hat = d => mid(d) + line(d, 1.4, I, 'stroke-linejoin="round"');
const crenel = (x, y, w, n) => { const u = w / (2 * n - 1); let d = `M${x} ${y + 4}`; for (let k = 0; k < n; k++) d += `V${y}h${u}V${y + 3}` + (k < n - 1 ? `h${u}` : ""); return d + `V${y + 7}H${x}Z`; };
const tower = (x, w, y, b, n = 3) => out(`M${x - w / 2} ${y + 5}H${x + w / 2}V${b}H${x - w / 2}Z`) + out(crenel(x - w / 2 - 1.6, y - 1, w + 3.2, n));
const stonePillar = (x, w, y, b) => out(`M${x - w / 2} ${y + 4}H${x + w / 2}V${b}H${x - w / 2}Z`) + out(`M${x - w / 2 - 1.8} ${y}H${x + w / 2 + 1.8}V${y + 4.6}H${x - w / 2 - 1.8}Z`) + (() => { let d = ""; for (let k = 0, t = y + 13; t < b; t += 9.5, k++) d += `M${x - w / 2} ${t}H${x + w / 2}M${x + (k % 2 ? 1.4 : -1.4)} ${t}v9.5`; return line(d, 1.1); })();
/* ---------- 지방: 그 지방의 전설이 제 명소에 선다 ---------- */
/* a Pokémon engraved for the seals (scripts/build-title-engravings.py): its feet's middle at x y, its longer side s.
   halo cuts the ground round it; neg takes it out of the ink; flip turns it; ink fixes which of its two cuts is used */
const pic = (slug, x, y, s, { neg, flip, halo = 1, ink = "" } = {}) => `<eng slug="${slug}" x="${x}" y="${y}" s="${s}" halo="${halo}" neg="${neg ? 1 : ""}" flip="${flip ? 1 : ""}" ink="${ink}"/>`;
const REGION = {
  관동: ["KANTO", "#E62829", () => rays(60, 44, 20, 60, 44, 1.3) + hat("M6 78L24 54L34 64L46 48L60 64L74 46L86 62L96 52L114 78Z") +
    out("M17 38H31V92H17ZM89 38H103V92H89Z") + line("M17 49H31M17 60H31M17 71H31M24 38V49M21 49V60M27 60V71M24 71V84M89 49H103M89 60H103M89 71H103M96 38V49M93 49V60M99 60V71M96 71V84", 1.1) + out("M14 28H106V38H14Z") + line("M30 28V38M46 28V38M60 28V38M74 28V38M90 28V38", 1.1) + out("M22 21H98V28H22Z") +
    fill("M8 82H112V112H8Z") + cut("M44 82L34 106M76 82L86 106M41 88H79M38.6 94H81.4M36 100H84", 1.6) + pic("mewtwo", 60, 95, 66)],
  성도: ["JOHTO", "#D98A1B", () => [58, 53.6, 49.2, 44.8].map((r, k) => ring(60, 88, r, k % 2 ? 1.5 : 2.6)).join("") +
    `<g transform="translate(12 0)">${solid("M59 78V44L60 40L61 44V78Z") + [[47, 1.8], [50.6, 2.4], [54.2, 3], [57.8, 3.6], [61.4, 4.2]].map(([y, w]) => solid(`M${60 - w} ${y}H${60 + w}V${y + 1.9}H${60 - w}Z`)).join("")}${solid("M44 78H76V90H44Z") + [48, 54, 60, 66, 72].map(x => G(x - 1.3, 83, 2.6, 5)).join("")}${roof(72, 24)}${cut("M52 72L46 76.5M56.5 71V77M60 71V77M63.5 71V77M68 72L74 76.5", 1.1)}${solid("M36 94H84V112H36Z") + [42, 49, 56, 63, 70, 77].map(x => G(x - 1.5, 98, 3, 8)).join("")}${roof(88, 36)}${cut("M46 87L37 92.5M52 86.5L46 93M56.5 86V93M60 86V93M63.5 86V93M68 86.5L74 93M74 87L83 92.5", 1.1)}</g>` + pic("hooh", 53, 82, 62)],
  호연: ["HOENN", "#1B9E77", () => rays(60, 54, 37, 60, 48, 1.3) + cloud(90, 40, .95) +
    [[86, 0, 0], [92, .5, 1], [99, 0, 0]].map(([y, p, f]) => { const d = wave(y, 8, 20, p); return `<path d="${d}V130H-20Z" fill="${N}" stroke="${N}" stroke-width="4"/>` + (f ? fill(d + "V130H-20Z") + cut(wave(y + 3.2, 8, 20, p), 1.3) : line(d, 2)); }).join("") + pic("rayquaza", 62, 86, 72)],
  신오: ["SINNOH", "#4A7FD0", () => [20, 26, 32, 38, 44].map(r => ring(60, 46, r, 1.3)).join("") + stonePillar(23, 9, 50, 92) + stonePillar(36, 10, 27, 92) + stonePillar(85, 10, 25, 92) + stonePillar(98, 9, 46, 92) + solid("M8 88H112V93H8Z") + solid("M8 94.5H112V112H8Z") + cut("M8 99.5H112", 1.3) + pic("dialga", 60, 97, 68)],
  하나: ["UNOVA", "#7C6CD8", () => pic("reshiram", 39, 88, 74, { halo: 0 }) + `<path d="M108 8C100 36 78 44 60 60S20 84 12 112H120V8Z" fill="${I}" stroke="${N}" stroke-width="7" lift="1"/>` + pic("zekrom-n", 81, 118, 74, { neg: 1, halo: 0, ink: "d" })],
  칼로스: ["KALOS", "#C94FB0", () => rays(83, 27, 8, 70, 40, 1.3) + hat("M4 92V78H14V72H22V78H30V70L36 64L42 70V80H52V74H62V80H70V92ZM95 92V74H104V80H116V92Z") + solid("M8 90H112V112H8Z") +
    solid("M71 90Q80.5 70 81.2 44L83 24L84.8 44Q85.5 70 95 90H88Q83 80 78 90Z") + cut("M79.5 62L86.5 70M86.5 62L79.5 70M80.7 52L85.4 58M85.3 52L80.6 58M77.5 73L88.5 84M88.5 73L77.5 84", 1.1) + solid("M76.5 69.4H89.5V72.4H76.5ZM78.6 57.8H87.4V60.4H78.6Z") + star4(83, 25, 5.5) + pic("xerneas", 50, 99, 70)],
  알로라: ["ALOLA", "#EE8A3A", () => wedges(60, 55, 46, 35, 28, .06) + ring(60, 55, 32, 1.6) + `<path d="M8 74H112V112H8Z" fill="${N}"/>` + sea(77, 90, 5, 4.4) + palm(27, 95, 1.1, -3) + solid("M6 100Q28 86 60 90T114 98V112H6Z") + pic("solgaleo", 69, 98, 58)],
  가라르: ["GALAR", "#2FA3C7", () => rays(60, 56, 20, 60, 48, 1.3) + tower(60, 34, 34, 92, 4) + tower(28, 13, 40, 92) + tower(92, 13, 40, 92) + out("M52 33V25L60 17L68 25V33Z") + flag(28, 39, .8) + flag(92, 39, .8) + [[28, 52], [92, 52]].map(([x, y]) => `<path d="M${x - 1.8} ${y + 7}V${y + 1.8}A1.8 1.8 0 0 1 ${x + 1.8} ${y + 1.8}V${y + 7}Z" fill="${N}"/>`).join("") + solid("M6 90H114V112H6Z") + cut("M6 96H114", 1.3) + pic("zacian-crowned", 59, 98, 72)],
  히스이: ["HISUI", "#8C95A3", () => { let d = ""; for (let a = 0; a < 32; a += .1) { const r = 5 + a * 1.35; d += `${d ? "L" : "M"}${(60 + r * 1.15 * Math.cos(a)).toFixed(2)} ${(36 + r * .8 * Math.sin(a)).toFixed(2)}`; } return line(d, 1.5) + hat("M2 112L34 66L43 75L60 52L77 76L86 66L118 112Z") + solid("M2 112L26 88L40 96L60 86L82 97L96 87L118 112Z") + pic("arceus", 60, 93, 76); }],
  팔데아: ["PALDEA", "#E0662E", () => rays(60, 52, 37, 60, 48, 1.3) + hat("M4 100V82L16 74L30 80L44 70L62 78L80 68L96 78L116 70V100Z") + tower(27, 10, 50, 97, 2) + tower(94, 10, 46, 97, 2) + [[27, 64], [27, 78], [94, 60], [94, 76]].map(([x, y]) => fill(`M${x - 1.8} ${y + 6}V${y + 1.8}A1.8 1.8 0 0 1 ${x + 1.8} ${y + 1.8}V${y + 6}Z`)).join("") + solid("M6 96H114V112H6Z") + pic("koraidon", 58, 99, 77)],
};

/* ---------- 챔피언: 월계관 안에서 왕관이 방패에 바로 얹힌다 ---------- */
const inscribed = (s, cx, y, h, max) => { const W = { I: 9, V: 15, X: 15 }, w = [...s].reduce((a, c) => a + W[c], 0), kx = Math.min(1, max / w); let x = 0, o = "";
  for (const c of s) { o += c === "I" ? `M${x + 2.4} 0h4.2V${h}h-4.2ZM${x + .4} 0h8.2v1.5h-8.2ZM${x + .4} ${h - 1.5}h8.2v1.5h-8.2Z` : c === "V" ? `M${x + 1.2} 0h4.6L${x + 8.8} ${h - 5}L${x + 11.2} 0h2.2L${x + 8.6} ${h}h-2.2ZM${x} 0h7.4v1.5h-7.4ZM${x + 9.2} 0h5.8v1.5h-5.8Z` : `M${x + 1} 0h4.6L${x + 14} ${h}h-4.6ZM${x + 11.4} 0h2L${x + 3.4} ${h}h-2ZM${x} 0h7v1.5h-7ZM${x + 9.4} 0h5.6v1.5h-5.6ZM${x} ${h - 1.5}h5.6v1.5h-5.6ZM${x + 8} ${h - 1.5}h7v1.5h-7Z`; x += W[c]; }
  return `<g transform="translate(${cx - w * kx / 2} ${y}) scale(${kx} 1)">${fill(o, N)}</g>`; };
const wreath = () => { let o = ""; const R = 31.5; for (let k = 0; k < 8; k++) { const a = Math.PI - .42 - k * .27, x = 60 + R * Math.sin(a), y = 62 - R * Math.cos(a), t = Math.atan2(-Math.cos(a), Math.sin(a)) * 180 / Math.PI; for (const w of k === 7 ? [0] : [44, -34]) o += `<path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(t + w).toFixed(1)})" d="M0 .6Q-4.3 -4.6 0 -11.5Q4.3 -4.6 0 .6Z" fill="${I}" stroke="${N}" stroke-width="1.8" lift="1"/><path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(t + w).toFixed(1)})" d="M0 -1.5V-8" stroke="${N}" stroke-width=".7"/>`; } return o + `<g transform="matrix(-1 0 0 1 120 0)">${o}</g>`; };
const crown = () => solid("M40 46C37 37 35 32 34 28.5L45 34.5L49 23L60 32L71 23L75 34.5L86 28.5C85 32 83 37 80 46Z") + cut("M45 42C43 38 41.5 35.5 39.5 33M75 42C77 38 78.5 35.5 80.5 33", 1.2) + [[34, 27, 2.3], [49, 21.5, 2.5], [71, 21.5, 2.5], [86, 27, 2.3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${I}" stroke="${N}" stroke-width="2" lift="1"/>`).join("") +
  `<circle cx="60" cy="27" r="6.2" fill="${I}" stroke="${N}" stroke-width="2.4" lift="1"/>` + cut("M53.8 27H66.2", 1.4) + dot(60, 27, 2.2, N) + dot(60, 27, 1) + solid("M37 42Q60 46 83 42V49.5Q60 53.5 37 49.5Z") + [[43.5, 46.7], [51.5, 47.6], [68.5, 47.6], [76.5, 46.7]].map(([x, y]) => dot(x, y, 1.4, N)).join("") + fill("M60 44.4L63.2 47.7L60 51L56.8 47.7Z", N);

/* ---------- 이벤트와 기타: 대회의 뜻에서 나온 장면. 열쇠는 titleLooks.js 의 장식 이름, 앞은 제 색의 타입 ---------- */
const tile = (ch, a, on) => { const [x, y] = polar(29.5, a).map(Number), s = 8.7; return `<rect x="${x - s}" y="${y - s}" width="${2 * s}" height="${2 * s}" fill="${on ? I : N}" stroke="${N}" stroke-width="4" lift="1"/>` + (on ? "" : `<rect x="${x - s + .8}" y="${y - s + .8}" width="${2 * s - 1.6}" height="${2 * s - 1.6}" fill="${N}" stroke="${I}" stroke-width="1.6"/>`) + say(ch, x, y + 4.6, 13, on ? N : I, "Freesentation"); };
const cog = (x, y, r1, r2, n) => { let d = ""; for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI, w = Math.PI / n, P = (r, u) => `${(x + r * Math.sin(u)).toFixed(2)} ${(y - r * Math.cos(u)).toFixed(2)}`; d += `${k ? "L" : "M"}${P(r1, a - w * .62)}L${P(r2, a - w * .4)}L${P(r2, a + w * .4)}L${P(r1, a + w * .62)}`; } return d + "Z"; };
/* 옛 버스를 앞 모서리에서 본다. 앞면은 그늘(줄), 옆면은 빛(채움), 끝으로 갈수록 가늘어지는 칼자국 */
const nick = (x, y, l, w) => `M${x} ${y - w / 2}L${x + l} ${y}L${x} ${y + w / 2}Z`;
const BUS = () => { const P = (x, y, w = 3.4) => `<path d="${x}" fill="${y}" stroke="${N}" stroke-width="${w}" stroke-linejoin="round" lift="1"/>`;
  const wheel = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="6" fill="${I}" stroke="${N}" stroke-width="3" lift="1"/><ellipse cx="${x - .6}" cy="${y}" rx="2.9" ry="3.8" fill="${N}"/>` + (SMALL ? "" : line(`M${x - .6} ${y - 3.8}V${y + 3.8}M${x - 3.4} ${y}H${x + 2.2}M${x - 2.6} ${y - 2.6}L${x + 1.4} ${y + 2.6}M${x - 2.6} ${y + 2.6}L${x + 1.4} ${y - 2.6}`, .7)) + `<ellipse cx="${x - .6}" cy="${y}" rx="1.2" ry="1.5" fill="${I}"/>`;
  const side = "M1 9Q1 4.5 6 4L45 1Q47.5 .9 47.5 4V29L3 25.5Q1 25.3 1 23Z", front = "M47.5 4Q47.5 .9 50 1L61 3.2Q66 4.5 66.6 9L68 22Q68.2 25 65.5 25.8L47.5 29Z";
  const win = [[5, 8.1, 7.6], [14.3, 7.5, 7.8], [23.8, 6.9, 8.2], [33.7, 6.2, 9]].map(([x, y, w]) => { const d = `M${x} ${y + 1.2}Q${x} ${y} ${x + 1.2} ${y - .1}L${x + w - 1.2} ${y - .6}Q${x + w} ${y - .7} ${x + w} ${y + .6}V${y + 9}L${x} ${y + 8.5}Z`; return fill(d, N) + (SMALL ? "" : line(`M${x + 1.4} ${y + 6.6}L${x + 5.4} ${y + 1.2}M${x + 3.6} ${y + 7}L${x + 6.6} ${y + 2.9}`, .8)); }).join("");
  return `<g transform="translate(24.5 22) rotate(-5 35 14)">${P(side, I, 4.5)}${P(front, N, 4.5)}${fill(front, "url(#HATCH)")}${line(front, 1.3, I, 'stroke-linejoin="round"')}${win}
  ${fill([[2, 19.2, 15, .9], [2, 21.2, 11, .9], [2, 23.2, 7.5, .8], [24, 20.5, 9, .8], [24, 22.6, 6.5, .8]].map(a => nick(...a)).join(""), N)}${cut("M1 17.2L47.5 17.6", 1.1)}
  ${P("M50.3 7.2L56.3 7.7V15.3L50.3 15.6ZM58 7.9L63 8.5Q64.2 8.7 64.4 10L64.9 14.7L58 15.2Z", N, 1.6)}${line("M50.3 7.2L56.3 7.7V15.3L50.3 15.6ZM58 7.9L63 8.5Q64.2 8.7 64.4 10L64.9 14.7L58 15.2Z", 1, I, 'stroke-linejoin="round"')}${SMALL ? "" : line("M51.6 13.5L54.6 9.3M59.4 13.3L62 10", .8)}
  ${P("M51 2.8L61 4.6L61.3 6.4L51 5.2Z", I, 1)}${[[52, 20.6, 1.9, 2.2], [64.6, 19.2, 1.5, 1.9]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${I}" stroke="${N}" stroke-width="1.8" lift="1"/>`).join("")}${P("M55 18.8L62 18.2V22L55 22.8Z", N, 1)}${line("M55.4 19.5L61.6 18.9M55.4 21L61.6 20.4M55.4 22.5L61.6 21.8", .8)}${P("M47.3 25.2L68.6 22.2Q69.6 22.2 69.6 23.7Q69.6 25 68.6 25.2L47.3 28.9Z", I, 1.6)}
  ${wheel(12, 25.5)}${wheel(37.5, 27.8)}</g>`; };
const SCENE = {
  // 끝말잇기
  hangul: ["psychic", "#EF4179", () => ring(60, 60, 29.5, 3) + ["기", "라", "티", "나", "무", "지"].map((c, k) => tile(c, k * Math.PI / 3, k % 3 === 0)).join("") + pic("treecko", 60, 77, 33)], // i18n-keep: 소인에 새기는 끝말잇기의 글자
  // 몽키매직
  monkey: ["grass", "#3FA129", () => rays(60, 84, 30, 90, 26, 1.5, -1.5, 1.5) + star4(28, 40, 4) + star4(92, 40, 4) + pic("pansear", 35, 84, 38) + pic("panpour", 85, 84, 38) + pic("pansage", 60, 80, 46) + solid("M38 82H82L77 112H43Z") + cut("M39.5 89.5Q60 93 80.5 89.5", 1.8) + `<ellipse cx="60" cy="81" rx="34" ry="5.2" fill="${I}" stroke="${N}" stroke-width="2.6" lift="1"/><ellipse cx="60" cy="80.2" rx="22" ry="2.2" fill="${N}"/>`],
  // 전화기
  engineering: ["electric", "#D9A21B", () => fill(cog(60, 60, 35, 41, 18)) + `<circle cx="60" cy="60" r="30.5" fill="${N}"/>` + ring(60, 60, 28.5, 1.2) +
    line("M55.5 36V47.5L42 72Q38.5 79 46 80H74Q81.5 79 78 72L64.5 47.5V36", 2.2, I, 'stroke-linejoin="round"') + line("M52.5 35.5H67.5", 2.6) + fill("M49.2 62H70.8L76 72.5Q78.5 77.6 73.5 78H46.5Q41.5 77.6 44 72.5Z") + `<rect x="53.5" y="64" width="13" height="11" fill="${N}"/>` + box(56, 66.2, 8, 6.6) + cut("M50.5 67H54M49 72H54M69.5 67H66M71 72H66", 1.3) + line("M57 61V54L53.5 50.5M63 61V52M60 61V42", 1.4) + dot(63, 50.5, 1.8) + dot(60, 41, 1.8)],
  // 초신성
  nova: ["dragon", "#7A62E8", () => { let d = ""; const n = 24; for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI, r = k % 6 === 0 ? 44 : k % 3 === 0 ? 41 : k % 2 ? 34.5 : 37.5, P = (q, u) => polar(q, u).join(" "); d += `${k ? "L" : "M"}${P(r, a)}L${P(29.5, a + Math.PI / n)}`; } return ring(60, 60, 39.5, 1.2) + `<path d="${d}Z" fill="${I}" stroke="${N}" stroke-width="4" lift="1"/><circle cx="60" cy="60" r="27" fill="${N}"/>` + star4(77, 74, 3) + star4(42, 75, 2.4) + dot(60, 36.5, 1) + dot(80, 64, 1) + dot(50, 81, 1) + pic("cosmog", 60, 80, 43, { halo: 0 }); }],
  // 메가진화의 계승자
  mega: ["water", "#4B7BE5", () => rays(60, 56, 36, 60, 60, 1.3) + `<circle cx="60" cy="56" r="33" fill="${N}"/>` + ring(60, 56, 33, 2) + ring(60, 56, 29.5, 1.2) + solid("M8 93H112V112H8Z") + pic("lucario-mega", 62, 99, 74)],
  // RED
  n151: ["fire", "#E62829", () => rays(60, 54, 20, 60, 54, 1.3) + `<path d="M8 82H112V112H8Z" fill="${N}"/>` + line("M8 82H112", 1.8) + pic("charizard", 60, 81, 78) + say("151", 60.6, 99.5, 19, I, "Albert Sans", -.4)],
  // 슈퍼루키
  rookie: ["ice", "#00A5C8", () => (d => mid(d) + line(d, 1.5, I, 'stroke-linejoin="round"'))("M8 34L28 30L33 42L29 56L34 70L30 84L33 112H8ZM112 34L92 30L87 42L91 56L86 70L90 84L87 112H112Z") + line("M45 14V100M54 14V100M66 14V100M75 14V100", 1.5) + line("M49.5 14V100M60 14V100M70.5 14V100", 3) +
    [[91, 0, 1], [99, .5, 0]].map(([y, p, f]) => { const d = wave(y, 9, 22, p); return `<path d="${d}V130H-20Z" fill="${N}" stroke="${N}" stroke-width="4"/>` + (f ? fill(d + "V130H-20Z") : line(d, 2)); }).join("") + [[36, 80, 2.4], [85, 79, 2.6], [80, 87, 1.7], [43, 86, 1.7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${I}" stroke="${N}" stroke-width="3" lift="1"/>`).join("") + `<g transform="rotate(-34 60 54)">${pic("magikarp", 60, 87, 71, { flip: 1 })}${dot(76.8, 41, SMALL ? 1.9 : 1.5, LIGHT ? I : N)}</g>`],
  // 버스 드라이버
  bus: ["steel", "#60A1B8", () => rays(60, 70, 20, 80, 44, 1.3) + solid("M8 95H112V112H8Z") + cut("M46 95L42 101L47 104M78 95L82 100L77 105M40 95L36 98", 1.3) + pic("machamp", 57, 100, 52) +
    BUS()],
  // 청출어람
  indigo: ["water", "#2980EF", () => rays(60, 50, 37, 60, 48, 1.3) + (d => mid(d) + line(d, 1.8))("M60 17A33 33 0 1 0 60.01 17Z") + pic("gyarados", 61, 94, 74) +
    [[90, 0, 1], [98, .5, 0]].map(([y, p, f]) => { const d = wave(y, 9, 22, p); return `<path d="${d}V130H-20Z" fill="${N}" stroke="${N}" stroke-width="4"/>` + (f ? fill(d + "V130H-20Z") : line(d, 2)); }).join("") + [[31, 80, 2.2], [40, 84, 1.6], [92, 78, 1.7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${I}" stroke="${N}" stroke-width="3" lift="1"/>`).join("")],
  // 탑의정상
  tower: ["dragon", "#5060E1", () => (d => mid(d) + line(d, 1.8))("M60 18A30 30 0 1 0 60.01 18Z") + star4(24, 46, 3.6) + star4(97, 44, 3.6) + dot(29, 34, 1.2) + dot(92, 31, 1.2) + dot(21, 60, 1.2) + dot(100, 58, 1.2) + cloud(28, 86, 1.15) + cloud(93, 84, 1.15) +
    solid("M40 84H80V112H40Z") + solid("M35 72H41.5V75.5H47.5V72H54V75.5H66V72H72.5V75.5H78.5V72H85V84H35Z") + cut("M35 79.5H85", 1.3) + [47, 56, 64, 73].map(x => `<path d="M${x - 1.9} 101V91.5a1.9 1.9 0 0 1 3.8 0V101Z" fill="${N}"/>`).join("") + solid("M39.2 72V25H41.6V72Z") + solid("M41.6 25L54 29.5L41.6 34Z") + pic("pikachu", 65, 76, 41) + cloud(38, 106, 1.3, I) + cloud(84, 106, 1.3, I)],
  // 스승
  torch: ["fighting", "#E07A2A", () => (d => mid(d) + line(d, 1.8))("M60 18A34 34 0 1 0 60.01 18Z") + solid("M8 92H112V112H8Z") + pic("urshifu", 60, 99, 76)],
  // 제자
  sprout: ["grass", "#3FA129", () => rays(60, 80, 30, 80, 34, 1.5, -1.5, 1.5) + line("M33 80A27 27 0 0 1 87 80", 2) + solid("M8 80H112V112H8Z") + cut("M8 86H112", 1.3) + pic("kubfu", 60, 97, 62)],
};

export const SCENE_IDS = Object.keys(SCENE);

const numeral = n => { let s = ""; for (const [v, r] of [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) while (n >= v) { s += r; n -= v; } return s; };
/* ponytail: 시즌마다 챔피언이 한 명이라 대가 곧 시즌이고, 클래식 시즌 넷이 YPL 시즌 1의 앞이다. 챔피언 없는 시즌이 생기면 시즌을 따로 받는다 */
const seasonFoot = n => (n <= 4 ? `CLASSIC SEASON ${n}` : `YPL SEASON ${n - 4}`);
const symbols = ids => ids.length === 1 ? [[60, 60, SMALL ? 57 : 55]] : ids.length === 2 ? [[42, 60, 34], [78, 60, 34]] : [[60, 42, 30], [42, 73, 30], [78, 73, 30]];
/* 파트너는 결 대신 햇살과 땅: 포켓몬이 제 줄을 딛고 선다 */
const stood = slug => { const y = slug.startsWith("ursaluna") ? 89 : 93.5; return rays(60, 60, 35.5, 45, 44) + solid(`M8 ${y - 2.6}H112V112H8Z`) + pic(slug, 60, y, 69); };

const slugOf = picture => picture.match(/([^/]+)\.\w+(?:\?|$)/)?.[1] || picture;
/* 소인 한 개: 테두리의 두 글(name 위, foot 아래), 잉크(제 색 hex, 없으면 타입 band, 챔피언은 gold), 그림. spec 은 titleLooks.js 가 만든다 */
export function sealArt(spec, { small = false, light = false } = {}) {
  SMALL = small; LIGHT = light;
  const band = spec.enamel?.[0], name = spec.en || "SPECIAL TITLE", foot = "YPL";
  if (spec.champ) {
    return { name: "CHAMPION", foot: seasonFoot(spec.champ.gen), gold: true,
      art: rays(60, 60, 20, 60, 48, 1.3) + wreath() + solid("M38 49H82V72Q82 90 60 101Q38 90 38 72Z") + line("M41 53V72Q41 88 60 97.6Q79 88 79 72V53", .9, N) + inscribed(numeral(spec.champ.gen), 60, 58.5, 23, 31) + crown() };
  }
  if (spec.scene) { const [en, hex, f] = REGION[spec.scene]; return { name: en, foot, hex, art: f() }; }
  if (spec.partner) { const slug = slugOf(spec.partner); return { name: spec.en || slug.replace(/-/g, " ").toUpperCase(), foot: spec.en ? foot : "PARTNER", band, art: stood(slug) }; }
  if (spec.glyphs) {
    let grain = "";
    if (spec.glyphs.length === 1) { SMALL = false; grain = GRAIN[band](); SMALL = small; if (small) grain = `<g transform="translate(60 60) scale(1.5) translate(-60 -60)">${grain}</g>`; }
    else grain = rays(60, 60, 20, 60, 48, 1.3);
    return { name: spec.en || band.toUpperCase(), foot, band, art: grain + symbols(spec.glyphs).map(([x, y, s], k) => `<sym id="${spec.glyphs[k]}" x="${x}" y="${y}" s="${s}"/>`).join("") };
  }
  const scene = SCENE[spec.mark || spec.device];
  if (scene) return { name, foot, ...(spec.mark || band === scene[0] ? { hex: scene[1] } : { band }), art: scene[2]() };
  const ground = rays(60, 60, 24, 60, 48, 1.3);
  if (spec.text) {
    const n = [...spec.text].length, size = [58, 44, 34, 27][n - 1] || 27, latin = /^[\x00-\x7F]+$/.test(spec.text);
    return { name, foot, band, art: ground + `<circle cx="60" cy="60" r="30" fill="${N}"/>` + ring(60, 60, 30, 2) + say(spec.text, 60, 60 + size * .36, size, I, latin ? "Albert Sans" : "Freesentation") };
  }
  return { name, foot, band, art: ground + `<dev id="${spec.device || "paw"}" x="60" y="60" s="52"/>` };
}
