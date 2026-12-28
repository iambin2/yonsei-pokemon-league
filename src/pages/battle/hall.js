/* 경기장의 건물 (DESIGN.md "Battle", The stage): 둥근 관중석과 관중, 빛 한 줄을 이고 코트를 두른 펜스, 어두운 유리 바닥. 그 밖에는 아무것도 두지 않는다.
   모든 것이 한 카메라(arena.js P3)의 공간에 선다: 가운데가 [0, ZC]인 둥근 홀이고, 바닥에 비친 상은 같은 도형을 Y의 부호만 바꿔 그린 것이다.
   쉴 때는 멈춘 그림이고, 바닥의 빛은 기술이 나갈 때만 그 타입의 색으로 켜진다 */

/* ---------- the court's perspective: one camera for the floor, the walls and a room ---------- */
/* 2026-11-07: a low camera, the court lying flat as before (the user: the laid-down, flat view is steadier), now with the court run
   out under the near pair so all four stand on it: the far line just behind the far side's feet, the centre line between the sides,
   the side lines framing everyone. The truly consistent camera (the near slots are 1.54 times the far ones) looks down far more and
   was tried the same day; the flat one was kept.
   Units: Y is the camera's height (1), Z the distance from it in the same unit, X across with the side lines at ±1 (ACROSS of the
   camera's height each side). The horizontal scale follows the stage's height, so the court keeps its shape on a phone and a desktop. */
export const VP = .16, F = 1.41, ACROSS = 1.6;
// a point in the court's space: X across (the side lines at ±1), Y up from the floor, Z away from the camera; on the stage in pixels
export const P3 = (W, H, X, Y, Z) => [W * .5 + F * H * ACROSS * X / Z, H * (VP + F * (1 - Y) / Z)];
export const Z_FAR = 5.2;
const Z_MID = 2.9;
const lerp = (a, b, t) => a + (b - a) * t;

/* the site's own tones (tokens.css), one to a theme. Every mark is solid paint: one filled outline per line in the tone it is, never
   a translucent stroke laid piece by piece (2026-11-07: the pieces' round ends overlapped at every joint and showed as dots) */
export const PALETTE = {
  dark: { ground: "#050D1F", court: "#081C3D", line: "#8196B9" },
  light: { ground: "#DDE2EA", court: "#FFFFFF", line: "#8196B9" },
  // 고대비 (tokens.css --hc-*): one black court with white lines at full contrast in dark, one white court with black lines in light
  hcDark: { ground: "#000000", court: "#000000", line: "#FFFFFF" },
  hcLight: { ground: "#FFFFFF", court: "#FFFFFF", line: "#000000" },
};

/* the marks painted on the court in the context's own fill. at: a floor point [X, Z] to the picture (the stage's own camera, or the slab of
   도전의 탑 on its way to it, towerLand.js) */
export function courtMarks(g, at, hc) {
  /* a painted line through floor points [X, Z]: the outline of paint HW of the camera's height wide, as the camera sees it, so a line
     running away is wide and one lying across is narrow, never under 1.2 px. Straight lines get square ends half their width long */
  const HW = hc ? .009 : .006, MIN = hc ? 1 : .6;
  const paintLine = (pts, closed = false) => {
    const sp = pts.map(([X, Z]) => at(X, Z)), n = sp.length, left = [], right = [];
    for (let i = 0; i < n; i++) {
      const a = closed ? sp[(i - 1 + n) % n] : sp[Math.max(0, i - 1)], b = closed ? sp[(i + 1) % n] : sp[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;
      // the paint's width on the floor, measured across the line as it lies on the screen
      const [X, Z] = pts[i], ia = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)], ib = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
      let wx = ib[0] * ACROSS - ia[0] * ACROSS, wz = ib[1] - ia[1]; const wl = Math.hypot(wx, wz) || 1;
      const o = at(X + (-wz / wl) * HW / ACROSS, Z + (wx / wl) * HW);
      const hw = Math.max(MIN, Math.abs((o[0] - sp[i][0]) * nx + (o[1] - sp[i][1]) * ny));
      let [x, y] = sp[i];
      if (!closed && (i === 0 || i === n - 1)) { const k = i === 0 ? -1 : 1; x += tx * hw * k; y += ty * hw * k; }
      left.push([x + nx * hw, y + ny * hw]); right.push([x - nx * hw, y - ny * hw]);
    }
    g.beginPath();
    if (closed) { left.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); right.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill("evenodd"); }
    else { [...left, ...right.reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
  };
  const run = (x0, z0, x1, z1, k = 24) => Array.from({ length: k + 1 }, (_, i) => [lerp(x0, x1, i / k), lerp(z0, z1, i / k)]);
  // a circle on the floor of radius r (in the camera's height), round as it lies, around the court's centre
  const ring = r => Array.from({ length: 128 }, (_, i) => { const th = i / 128 * Math.PI * 2; return [Math.cos(th) * r / ACROSS, Z_MID + Math.sin(th) * r]; });
  /* the court as a Pokémon battle court is marked, and nothing more: the side lines and the far line, the centre line through a
     Poké Ball (its circle, the band broken at the button, the button's ring) */
  for (const sx of [-1, 1]) paintLine(run(sx, Z_FAR, sx, 1.2));
  paintLine(run(-1, Z_FAR, 1, Z_FAR, 2));
  const RB = .26, RBTN = .08;
  paintLine(run(-1, Z_MID, -RBTN / ACROSS, Z_MID, 8)); paintLine(run(RBTN / ACROSS, Z_MID, 1, Z_MID, 8));
  paintLine(ring(RB), true); paintLine(ring(RBTN), true);
}
export const FLOOR = { X: 1.1, Z: Z_FAR + .2, NEAR: F / (1 - VP) };

const ZC = 2.9, RW = 3.6, WALL = .54, SPAN = 1.42, PANEL = .28;
const PAL = {
  dark: {
    roof: "#060A1B", stand: "#080E20", tread: "#0D1630", veil: "rgba(7,12,29,.10)", ledge: "#1B2950", fascia: ["#17234A", "#0C1430"],
    body: ["#25376C", "#131F45"], inset: ["#0F1939", "#1A2852"], dark: "#070C1D", shade: "rgba(3,6,18,.75)", shine: "rgba(150,178,240,.42)", foot: "#060A19", light: "#B4C8F8", spill: "150,180,255",
    skin: ["#50557F", "#434972", "#5B5E86"], hair: ["#10162F", "#1A2040", "#2A2A4A"], cloth: ["#22315F", "#2B3A6E", "#1C2850", "#343C6B", "#27406F"], floor: "#060B1A", floorFar: "#0A1229", line: "#8C9FC9",
  },
  light: {
    roof: "#DDE6F2", stand: "#CFDAEA", tread: "#DEE7F3", veil: "rgba(226,234,245,.13)", ledge: "#FFFFFF", fascia: ["#FFFFFF", "#DFE8F4"],
    body: ["#FFFFFF", "#E9F0F9"], inset: ["#DDE6F3", "#F1F5FB"], dark: "#C6D3E6", shade: "rgba(96,124,170,.34)", shine: "rgba(255,255,255,.95)", foot: "#C3D0E4", light: "#8FACE2", spill: "255,255,255",
    skin: ["#E3DAE0", "#DBD0D8", "#E9E1E6"], hair: ["#9CA9C4", "#ABB7CE", "#B3AFC0"], cloth: ["#AFC0DC", "#BFCDE4", "#A6B6D4", "#C9CFE4", "#B4CBE0"], floor: "#FFFFFF", floorFar: "#EEF3FA", line: "#8196B9",
  },
};
const roll = seed => { const f = () => (f.at = f.at * 16807 % 2147483647) / 2147483647; f.at = seed; return f; };
// a worker (arena.worker.js) has no document, and paints on the CPU: 64 ms where the GPU took 250 and held up whoever used it next.
// The page itself, when it must, leaves it to the GPU: at a phone's speed the CPU would hold it for 340 ms against 100
const CTX = typeof document === "undefined" ? { willReadFrequently: true } : undefined;
const blank = () => (typeof document === "undefined" ? new OffscreenCanvas(1, 1) : document.createElement("canvas"));
const canvas = (w, h) => { const c = blank(); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext("2d", CTX)]; };
const down = (g, y0, y1, a, b) => { const v = g.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, a); v.addColorStop(1, b); return v; };

/* 펜스 한 칸을 펴서 그린다(폭 PANEL, 높이 WALL). 둥근 등으로 솟은 몸, 모서리를 굴린 오목한 판, 칸 사이의 가는 홈, 위에서 몸을 비추는 빛 한 줄.
   lit: 빛 한 줄만 */
const PX = 460, CAP = .026, LAMP = .030;
function panel(P, lit) {
  const w = PANEL * RW * PX, h = WALL * PX, [c, g] = canvas(w, h), y = v => v * PX, box = (x, y0, x1, y1, r) => { g.beginPath(); g.roundRect(x, y0, x1 - x, y1 - y0, r); };
  if (lit) { g.fillStyle = P.light; g.fillRect(0, y(CAP), w, y(LAMP)); return c; }
  g.fillStyle = down(g, 0, h, ...P.body); g.fillRect(0, 0, w, h);
  // the inset: its upper lip in shadow, its lower lip catching the light
  const m = y(.040), t = y(.128), b = y(WALL - .098), r = y(.034);
  g.save(); g.shadowColor = P.shine; g.shadowBlur = 3; g.shadowOffsetY = 2.5; g.fillStyle = P.inset[1]; box(m, t, w - m, b, r); g.fill(); g.restore();
  g.save(); box(m, t, w - m, b, r); g.clip(); g.fillStyle = down(g, t, b, ...P.inset); g.fillRect(0, t, w, b - t);
  const sh = down(g, t, t + y(.07), P.shade, P.shade.replace(/[\d.]+\)$/, "0)")); g.fillStyle = sh; g.fillRect(0, t, w, y(.07)); g.restore();
  // the joint: a groove with one lit edge
  g.fillStyle = P.dark; g.fillRect(0, y(CAP + LAMP), 2.6, h); g.fillRect(w - 2.6, y(CAP + LAMP), 2.6, h); g.fillStyle = P.shine; g.fillRect(2.6, y(CAP + LAMP), 1.4, h);
  // the light under the cap, and what it throws down the face
  const s = g.createLinearGradient(0, y(CAP + LAMP), 0, y(.30)); [[0, .42], [.18, .20], [.5, .06], [1, 0]].forEach(([k, a]) => s.addColorStop(k, `rgba(${P.spill},${a})`)); g.fillStyle = s; g.fillRect(0, y(CAP + LAMP), w, y(.30));
  g.fillStyle = P.dark; g.fillRect(0, y(CAP) - 2, w, y(LAMP) + 4); g.fillStyle = P.light; g.fillRect(0, y(CAP), w, y(LAMP));
  g.fillStyle = down(g, 0, y(CAP), P.shine, P.body[0]); g.fillRect(0, 0, w, y(CAP) - 2);
  // the foot stands back in shadow
  g.fillStyle = P.shine; g.fillRect(0, h - y(.046) - 1.5, w, 1.5); g.fillStyle = P.foot; g.fillRect(0, h - y(.046), w, y(.046));
  return c;
}

/* 관중 한 사람: 어깨와 팔, 머리와 머리카락. 초점이 코트에 맞은 사진처럼 조금 부드럽다. U: 머리 반지름(px) */
const U = 13, PW = 7 * U, PH = 9.4 * U;
function person(P, k, r) {
  const [c, g] = canvas(PW, PH), [o, q] = canvas(PW, PH), pick = a => a[Math.floor(r() * a.length)], x = PW / 2, y = 4.4 * U, cloth = pick(P.cloth), skin = pick(P.skin), hair = pick(P.hair), arm = k % 6, lean = (r() - .5) * .5 * U;
  g.lineCap = g.lineJoin = "round";
  const limb = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(x + a * U, y + b * U) : g.moveTo(x + a * U, y + b * U))); g.stroke(); };
  g.fillStyle = cloth; g.beginPath(); g.moveTo(x - 1.55 * U, PH); g.bezierCurveTo(x - 1.6 * U, y + 3 * U, x - 1.95 * U, y + 1.5 * U, x - .55 * U, y + 1.12 * U); g.lineTo(x + .55 * U, y + 1.12 * U); g.bezierCurveTo(x + 1.95 * U, y + 1.5 * U, x + 1.6 * U, y + 3 * U, x + 1.55 * U, PH); g.fill();
  const up = sg => { limb([[sg * 1.25, 1.9], [sg * 1.95, .5], [sg * 1.7, -1.1]], .82 * U, cloth); limb([[sg * 1.78, -.7], [sg * 1.62, -1.9]], .62 * U, skin); };
  const rest = sg => limb([[sg * 1.35, 2.0], [sg * 1.75, 3.6], [sg * .9, 4.6]], .8 * U, cloth);
  if (arm === 1) { up(-1); up(1); } else if (arm === 2) { up(1); rest(-1); } else if (arm === 3) { rest(-1); rest(1); limb([[-.5, 3.0], [.3, 2.7]], .75 * U, skin); } else if (arm === 4) { up(-1); rest(1); } else { rest(-1); rest(1); }
  limb([[0, .8], [0, 1.25]], .72 * U, skin);
  const hx = x + lean; g.fillStyle = skin; g.beginPath(); g.ellipse(hx, y, .84 * U, 1.0 * U, 0, 0, 7); g.fill();
  g.fillStyle = hair; g.beginPath(); g.ellipse(hx, y - .12 * U, .98 * U, 1.06 * U, 0, Math.PI * .97, Math.PI * 2.03); if (k % 3 === 0) { g.lineTo(hx + 1.0 * U, y + .9 * U); g.lineTo(hx + .66 * U, y + .8 * U); g.lineTo(hx + .6 * U, y - .28 * U); g.lineTo(hx - .6 * U, y - .28 * U); g.lineTo(hx - .66 * U, y + .8 * U); g.lineTo(hx - 1.0 * U, y + .9 * U); } else g.quadraticCurveTo(hx + .2 * U, y - .62 * U, hx - .96 * U, y - .16 * U); g.fill();
  for (let i = 0; i < 10; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 10) * U * .46; q.globalAlpha = 1 / (i + 1); q.drawImage(c, Math.cos(a) * d, Math.sin(a) * d); }
  return o;
}

/* 홀 하나를 그린다. sg: 1은 선 모습, -1은 바닥에 비친 모습(관중은 비치지 않는다). lit: 빛나는 것만 */
function draw(g, W, H, P, sg, lit) {
  const at = (R, th, Y) => P3(W, H, R * Math.sin(th) / ACROSS, Y * sg, Math.max(.7, ZC + R * Math.cos(th)));
  const poly = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const arc = (R, Y) => Array.from({ length: 115 }, (_, i) => at(R, -SPAN + 2 * SPAN * i / 114, Y));
  const band = (R0, Y0, R1, Y1, fill) => poly([...arc(R0, Y0), ...arc(R1, Y1).reverse()], fill);
  // a wall stands straight up, so a column of the screen is a column of it: the panel is laid on column by column
  const wall = function (tile) {
    const m = g.getTransform(), n = g.canvas.width, step = sg < 0 ? 1 : 2;
    let img = tile; if (sg < 0) { const [f, q] = canvas(tile.width, tile.height); q.translate(0, tile.height); q.scale(1, -1); q.drawImage(tile, 0, 0); img = f; }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < n; i += step) {
      const k = ((i + step / 2 - m.e) / m.a - W / 2) / H / F, sn = k * ZC / RW / Math.hypot(1, k); if (Math.abs(sn) > .99) continue;
      const th = Math.atan(k) + Math.asin(sn), a = at(RW, th, WALL)[1] * m.d + m.f, b = at(RW, th, 0)[1] * m.d + m.f, u = ((th / PANEL + 100.5) % 1) * tile.width;
      g.drawImage(img, Math.min(tile.width - 2, u), 0, 2, tile.height, i, Math.min(a, b), step, Math.abs(b - a));
    }
    g.restore();
  };
  if (lit) { wall(P.lamp ||= panel(P, true)); return; }

  band(6.3, 1.90, 6.3, 9, P.roof);
  band(3.72, .50, 5.0, 1.16, P.stand); band(5.06, 1.34, 6.3, 1.94, P.stand);
  // the crowd, far to near: every row stands a little clearer than the one behind it, and the upper tier's front hides its feet
  if (sg > 0) {
    // the people are painted once for each theme; the seats go on from where the people's chance stopped
    if (!P.folk) { const q = roll(11), list = []; for (let k = 0; k < 30; k++) { list.push(person(P, k, q)); } P.folk = list; P.seats = q.at; }
    const r = roll(P.seats), folk = P.folk;
    const tier = function (n, R0, dR, Y0, dY) { for (let i = 0; i < n; i++) {
      const R = R0 - i * dR, Y = Y0 - i * dY, m = Math.round(2 * SPAN * R / .118), off = (i % 2) * .5;
      band(R - .02, Y - .070, R + .02, Y - .045, P.tread);
      for (let j = 0; j < m; j++) {
        const th = -SPAN + 2 * SPAN * (j + off + (r() - .5) * .34) / m, c = r(), who = folk[Math.floor(r() * folk.length)], tall = r(), aisle = Math.abs(((th / .42 + 100) % 1) - .5);
        const [x, y] = at(R, th, Y + .014 * tall), s = F * H / Math.max(.7, ZC + R * Math.cos(th)) * .027 / U;
        if (aisle < .055 || c < .05 || x < -W * .22 || x > W * 1.22) continue;
        g.drawImage(who, x - PW * s / 2, y - 4.4 * U * s, PW * s, PH * s);
      }
      band(R - .03, Y - .20, 6.4, 2.1, P.veil);
    } };
    tier(6, 6.16, .19, 1.90, .092);
    const [, y0] = at(5.0, 0, 1.36), [, y1] = at(5.0, 0, 1.16); band(5.0, 1.15, 5.0, 1.36, down(g, y0, y1 + (y1 - y0), ...P.fascia)); band(5.0, 1.352, 5.0, 1.364, P.shine);
    tier(6, 4.86, .20, 1.10, .098);
  }
  // the fence round the court: the ledge on top of it has a depth, and its foot a shadow on the glass
  band(RW, WALL, RW + .11, WALL, P.ledge); wall(P.panel ||= panel(P, false));
}

/* g is the arena's own canvas, already filled with the ground. Gives back what shines, on a sheet of its own (lightHall) */
function paintHall({ W, H, light }, g, box, marks) {
  const P = PAL[light ? "light" : "dark"], [L, T, R, B] = box;
  // the floor of dark glass: what stands round it is seen in it, soft, and goes out toward the near side
  const y0 = H * (VP + F / (ZC + RW)); g.fillStyle = P.floorFar; g.fillRect(L, y0 - 2, R - L, B - y0 + 2);
  const sheet = function (k, sg, lit) { const c = blank(); c.width = Math.round((R - L) * k); c.height = Math.round((B - T) * k); const q = c.getContext("2d", CTX); q.setTransform(k, 0, 0, k, -L * k, -T * k); draw(q, W, H, P, sg, lit); return [c, q]; };
  const hole = Array.from({ length: 81 }, (_, i) => { const th = -SPAN * 1.08 + 2.16 * SPAN * i / 80; return P3(W, H, (RW - .06) * Math.sin(th) / ACROSS, 0, Math.max(.7, ZC + (RW - .06) * Math.cos(th))); });
  const [mirror] = sheet(Math.min(1.4, 1100 / (R - L)), -1, false);
  g.save(); g.beginPath(); hole.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(R, B); g.lineTo(L, B); g.closePath(); g.clip(); g.imageSmoothingQuality = "high"; g.globalAlpha = .4; g.drawImage(mirror, L, T, R - L, B - T);
  const v = g.createLinearGradient(0, y0, 0, H * .62); v.addColorStop(0, P.floor + "00"); v.addColorStop(1, P.floor); g.globalAlpha = 1; g.fillStyle = v; g.fillRect(L, y0 - 40, R - L, B - y0 + 40); g.restore();
  draw(g, W, H, P, 1, false);
  // what shines, on a sheet of its own; the court's marks lie on it, over the tiles
  const [c2, g2] = sheet(g.getTransform().a, 1, true); g2.fillStyle = P.line; marks(g2);
  return c2;
}
/* the arena's picture for a stage of W by H, and what of it shines on a sheet of its own */
export function picture({ W, H, light, hc, dpr }) {
  const P = PALETTE[hc ? (light ? "hcLight" : "hcDark") : light ? "light" : "dark"];
  /* painted past the stage on every side by more than the camera ever shows (its pan stops a tenth past the edge, and a shake goes
     a little further: at a tenth the edge of the picture showed as a dark strip). Drawn finer than the screen, so the lines stay
     crisp when the camera pushes in */
  const MX = W * .2, MY = H * .2;
  const s = Math.min(3, Math.max(2, (dpr || 1) * 1.6), Math.sqrt(6e6 / (W * H * 1.96)));
  const c = blank();
  c.width = Math.round((W + MX * 2) * s); c.height = Math.round((H + MY * 2) * s);
  const g = c.getContext("2d", CTX);
  g.setTransform(s, 0, 0, s, MX * s, MY * s);
  const L = -MX, R = W + MX, T = -MY, B = H + MY;
  g.fillStyle = P.ground; g.fillRect(L, T, R - L, B - T);
  const at = (X, Z) => P3(W, H, X, 0, Z);
  // the stadium; high contrast keeps the plain court
  let lit = null;
  if (!hc) lit = paintHall({ W, H, light }, g, [L, T, R, B], g2 => courtMarks(g2, at, false));
  else {
    // the court's own floor, a little wider than its lines, running past the stage's bottom edge
    const ZA = FLOOR.Z, XA = FLOOR.X, ZN = 1.2;
    g.fillStyle = P.court; g.beginPath();
    [at(-XA, ZA), at(XA, ZA), at(XA, ZN), at(-XA, ZN)].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath(); g.fill();
    g.fillStyle = P.line;
    courtMarks(g, at, true);
  }

  return { c, lit, W, H, light, hc, at: [L, T, R - L, B - T] };
}
