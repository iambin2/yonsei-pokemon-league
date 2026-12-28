/* The court stands through every change of screen. As one screen leaves, a picture of its court takes the court's place under the page
   (holdCourt) while the words and lists round it go out over it; the next screen says where its own court stands (landCourt), the
   picture goes there while that screen's words arrive, and the real court lights over it, point for point. So the eye always has one
   thing to follow, and no screen is ever bare: the stadium itself goes along, not a drawing of its floor. Transform and opacity only, every step worked out before it sets off, so the next
   screen can be built meanwhile. 도전의 탑 lays its own slab as the court (towerLand.js); a screen with no court lets the picture go out.
   Reduced motion: nothing is held and the screens change by opacity alone. */
import { DUR, EASE_IN, EASE_OUT, INOUT, reduced } from "../../components/common/motion.js";
import { FLOOR, P3, courtMarks, courtTones } from "./arena.js";

const LAND = 620, WAIT = 1500, STEPS = 32;
// leaves from rest and settles long, as the tower's slab does
const settle = x => 1 - (1 - x ** 1.7) ** 3.4;
const mix = (a, b, k) => a + (b - a) * k;
const seen = r => Boolean(r && r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight);
const same = (a, b) => ["left", "top", "width", "height"].every(k => Math.abs(a[k] - b[k]) < 1);
let held = null;

/* the stadium the stage stands in, with nobody and nothing on it: what the arena paints past the stage's sides, and the stage's own part
   drawn again sharp over it. null where the stage has not been drawn */
const PAST = 1.4;
function stadium(stage) {
  const e = stage?.__gl;
  if (!e?.sceneRT || !e.arena || e.hc || e.gl.isContextLost()) return null;
  const { W, H, canvas } = e, was = {}, bare = { actors: new Map(), decals: [], strips: [], sprites: [], fieldCount: 0, liveUntil: 0, distUntil: 0, fieldDistort: null, surge: null, washC: null, blurK: 0, bgAt: null, grade: { ...e.grade, dim: 1, bg: 1, flashA: 0, sat: 1, ca: 0 } };
  for (const k in bare) was[k] = e[k];
  const c = document.createElement("canvas"), g = c.getContext("2d"), w = canvas.width, h = canvas.height;
  c.width = Math.round(w * PAST); c.height = h;
  try {
    Object.assign(e, bare);
    for (const z of [1 / PAST, 1]) {
      e.view = () => new Float32Array([2 * z / W, 0, 0, 0, -2 * z / H, 0, -z, z, 1]); // the whole width it is painted, then the stage's own
      e.render(); // a WebGL canvas can be read only in the task that drew it
      if (z < 1) g.drawImage(canvas, 0, h * (1 - z) / 2, w, h * z, 0, 0, c.width, h); else g.drawImage(canvas, (c.width - w) / 2, 0);
    }
  } finally { delete e.view; Object.assign(e, was); }
  return c;
}
/* the plain court (high contrast, or a stage not drawn yet), at rest and with nobody on it. Both pictures scale by their height round
   their middle, so one wide enough for both boxes serves the whole way */
function paint(canvas, W, H) {
  const dpr = Math.min(3, devicePixelRatio || 1), g = canvas.getContext("2d"), tones = courtTones(), at = (X, Z) => P3(W, H, X, 0, Z);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = tones.ground; g.fillRect(0, 0, W, H);
  g.fillStyle = tones.court; g.beginPath();
  [at(-FLOOR.X, FLOOR.Z), at(FLOOR.X, FLOOR.Z), at(FLOOR.X, FLOOR.NEAR), at(-FLOOR.X, FLOOR.NEAR)].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath(); g.fill();
  g.fillStyle = tones.line;
  courtMarks(g, at, document.documentElement.dataset.contrast === "more");
}
// the stage as it is this moment, its weather and whoever stands on it; null where nothing has been drawn yet
function still(stage) {
  const e = stage?.__gl;
  if (!e?.sceneRT || e.gl.isContextLost()) return null;
  e.render(); // a WebGL canvas can be read only in the task that drew it
  const c = document.createElement("canvas");
  c.className = "bt-still"; c.width = e.canvas.width; c.height = e.canvas.height;
  c.getContext("2d").drawImage(e.canvas, 0, 0);
  return c;
}
/* the stage takes another place and size on its own screen (the battle's end): it goes there from where it stood, and the stage as it was
   lies under it until the new one has come up over it, so neither its box nor its Pokémon jump */
export function turnStage(stage, change) {
  const a = stage?.getBoundingClientRect(), was = still(stage);
  change();
  if (!stage?.isConnected || !was) return;
  const b = stage.getBoundingClientRect();
  Object.assign(was.style, { left: `${(b.width - a.width) / 2}px`, top: `${(b.height - a.height) / 2}px`, width: `${a.width}px`, height: `${a.height}px` });
  stage.prepend(was); stage.classList.add("bt-carried");
  stage.animate([{ transform: `translate(${a.left - b.left + (a.width - b.width) / 2}px, ${a.top - b.top + (a.height - b.height) / 2}px)` }, { transform: "none" }], { duration: LAND, easing: INOUT });
  stage.querySelector(".bs-gl")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.light, easing: INOUT }).finished.catch(() => {}).then(() => { was.remove(); if (held?.stage !== stage) stage.classList.remove("bt-carried"); });
}
// the picture from where it stands (from) to a box (to): the frame takes the box's shape, and the court inside it keeps its own
function go(c, from, to, duration) {
  const canvas = c.el.firstChild, own = c.shape;
  let W = Math.max(to.width, from.width * to.height / from.height), H = to.height;
  // the stadium's picture keeps its shape: as tall as the box, and taller only where the box is wider than all it shows
  if (own) { W = Math.max(own * H, to.width); H = W / own; }
  Object.assign(c.el.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
  Object.assign(canvas.style, { left: `${(to.width - W) / 2}px`, top: `${(to.height - H) / 2}px`, width: `${W}px`, height: `${H}px` });
  if (!own) paint(canvas, W, H);
  c.at = to;
  if (!duration) return null;
  const frames = [[], []];
  for (let i = 0; i <= STEPS; i++) {
    const k = settle(i / STEPS), sx = mix(from.width, to.width, k) / to.width, sy = mix(from.height, to.height, k) / to.height;
    frames[0].push({ transform: `translate(${mix(from.left, to.left, k) - to.left}px, ${mix(from.top, to.top, k) - to.top}px) scale(${sx}, ${sy})` });
    frames[1].push({ transform: `scaleX(${sy / sx})` });
  }
  return [c.el, canvas].map((x, i) => x.animate(frames[i], { duration }))[0];
}

/* the court on the screen now is held as it leaves. Nothing is held where no court is seen: none on the screen, or a run's break over it */
export function holdCourt() {
  dropCourt(true);
  const stage = document.querySelector("#ypl-main .bs-stage"), r = stage?.getBoundingClientRect();
  if (reduced() || !seen(r) || document.querySelector("#ypl-main .bt-match .streak-break")) return;
  const el = document.createElement("div");
  const view = stadium(stage);
  el.className = "bt-carry"; el.setAttribute("aria-hidden", "true"); el.append(view || document.createElement("canvas"));
  document.querySelector(".ypl").prepend(el);
  // what was on it (its weather, a Pokémon still out) goes out over the empty stadium
  const was = still(stage);
  if (was) { el.append(was); was.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.light, easing: EASE_OUT }).finished.catch(() => {}).then(() => was.remove()); }
  held = { el, stage, shape: view && r.width * PAST / r.height };
  stage.classList.add("bt-carried");
  go(held, r, r, 0);
  held.lost = setTimeout(dropCourt, WAIT + DUR.leave);
}
// the court is on its way: the next stage is built, and its Pokémon come out, once it lies there (as slabOut of towerLand.js)
export const courtOut = () => (held && !held.down ? new Promise(done => { const look = () => (held && !held.down ? requestAnimationFrame(look) : done()); look(); }) : null);
export function dropCourt(now = false) {
  const c = held;
  if (!c) return;
  held = null; clearTimeout(c.lost);
  c.stage?.classList.remove("bt-carried", "bt-unlit");
  if (now === true) { c.el.remove(); return; }
  c.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.leave, easing: EASE_IN, fill: "forwards" }).finished.catch(() => {}).then(() => c.el.remove());
}
/* to the court of the screen that has come, as soon as it stands there; false when none is held. The stage under it stays unseen until
   then and lights over its own picture (light: the battle's opening lights its court itself, and drops the picture once it has) */
export function landCourt(selector, { lights = true } = {}) {
  const c = held;
  if (!c) return false;
  // a screen that lights twice on its way in asks twice: one way there
  if (c.selector) { c.selector = selector; return true; }
  c.selector = selector;
  clearTimeout(c.lost);
  const asked = performance.now();
  let way = null, box = null, drawn = 0;
  const frame = () => {
    if (held !== c) return;
    const stage = document.querySelector(c.selector), r = stage?.getBoundingClientRect(), t = performance.now() - asked;
    if (!seen(r)) { if (t > WAIT) dropCourt(); else requestAnimationFrame(frame); return; }
    if (c.stage !== stage) c.stage?.classList.remove("bt-carried", "bt-unlit");
    if (!c.to || c.stage !== stage) { c.stage = c.to = stage; stage.classList.add("bt-carried", ...(lights ? ["bt-unlit"] : [])); }
    // the page set itself round the court on the way: the rest of the way goes to where it stands now
    if (!box || !same(box, r)) { const from = way && way.playState !== "finished" ? c.el.getBoundingClientRect() : c.at, left = way ? Math.max(DUR.tone, LAND - t) : LAND; box = r; way = go(c, from, r, same(from, r) ? 0 : left); }
    if (stage.querySelector(".bs-gl")) drawn++;
    if (way?.playState === "running" || !lights) { if (lights || t < 8000) requestAnimationFrame(frame); return; }
    c.down = true;
    if (drawn < 3) { if (t > WAIT * 2) dropCourt(); else requestAnimationFrame(frame); return; }
    stage.classList.remove("bt-unlit");
    // the stage's own ground stays off until its court is wholly lit, so the picture under it is never covered by an empty box
    const lit = [...stage.children].filter(x => x.matches(".bs-gl, .bs-world")).map(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.leave, easing: EASE_OUT, fill: "forwards" }));
    Promise.all(lit.map(a => a.finished)).catch(() => {}).then(() => { if (held === c) dropCourt(true); lit.forEach(a => a.cancel()); });
  };
  frame();
  return true;
}
