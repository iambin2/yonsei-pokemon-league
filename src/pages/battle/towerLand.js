/* going into a game of 도전의 탑: the slab taken out of the tower is laid down as the court the game is played on (docs/design/PAGES.md
   "The tower", Going in, 2026-12-26). tower.js brings the slab out and hands over where it stands; from there it is a picture over the
   whole window that outlives the screen it left: it rests while the next one is made, then flies to that screen's court, thins into the
   floor, cools from amber to the court's own tone and shows its lines. At the end it is the court's own picture, point for point, so the
   real one takes its place unseen. */
import { DUR, EASE_OUT } from "../../components/common/motion.js";
import { FLOOR, P3, courtMarks, courtTones } from "./arena.js";
import { clamp, mix, ss } from "./towerGL.js";

const LAND = 620, WAIT = 2400, LOST = 8000, COURT = "#ypl-main .bt-match .bt-pv-room > .bs-stage";
// leaves from rest and settles long, as everything on the tower does
const settle = x => (x < 1 ? 1 - (1 - x ** 1.7) ** 3.4 : 1);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = (a, b, t) => `rgb(${a.map((x, i) => Math.round(mix(x, b[i], t))).join(" ")})`;

/* the unit square to a four-cornered shape as a camera sees it (Heckbert), and one such shape to another */
function square([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}
const inverse = ([a, b, c, d, e, f, g, h, i]) => [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
const times = (m, n) => m.map((_, k) => { const r = k - k % 3, c = k % 3; return m[r] * n[c] + m[r + 1] * n[c + 3] + m[r + 2] * n[c + 6]; });
function warp(from, to) {
  const m = times(square(to), inverse(square(from)));
  return ([x, y]) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
}

/* slab: { top, foot } in the window's pixels (towerGL.js slabOf); live: its two tones [front, top], 0 to 1 */
export function laySlab(slab, live) {
  const el = document.createElement("canvas"), g = el.getContext("2d"), W = innerWidth, H = innerHeight, dpr = clamp(devicePixelRatio || 1, 1, 3);
  const [front, top] = live.map(c => c.map(x => x * 255));
  el.className = "tw-land"; el.setAttribute("aria-hidden", "true"); el.width = Math.round(W * dpr); el.height = Math.round(H * dpr);
  let raf = 0, court = null, gone = false;
  // a slab no screen ever asks for goes out by itself
  const lost = setTimeout(() => drop(), LOST);
  const shape = pts => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };

  // p: 0 the slab as it left the tower, 1 the court; r: the court's box
  function draw(p, r) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const tones = courtTones(), k = settle(p), cool = ss(.3, .96, k), at = (X, Z) => { const [x, y] = P3(r.width, r.height, X, 0, Z); return [x + r.left, y + r.top]; };
    const goal = r && [at(-FLOOR.X, FLOOR.Z), at(FLOOR.X, FLOOR.Z), at(FLOOR.X, FLOOR.NEAR), at(-FLOOR.X, FLOOR.NEAR)];
    const quad = goal ? slab.top.map(([x, y], i) => [mix(x, goal[i][0], k), mix(y, goal[i][1], k)]) : slab.top;
    g.save();
    if (r) {
      // the court runs on past its box, so what is seen of it closes to the box as it lands
      const left = mix(Math.min(r.left, slab.top[3][0]), r.left, k), right = mix(Math.max(r.right, slab.top[2][0]), r.right, k);
      g.beginPath(); g.rect(left, 0, right - left, H); g.clip();
      const air = ss(.6, 1, k); if (air > 0) { g.globalAlpha = air; g.fillStyle = tones.ground; g.fillRect(r.left, r.top, r.width, r.height); g.globalAlpha = 1; }
    }
    // the front, thinning into the floor
    const thick = 1 - k, near = [quad[2], quad[3]];
    if (thick > .002) { shape([...near, ...[...near].reverse().map(([x, y], i) => { const j = 1 - i; return [x + (slab.foot[j][0] - slab.top[2 + j][0]) * thick, y + (slab.foot[j][1] - slab.top[2 + j][1]) * thick]; })]); g.fillStyle = css(front, rgb(tones.court), cool); g.fill(); }
    shape(quad); g.fillStyle = css(top, rgb(tones.court), cool); g.fill();
    const lines = ss(.5, .98, k);
    if (goal && lines > 0) {
      const to = warp(goal, quad);
      g.clip(); g.globalAlpha = lines; g.fillStyle = tones.line;
      courtMarks(g, (X, Z) => to(at(X, Z)), document.documentElement.dataset.contrast === "more");
    }
    g.restore();
  }
  const drop = (now = false) => {
    if (gone) return; gone = true; clearTimeout(lost); cancelAnimationFrame(raf); court?.style.removeProperty("opacity");
    if (now) el.remove(); else void el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.tone, easing: EASE_OUT, fill: "both" }).finished.catch(() => {}).then(() => el.remove());
  };
  /* to the next screen's court: that screen may read its game first, so the slab rests until the court stands; where none does (a low
     phone's team preview, a game already on), it goes out where it is. done is told as it lands */
  function land(done) {
    clearTimeout(lost);
    const asked = performance.now(); let clock = 0, last = 0;
    const frame = now => {
      if (gone) return;
      const found = document.querySelector(COURT), r = found?.getBoundingClientRect();
      if (!court) {
        if (found && (r.width < 1 || r.height < 1)) { drop(); return; }
        if (!found) { if (!document.querySelector("#ypl-main .bt-match") || performance.now() - asked > WAIT) drop(); else raf = requestAnimationFrame(frame); return; }
      }
      if (!found) { drop(); return; }
      if (court !== found) { court = found; court.style.opacity = "0"; }
      // a late frame is taken up where the last one was, never skipped over
      clock += last ? Math.min(34, now - last) : 0; last = now;
      const p = clamp(clock / LAND);
      draw(p, r);
      // the real court stands under its picture before the picture goes
      if (p >= 1 && (court.querySelector(".bs-gl") || performance.now() - asked > WAIT)) { done?.(); drop(); return; }
      raf = requestAnimationFrame(frame);
    };
    frame(performance.now());
  }
  draw(0, null);
  return { el, land, drop };
}
// how long until what stands round the court may come: the slab is over the most of its way
export const LANDING = Math.round(LAND * .55);
