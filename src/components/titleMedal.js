import { sealArt } from "./titleArt.js";
import PACKS from "../data/title-engravings.json";

/* ============================== 칭호의 소인을 찍는다 (DESIGN.md "Titles and hall of fame", 2026-12-24) ==============================
   Every title is a postmark: one ink and the page's own ground, with no tone, blur, shadow or gradient. What stands on a seal is
   written in titleArt.js as a short markup; this file prints it on a 2D canvas in a 120 space. The ground is taken out of the ink, not
   painted, so a seal is one ink on nothing and prints on any ground. A Pokémon comes engraved (public/brand/engravings/, made by
   scripts/build-title-engravings.py); one without an engraving yet is cut here from its picture. The spec comes from titleLooks.js. */

const BASE_URL = import.meta.env?.BASE_URL ?? "/";
const P = d => new Path2D(d);
const star = (n, ro, ri, cx = 50, cy = 50, rot = -Math.PI / 2) => {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro, a = rot + i * Math.PI / n;
    d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2);
  }
  return d + "Z";
};
const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const fillEO = (ctx, d) => ctx.fill(P(d), "evenodd");
const cut = (c, draw) => { c.save(); c.globalCompositeOperation = "destination-out"; draw(); c.restore(); };
const parts = (c, ...ds) => { for (const d of ds) c.fill(P(d)); };


// every canvas here is a software one: copying between one on the graphics card and one that is not held the page for 100ms
const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: true });
const frame = () => new Promise(res => requestAnimationFrame(() => res()));

const images = new Map();
const loadImage = src => {
  if (!images.has(src)) {
    images.set(src, new Promise(res => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => { images.delete(src); res(null); };   // asked again by the next seal
      i.src = src;
    }));
  }
  return images.get(src);
};

/* ---------- the ink ---------- */
/* every title's ink has one lightness a theme and its own hue, so eighteen types read as one set of inks (OKLCH, then sRGB) */
function inkOf(hex, light) {
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const [R, G, B] = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16)));
  const l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
  const L0 = .2104542553 * l + .793617785 * m - .0040720468 * s, a0 = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, b0 = .0259040371 * l + .7827717662 * m - .808675766 * s;
  const c0 = Math.hypot(a0, b0) || 1, c = light ? Math.min(c0, .15) : Math.min(c0, .16) * .62, L = light ? .44 + (L0 - .6) * .12 : .84 + (L0 - .6) * .1;
  const rgb = q => {
    const a = a0 / c0 * q, b = b0 / c0 * q, x = (L + .3963377774 * a + .2158037573 * b) ** 3, y = (L - .1055613458 * a - .0638541728 * b) ** 3, z = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * x - 3.3077115913 * y + .2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - .3413193965 * z, -.0041960863 * x - .7034186147 * y + 1.707614701 * z];
  };
  // a hue the screen cannot show that strong gives up chroma, never hue
  let q = c; while (q > .01 && rgb(q).some(v => v < -.002 || v > 1.002)) q -= .004;
  return "rgb(" + rgb(q).map(v => Math.round(255 * (v <= .0031308 ? 12.92 * Math.max(0, v) : 1.055 * Math.min(1, v) ** (1 / 2.4) - .055))).join(" ") + ")";
}
function readTheme() {
  const css = getComputedStyle(document.documentElement), g = name => css.getPropertyValue(name).trim();
  return { light: document.documentElement.dataset.theme === "light", hc: document.documentElement.dataset.contrast === "more", type: id => g(`--type-${id}`) || "#9FA19F" };
}
function inkFor(seal, off, { light, hc, type }) {
  if (off) return hc ? (light ? "#767676" : "#8C8C8C") : light ? "#C6CEDA" : "#2B4470";
  if (hc) return light ? "#000000" : "#FFFFFF";
  // the champions' gold on a seal: a step brighter than --gold in the dark, where it is drawn in lines and not in words
  if (seal.gold) return light ? "#7A5C12" : "#E3BE63";
  return inkOf(seal.hex || type(seal.band), light);
}

/* ---------- engravings ---------- */
const FOCUS = Object.assign({}, ...Object.values(PACKS)); // where the small cut comes in on each
const TYPES = ["normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"];
// a type's symbol is the games' own, cut from one sheet of 6 by 3 cells of 384
const SYMBOLS = `${BASE_URL}brand/type-symbols.webp`;
const PAD = 60 / 1240; // the ground kept round an engraving, of its longer side with it (build-title-engravings.py)
/* a grey tile as a stencil: its light is the ink's alpha */
function stencil(img, at, of) {
  const w = img.naturalWidth, h = Math.round(img.naturalHeight / of), c = canvasOf(w, h);
  c.drawImage(img, 0, -at * h);
  const px = c.getImageData(0, 0, w, h), d = px.data;
  for (let i = 0; i < d.length; i += 4) { d[i + 3] = d[i]; d[i] = d[i + 1] = d[i + 2] = 255; }
  c.putImageData(px, 0, 0);
  return c.canvas;
}
/* a Pokémon with no engraving yet: its picture cut in the same three tones (ground, lines, ink) by the share of its light, inside a rim.
   ponytail: no hand work and no inner lines; run scripts/build-title-engravings.py for the finished cut */
function engrave(img, light) {
  const n = 480, k = (n * (1 - 2 * PAD)) / Math.max(img.naturalWidth, img.naturalHeight), src = canvasOf(n, n);
  src.drawImage(img, (n - img.naturalWidth * k) / 2, (n - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  const px = src.getImageData(0, 0, n, n), d = px.data, on = new Float32Array(n * n), lum = new Float32Array(n * n);
  let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 128) {
    on[i] = 1; lum[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2];
    const x = i % n, y = (i / n) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const blur = (a, r) => { for (const [step, next] of [[1, n], [n, 1], [1, n], [n, 1]]) { const o = new Float32Array(n * n); for (let j = 0; j < n; j++) { let s = 0; for (let i = -r; i < n; i++) { if (i + r < n) s += a[j * next + (i + r) * step]; if (i - r - 1 >= 0) s -= a[j * next + (i - r - 1) * step]; if (i >= 0) o[j * next + i * step] = s / (2 * r + 1); } } a = o; } return a; };
  const body = blur(on, 4), tone = blur(lum, 4), all = [];
  for (let i = 0; i < n * n; i++) if (on[i]) { tone[i] /= body[i]; if (i % 7 === 0) all.push(tone[i]); }
  all.sort((a, b) => a - b);
  const at = q => all[Math.min(all.length - 1, (all.length * q) | 0)], u = Math.max(x1 - x0, y1 - y0) / 70, a = light ? at(.5) : at(.2), b = light ? at(.28) : at(.42);
  const ink = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) if (on[i]) {
    const v = tone[i], lines = (((i / n) | 0) % (3 * u)) < 1.35 * u ? 1 : 0;
    ink[i] = body[i] < .93 ? 1 : light ? (v > a ? 0 : v > b ? lines : 1) : v < a ? 0 : v < b ? lines : 1;
  }
  const tile = m => { const c = canvasOf(x1 - x0 + 1, y1 - y0 + 1), q = c.createImageData(n, n); for (let i = 0; i < n * n; i++) { q.data[i * 4] = q.data[i * 4 + 1] = q.data[i * 4 + 2] = 255; q.data[i * 4 + 3] = 255 * m[i]; } c.putImageData(q, -x0, -y0); return c.canvas; };
  return { cut: tile(blur(ink, 1)), body: tile(on), pad: 0 };
}
const inked = (mask, ink) => { const c = canvasOf(mask.width, mask.height); c.drawImage(mask, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = ink; c.fillRect(0, 0, mask.width, mask.height); return c.canvas; };
/* a picture printed with the ground cut 3.2 round it, so nothing behind touches it. The body is spread at its own size, where a stamp is a
   plain copy, and laid once */
const AROUND = [[3.2, 24], [1.6, 12]].flatMap(([r, n]) => [...Array(n)].map((_, k) => [r * Math.cos(k / n * 2 * Math.PI), r * Math.sin(k / n * 2 * Math.PI)]));
function print(c, { cut: face, body, halo, neg }, x, y, w, h, ink) {
  c.save();
  c.imageSmoothingQuality = "high";
  c.globalCompositeOperation = "destination-out";
  if (halo) {
    const q = body.width / w, m = Math.ceil(3.2 * q) + 1, wide = canvasOf(body.width + 2 * m, body.height + 2 * m);
    for (const [dx, dy] of [[0, 0], ...AROUND]) wide.drawImage(body, m + Math.round(dx * q), m + Math.round(dy * q));
    c.drawImage(wide.canvas, x - m / q, y - m * h / body.height, w + 2 * m / q, h + 2 * m * h / body.height);
  }
  if (!neg) c.globalCompositeOperation = "source-over";
  c.drawImage(neg ? face : inked(face, ink), x, y, w, h);
  c.restore();
}

/* ---------- the general devices an operator picks for a new title, in a 100 box ---------- */
const DEVICES = {
  paw: c => {
    c.fill(P("M50 50C64 50 76 62 76 76C76 88 66 92 58 90C54 89 52 87 50 87C48 87 46 89 42 90C34 92 24 88 24 76C24 62 36 50 50 50Z"));
    for (const [x, y, rx, ry, a] of [[20, 44, 9, 12, -.38], [36, 24, 9, 13, -.14], [64, 24, 9, 13, .14], [80, 44, 9, 12, .38]]) {
      c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); c.fill();
    }
  },
  trophy: c => {
    // Cup bowl + handles
    fillEO(c,
      "M26 14L74 14L70 46C68 58 60 66 50 66C40 66 32 58 30 46Z" +
      "M26 20L10 20C10 38 16 48 30 48L28 40C21 39 18 33 18 27L26 27Z" +
      "M74 20L90 20C90 38 84 48 70 48L72 40C79 39 82 33 82 27L74 27Z"
    );
    parts(c,
      "M44 63L56 63L58 80L42 80Z",
      "M28 80L72 80L76 90L24 90Z"
    );
    cut(c, () => c.fill(P(star(5, 11, 4.6, 50, 36))));
  },
  laurel: c => {
    // Left and right curved branches
    c.lineWidth = 4.2; c.lineCap = "round";
    c.beginPath(); c.arc(50, 52, 34, Math.PI * .68, Math.PI * 1.24); c.stroke();
    c.beginPath(); c.arc(50, 52, 34, -Math.PI * .24, Math.PI * .32); c.stroke();
    // Sculpted laurel leaves along both arcs
    for (const side of [-1, 1]) {
      for (const [deg, r] of [[-52, 34], [-22, 35], [10, 35], [40, 33], [66, 30]]) {
        const a = (side < 0 ? 180 - deg : deg) * Math.PI / 180;
        const cx = 50 + Math.cos(a) * r, cy = 52 + Math.sin(a) * r;
        c.save(); c.translate(cx, cy); c.rotate(a + side * .55);
        c.beginPath(); c.ellipse(0, -5, 4.8, 10.5, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
    // Ribbon tie at bottom + central 4-point star
    parts(c, "M42 82L58 82L54 92L46 92Z");
    c.fill(P(star(4, 15, 4.6, 50, 48, 0)));
  },
  sword: c => {
    c.save(); c.translate(50, 50); c.rotate(Math.PI / 4);
    parts(c,
      "M0 -46L8 -34L6 16L-6 16L-8 -34Z",
      "M-22 14L22 14L22 22L-22 22Z",
      "M-4.5 22L4.5 22L4.5 38L-4.5 38Z",
      circ(0, 41, 6.5)
    );
    cut(c, () => c.fillRect(-1.6, -28, 3.2, 36));
    c.restore();
  },
  shield: c => {
    c.fill(P("M18 14L82 14L82 48C82 70 66 84 50 92C34 84 18 70 18 48Z"));
    cut(c, () => {
      c.fillRect(46.5, 22, 7, 56);
      c.fillRect(26, 44, 48, 7);
    });
  },
  sun: c => {
    c.fill(P(circ(50, 50, 22)));
    for (let i = 0; i < 8; i++) {
      c.save(); c.translate(50, 50); c.rotate(i * Math.PI / 4);
      c.fill(P("M-5 -28L0 -46L5 -28Z"));
      c.restore();
    }
  },
  moon: c => {
    c.fill(P(circ(46, 52, 36)));
    cut(c, () => c.fill(P(circ(62, 40, 30))));
    c.fill(P(star(4, 12, 3.6, 74, 28, 0)));
  },
  snowflake: c => {
    c.lineWidth = 5.4; c.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      c.save(); c.translate(50, 50); c.rotate(i * Math.PI / 3);
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(0, -40);
      c.moveTo(0, -24); c.lineTo(-10, -32);
      c.moveTo(0, -24); c.lineTo(10, -32);
      c.stroke();
      c.restore();
    }
    c.fill(P(circ(50, 50, 7)));
  },
  blossom: c => {
    for (let i = 0; i < 5; i++) {
      c.save(); c.translate(50, 50); c.rotate(i * Math.PI * 2 / 5);
      c.fill(P("M0 -8C-14 -14 -18 -32 -7 -43L0 -36L7 -43C18 -32 14 -14 0 -8Z"));
      c.restore();
    }
    cut(c, () => c.fill(P(circ(50, 50, 8))));
    c.fill(P(circ(50, 50, 4)));
  },
  bolt: c => {
    c.fill(P("M58 6L20 54L46 54L38 94L80 44L53 44Z"));
  },
  wing: c => {
    c.fill(P("M14 78C14 44 38 18 86 14C78 28 70 36 58 42L82 40C72 52 62 58 48 62L72 62C58 74 38 82 14 78Z"));
    cut(c, () => {
      c.lineWidth = 3.2; c.lineCap = "round";
      c.beginPath();
      c.moveTo(26, 66); c.quadraticCurveTo(46, 46, 70, 26);
      c.stroke();
    });
  },
  gem: c => {
    c.fill(P("M24 22L76 22L92 42L50 86L8 42Z"));
    cut(c, () => {
      c.lineWidth = 3.2; c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath();
      c.moveTo(8, 42); c.lineTo(92, 42);
      c.moveTo(24, 22); c.lineTo(35, 42); c.lineTo(50, 86);
      c.moveTo(76, 22); c.lineTo(65, 42); c.lineTo(50, 86);
      c.stroke();
    });
  },
  dice: c => {
    c.fill(P("M20 14L80 14Q86 14 86 20L86 80Q86 86 80 86L20 86Q14 86 14 80L14 20Q14 14 20 14Z"));
    cut(c, () => {
      for (const [x, y] of [[32, 32], [68, 32], [50, 50], [32, 68], [68, 68]]) c.fill(P(circ(x, y, 6.8)));
    });
  },
  hourglass: c => {
    parts(c,
      "M20 12L80 12L80 20L20 20Z",
      "M20 80L80 80L80 88L20 88Z",
      "M26 20L74 20L54 48L54 52L74 80L26 80L46 52L46 48Z"
    );
    cut(c, () => {
      c.fill(P("M34 24L66 24L53 42L47 42Z"));
      c.fill(P("M36 74L64 74L53 60L47 60Z"));
    });
  },
  heart: c => {
    c.fill(P("M50 86C24 68 12 52 12 34C12 20 23 12 35 12C43 12 47 16 50 22C53 16 57 12 65 12C77 12 88 20 88 34C88 52 76 68 50 86Z"));
  },
  note: c => {
    parts(c,
      "M34 21L78 16L78 27L34 32Z",
      "M34 21L42 21L42 72L34 72Z",
      "M70 17L78 17L78 67L70 67Z",
      circ(29, 72, 12.5),
      circ(65, 67, 12.5)
    );
  },
  flag: c => {
    parts(c,
      "M22 12L30 12L30 88L22 88Z",
      "M30 16C48 10 62 24 84 18L80 54C60 60 46 46 30 52Z"
    );
  },
  target: c => {
    fillEO(c, circ(50, 50, 42) + circ(50, 50, 32) + circ(50, 50, 22) + circ(50, 50, 12));
    c.fill(P(circ(50, 50, 6)));
    parts(c,
      "M47.5 6L52.5 6L52.5 24L47.5 24Z",
      "M47.5 76L52.5 76L52.5 94L47.5 94Z",
      "M6 47.5L24 47.5L24 52.5L6 52.5Z",
      "M76 47.5L94 47.5L94 52.5L76 52.5Z"
    );
  },
  compass: c => {
    fillEO(c, circ(50, 50, 44) + circ(50, 50, 36));
    c.fill(P("M50 12L60 40L88 50L60 60L50 88L40 60L12 50L40 40Z"));
    cut(c, () => c.fill(P(circ(50, 50, 7))));
  },
};
/* a device stands by its ink: measured once, centred, its longer side s, the ground cut round it */
const fits = new Map();
const OPTICAL = { shield: [0, 1.5], note: [.7, -.6] };
function device(c, a, ink) {
  const n = 256, id = DEVICES[a.id] ? a.id : "paw";
  if (!fits.has(id)) {
    const t = canvasOf(n, n); t.scale(n / 100, n / 100); DEVICES[id](t);
    const d = t.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = 0, y1 = 0;
    for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 40) { const x = i % n, y = (i / n) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    fits.set(id, [x0, y0, x1 + 1, y1 + 1].map(v => v * 100 / n));
  }
  const [x0, y0, x1, y1] = fits.get(id), w = x1 - x0, h = y1 - y0, q = 480 / Math.max(w, h), t = canvasOf(Math.ceil(w * q), Math.ceil(h * q)), k = num(a.s) / Math.max(w, h), [ox, oy] = OPTICAL[id] || [0, 0];
  t.scale(q, q); t.translate(-x0, -y0); t.fillStyle = t.strokeStyle = ink; DEVICES[id](t);
  print(c, { cut: t.canvas, body: t.canvas, halo: true }, num(a.x) + ox - w * k / 2, num(a.y) + oy - h * k / 2, w * k, h * k, ink);
}

/* ---------- printing the markup ---------- */
const SQ = 1.27; // how much larger the small cut's picture stands in its ring
const attrs = s => Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
const num = v => +v || 0;
function moved(c, how) {
  for (const [, op, list] of how.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a, b, x, y, e, f] = list.trim().split(/[\s,]+/).map(Number);
    if (op === "translate") c.translate(a, b || 0);
    else if (op === "scale") c.scale(a, b ?? a);
    else if (op === "rotate") { c.translate(b || 0, x || 0); c.rotate(a * Math.PI / 180); c.translate(-(b || 0), -(x || 0)); }
    else c.transform(a, b, x, y, e, f);
  }
}
const SHAPES = {
  path: a => P(a.d),
  rect: a => { const p = new Path2D(); p.rect(num(a.x), num(a.y), num(a.width), num(a.height)); return p; },
  circle: a => { const p = new Path2D(); p.arc(num(a.cx), num(a.cy), num(a.r), 0, 2 * Math.PI); return p; },
  ellipse: a => { const p = new Path2D(); p.ellipse(num(a.cx), num(a.cy), num(a.rx), num(a.ry), 0, 0, 2 * Math.PI); return p; },
};
/* I inks, N takes the ground out of the ink, H lays the one hatch */
function laid(c, tone, ink, small, draw, shape) {
  c.save();
  c.globalCompositeOperation = tone === "N" ? "destination-out" : "source-over";
  c.fillStyle = c.strokeStyle = ink;
  if (tone === "H") { c.clip(shape); const gap = small ? 5 : 3.2, h = small ? 2.1 : 1.3; for (let y = -2 * gap; y < 140; y += gap) c.fillRect(-20, y, 160, h); }
  else draw();
  c.restore();
}
function write(c, a) {
  const px = num(a.size), track = num(a.track), said = [...a.s];
  c.font = `800 ${px}px "${a.font}"`; c.textAlign = "left"; c.textBaseline = "alphabetic";
  let x = num(a.x) - (c.measureText(a.s).width + track * said.length) / 2;
  if (!track) { c.fillText(a.s, x, num(a.y)); return; }
  for (const ch of said) { c.fillText(ch, x, num(a.y)); x += c.measureText(ch).width + track; }
}
/* a canvas keeps its strokes until it is read, so a large seal is printed a few strokes at a time and the page gets a frame between once
   12ms are spent, counted across seals: a frame for every seal made a board of eighteen wait 0.7s */
let breathed = 0;
async function breathe(c) { c?.getImageData(0, 0, 1, 1); if (performance.now() - breathed < 12) return; await frame(); breathed = performance.now(); }
async function run(c, markup, ink, small, pictures) {
  let n = 0;
  for (const [, shut, tag, rest] of markup.matchAll(/<(\/?)(\w+)([^>]*?)\/?>/g)) {
    if (shut) { c.restore(); continue; }
    if (++n % 4 === 0) await breathe(c);
    const a = attrs(rest);
    if (tag === "g") { c.save(); if (a.transform) moved(c, a.transform); continue; }
    if (tag === "eng" || tag === "sym") { pictures[tag](a); continue; }
    if (tag === "text") { laid(c, a.fill, ink, small, () => write(c, a)); continue; }
    if (tag === "dev") { device(c, a, ink); continue; }
    const shape = SHAPES[tag](a);
    c.save();
    if (a.transform) moved(c, a.transform);
    c.lineWidth = num(a["stroke-width"]); c.lineJoin = a["stroke-linejoin"] || "miter"; c.lineCap = a["stroke-linecap"] || "butt"; c.miterLimit = 4;
    const stroke = () => a.stroke && num(a["stroke-width"]) && laid(c, a.stroke, ink, small, () => c.stroke(shape)), fill = () => a.fill && laid(c, a.fill, ink, small, () => c.fill(shape), shape);
    if (a.lift) { stroke(); fill(); } else { fill(); stroke(); }
    c.restore();
  }
}
/* the ring's two words along it, letter by letter, the ticks giving way to them */
const R = 49.6, TXT = 7.8, TRACK = 1.15, ROOM = 1.95;
function rim(c, seal, ink) {
  c.fillStyle = c.strokeStyle = ink; c.textAlign = "center"; c.textBaseline = "alphabetic";
  const words = [[seal.name, 1], [seal.foot, -1]].map(([said, way]) => {
    c.font = `700 ${TXT}px "Albert Sans"`;
    const wide = [...said].map((_, i) => c.measureText(said.slice(0, i + 1)).width + TRACK * (i + 1)), all = wide.at(-1) || 0;
    // a long name is set smaller rather than run round to the foot
    const k = Math.min(1, ROOM * 2 * R / Math.max(all, 1));
    return { said, way, wide, all, k, half: all * k / 2 / R + .07 };
  });
  c.lineWidth = 2; c.beginPath(); c.arc(60, 60, 57.8, 0, 2 * Math.PI); c.stroke();
  c.lineWidth = 1.25; c.beginPath();
  for (let i = 0; i < 96; i++) {
    const a = (i + .5) / 96 * 2 * Math.PI, far = Math.min(a, 2 * Math.PI - a);
    if (far < words[0].half || Math.PI - far < words[1].half) continue;
    const s = Math.sin(a), o = -Math.cos(a);
    c.moveTo(60 + (R - 2.3) * s, 60 + (R - 2.3) * o); c.lineTo(60 + (R + 2.3) * s, 60 + (R + 2.3) * o);
  }
  c.stroke();
  for (const { said, way, wide, all, k } of words) {
    const r = way > 0 ? R - 2.7 * k : R + 2.8 * k;
    [...said].forEach((ch, i) => {
      const x = ((i ? wide[i - 1] : 0) + (wide[i] - TRACK)) / 2 - (all - TRACK) / 2, a = x * k / r;
      c.save(); c.translate(60, 60); c.rotate(a * way); c.translate(0, -r * way); c.scale(k, k); c.fillText(ch, 0, 0); c.restore();
    });
  }
}

const slugsOf = art => [...art.matchAll(/<eng slug="([^"]+)"/g)].map(m => m[1]);
/* the engravings come a board's at a time (a line of JSON, slug to size, then the webps end to end): one by one they were thirty requests a
   visit, and the site's own limit on requests is near. The build in the address keeps an old file from a new list. */
const packs = new Map();
function packOf(file) {
  if (!packs.has(file)) {
    packs.set(file, fetch(`${BASE_URL}brand/engravings/${file}.bin?v=${window.__YPL_BUILD__ || ""}`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(buf => {
      const bytes = new Uint8Array(buf), line = bytes.indexOf(10);
      let at = line + 1;
      return new Map(Object.entries(JSON.parse(new TextDecoder().decode(bytes.subarray(0, line)))).map(([slug, size]) => [slug, URL.createObjectURL(new Blob([bytes.subarray(at, at += size)], { type: "image/webp" }))]));
    }).catch(() => { packs.delete(file); return new Map(); }));   // asked again by the next seal
  }
  return packs.get(file);
}
async function pictureOf(slug, small) {
  if (!FOCUS[slug]) return loadImage(`${BASE_URL}sprites/pokemon/${slug}.webp`);
  const src = (await packOf(Object.keys(PACKS).find(name => PACKS[name][slug]) + (small ? "-s" : ""))).get(slug);
  return src ? loadImage(src) : null;
}

async function drawSeal(spec, off, th, small, size) {
  const seal = sealArt(spec, { small, light: th.light }), ink = inkFor(seal, off, th), c = canvasOf(size, size);
  let whole = true;
  const got = new Map();
  await Promise.all([
    document.fonts.load(`700 20px "Albert Sans"`), document.fonts.load(`800 20px "Albert Sans"`),
    ...[...seal.art.matchAll(/<text s="([^"]+)"[^>]*Freesentation/g)].map(m => document.fonts.load("800 20px Freesentation", m[1])),
    ...slugsOf(seal.art).map(async slug => got.set(slug, await pictureOf(slug, small))),
    seal.art.includes("<sym") && loadImage(SYMBOLS).then(img => got.set("symbols", img)),
  ].map(job => Promise.resolve(job).catch(() => {})));
  // the stencils are cut before the printing, a frame between two, so no one task holds the page
  const cuts = new Map();
  for (const [, slug, fixed] of seal.art.matchAll(/<eng slug="([^"]+)"[^>]*ink="(\w*)"/g)) {
    const img = got.get(slug); if (!img) { whole = false; continue; }
    const light = fixed ? fixed === "l" : th.light;
    if (cuts.size) await breathe();
    cuts.set(slug, FOCUS[slug] ? { cut: stencil(img, light ? 1 : 0, 3), body: stencil(img, 2, 3), pad: PAD } : engrave(img, light));
  }
  if (cuts.size) await breathe();
  const pictures = {
    eng: a => {
      const e = cuts.get(a.slug); if (!e) return;
      const { width, height } = e.cut, edge = e.pad * Math.max(width, height), w0 = width - 2 * edge, h0 = height - 2 * edge;
      let x = num(a.x), y = num(a.y), s = num(a.s);
      // the small cut comes in on the face
      if (small && FOCUS[a.slug]) { const [fx, fy, z, tx, ty] = FOCUS[a.slug]; s = z / SQ; const k = s / Math.max(w0, h0); x = 60 + (tx - 60) / SQ + (.5 - fx) * w0 * k; y = 60 + (ty - 60) / SQ + (1 - fy) * h0 * k; }
      const k = s / Math.max(w0, h0), w = width * k, h = height * k;
      c.save();
      if (a.flip) { c.translate(2 * num(a.x), 0); c.scale(-1, 1); }
      print(c, { ...e, halo: num(a.halo) || (small && a.slug === "cosmog"), neg: a.neg }, x - w / 2, y - h + edge * k, w, h, ink);
      c.restore();
    },
    sym: a => {
      const img = got.get("symbols"), s = num(a.s); if (!img) { whole = false; return; }
      const i = TYPES.indexOf(a.id), t = canvasOf(304, 304); t.drawImage(img, i % 6 * 384 + 40, (i / 6 | 0) * 384 + 44, 304, 304, 0, 0, 304, 304);
      print(c, { cut: t.canvas, body: t.canvas, halo: true }, num(a.x) - s / 2, num(a.y) - s / 2, s, s, ink);
    },
  };
  c.scale(size / 120, size / 120);
  c.save();
  if (small) moved(c, `translate(60 60) scale(${SQ}) translate(-60 -60)`);
  await run(c, seal.art, ink, small, pictures);
  c.restore();
  // the picture ends at its ring: cut once at the end, since a clip is paid for by every stroke
  c.globalCompositeOperation = "destination-in"; c.beginPath(); c.arc(60, 60, small ? 42.5 * SQ : 43.2, 0, 2 * Math.PI); c.fill(); c.globalCompositeOperation = "source-over";
  await breathe(c);
  c.strokeStyle = ink;
  if (small) { c.lineWidth = 4; c.beginPath(); c.arc(60, 60, 57, 0, 2 * Math.PI); c.stroke(); }
  else { c.lineWidth = 1.5; c.beginPath(); c.arc(60, 60, 43.6, 0, 2 * Math.PI); c.stroke(); rim(c, seal, ink); }
  await breathe(c);
  // a picture that did not come leaves the seal unkept, so the next look asks for it again
  return { canvas: c.canvas, whole };
}

/* the cut a seal is printed in, by the width it stands at: under 100 px, or 150 of the screen's own dots, the small cut; over 384 dots
   the large drawing */
export const cutFor = width => { const dots = width * (window.devicePixelRatio || 1); return width < 100 || dots < 150 ? "s" : dots > 384 ? "l" : "m"; };
const SIZE = { s: 384, m: 384, l: 768 };
export const CUTS = Object.keys(SIZE);

const cache = new Map(), done = new Map();
const line = [], soon = new Set();
let busy = false;
async function pump() { if (busy) return; busy = true; while (line.length) await line.shift().run(); busy = false; }

const themeSig = () => {
  if (typeof document === "undefined") return "";
  const el = document.documentElement;
  return `${getComputedStyle(el).getPropertyValue("--ground").trim()}:${el.dataset.theme || ""}:${el.dataset.contrast || ""}`;
};
const keyOf = (spec, off, sig, cut) => JSON.stringify([spec, off, sig, cut]);

const BUILD = typeof window !== "undefined" && typeof caches !== "undefined" && window.__YPL_BUILD__ ? "ypl-medals:" + window.__YPL_BUILD__ : "";
const shelf = BUILD ? caches.open(BUILD).catch(() => null) : null;
if (BUILD) caches.keys().then(names => names.forEach(name => name.startsWith("ypl-medals:") && name !== BUILD && caches.delete(name)), () => {});
const kept = key => "/medal/" + encodeURIComponent(key);

export function medalDrawn(spec, off = false, cut = "m") {
  return done.get(keyOf(spec, off, themeSig(), cut)) || "";
}

export function medalUrl(spec, off = false, cut = "m", ahead = false) {
  const sig = themeSig();
  const key = keyOf(spec, off, sig, cut);
  const th = readTheme(), small = cut === "s";
  // a board being read asks for all its pictures at once: printed one at a time, its seals waited on the network one after another
  const ask = () => slugsOf(sealArt(spec, { small, light: th.light }).art).forEach(slug => pictureOf(slug, small));
  if (!ahead) { soon.add(key); const i = line.findIndex(w => w.key === key); if (i >= 0) { ask(); line.unshift(...line.splice(i, 1)); } }
  if (cache.has(key)) return cache.get(key);

  const draw = async store => {
    await document.fonts.ready; await breathe();
    const { canvas, whole } = await drawSeal(spec, off, th, small, SIZE[cut]);
    const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
    if (!whole) cache.delete(key);
    else if (blob && store) store.put(kept(key), new Response(blob)).catch(() => {});
    return blob ? URL.createObjectURL(blob) : "";
  };
  const job = (async () => {
    const store = await shelf, hit = store && await store.match(kept(key)).catch(() => null);
    const url = hit ? URL.createObjectURL(await hit.blob()) : await new Promise(res => {
      if (soon.has(key)) ask();
      line[soon.has(key) ? "unshift" : "push"]({ key, run: () => draw(store).catch(err => { console.error("medal", err); return ""; }).then(res) });
      pump();
    });
    if (cache.has(key)) done.set(key, url);
    return url;
  })();
  cache.set(key, job);
  return job;
}
