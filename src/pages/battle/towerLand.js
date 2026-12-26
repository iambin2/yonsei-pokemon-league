/* going into a game of 도전의 탑: the slab taken out of the tower is laid down as the court the game is played on (docs/design/PAGES.md
   "The tower", Going in, 2026-12-26). tower.js brings the slab out and hands over where it stands; from there it is a picture over the
   whole window that outlives the screen it left: it comes on slowly while the next one is made, then flies to that screen's court, thins
   into the floor, cools from amber to the court's own tone and shows its lines. At the end it is the court's own picture, point for
   point, so the real one takes its place unseen.
   Its faces are plain planes moved by transform and opacity alone, every step worked out before it sets off: the next screen is mounted
   and its stage built in these same moments, and drawn frame by frame here the slab stopped with them (2026-12-26, measured at a phone's
   speed: 517 ms still, then frames of 67 to 100; docs/BATTLE_TRANSITIONS.md). */
import { DUR, EASE_OUT } from "../../components/common/motion.js";
import { slabGoes } from "./changeover.js";
import { FLOOR, P3, courtMarks, courtTones } from "./arena.js";
import { clamp, mix, ss } from "./towerGL.js";

const LAND = 620, NEAR = .062, WAIT = 2400, LOST = 8000, COURT = "#ypl-main .bt-match .bt-pv-room > .bs-stage";
// leaves from rest and settles long, as everything on the tower does
const settle = x => (x < 1 ? 1 - (1 - x ** 1.7) ** 3.4 : 1);
// a way worked out ahead: what f gives at each step along the settle, close enough together that a line between two is the way itself
const STEPS = 40, steps = f => Array.from({ length: STEPS + 1 }, (_, i) => f(settle(i / STEPS), i / STEPS));

/* the unit square to a four-cornered shape as a camera sees it (Heckbert), and one such shape to another */
function square([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}
const inverse = ([a, b, c, d, e, f, g, h, i]) => [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
const times = (m, n) => m.map((_, k) => { const r = k - k % 3, c = k % 3; return m[r] * n[c] + m[r + 1] * n[c + 3] + m[r + 2] * n[c + 6]; });
/* a plane U square laid on four corners of the window, and any map of the window, as the compositor takes them: where it goes, how it lies,
   and its perspective, each a function of its own. In one matrix3d the browser takes it apart between two steps and the slab leapt out of
   its shape for three frames (2026-12-26, recorded) */
const U = 120, css3 = m => { const [a, b, x, c, d, y, g, h] = m.map(n => n / m[8]); return `translate(${x}px,${y}px) matrix(${[a - x * g, c - y * g, b - x * h, d - y * h, 0, 0].join()}) matrix3d(1,0,0,${g},0,1,0,${h},0,0,1,0,0,0,0,1)`; };
const plane = quad => css3(square(quad).map((x, i) => (i % 3 < 2 ? x / U : x)));

/* slab: { top, foot } in the window's pixels (towerGL.js slabOf); live: its two tones [front, top], 0 to 1 */
export function laySlab(slab, live) {
  const W = innerWidth, H = innerHeight, tones = courtTones(), tone = c => `rgb(${c.map(x => Math.round(x * 255)).join(" ")})`;
  const part = (parent, name, background = "") => { const x = document.createElement("i"); x.className = name; x.style.background = background; parent.append(x); return x; };
  const el = document.createElement("div");
  el.className = "tw-land"; el.setAttribute("aria-hidden", "true");
  // the court's own ground, two edges that close on its box, and in them the front and the top, each amber over the court's tone
  const air = part(el, "tw-land-air", tones.ground), left = part(el, "tw-land-edge"), leftIn = part(left, "tw-land-in"), right = part(leftIn, "tw-land-edge"), rightIn = part(right, "tw-land-in"), near = part(rightIn, "tw-land-in"), body = part(near, "tw-land-in");
  const [front, top] = live.map(c => [part(body, "tw-land-face", tones.court), part(body, "tw-land-face", tone(c))]);
  const mid = [0, 1].map(i => slab.top.reduce((n, p) => n + p[i], 0) / 4);
  near.style.transformOrigin = body.style.transformOrigin = `${mid[0]}px ${mid[1]}px`;
  let raf = 0, court = null, gone = false, runs = [], lies = false, came = null;
  const lay = slabGoes(), down = () => { lies = true; lay(); };
  // a slab no screen ever asks for goes out by itself
  const lost = setTimeout(() => drop(), LOST);

  /* the faces for a slab k of the way to its court (0 as it left the tower) */
  const faces = (goal, k) => {
    const quad = goal ? slab.top.map(([x, y], i) => [mix(x, goal[i][0], k), mix(y, goal[i][1], k)]) : slab.top, thick = Math.max(.004, 1 - k), [, , nr, nl] = quad;
    const low = ([x, y], i) => [x + (slab.foot[i][0] - slab.top[2 + i][0]) * thick, y + (slab.foot[i][1] - slab.top[2 + i][1]) * thick];
    return { quad, top: plane(quad), front: plane([nl, nr, low(nr, 0), low(nl, 1)]) };
  };
  const set = faces(null, 0);
  front.forEach(x => { x.style.transform = set.front; }); top.forEach(x => { x.style.transform = set.top; });
  /* while the next screen is made it goes on coming, never a still. Its landing takes that back on the way (fly) and does not stop it: the
     page's clock is behind what is on the screen after a long task, and a slab started again from there leapt back */
  const coming = near.animate(steps(k => ({ transform: `scale(${1 + NEAR * k})` })), { duration: LAND, fill: "both" });

  /* its way to the court's box r: every step of every part, on one clock */
  function fly(r) {
    came ??= coming.currentTime || 0;
    const at = (X, Z) => { const [x, y] = P3(r.width, r.height, X, 0, Z); return [x + r.left, y + r.top]; };
    const goal = [at(-FLOOR.X, FLOOR.Z), at(FLOOR.X, FLOOR.Z), at(FLOOR.X, FLOOR.NEAR), at(-FLOOR.X, FLOOR.NEAR)], back = inverse(square(goal));
    // the court's lines, painted once where they will lie, on whole pixels
    const dpr = clamp(devicePixelRatio || 1, 1, 3), x0 = Math.floor(goal[3][0] * dpr) / dpr, y0 = Math.floor(goal[0][1] * dpr) / dpr, lines = document.createElement("canvas"), g = lines.getContext("2d");
    lines.width = Math.ceil((goal[2][0] - x0) * dpr); lines.height = Math.round((goal[2][1] - y0) * dpr);
    lines.style.width = `${lines.width / dpr}px`; lines.style.height = `${lines.height / dpr}px`;
    g.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr); g.fillStyle = tones.line;
    courtMarks(g, at, document.documentElement.dataset.contrast === "more");
    body.append(lines);
    Object.assign(air.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    const run = (x, frame) => x.animate(steps(frame), { duration: LAND, fill: "both" }), edge = (x, inner, path) => [run(x, k => ({ transform: `translateX(${path(k)}px)` })), run(inner, k => ({ transform: `translateX(${-path(k)}px)` }))];
    // the court runs on past its box, so what is seen of it closes to the box as it lands
    const over = (slab.top[2][0] - slab.top[3][0]) * NEAR, l0 = Math.min(r.left, slab.top[3][0] - over), r0 = Math.max(r.right, slab.top[2][0] + over), hot = k => 1 - ss(.3, .96, k);
    return [
      run(body, (k, p) => ({ transform: `scale(${mix(1, 1 / (1 + NEAR * settle(came / LAND + p)), k)})` })),
      run(air, k => ({ opacity: ss(.6, 1, k) })), ...edge(left, leftIn, k => mix(l0, r.left, k)), ...edge(right, rightIn, k => mix(r0, r.right, k) - W),
      run(front[0], k => ({ transform: faces(goal, k).front, opacity: k < 1 ? 1 : 0 })), run(front[1], k => ({ transform: faces(goal, k).front, opacity: hot(k) })),
      run(top[0], k => ({ transform: faces(goal, k).top })), run(top[1], k => ({ transform: faces(goal, k).top, opacity: hot(k) })),
      run(lines, k => ({ transform: css3(times(times(square(faces(goal, k).quad), back), [1, 0, x0, 0, 1, y0, 0, 0, 1])), opacity: ss(.5, .98, k) })),
    ];
  }
  const drop = (now = false) => {
    if (gone) return; gone = true; clearTimeout(lost); cancelAnimationFrame(raf); court?.style.removeProperty("opacity"); down();
    if (now) el.remove(); else void el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.tone, easing: EASE_OUT, fill: "both" }).finished.catch(() => {}).then(() => el.remove());
  };
  /* to the next screen's court: that screen may read its game first, so the slab waits until the court stands; where none does (a low
     phone's team preview, a game already on), it goes out where it is. done is told as it lands */
  function land(done) {
    clearTimeout(lost);
    const asked = performance.now(); let box = "", under = 0;
    const frame = () => {
      if (gone) return;
      raf = requestAnimationFrame(frame);
      const found = document.querySelector(COURT), r = found?.getBoundingClientRect();
      if (!found) { if (court || !document.querySelector("#ypl-main .bt-match") || performance.now() - asked > WAIT) drop(); return; }
      if (!court && (r.width < 1 || r.height < 1)) { drop(); return; }
      if (court !== found) { court = found; court.style.opacity = "0"; }
      // the page moved under it: the rest of its way goes to where the court stands now
      const now = [r.left, r.top, r.width, r.height].join();
      if (now !== box) {
        box = now; const t = runs[0]?.currentTime ?? null; body.querySelector("canvas")?.remove(); runs.forEach(a => a.cancel());
        runs = fly(r); if (t !== null) runs.forEach(a => { a.currentTime = t; });
      }
      if (runs[0].playState !== "finished") return;
      if (!lies) { done?.(); down(); }
      // the real court stands under its picture, drawn, before the picture goes
      if (court.querySelector(".bs-gl") ? ++under > 2 : performance.now() - asked > WAIT) drop();
    };
    // from the next frame: this one began before the screen was made, and its clock would put the slab back where it stood then
    raf = requestAnimationFrame(frame);
  }
  return { el, land, drop };
}
// how long until what stands round the court may come: the slab is over the most of its way
export const LANDING = Math.round(LAND * .55);
