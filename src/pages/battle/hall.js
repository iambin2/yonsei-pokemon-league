/* 경기장 (DESIGN.md "Battle", The stage): 빈 무대. 코트의 바닥과 선, 그리고 그 위에 선 포켓몬뿐이다. 관중도 펜스도 조명도 없다
   (2026-12-29, 도전의 탑에서 가져온 원칙: 핵심만 남긴다). 바탕은 페이지의 바탕과 같은 색이라 무대에 테두리가 없다 */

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
  light: { ground: "#FFFFFF", court: "#E8ECF2", line: "#8196B9" },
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

/* the arena's picture for a stage of W by H: the ground, the court's floor a little wider than its lines and running past the stage's
   bottom edge, and the lines */
export function picture({ W, H, light, hc, dpr }) {
  const P = PALETTE[hc ? (light ? "hcLight" : "hcDark") : light ? "light" : "dark"];
  /* painted past the stage on every side by more than the camera ever shows (its pan stops a tenth past the edge, and a shake goes
     a little further: at a tenth the edge of the picture showed as a dark strip). Drawn finer than the screen, so the lines stay
     crisp when the camera pushes in */
  const MX = W * .2, MY = H * .2;
  const s = Math.min(3, Math.max(2, (dpr || 1) * 1.6), Math.sqrt(6e6 / (W * H * 1.96)));
  const c = document.createElement("canvas");
  c.width = Math.round((W + MX * 2) * s); c.height = Math.round((H + MY * 2) * s);
  const g = c.getContext("2d");
  g.setTransform(s, 0, 0, s, MX * s, MY * s);
  g.fillStyle = P.ground; g.fillRect(-MX, -MY, W + MX * 2, H + MY * 2);
  const at = (X, Z) => P3(W, H, X, 0, Z), { X, Z } = FLOOR, NEAR = 1.2;
  g.fillStyle = P.court; g.beginPath();
  [at(-X, Z), at(X, Z), at(X, NEAR), at(-X, NEAR)].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath(); g.fill();
  g.fillStyle = P.line;
  courtMarks(g, at, hc);
  return { c, W, H, light, hc, at: [-MX, -MY, W + MX * 2, H + MY * 2] };
}
