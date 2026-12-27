/* 배틀 무대의 연출 (DESIGN.md "Battle", The stage). 기술, 피격, 등장, 쓰러짐, 메가진화, 능력 변화, 상태 이상을 GPU 무대(gl.js)에 그린다.
   한 번의 기술은 게임처럼 네 박자다: 모으고(쓴 쪽의 빛), 놓고(카메라가 대상 쪽으로), 날아가고(궤적과 파편), 맞는다(섬광, 충격파,
   타입의 파편, 히트 스톱, 카메라의 반동). 맞은 쪽의 결과 줄은 맞는 순간에 함께 뜬다.
   말(턴, 승자, 특성, 이름)은 무대 밖의 판(.bs-over)이고 보드의 판(battle.css)이다.
   speed: 1 보통, .5 빠르게, 0 건너뛰기(연출 없이 상태만). */
import { DUR, EASE_IN, EASE_OUT, INOUT, reduced } from "../../components/common/motion.js";
import { makeDraw, recipeOf, playScript } from "./moveFx.js";
import { atlasPainted, atlasStep, glOf, rand, lerp, clamp, typeId, colorOf, TYPE_COLOR } from "./gl.js";
import { paintAway, takeAtlas } from "./atlas.js";
import { ballFrames, BALL_PX, FRAMES } from "./balls.js";
import { audio, primeAudio } from "./cries.js";
import { t } from "../../i18n/t.js";
import { setField } from "./arena.js";
import "./arena.js";
import { sfx, setSfxSpeed, setMoveType, warmSound } from "./sfx.js";
import { spriteUrlForSlug } from "../../services/teamBuilderCore.js";

let speed = 1;
export const setSpeed = s => { speed = s; setSfxSpeed(s); };
export const instant = () => speed === 0;
let slowed = 1;
/* a big moment (the opening, a Mega Evolution, the end) is skipped by a tap on the stage, which plays it to its end at once
   (DESIGN.md "Battle", The big moments). While one stands (sceneOn to sceneOff) a tap sets rush: the engine's clock runs RUSH times
   as fast, every wait already counting ends, and new ones take no time; the scene's own last frame is what is left standing. */
const RUSH = 60;
let rush = false, scenes = 0, rushed = null;
const sleepers = new Set();
const sleep = t => new Promise(resolve => { const done = () => { clearTimeout(id); sleepers.delete(done); resolve(); }; const id = setTimeout(done, t); sleepers.add(done); });
const ms = n => Math.max(1, n * (rush ? 0 : speed || 0));
export const wait = n => (instant() || rush ? Promise.resolve() : sleep(ms(n) * slowed));
export const hold = (since, n) => (instant() || rush ? Promise.resolve() : sleep(Math.max(0, ms(n) - (performance.now() - since))));
export const sceneOn = () => { scenes += 1; };
export const sceneOff = () => { if (scenes) scenes -= 1; if (!scenes && rush) { rush = false; E(rushed); rushed = null; } };
export const sceneClear = () => { scenes = 1; sceneOff(); };
export function skip(stage) {
  if (!scenes || rush || instant()) return;
  rush = true; rushed = stage; E(stage);
  for (const done of [...sleepers]) done();
}
// what a scene waits on outside the stage's clock (a cry being heard) is let go by a skip too
export const orSkipped = heard => (rush || !heard ? Promise.resolve() : Promise.race([heard, new Promise(resolve => { sleepers.add(resolve); Promise.resolve(heard).finally(() => sleepers.delete(resolve)); })]));
const OUT = EASE_OUT, IN = EASE_IN;

/* ---------- the engine of a stage, at the playback speed ---------- */
// a recorder asks when a move starts, leaves and lands (docs/move-fx-work/match.mjs sets window.__fxMark in the lab); nothing listens in a battle
const fxMark = name => globalThis.__fxMark?.(name);
const E = stage => { const e = glOf(stage); if (e) e.rate = rush ? RUSH : speed ? 1 / speed : 1; return e; };
// where a sound stands between the ears: ours on the left, theirs on the right (sfx.js)
const panOf = (e, at) => (e?.W && at ? clamp(at[0] / e.W * 2 - 1, -1, 1) * .55 : 0);
export function slowMo(stage, duration = 680) {
  const e = E(stage);
  if (!e || instant() || reduced()) return;
  slowed = 2; e.slow(duration * speed, .45);
  setTimeout(() => { slowed = 1; }, duration * speed);
}
// the stage's DOM changed (a Pokémon came, went or changed form): the engine reads it again
export function sync(stage) { glOf(stage)?.sync(); }
export function field(stage, f) { const e = glOf(stage); if (e) setField(e, f); }

/* ---------- where things stand ---------- */
const actorOf = (stage, key) => glOf(stage)?.actors.get(key);
const slotEl = (stage, key) => stage?.querySelector(`[data-mon="${key}"]`);
const overOf = stage => stage?.querySelector(".bs-over");
// a Pokémon's body (its ink in its picture, as it stands now): lift 0 is its feet, 1 the top of its head
function centre(stage, key, lift = .45) {
  const e = glOf(stage), a = e?.actors.get(key), p = a && e.placed(a);
  if (p) { const [x0, y0, x1, y1] = a.ink || [0, 0, 1, 1]; return [p.x + p.w * (a.flipped ? 1 - (x0 + x1) / 2 : (x0 + x1) / 2), p.y + p.h * lerp(y1, y0, lift)]; }
  const el = slotEl(stage, key), box = stage?.getBoundingClientRect();
  if (!el || !box) return [(stage?.clientWidth || 400) / 2, (stage?.clientHeight || 300) / 2];
  const r = el.getBoundingClientRect();
  return [r.left - box.left + r.width / 2, r.top - box.top + r.height * (1 - lift)];
}
export const spot = centre;
function sizeOf(stage, key) {
  const e = glOf(stage), a = e?.actors.get(key), p = a && e.placed(a);
  if (p) { const [x0, y0, x1, y1] = a.ink || [0, 0, 1, 1]; return Math.max(46, (p.w * (x1 - x0) + p.h * (y1 - y0)) / 2); }
  return slotEl(stage, key)?.getBoundingClientRect().width * .7 || 80;
}
const unitOf = stage => Math.min(1.6, Math.max(.85, (stage?.clientWidth || 430) / 430));
const ownKey = (stage, key) => Boolean(actorOf(stage, key)?.own ?? slotEl(stage, key)?.closest(".bs-side")?.classList.contains("own"));
const times = (n, make) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => make(i));
const around = (n, i, j = .3) => (i / n) * Math.PI * 2 + rand(-j, j);

/* ---------------------------------------------------------------- pieces ---------------------------------------------------------------- */
// a soft light that blooms and goes
function glow(e, at, size, type = "normal", { dur = 360, alpha = .5, ramp = null, delay = 0, layer = 1, s0 = .25 } = {}) {
  e.emit({ at, tex: "glow", ramp: ramp || `${typeId(type)}.h`, size: [size * s0, size], life: dur, alpha, delay, layer, grow: true });
}
// a ring of light opening (flat: lying on the floor)
function ring(e, at, size, type = "normal", { dur = 420, flat = 1, alpha = .7, delay = 0, tex = "ring", ramp = null, layer = 1, s0 = .15 } = {}) {
  e.emit({ at, tex, ramp: ramp || `${typeId(type)}.h`, size: [size * s0 * flat, size * flat], aspect: 1 / flat, life: dur, alpha, delay, layer, grow: true });
}
// the air bends round a point (a hard blow, an explosion)
function shock(e, at, size, { dur = 420, flat = 1, delay = 0, alpha = 1 } = {}) {
  if (reduced()) return;
  e.emit({ at, tex: "wave", ramp: "white", size: [size * .1 * flat, size * flat], aspect: 1 / flat, life: dur, alpha, delay, distort: true, grow: true });
}
// streaks of light thrown out of a point
function sparks(e, at, n, type, { speed = [260, 620], size = 3, len = [6, 12], life = [220, 380], delay = 0, dir = null, arc = null, ramp = null, drag = 3.5, acc = null } = {}) {
  e.emit({ n, at, tex: "streak", ramp: ramp || typeId(type), speed, dir: dir ?? 0, arc: dir == null ? null : arc ?? 1, drag, acc, face: true, size: [size, size * .6], aspect: len, life, delay });
}
// smoke and dust: lit billows, rounded lobes catching the light from the upper left (2026-11-06 remake: the flat puffs read as stains)
function smoke(e, at, size, n = 5, { ramp = null, rise = 40, delay = 0, life = [700, 1100], alpha = .7, spread = .3 } = {}) {
  e.emit({ n, at, r: [size * spread, size * spread * .4], tex: "billow", lit: true, ramp: ramp || (e.light ? "smoke.l" : "smoke"), size: [[size * .22, size * .32], [size * .55, size * .75]], vel: () => [rand(-20, 20), -rand(rise * .5, rise)], life, alpha, occ: .7, emis: 0, erode: .5, rot: "rand", spin: [-.6, .6], delay, grow: true });
}
function dust(e, at, size, n = 6, delay = 0) { smoke(e, at, size, n, { ramp: "dust", rise: 26, delay, spread: .45, alpha: .8 }); }
/* fire as the games draw it: billowing lobes, white-hot where they burst, through yellow and orange to red, eaten away at their edges
   as they cool into brown smoke, embers thrown off them. at: where, s: how big, n: how many, up: how fast they rise */
function fire(e, at, s, n = 10, { r = .3, up = 1, life = [460, 760], delay = 0, over = 0, size = [.22, .5], vel = null, alpha = .95, layer = 1, embers = true } = {}) {
  e.emit({ n, at, r: Array.isArray(r) ? [s * r[0], s * r[1]] : [s * r, s * r * .7], tex: "billow", lit: true, ramp: "fire.s", vel: vel || (() => [rand(-30, 30), -rand(60, 160) * up]), acc: [0, -s * .8 * up], size: [[s * size[0] * .8, s * size[0] * 1.2], [s * size[1] * .8, s * size[1] * 1.2]], life, erode: .42, rot: "rand", spin: [-1.4, 1.4], emis: .6, occ: .75, alpha, delay, over, layer, grow: true });
  if (embers) e.emit({ n: Math.round(n * 1.4), at, r: s * .2, tex: "dot", ramp: "fire.c", speed: [s * 1.4, s * 3.4], drag: 1.6, acc: [0, s * 1.4], size: [[2.5, 4.5], 1], life: [500, 900], delay, over });
}
// a splash of water: glossy drops thrown up and falling, white foam bursting, a ring on the floor
function splash(e, at, s, p = 1, { delay = 0, ring: floorRing = true } = {}) {
  e.emit({ n: 16 * p, at, tex: "drop", lit: true, ramp: "water.l", speed: [s * 1.2, s * 2.8], dir: -Math.PI / 2, arc: 2.6, acc: [0, s * 4.5], face: true, rot: -Math.PI / 2, size: [[s * .07, s * .12], s * .05], aspect: .72, life: [520, 760], emis: .5, occ: .8, delay });
  // (round 3: the foam is a spray of blue water, fewer and smaller; seven white lobes covered the body)
  e.emit({ n: 4 * p, at, r: s * .2, tex: "billow", lit: true, ramp: "water.l", speed: [s * .5, s * 1.3], drag: 3, size: [[s * .12, s * .18], [s * .26, s * .36]], life: [340, 500], erode: .55, rot: "rand", emis: .35, occ: .85, delay, grow: true });
  // (2026-11-07 round 3: no ring on the floor; a flat circle reads as a sign. Spray skims out low along the floor instead)
  if (floorRing) e.emit({ n: 10 * p, at: [at[0], at[1] + s * .38], tex: "drop", lit: true, ramp: "water.l", speed: [s * 1.5, s * 2.6], dir: 0, arc: 7, acc: [0, s * 3], face: true, size: [s * .05, s * .02], aspect: .6, life: [300, 450], emis: .5, occ: .8, delay });
}
// the games' glint: a four-rayed sparkle
function glints(e, at, s, n = 6, ramp = "glint", { r = .5, delay = 0, over = 300, size = .22 } = {}) {
  e.emit({ n, at, r: s * r, tex: "glint", ramp, size: [s * size * .4, s * size], rot: 0, life: [320, 560], delay, over, emis: 1, grow: true });
}
const shakeOf = (e, p) => { e.shake(p); };
// the floor struck hard (a stomp, a landing, a bolt from the sky): it cracks, dust is thrown out low along it, chips jump, the air bends
function stamp(e, at, s, p = 1, type = "ground") {
  e.emit({ at, tex: "crack", ramp: e.light ? "ink" : "dust", size: [s * .5 * .3, s * 1.6 * p * .3], aspect: 1 / .3, rot: rand(0, 6), life: 1100, occ: .9, emis: e.light ? 0 : .3, alpha: .85, layer: 0, grow: true });
  e.emit({ n: Math.round(14 * p), at, r: [s * .2, s * .06], tex: "billow", lit: true, ramp: "dust", vel: () => { const a = rand(0, Math.PI * 2), v = rand(s * 1.6, s * 3) * p; return [Math.cos(a) * v, Math.sin(a) * v * .28 - s * .2]; }, drag: 3.2, size: [[s * .14, s * .22], [s * .36, s * .52]], life: [600, 900], erode: .5, rot: "rand", occ: .7, emis: 0, alpha: .8, grow: true });
  e.emit({ n: Math.round(10 * p), at, tex: "chip", lit: true, ramp: type === "rock" ? "stone" : "earth", speed: [s * 1.4, s * 2.8], dir: -Math.PI / 2, arc: 2.4, acc: [0, s * 7], size: [[s * .04, s * .09], "same"], rot: "rand", spin: [-8, 8], life: [500, 800], occ: 1, emis: .05 });
  shock(e, at, s * 2.6 * p, { flat: .35, dur: 520 });
}

/* ---------- ribbons ---------- */
// a beam: it reaches out from a to b, burns with a scrolling core, breathes in width and goes out thin
function beamStrip(e, a, b, { color = "#FFFFFF", width = 18, dur = 700, grow = .16, mode = 0, delay = 0, tile = .6, taper = .4, wobble = .1 } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  sfx("beam", { dur, at: delay, pan: panOf(e, a) });
  e.strip({ dur, delay, color, mode, emis: 1, uLen: 70, tile, points: (k, age) => {
    const reach = clamp(k / grow), fade = k > .75 ? 1 - (k - .75) / .25 : 1, w = width * (.55 + .45 * clamp(k / grow)) * (1 + wobble * Math.sin(age * .05)) * (.25 + .75 * fade);
    const n = Math.max(6, Math.round(len / 18));
    return times(n + 1, i => { const t = i / n * reach, s = Math.sin(Math.PI * Math.min(1, t * 6)) * .3 + .7; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), w * lerp(1 - taper, 1, Math.min(1, t * 4)) * s, fade]; });
  } });
}
// a bolt: a jagged path struck again with a new shape each flicker, forks off it
function boltStrip(e, a, b, { color = TYPE_COLOR.electric, width = 7, dur = 380, flicker = 7, depth = .13, forks = 2, delay = 0, steps = 12 } = {}) {
  const jag = (p, q, d, n) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; return times(n + 1, i => { const t = i / n, o = i === 0 || i === n ? 0 : (Math.random() * 2 - 1) * d * L; return [p[0] + dx * t + nx * o, p[1] + dy * t + ny * o]; }); };
  const cache = new Map();
  sfx("zap", { dur, at: delay, pan: panOf(e, b), big: width >= 7 && dur >= 360, type: "electric" });
  const shape = f => { if (!cache.has(f)) { const main = jag(a, b, depth, steps), out = [main]; for (let i = 0; i < forks; i++) { const at = main[2 + Math.floor(Math.random() * (steps - 4))], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + rand(-1.1, 1.1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) * rand(.15, .3); out.push(jag(at, [at[0] + Math.cos(ang) * L, at[1] + Math.sin(ang) * L], depth * 1.6, 5)); } cache.set(f, out); } return cache.get(f); };
  for (let fi = 0; fi <= forks; fi++) e.strip({ dur, delay, color, mode: 1, emis: 1, points: (k, age) => {
    const f = Math.floor(age / (dur / flicker)), local = (age / (dur / flicker)) % 1, al = (local < .65 ? 1 : 1 - (local - .65) / .35) * (k > .8 ? (1 - k) / .2 : 1);
    const line = shape(f)[fi];
    return line && line.map(([x, y], i) => [x, y, (fi ? width * .55 : width) * (1 - i / line.length * .3), al]);
  } });
}
// a cut: a curved sweep of light, its head running ahead and its tail chasing it, thick in the middle
function slashStrip(e, at, angle, len, { color = "#FFFFFF", width = 10, dur = 260, curve = .22, delay = 0, mode = 2 } = {}) {
  const [x, y] = at, dx = Math.cos(angle), dy = Math.sin(angle), nx = -dy, ny = dx;
  sfx("slash", { at: delay, pan: panOf(e, at) });
  const pt = t => { const s = (t - .5) * len, bend = (1 - (2 * t - 1) ** 2) * curve * len; return [x + dx * s + nx * bend, y + dy * s + ny * bend]; };
  // (round 4: a blade's body (mode 0) is lit matter of its colour; at full light it summed with its edge into a white cut)
  e.strip({ dur, delay, color, mode, emis: mode === 0 ? .55 : 1, occ: mode === 0 ? .6 : 0, points: k => {
    const head = clamp(k / .5), tail = clamp((k - .2) / .7);
    if (head - tail < .01) return null;
    return times(17, i => { const t = lerp(tail, head, i / 16), [px, py] = pt(t); return [px, py, width * Math.sin(Math.PI * i / 16) * (1.1 - k * .5) + .5, 1]; });
  } });
}
// a ribbon that follows a path over its life (a stream of water, a vine, a whip)
function pathStrip(e, path, { color = "#FFFFFF", width = 10, dur = 500, delay = 0, mode = 3, head = .45, tailLag = .35, n = 24, taper = true, occ = 0, emis = 1 } = {}) {
  sfx("swoosh", { dur, at: delay, pan: panOf(e, path(.5)) });
  e.strip({ dur, delay, color, mode, emis, occ, uLen: 50, tile: .8, points: k => {
    const h = clamp(k / head), t = clamp((k - tailLag) / (1 - tailLag));
    if (h - t < .01) return null;
    return times(n + 1, i => { const u = lerp(t, h, i / n), [x, y] = path(u); return [x, y, width * (taper ? .35 + .65 * Math.sin(Math.PI * Math.min(1, (i / n) * .5 + .5)) : 1) * (k > .85 ? (1 - k) / .15 : 1), 1]; });
  } });
}

/* ---------- what lands: a type's own debris ---------- */
/* 2026-11-06 remake: what each type throws is lit matter (a billow of fire, glossy drops and foam, cut stone and crystal, a leaf with
   its rib), drawn as 포켓몬 챔피언스 draws it, with the games' four-rayed glints for sparkle */
const DEBRIS = {
  fire(e, at, s, p) {
    fire(e, at, s, Math.round(10 * p), { r: [.3, .22], up: .9, size: [.2, .46] });
    smoke(e, [at[0], at[1] - s * .15], s, 3 * p, { delay: 260, rise: 50, alpha: .5 });
  },
  water(e, at, s, p) { splash(e, at, s, p); },
  electric(e, at, s, p) {
    for (let i = 0; i < 4; i++) { const a = around(4, i); boltStrip(e, at, [at[0] + Math.cos(a) * s * .6 * p, at[1] + Math.sin(a) * s * .6 * p], { width: 4, dur: 260, flicker: 4, depth: .25, forks: 0, delay: i * 30, steps: 6 }); }
    sparks(e, at, 16 * p, "electric", { ramp: "electric.h", speed: [s * 2.4, s * 5], len: [5, 10] });
    glints(e, at, s, 6, "electric.h", { r: .55 });
    glow(e, at, s * 1.1, "electric", { dur: 220, ramp: "electric.h", alpha: .25 });
  },
  grass(e, at, s, p) {
    e.emit({ n: 12 * p, at, tex: "leaf", lit: true, ramp: "leaf.c", speed: [s * 1.2, s * 2.4], drag: 2.2, acc: [0, s * .9], size: [[s * .14, s * .2], "same"], aspect: 1.9, rot: "rand", spin: [-9, 9], life: [800, 1200], occ: 1, emis: .15 });
    glints(e, at, s, 5, "grass.h", { r: .45 });
  },
  ice(e, at, s, p) {
    e.emit({ n: 10 * p, at, tex: "crystal", lit: true, ramp: "ice.c", speed: [s * 1.4, s * 3], drag: 2.4, size: [[s * .1, s * .2], s * .06], aspect: .6, rot: "rand", spin: [-6, 6], life: [500, 800], emis: .45, occ: .85 });
    glints(e, at, s, 8, "ice.h", { r: .45, delay: 80 });
    smoke(e, at, s, 3, { ramp: "steam", rise: 18, alpha: .4 });
  },
  rock(e, at, s, p) {
    e.emit({ n: 12 * p, at, tex: "chip", lit: true, ramp: "stone", speed: [s * 1.6, s * 3], dir: -Math.PI / 2, arc: 2.8, acc: [0, s * 6], size: [[s * .07, s * .15], "same"], rot: "rand", spin: [-8, 8], life: [600, 900], occ: 1, emis: .05 });
    dust(e, [at[0], at[1] + s * .2], s, 5 * p);
  },
  ground(e, at, s, p) {
    dust(e, [at[0], at[1] + s * .3], s * 1.3, 7 * p);
    e.emit({ n: 10 * p, at: [at[0], at[1] + s * .3], tex: "chip", lit: true, ramp: "earth", speed: [s * 1.4, s * 2.6], dir: -Math.PI / 2, arc: 2.2, acc: [0, s * 6], size: [[s * .05, s * .1], "same"], rot: "rand", spin: [-8, 8], life: [500, 800], occ: 1, emis: .05 });
  },
  poison(e, at, s, p) {
    e.emit({ n: 12 * p, at, r: s * .3, tex: "bubble", lit: true, ramp: "toxic.c", vel: () => [rand(-30, 30), -rand(40, 110)], size: [[s * .05, s * .12], s * .16], life: [500, 900], emis: .6, occ: .8, grow: true });
    e.emit({ n: 10 * p, at, tex: "drop", lit: true, ramp: "toxic.c", speed: [s * 1.2, s * 2.4], acc: [0, s * 3], face: true, rot: -Math.PI / 2, aspect: .72, size: [[s * .05, s * .09], s * .04], life: [500, 700], occ: 1, emis: .3 });
    smoke(e, at, s, 3, { ramp: "toxic", alpha: .4 });
  },
  psychic(e, at, s, p) {
    e.emit({ n: 12, at, r: s * .3, tex: "streak", ramp: "magenta", speed: [s * 2.5, s * 5], face: true, size: [3, 2], aspect: [10, 18], life: [260, 420] });
    glints(e, at, s, 8, "psychic.h", { r: .5 });
    shock(e, at, s * 1.6, { dur: 520 });
  },
  ghost(e, at, s, p) {
    // the games' ghost blow: a black jagged corona round a violet heart, violet flames licking off it
    e.emit({ at, tex: "splat", ramp: "ink", size: [s * .3, s * 1.1 * p], rot: rand(0, 6), life: 320, occ: .9, emis: 0, alpha: .85, grow: true });
    e.emit({ n: 8 * p, at, r: [s * .3, s * .2], tex: "flame", ramp: "ghost", vel: () => [rand(-30, 30), -rand(60, 130)], size: [[s * .16, s * .26], s * .05], life: [600, 900], erode: .6, emis: .9 });
    glints(e, at, s, 5, "ghost.h", { r: .5 });
  },
  dark(e, at, s, p) {
    e.emit({ at, tex: "splat", ramp: "ink", size: [s * .3, s * 1.15 * p], rot: rand(0, 6), life: 340, occ: .9, emis: 0, alpha: .9, grow: true });
    smoke(e, at, s * 1.1, 5 * p, { ramp: "ink", alpha: .6, rise: 20, spread: .4 });
    sparks(e, at, 10, "dark", { ramp: "recall", len: [6, 12] });
  },
  dragon(e, at, s, p) {
    e.emit({ n: 10 * p, at, tex: "scale", lit: true, ramp: "dragon.m", speed: [s * 1.4, s * 3], drag: 2.5, rot: "rand", spin: [-6, 6], size: [[s * .1, s * .16], s * .04], life: [500, 800], occ: 1, emis: .3 });
    // (2026-11-07 round 3: the wisps are matter of its colour, not light: eight emissive wisps per blow summed to white over a flurry)
    e.emit({ n: Math.round(6 * p), at, r: s * .3, tex: "billow", lit: true, ramp: "dragon.m", vel: () => [rand(-20, 20), -rand(50, 110)], size: [s * .12, s * .3], life: [500, 800], erode: .5, emis: .35, occ: .75, grow: true });
  },
  fairy(e, at, s, p) {
    glints(e, at, s, 12 * p, "fairy.h", { r: .6, size: .3 });
    e.emit({ n: 10 * p, at, tex: "star", lit: true, ramp: "fairy.m", speed: [s * 1, s * 2.4], drag: 2.4, rot: "rand", spin: [-5, 5], size: [[s * .07, s * .12], 0], life: [600, 900], emis: .6, occ: .6 });
  },
  steel(e, at, s, p) {
    sparks(e, at, 22 * p, "steel", { ramp: "gold", speed: [s * 3, s * 7], len: [10, 22], size: 2.4, drag: 2, acc: [0, s * 4], life: [300, 520] });
    // (round 3: gold sparks only; a white star and white glints over the burst's own star read as a white body)
  },
  fighting(e, at, s, p) {
    e.emit({ at, tex: "splat", ramp: "fighting.m", size: [s * .3, s * 1.1 * p], life: 240, rot: rand(0, 6), grow: true, alpha: .35 });
    sparks(e, at, 16, "fighting", { speed: [s * 3, s * 7], len: [14, 26], size: 3.4 });
    dust(e, [at[0], at[1] + s * .35], s, 3);
  },
  flying(e, at, s, p) {
    e.emit({ n: 4 * p, at, tex: "feather", lit: true, ramp: "flying.m", speed: [s * .8, s * 2], drag: 2.6, acc: [0, s * .5], rot: "rand", spin: [-4, 4], size: [[s * .1, s * .15], "same"], aspect: 2.2, life: [800, 1200], occ: 1, emis: .2 });
    for (let i = 0; i < 2; i++) slashStrip(e, at, rand(-.5, .5) + i * Math.PI, s * 1.2, { color: "#8FC2FF", width: 5, dur: 300, curve: .4, delay: i * 50 });
  },
  bug(e, at, s, p) {
    e.emit({ n: 12 * p, at, tex: "chip", lit: true, ramp: "bug.m", speed: [s * 1.4, s * 3], drag: 2.6, rot: "rand", spin: [-8, 8], size: [[s * .04, s * .08], "same"], life: [400, 700], occ: 1, emis: .2 });
    glints(e, at, s, 6, "bug.h", { r: .5 });
  },
  normal(e, at, s, p) {
    // a blow of no type: a star of warm light with streaks thrown out of it, the games' plain hit (a white splat read as a white-out)
    e.emit({ at, tex: "splat", ramp: "gold", size: [s * .3, s * .9 * p], life: 220, rot: rand(0, 6), grow: true, alpha: .4 });
    sparks(e, at, 16, "normal", { ramp: "gold", speed: [s * 3, s * 6.5], len: [12, 24], size: 3.2 });
    glints(e, at, s, 4, "glint", { r: .45 });
  },
};
export const debris = (stage, at, type, size, power = 1) => { const e = E(stage); if (e) (DEBRIS[typeId(type)] || DEBRIS.normal)(e, at, size, power); };

/* ---------- the marks a blow of the body leaves ---------- */
// a blade's two colours, its body and its edge, as Scarlet and Violet paint them (2026-11-07 round 3, from the showcase videos):
// a dragon's sweep is magenta with a blue edge, a fighting chop orange with a yellow edge; the rest their colour with a white edge
// (2026-11-07 round 4: every type has its own edge; a white edge on Flying, Normal, Steel, Water read as a white cut across a white body)
const BLADE = {
  dragon: ["#D83ACB", "#7FA0FF"], fighting: ["#FF7A2A", "#FFD24A"], fire: ["#FF6A1F", "#FFD86A"], ghost: ["#7A4AD8", "#D8B8FF"], dark: ["#4A3A6A", "#C9A8FF"], poison: ["#A64FEA", "#F0C8FF"],
  flying: ["#5E9EF0", "#9CCBFF"], normal: ["#D8A848", "#FFE6A8"], steel: ["#6F9AB8", "#DCEAF4"], water: ["#2F7BE0", "#A8DCFF"], ice: ["#3FB8E0", "#D0F6FF"], bug: ["#8FA820", "#E4F27A"],
  grass: ["#3FAE2A", "#C4F09A"], electric: ["#E8A800", "#FFEC80"], rock: ["#A08A58", "#EADBB0"], ground: ["#B07A3A", "#EECB94"], psychic: ["#E0307A", "#FFB4D8"], fairy: ["#E05AC8", "#FFD2F4"],
};
const bladeOf = t => BLADE[t] || [colorOf(t), "#FFFFFF"];
const MARK = {
  fang(e, at, s, t) {
    // jaws as the games draw them (번개엄니, 깨물어부수기): two big rows of fangs in the type's colour, lit and solid, snapping shut on it
    const ramp = { normal: "white.h", dark: "white.h", electric: "electric.h", ice: "ice.c", fire: "fire.s", psychic: "magenta", poison: "toxic.c", bug: "bug.m" }[t] || "white.h";
    for (const sg of [-1, 1]) e.emit({ at: [at[0], at[1] + sg * s * .42], vel: [0, -sg * s * 2.3], drag: 7, tex: "fang", lit: true, ramp, size: [s * .5, s * .5], aspect: 2.4, rot: sg > 0 ? Math.PI : 0, life: 340, emis: .35, occ: .95, alpha: 1 });
    e.at(130, () => { sparks(e, at, 10, t, { speed: [s * 2, s * 4], len: [5, 10] }); glints(e, at, s, 4, `${t}.h`, { r: .4 }); });
  },
  claw(e, at, s, t) { const [b0, b1] = bladeOf(t); for (let i = -1; i <= 1; i++) { slashStrip(e, [at[0] + i * s * .2, at[1] + i * s * .06], 1.05, s * 1.5, { color: b0, width: 18, dur: 300, curve: .12, delay: (i + 1) * 40, mode: 0 }); slashStrip(e, [at[0] + i * s * .2, at[1] + i * s * .06], 1.05, s * 1.4, { color: b1, width: 5, dur: 280, curve: .12, delay: (i + 1) * 40 }); } },
  slash(e, at, s, t) { const a = rand(.4, .8), [b0, b1] = bladeOf(t); slashStrip(e, at, a, s * 1.8, { color: b0, width: 32, dur: 320, curve: .26, mode: 0 }); slashStrip(e, at, a, s * 1.7, { color: b1, width: 10, dur: 300, curve: .26 }); sparks(e, at, 12, t, { dir: a, arc: .5, speed: [s * 3, s * 6], len: [12, 22] }); },
  cross(e, at, s, t) { const [b0, b1] = bladeOf(t); for (const [a, d] of [[.8, 0], [-.8 + Math.PI, 70]]) { slashStrip(e, at, a, s * 1.7, { color: b0, width: t === "fighting" ? 34 : 24, dur: 300, curve: .1, delay: d, mode: 0 }); slashStrip(e, at, a, s * 1.6, { color: b1, width: 7, dur: 280, curve: .1, delay: d }); } },
};
const markOf = id => (id === "stoneedge" ? null : /(bite|fang|crunch|jaw|chomp)/.test(id) ? "fang" : /cross|xscissor/.test(id) ? "cross" : /(claw|swipe|scratch|fury)/.test(id) ? "claw" : /(slash|cut|blade|sword|leaf|cleave|edge|razor|axe|scissor|aqua cutter)/.test(id) ? "slash" : null);

/* ---------------------------------------------------------------- the stage itself ---------------------------------------------------------------- */
export function shake(stage, power = 1) { const e = E(stage); if (e && !instant()) e.shake(.22 * power); return Promise.resolve(); }
export function flashStage(stage, peak = .35, duration = 360, color = "#FFFFFF") {
  const e = E(stage);
  if (!e || instant() || reduced()) return Promise.resolve();
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
  return e.anim(e.grade, { flashA: [0, peak * (e.light ? .6 : 1), 0], fR: [r, r], fG: [g, g], fB: [b, b] }, { dur: duration, at: [0, .12, 1], ease: "out2" });
}
// the arena's lamps drop a step (a big move, a fall), the ones in the light keep theirs
export function darken(stage, to = .45, dur = 700, holdMs = 0) {
  const e = E(stage);
  if (!e || instant()) return Promise.resolve();
  return e.anim(e.grade, { dim: [1, to, to, 1] }, { dur: dur + holdMs, at: [0, .25, holdMs ? .75 : .5, 1], ease: "inout" });
}
/* a weather arriving: its first gust sweeps the whole stage, in front of everything, while its air comes in behind (arena.js):
   rain darkens the arena and a flash of lightning breaks it, harsh sun bursts gold, sand and snow blow across from the left */
const WEATHER_IN = { raindance: "rain", primordialsea: "rain", sunnyday: "sun", desolateland: "sun", sandstorm: "sand", snowscape: "snow", snow: "snow", hail: "snow" };
export function weatherIn(stage, id) {
  const e = E(stage), kind = WEATHER_IN[id];
  if (!e || !kind || instant() || reduced()) return Promise.resolve();
  const { W, H } = e, U = clamp(W / 800, .55, 1.6);
  sfx(kind);
  if (kind === "rain") {
    darken(stage, .55, 900);
    e.at(320, () => flashStage(stage, .55, 260, "#DCE8FF"));
    e.emit({ n: 160, at: () => [rand(-.05, 1.25) * W, -H * .15], vel: () => [-380, rand(2300, 2600)], tex: "streak", ramp: e.light ? "rain.l" : "rain", size: [2.6 * U, 2.6 * U], aspect: 44, face: true, life: 560, over: 700, alpha: .9 });
  } else if (kind === "sun") {
    flashStage(stage, .6, 760, "#FFE2A0");
    e.emit({ at: [W * .02, -H * .1], tex: "glow", ramp: "sunray", size: [W * .4, W * 2.2], life: 900, alpha: .9 });
  } else {
    const sand = kind === "sand";
    if (!sand) flashStage(stage, .3, 600, "#E8F4FF");
    e.emit({ n: sand ? 140 : 120, at: () => [-W * rand(.05, .5), rand(-.05, 1.05) * H], vel: () => [rand(1500, 2100), rand(-60, sand ? 60 : 160)], tex: sand ? "streak" : "dot", ramp: sand ? "sand" : e.light ? "ice.h" : "snow", size: sand ? [2.6 * U, 2.6 * U] : [[3 * U, 6 * U], "same"], aspect: sand ? [20, 40] : 1, face: sand, life: 900, over: 300, alpha: .9, occ: e.light ? .6 : .2, emis: .6 });
    e.emit({ n: 6, at: () => [-W * rand(.2, .5), rand(.1, .9) * H], vel: () => [rand(1100, 1400), 0], tex: "cloud", ramp: sand ? "dust.c" : "steam", size: [W * .5, W * .5], aspect: 2.2, life: 1100, over: 200, alpha: .55, occ: .6, emis: .1 });
  }
  return e.after(900);
}
/* a turn begins (2026-11-09 second round, the user: every popup over the battle was ugly): nothing stands over the Pokémon. A light
   runs along the message window's top edge from left to right. The turn's number is the head's counter alone: lit for a second in
   the clock's corner it read as a fault, a number that came and went where the clock stands in 도전의 탑 (2026-11-10, the user) */
export function turnMark(stage) {
  const say = stage?.querySelector(".bt-say");
  if (!say || instant()) return Promise.resolve();
  const line = document.createElement("i");
  line.className = "bt-turnline";
  say.append(line);
  const runs = line.animate([{ transform: "scaleX(0)", opacity: 1 }, { transform: "scaleX(1)", opacity: 1, offset: .38 }, { transform: "scaleX(1)", opacity: 1, offset: .8 }, { transform: "scaleX(1)", opacity: 0 }], { duration: ms(1100), easing: OUT, fill: "both" });
  return done(runs).then(() => line.remove());
}
function done(anim) {
  if (!anim?.finished) return Promise.resolve();
  const t = anim.effect?.getComputedTiming?.().endTime || 400;
  let timer;
  return Promise.race([anim.finished, new Promise(r => { timer = setTimeout(r, t + 120); })]).catch(() => {}).finally(() => clearTimeout(timer));
}

/* ---------------------------------------------------------------- a blow ---------------------------------------------------------------- */
// the moment it lands: a white heart, the type's light, streaks out of it, the air bending, the type's debris, the mark (no ring:
// 포켓몬 챔피언스's blows land as a flash and the type's matter, and a lone circle read as a sign, not a blow)
/* the white of a blow, at the point it lands and nowhere else (2026-11-21, measured in 포켓몬 챔피언스 frame by frame: 100 to 200ms,
   about .4 of the target's height squared for a plain blow; docs/move-fx-work/match.tsv). It is light in the air over the point:
   the body's own values are never part of it, so a struck Pokémon does not turn white. k scales it, 0 leaves it out. */
export function impactFlash(stage, at, s, k = 1, life = 170) {
  const e = E(stage);
  if (!e || instant() || !(k > 0)) return;
  const alpha = e.light ? .6 : 1;
  e.emit({ at, tex: "dot", ramp: "white", size: [s * .5 * k, s * .8 * k], life, alpha, emis: 1, grow: true, fixed: true });
  e.emit({ at, tex: "spark", ramp: "white", size: [s * .7 * k, s * 1.9 * k], rot: rand(0, Math.PI), life, alpha: alpha * .9, emis: 1, grow: true, fixed: true });
}
const PALE_LIGHT = { flying: "flying.d", steel: "steel.d", ice: "ice.d", rock: "rock.d" };
export function burst(stage, key, type, power = 1, { shards = true, mark = null, flash = shards ? 1 : 0 } = {}) {
  const e = E(stage);
  if (!e || instant()) return Promise.resolve();
  const at = centre(stage, key), s = sizeOf(stage, key), t = typeId(type), p = clamp(power, .5, 1.8);
  sfx("impact", { type: t, p, pan: panOf(e, at), mark, soft: !shards });
  // (2026-11-07 round 4) a landing on a target struck a moment ago keeps only its streaks, debris and mark: the blow's own marks
  // already lit that point, and a second star, glint, splat and glow over them summed to a white blob
  const now = performance.now(), quiet = (e.burstAt?.get(key) || 0) > now - 420;
  (e.burstAt ||= new Map()).set(key, now);
  if (quiet) {
    sparks(e, at, Math.round(8 * p), t, { speed: [s * 3.5, s * 7], len: [12, 24], size: 3 });
    if (shards) (DEBRIS[t] || DEBRIS.normal)(e, at, s, p * .7);
    if (mark && MARK[mark]) MARK[mark](e, at, s, t);
    e.shake(.12 * p);
    return e.after(200);
  }
  // a sharp star of light at the point of the blow, turned at random, and only a little of the type's light round it
  // 2026-11-07: the star of the blow is in its type's colour with a small white heart (a white star over a white-flashing target read as a
  // white-out), its streaks long and coloured, a corona of the type behind it and the air bending every time
  // (2026-11-07 round 3: the star held in its colour from its first frame, `.m`; the type ramp opens white, and four quick blows
  // stacked four white stars into a white body)
  const lit = PALE_LIGHT[t] || `${t}.m`;
  impactFlash(stage, at, s, flash * p);
  e.emit({ at, tex: "spark", ramp: lit, size: [s * .3 * p, s * 1.3 * p], rot: rand(0, Math.PI), life: 230, alpha: 1, grow: true });
  e.emit({ at, tex: "spark", ramp: "white", size: [s * .08 * p, s * .28 * p], rot: rand(0, Math.PI), life: 120, alpha: .45, grow: true });
  if (!["normal", "flying", "ice", "steel", "rock"].includes(t)) e.emit({ at, tex: "glint", ramp: `${t}.h`, size: [s * .4 * p, s * 1.6 * p], rot: rand(-.3, .3), life: 260, alpha: .3, grow: true });
  // a splat of light only for the deep colours: a pale one (Flying, Ice, Steel, Normal, Fairy) laid a white sheet over the body
  if (!["normal", "flying", "ice", "steel", "fairy", "rock"].includes(t)) e.emit({ at, tex: "splat", ramp: `${t}.m`, size: [s * .3, s * 1.05 * p], rot: rand(0, 6), life: 260, alpha: .32, emis: 1, grow: true });
  glow(e, at, s * .9 * p, t, { dur: 320, ramp: `${t}.h`, alpha: .2 });
  sparks(e, at, Math.round(16 * p), t, { speed: [s * 3.5, s * 7.5], len: [12, 26], size: 3.4, ramp: PALE_LIGHT[t] });
  shock(e, at, s * 2 * p, { dur: 420 });
  if (shards) (DEBRIS[t] || DEBRIS.normal)(e, at, s, p);
  if (mark && MARK[mark]) MARK[mark](e, at, s, t);
  e.kick(.012 * p); e.shake(.16 * p);
  return e.after(240);
}

export function flashMon(stage, key, strength = 1) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return Promise.resolve();
  return e.anim(a, { flash: [0, .75 * strength, 0] }, { dur: 260, at: [0, .25, 1] });
}
/* it is struck: knocked back away from the foe and settling, flashing white, a critical blow sharper; a blow from the field or a
   status only shudders it in place. A substitute takes it as a Pokémon does (포켓몬 champions' footage shows the doll keep its shape) */
export function hit(stage, key, { share = .2, crit = false, strong = false, weak = false, direct = true } = {}) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return Promise.resolve();
  const s = sizeOf(stage, key), p = (.05 + Math.min(1, share) * .14) * s * (crit ? 1.35 : 1) * (strong ? 1.15 : weak ? .7 : 1);
  const sx = a.own ? -1 : 1, sy = a.own ? .3 : -.3;
  const runs = [], pan = panOf(e, centre(stage, key));
  sfx(!direct ? "knock" : crit ? "crit" : strong ? "super" : weak ? "resist" : "damage", { share, pan });
  if (direct && crit && strong) sfx("super", { pan });
  if (direct) {
    runs.push(e.anim(a, { x: [0, sx * p * 1.3, -sx * p * .35, sx * p * .12, 0], y: [0, sy * p, -sy * p * .2, 0, 0], rot: [0, sx * .05, -sx * .02, 0, 0] }, { dur: 460, at: [0, .1, .36, .62, 1], ease: "out2" }));
    // the blink of a blow: two short flashes, never a white-out. Blinks do not stack (2026-11-07: a flurry of hits summed them to .6,
    // a white body for half a second); a blow inside another's blink only shakes it
    const now = performance.now();
    if (!(a.blinkUntil > now)) { a.blinkUntil = now + ms(300); runs.push(e.anim(a, { flash: [0, .26, 0, .14, 0] }, { dur: 300, ease: "linear" })); }
    // a critical blow lights the stage a moment and parts its colours; the picture does not shake (2026-11-18: 포켓몬 챔피언스's
    // footage shows no shake at a blow, critical or super effective; a quake or a landing body still shakes it)
    if (crit) { runs.push(e.anim(e.grade, { ca: [0, .012, 0] }, { dur: 360, at: [0, .15, 1] })); flashStage(stage, .1, 220); }
  } else runs.push(e.anim(a, { x: [0, 2, -2, 1.5, 0], flash: [0, .35, 0] }, { dur: 320, ease: "linear" }));
  return Promise.all(runs);
}

/* a status drawn in its own shapes: a burn's flames lick up it, paralysis crackles over it, poison bubbles out of it, sleep lets out
   Zs, a freeze closes ice round it. n: how much (a residual tick is lighter than the status landing) */
const AILMENT = {
  brn(e, a, s, n, key, stage) {
    const [x, y] = centre(stage, key, .1);
    fire(e, [x, y], s, Math.round(10 * n), { r: [.34, .05], up: .8, size: [.12, .3], over: 500 * n, embers: n > .7 });
    e.anim(a, { tintR: [1, 1], tintG: [.35, .35], tintB: [.2, .2], tintA: [0, .4, 0] }, { dur: 700 });
  },
  par(e, a, s, n, key, stage) {
    const [x, y] = centre(stage, key);
    for (let i = 0; i < 4 * n; i++) { const a0 = around(4, i, .6), a1 = a0 + rand(1.2, 2.2); boltStrip(e, [x + Math.cos(a0) * s * .4, y + Math.sin(a0) * s * .45], [x + Math.cos(a1) * s * .4, y + Math.sin(a1) * s * .45], { width: 3.5, dur: 240, flicker: 3, depth: .3, forks: 0, delay: i * 80, steps: 6 }); }
    sparks(e, [x, y], 10 * n, "electric", { speed: [s, s * 2.5], len: [4, 8] });
    e.anim(a, { tintR: [1, 1], tintG: [.9, .9], tintB: [.2, .2], tintA: [0, .45, 0, .35, 0], x: [0, 2, -2, 2, 0] }, { dur: 520, ease: "linear" });
  },
  psn(e, a, s, n, key, stage) {
    const [x, y] = centre(stage, key, .25);
    e.emit({ n: 14 * n, at: [x, y], r: [s * .3, s * .2], tex: "bubble", lit: true, ramp: "toxic.c", vel: () => [rand(-12, 12), -rand(40, 90)], size: [[s * .05, s * .1], s * .14], life: [600, 950], emis: .6, occ: .8, over: 500 * n, grow: true });
    e.anim(a, { tintR: [.75, .75], tintG: [.3, .3], tintB: [1, 1], tintA: [0, .45, 0] }, { dur: 760 });
  },
  slp(e, a, s, n, key, stage) {
    const [x, y] = centre(stage, key, .85);
    e.emit({ n: 3 * n, at: [x + s * .15, y], each: i => ({ delay: i * 280, size: [s * (.1 + i * .03), s * (.16 + i * .04)] }), tex: "z", ramp: "white.h", vel: [s * .25, -s * .4], life: 1100, emis: .9, occ: .4, rot: -.2 });
  },
  frz(e, a, s, n, key, stage) {
    const [x, y] = centre(stage, key, .4);
    // crystals of ice close round it, clear and cut, glints running over them
    for (let i = 0; i < 12; i++) { const ang = around(12, i, .12); e.emit({ at: [x + Math.cos(ang) * s * .4, y + Math.sin(ang) * s * .46], tex: "crystal", lit: true, ramp: "ice.c", size: [s * .05, s * .26], aspect: .55, rot: ang + Math.PI / 2, life: 900, delay: i * 25, emis: .4, occ: .85, grow: true }); }
    glints(e, [x, y], s, 8, "ice.h", { r: .45, delay: 300 });
    smoke(e, [x, y], s, 4, { ramp: "steam", rise: 12, alpha: .5 });
    e.anim(a, { tintR: [.6, .6], tintG: [.9, .9], tintB: [1, 1], tintA: [0, .6, .6, 0] }, { dur: 1000, at: [0, .2, .8, 1] });
  },
};
AILMENT.tox = AILMENT.psn;
const ailment = (stage, key, id, n = 1) => { const e = E(stage), a = actorOf(stage, key); if (!e || !a || !AILMENT[id]) return Promise.resolve(); sfx(`st_${id === "tox" ? "psn" : id}`, { n, pan: panOf(e, centre(stage, key)) }); AILMENT[id](e, a, sizeOf(stage, key), n, key, stage); return e.after(560); };

const RESIDUAL = { sandstorm: "rock", hail: "ice", spikes: "ground", leechseed: "grass", saltcure: "rock", curse: "ghost", nightmare: "ghost", partiallytrapped: "normal", lifeorb: "psychic", rockyhelmet: "steel", roughskin: "normal", ironbarbs: "steel", blacksludge: "poison", stickybarb: "steel", bind: "normal", firespin: "fire", whirlpool: "water", sandtomb: "ground", infestation: "bug", magmastorm: "fire" };
export function residual(stage, key, from) {
  const e = E(stage);
  if (!e || instant() || !actorOf(stage, key)) return Promise.resolve();
  if (from === "brn" || from === "psn" || from === "tox") return ailment(stage, key, from, .6);
  const at = centre(stage, key), s = sizeOf(stage, key), pan = panOf(e, at);
  if (from === "stealthrock") {
    sfx("rocks", { pan, at: 60 }); sfx("impact", { type: "rock", p: .7, pan, at: 300 });
    // the pointed stones floating round its side fly in at it
    for (let i = 0; i < 7; i++) { const a0 = -Math.PI / 2 + rand(-1.2, 1.2), d = s * 1.2, st = [at[0] + Math.cos(a0) * d, at[1] + Math.sin(a0) * d]; e.emit({ at: st, vel: [(at[0] - st[0]) / .28, (at[1] - st[1]) / .28], tex: "chip", lit: true, ramp: "chip", size: [s * .12, s * .1], rot: "rand", spin: 8, life: 280, delay: i * 60, occ: 1, emis: .05 }); }
    e.at(300, () => { DEBRIS.rock(e, at, s, .7); e.shake(.18); });
    return e.after(420);
  }
  if (from === "sandstorm") { sfx("wind", { pan }); e.emit({ n: 30, at: [at[0] - s, at[1]], r: [s * .2, s * .5], vel: () => [rand(s * 3, s * 4.5), rand(-20, 20)], tex: "streak", ramp: "sand", face: true, size: [2, 2], aspect: [5, 12], life: 500, over: 300, occ: .5, emis: .3 }); return e.after(400); }
  if (from === "hail") { sfx("impact", { type: "ice", p: .5, pan, at: 300 }); e.emit({ n: 8, at: () => [at[0] + rand(-s * .4, s * .4), at[1] - s * 1.4], vel: [0, s * 4.5], tex: "crystal", lit: true, ramp: "ice.c", size: [s * .07, s * .06], aspect: .6, life: 300, over: 260, emis: .4, occ: .85 }); e.at(300, () => DEBRIS.ice(e, at, s, .5)); return e.after(420); }
  if (from === "leechseed") { sfx("squeeze", { pan }); e.emit({ n: 8, at, r: s * .3, tex: "leaf", ramp: "grass.m", vel: () => [rand(-30, 30), rand(-30, 30)], size: [s * .12, s * .06], aspect: 1.8, rot: "rand", spin: 4, life: 600, occ: .8 }); return e.after(300); }
  const type = RESIDUAL[from];
  if (!type) return Promise.resolve();
  sfx("impact", { type, p: .5, pan });
  glints(e, at, s, 4, `${type}.h`, { r: .4 });
  (DEBRIS[type] || DEBRIS.normal)(e, at, s, .5);
  return e.after(380);
}

// HP that flows from one Pokémon to another (a draining move, Leech Seed): green motes stream across, arriving as the bar fills
export function flow(stage, from, to) {
  const e = E(stage);
  if (!e || instant() || reduced() || from === to || !actorOf(stage, from) || !actorOf(stage, to)) return Promise.resolve();
  const a = centre(stage, from), b = centre(stage, to), s = sizeOf(stage, to);
  orbs(e, a, b, "grass", { n: 22, dur: 560, over: 380, wave: .14, size: 7 });
  e.at(560, () => { glow(e, b, s * 1.2, "grass", { dur: 400, alpha: .7 }); e.emit({ n: 10, at: b, r: s * .4, tex: "plus", ramp: "grass.h", vel: [0, -50], size: [s * .08, s * .04], life: 700, emis: .9 }); });
  return e.after(620);
}
// motes carried along a weave from a to b, each arriving in turn
function orbs(e, a, b, type, { n = 16, dur = 520, over = 300, wave = .1, size = 6, ramp = null, tex = "glow", trail = true } = {}) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
  sfx("motes", { type: typeId(type), dur: dur + over, pan: panOf(e, b) });
  for (let i = 0; i < n; i++) {
    const t0 = over * i / Math.max(1, n - 1), ph = rand(0, Math.PI * 2), amp = wave * d * rand(.5, 1);
    // a weave is a line plus a sideways swing, written as steps of a few short flights
    const steps = 6;
    for (let j = 0; j < steps; j++) {
      const p0 = j / steps, p1 = (j + 1) / steps, off = p => Math.sin(p * Math.PI * 2 + ph) * amp * Math.sin(Math.PI * p);
      const x0 = lerp(a[0], b[0], p0) + nx * off(p0), y0 = lerp(a[1], b[1], p0) + ny * off(p0), x1 = lerp(a[0], b[0], p1) + nx * off(p1), y1 = lerp(a[1], b[1], p1) + ny * off(p1);
      const seg = dur / steps;
      e.emit({ at: [x0, y0], vel: [(x1 - x0) / seg * 1000, (y1 - y0) / seg * 1000], tex, ramp: ramp || `${typeId(type)}.h`, size: [size, size], life: seg + 8, delay: t0 + j * seg, emis: 1 });
      if (trail) e.emit({ at: [x0, y0], tex: "glow", ramp: typeId(type), size: [size * 1.4, 0], life: 260, delay: t0 + j * seg, alpha: .6 });
    }
  }
}

export function cant(stage, key, why) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return Promise.resolve();
  if (why === "par") return Promise.all([ailment(stage, key, "par"), flashMon(stage, key, .4)]);
  if (why === "slp") return ailment(stage, key, "slp").then(() => e.after(500));
  if (why === "frz") return Promise.all([ailment(stage, key, "frz"), flashMon(stage, key, .6)]);
  if (why === "flinch") { sfx("flinch", { pan: panOf(e, centre(stage, key)) }); sparks(e, centre(stage, key, .75), 6, "normal", { len: [8, 14] }); return hit(stage, key, { share: 0, weak: true }); }
  return flashMon(stage, key, .4);
}
// confused: it sways, stars circling over its head
export function sway(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return Promise.resolve();
  const [x, y] = centre(stage, key, .95), s = sizeOf(stage, key);
  sfx("confused", { pan: panOf(e, [x, y]) });
  // a circle seen from the side: three stars, each a run of short flights round it
  for (let i = 0; i < 3; i++) for (let j = 0; j < 16; j++) {
    const a0 = i / 3 * Math.PI * 2 + j / 16 * Math.PI * 3, a1 = a0 + Math.PI * 3 / 16, seg = 900 / 16, p0 = [x + Math.cos(a0) * s * .3, y + Math.sin(a0) * s * .08], p1 = [x + Math.cos(a1) * s * .3, y + Math.sin(a1) * s * .08];
    e.emit({ at: p0, vel: [(p1[0] - p0[0]) / seg * 1000, (p1[1] - p0[1]) / seg * 1000], tex: "star", ramp: "electric.h", size: [s * (Math.sin(a0) > 0 ? .1 : .07), s * (Math.sin(a1) > 0 ? .1 : .07)], life: seg + 6, delay: j * seg, emis: 1 });
  }
  return e.anim(a, { rot: [0, -.1, .1, -.07, 0] }, { dur: 900, ease: "sine" });
}

/* ---------- the substitute ----------
   the games' own doll (Pokémon Legends: Z-A's model, which 포켓몬 champions uses) rendered as the HOME pictures are, in
   public/sprites/pokemon/substitute.webp. Every change between the doll and the Pokémon is the same two steps in 포켓몬 champions'
   footage (2026-11-23, 30 fps; the doll put up, the Pokémon coming out to use a move and going back, the doll fading): the one going
   turns white in 3 or 4 frames and falls flat into the floor in 2 (sink), then a ring opens on the floor, a cloud bursts out of it with
   white streaks thrown up, and the one coming rises out of it pale and takes its colour in 5 frames; the cloud spreads sideways and is
   gone some 12 frames later (rise). Nothing shatters: a broken doll sinks as it does when the Pokémon comes out to move */
export const SUBSTITUTE = spriteUrlForSlug("substitute");
export function sink(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return Promise.resolve();
  sfx("puff", { at: 130, pan: panOf(e, centre(stage, key)) });
  return e.anim(a, { flash: [0, 1, 1], sx: [1, 1, 1.35], sy: [1, 1, .2], alpha: [1, 1, 0] }, { dur: 200, at: [0, .65, 1], eases: ["linear", "in2"], fill: true });
}
export async function rise(stage, key) {
  const e = E(stage);
  if (!e || instant()) return;
  e.sync();
  const a = actorOf(stage, key);
  if (!a) return;
  // the held tween that hid the one going stays until the new picture is on the GPU, or the old one shows a frame between
  await a.ready;
  e.cancel(a);
  const s = sizeOf(stage, key), [x, y] = centre(stage, key, 0);
  ring(e, [x, y], s * 1.5, "normal", { dur: 300, flat: .3, ramp: "white", alpha: .4 });
  e.emit({ n: 18, at: [x, y - s * .05], r: [s * .45, s * .08], tex: "billow", lit: true, ramp: "steam", size: [[s * .3, s * .45], [s * .7, s * .95]], vel: () => [rand(-s * 1.1, s * 1.1), -rand(6, 24)], drag: 2.5, life: [480, 640], alpha: .95, occ: .7, emis: .15, erode: .5, rot: "rand", spin: [-.5, .5], grow: true });
  sparks(e, [x, y - s * .1], 10, "normal", { ramp: "white", dir: -Math.PI / 2, arc: 1.4, speed: [s * 2.5, s * 4.5], len: [8, 16], life: [160, 260], delay: 30 });
  await e.anim(a, { y: [s * .25, s * .25, 0], sy: [.55, .55, 1], alpha: [0, 0, 1], flash: [1, 1, 0] }, { dur: 230, at: [0, .25, 1], eases: ["linear", "out"] });
  await e.after(330);
}
export function morph(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return Promise.resolve();
  const at = centre(stage, key), s = sizeOf(stage, key);
  sfx("morph", { pan: panOf(e, at) });
  e.at(300, () => { sparks(e, at, 14, "normal", { ramp: "psy.wave", len: [6, 12] }); glow(e, at, s * 1.4, "normal", { dur: 400, ramp: "psychic.h", alpha: .25 }); });
  // (round 3: a pale violet-white sheen, not a white cut-out, as it folds to a line and opens as the other)
  return e.anim(a, { sx: [1, .06, .06, 1], flash: [0, .45, .45, 0], rimR: [.8, .8], rimG: [.6, .6], rimB: [1, 1], rimA: [0, 1, 1, 0] }, { dur: 640, at: [0, .45, .55, 1], eases: ["in", "linear", "out"] });
}
// a move that takes a turn to charge: the light gathers twice and stays gathered a beat
export async function gather(stage, key, type) {
  const e = E(stage);
  if (!e || instant() || !actorOf(stage, key)) return;
  await charge(stage, key, type, 520);
  await Promise.all([charge(stage, key, type, 360), flashMon(stage, key, .6)]);
}
// Trick Room: the space turns a little and comes back as the room goes up round the court
export function twist(stage) {
  const e = E(stage);
  if (!e || instant()) return Promise.resolve();
  sfx("room");
  if (reduced()) return Promise.resolve();
  // the roll is the camera's own target, eased by its spring: there and back without a cut
  e.cam.smooth = .18; e.cam.tr = -.05; e.at(300, () => { e.cam.tr = .025; }); e.at(560, () => { e.cam.tr = 0; e.cam.smooth = .35; });
  return Promise.all([e.after(820), e.anim(e.grade, { ca: [0, .01, 0] }, { dur: 820 }), flashStage(stage, .12, 500, "#FF8AC0")]);
}
// a screen broken by a blow: it falls apart in shards of its colour
const SCREEN_TYPE = { reflect: "bar.gold", lightscreen: "bar.pink", auroraveil: "aurora.v" };
export function shatter(stage, own, id) {
  const e = E(stage);
  if (!e || instant() || !SCREEN_TYPE[id]) return Promise.resolve();
  const sideEl = [...stage.querySelectorAll(`.bs-side.${own ? "own" : "foe"} .bs-slot`)].map(s => s.getBoundingClientRect()), box = stage.getBoundingClientRect();
  const l = Math.min(...sideEl.map(r => r.left)) - box.left, r = Math.max(...sideEl.map(r2 => r2.right)) - box.left, top = Math.min(...sideEl.map(r2 => r2.top)) - box.top, bot = Math.max(...sideEl.map(r2 => r2.bottom)) - box.top;
  if (!isFinite(l)) return Promise.resolve();
  sfx("glass", { pan: own ? -.4 : .4 });
  e.emit({ n: 40, at: () => [rand(l, r), rand(top, bot)], tex: "shard", lit: true, ramp: SCREEN_TYPE[id], vel: () => [rand(-120, 120), rand(-160, 0)], acc: [0, 900], rot: "rand", spin: [-10, 10], size: [[6, 12], "same"], aspect: .5, life: [600, 900], emis: .6, occ: .7 });
  flashStage(stage, .12, 260);
  e.shake(.2);
  return e.after(200);
}

/* ---------- HP: the bar is a page element (battle.css), slid by Web Animations ---------- */
const toneAt = share => (share <= .2 ? "type-fire" : share <= .5 ? "type-electric" : "type-grass");
export function drain(stage, key, from, to, { quick = false } = {}) {
  const bar = stage?.closest(".bt-arena")?.querySelector(`[data-bar="${key}"] .bt-hp`);
  const a = clamp(from), b = clamp(to), span = Math.abs(a - b);
  const fill = bar?.querySelector("b");
  if (!fill || instant() || span < .001) return Promise.resolve();
  const total = quick ? Math.min(520, Math.max(300, span * 900)) : Math.min(1100, Math.max(420, span * 1200));
  const when = x => (1 - Math.sqrt(Math.max(0, 1 - Math.abs(x - a) / span))) * total;
  // the bar goes down as itself, with no pale lost part behind it (2026-11-18, as 포켓몬 챔피언스's plate does)
  const run = done(fill.animate([{ transform: `scaleX(${a})` }, { transform: `scaleX(${b})` }], { duration: ms(total) * slowed, easing: OUT, fill: "backwards" }));
  const base = bar.className.replace(/\btype-[a-z]+/g, "").trim();
  if (toneAt(from) !== toneAt(to)) {
    bar.className = `${base} ${toneAt(from)}`;
    for (const edge of [.2, .5]) if ((a - edge) * (b - edge) < 0) setTimeout(() => { bar.className = `${base} ${toneAt(edge + (b > a ? .001 : -.001))}`; }, ms(when(edge)));
    setTimeout(() => { bar.className = `${base} ${toneAt(to)}`; }, ms(total));
  }
  return run;
}
// healing: green light washes up it from its feet, crosses and glints rising, its outline lit
export function heal(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return Promise.resolve();
  const s = sizeOf(stage, key), [x, y] = centre(stage, key, .02);
  sfx("heal", { pan: panOf(e, [x, y]) });
  e.emit({ at: [x, y - s * .45], tex: "glow", ramp: "grass.h", size: [s * .3, s * 1.5], aspect: .8, life: 900, alpha: .12, layer: 0, grow: true });
  // (2026-11-07 round 5, Scarlet and Violet: the healing light winds up round the body; motes only rising read as a plain fizz)
  for (const k of [0, Math.PI]) for (let i = 0; i < 18; i++) { const u = i / 18, ang = u * Math.PI * 3 + k, front = Math.sin(ang) > 0; e.emit({ at: [x + Math.cos(ang) * s * .44, y - u * s * 1.15], tex: "glint", ramp: "grass.h", vel: [0, -s * .25], size: [s * .06, s * .16], life: 600, delay: i * 26, alpha: front ? 1 : .4, layer: front ? 1 : 0, emis: 1, grow: true }); }
  e.emit({ n: 26, at: [x, y], r: [s * .45, s * .06], tex: "glow", ramp: "grass.h", vel: () => [rand(-8, 8), -rand(s * .9, s * 1.7)], size: [s * .07, s * .02], life: [700, 1100], over: 500, emis: 1 });
  e.emit({ n: 14, at: [x, y], r: [s * .45, s * .06], tex: "streak", ramp: "grass", vel: () => [rand(-4, 4), -rand(s * .9, s * 1.5)], face: true, size: [3, 2], aspect: [8, 14], life: [500, 800], over: 500 });
  e.emit({ n: 8, at: [x, y - s * .3], r: [s * .4, s * .3], tex: "plus", ramp: "grass.h", vel: () => [0, -rand(30, 60)], size: [s * .06, s * .1], life: [700, 900], over: 400, emis: .9 });
  return e.anim(a, { rimR: [.4, .4], rimG: [1, 1], rimB: [.45, .45], rimA: [0, .7, 0] }, { dur: 900 });
}
// fainting: it greys, holds a beat, sinks through the floor and goes out in a little dust; the lamps dim a step
export function faint(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return Promise.resolve();
  e.cancel(a);
  const s = sizeOf(stage, key), p = e.placed(a), [x] = centre(stage, key);
  sfx("faint", { pan: panOf(e, [x, 0]) });
  e.at(380, () => { ring(e, [x, p?.fy || 0], s * 1.4, "normal", { flat: .26, dur: 640, alpha: .6, layer: 0 }); dust(e, [x, p?.fy || 0], s, 6); });
  return e.anim(a, { gray: [0, 1, 1, 1], bright: [1, .75, .75, .55], y: [0, s * .02, s * .02, (p?.h || s) * 1.02], clip: [1, 1, 1, 1], alpha: [1, 1, 1, .9] }, { dur: 900, at: [0, .22, .36, 1], eases: ["out", "linear", "in2"], fill: true });
}

/* ---------------------------------------------------------------- the big moments ---------------------------------------------------------------- */
/* a Poké Ball, lit as the Pokémon's own renders are (2026-11-06: the flat disc with a gloss spot sat on the stage like a sticker).
   Each frame is a sphere shaded pixel by pixel: the light from the upper left in front, a soft fall-off to its edge, a highlight,
   a faint cool rim the stadium throws back, and the red, the white, the band and the button turned with the ball, so it tumbles as
   it flies instead of spinning flat. FRAMES frames make one turn; they are painted once and kept for every stage. */
// painted by the worker as the page opens (prewarm), or a few rows a step here: ahead of time in idle moments, or all at once by the first throw
let ballCanvases = null, ballJob = null, ballPixels = null;
const ballSteps = () => (ballJob ||= paintBalls());
function* paintBalls() {
  const frames = ballPixels || (yield* ballFrames()), out = [];
  for (const px of frames) {
    const c = Object.assign(document.createElement("canvas"), { width: BALL_PX, height: BALL_PX });
    c.getContext("2d").putImageData(new ImageData(px, BALL_PX, BALL_PX), 0, 0);
    out.push(c);
    yield;
  }
  ballCanvases = out;
}
const upload = (gl, canvas) => {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
};
const ballTex = e => {
  if (!e.ballTex) { if (!ballCanvases) for (const _ of ballSteps()) { /* each step a frame */ } e.ballTex = ballCanvases.map(c => upload(e.gl, c)); }
  return e.ballTex;
};
// the ball's shadow on the floor: a soft dark oval, painted once
let shadowCanvas = null;
const shadowTex = e => {
  if (!e.shadowTex) {
    if (!shadowCanvas) {
      shadowCanvas = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
      const g = shadowCanvas.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 62);
      gr.addColorStop(0, "rgba(2,6,16,.75)"); gr.addColorStop(.55, "rgba(2,6,16,.35)"); gr.addColorStop(1, "rgba(2,6,16,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }
    e.shadowTex = upload(e.gl, shadowCanvas);
  }
  return e.shadowTex;
};
// thrown in from its trainer's corner over an arc, tumbling as it goes, its shadow crossing the floor under it, opening at the top
// of its fall where the Pokémon will stand
export function throwBall(stage, key) {
  const e = E(stage);
  if (!e || instant() || reduced()) return Promise.resolve();
  /* the camera stays wide (gl.js CAMERA_MOVES), so the ball is sized by the Pokémon it carries, not the stage (it was 40 at most,
     16 to 20 on a phone), and its arc stays inside the stage (the foe's peaked above the top edge) */
  const own = ownKey(stage, key), { W, H } = e, [tx, ty] = centre(stage, key, .5), [, fy] = centre(stage, key, 0), dur = 720;
  const size = clamp(sizeOf(stage, key) * .28, 26, 64);
  const from = own ? [-size * 2, H * .92] : [W + size * 2, H * .34];
  const peak = Math.max(size, Math.min(from[1], ty) - H * (own ? .34 : .2)), t0 = e.T;
  const frames = ballTex(e), turns = own ? 2.2 : 1.6;
  sfx("throw", { dur, pan: own ? -.5 : .5 });
  const pathAt = t => [lerp(from[0], tx, t), (1 - t) * (1 - t) * from[1] + 2 * (1 - t) * t * peak + t * t * ty];
  // the floor under it runs from the near edge (or the far side's floor) to the feet of the place it lands on
  const floorFrom = own ? H * 1.02 : Math.max(fy - H * .08, H * .3);
  e.sprites.push({ tex: shadowTex(e), at: T => {
    const t = (T - t0) / dur;
    if (t > 1) return null;
    const [x, y] = pathAt(t), gy = lerp(floorFrom, fy, t), lift = Math.max(0, gy - y) / H, k = Math.max(.25, 1 - lift * 2.2);
    return { x, y: gy, w: size * 1.6 * (own ? lerp(1.3, 1, t) : 1), h: size * .5, alpha: .55 * k * Math.min(1, t * 4) };
  } });
  e.sprites.push({ tex: frames[0], at: T => {
    const t = (T - t0) / dur;
    if (t > 1) return null;
    const [x, y] = pathAt(t), z = own ? lerp(1.3, 1, t) : lerp(.8, 1, t);
    return { x, y, w: size * z, h: size * z, tex: frames[Math.floor(t * turns * FRAMES) % FRAMES] };
  } });
  // its light trails it
  for (let i = 0; i < 14; i++) { const t = i / 14, [x, y] = pathAt(t); e.emit({ at: [x, y], tex: "glow", ramp: "white", size: [size * .8, 0], life: 240, delay: t * dur, alpha: .3 }); }
  return e.after(dur);
}
// the Pokémon standing on the canvas go out at once (before the opening's throws, so no lead stands before its ball comes)
// dark: the lamps stay off until the opening switches them on (the gate lifts onto a dark stage)
export const settle = stage => { const e = glOf(stage); if (!e) return; e.settle(); lampsOn(e); };
/* the stadium's lamps are the court's light over the page's own ground (2026-11-24, the almanac: a stage with its lamps down stood as a
   black slab on the navy page and a navy slab on the white one): the stage's box is the ground, and the lamps going down fade the
   canvas toward it, so a dark court is the page itself and never a slab of another tone */
const lampsOn = e => { e.canvas.getAnimations().forEach(a => a.cancel()); e.canvas.style.removeProperty("opacity"); };
const lampsDown = e => e.canvas.style.opacity === "0";
/* what a stage paints the first time it is needed, painted ahead in the browser's idle time (the battle page calls it as it opens):
   the atlas, the Poké Ball's frames and the sound's context. Each was a stop of its own as a replay opened (2026-11-07, measured:
   0.73 s, 0.15 s and 0.09 s on a desktop) */
// a moment to work in: an idle one while nothing waits (as many steps as it holds), a frame's 8 ms once a replay waits on it (urgent)
const idleMoment = () => new Promise(resolve => (typeof requestIdleCallback === "function"
  ? requestIdleCallback(d => resolve(() => d.timeRemaining() > 3), { timeout: 200 })
  : setTimeout(() => { const t = performance.now(); resolve(() => performance.now() - t < 8); }, 16)));
const frameMoment = () => new Promise(resolve => requestAnimationFrame(() => { const t = performance.now(); resolve(() => performance.now() - t < 8); }));
let prewarming = null, atlasReady = null, urgent = false;
const ballStep = () => !ballCanvases && !ballSteps().next().done;
const paintedBy = async step => { for (let more = true; more;) { const room = await (urgent ? frameMoment() : idleMoment()); do more = step(); while (more && room()); } };
/* the atlas and the ball's frames are painted by a worker (paint.worker.js): painted here, even a few rows a step, they were the long
   frames of a stage coming up while things moved (2026-11-18: paintAtlas, surfaceSteps and the noise 50 to 150 ms of a frame at a
   phone's speed, the ball's rows 33 to 60). Resolves whether the worker brought them; without one the page paints them in steps */
function paintOff() {
  return new Promise(resolve => {
    let w = null;
    try { w = new Worker(new URL("./paint.worker.js", import.meta.url), { type: "module" }); } catch { resolve(false); return; }
    paintAway(true);
    const done = data => { w.terminate(); paintAway(false); if (data) { takeAtlas(data.atlas); ballPixels = data.balls; } resolve(Boolean(data)); };
    w.onmessage = e => done(e.data);
    w.onerror = () => done(null);
  });
}
export function prewarm() {
  if (!prewarming) {
    /* the sound's context is made off the page's first task, after the audio service has been woken without holding the page
       (cries.js primeAudio; 2026-11-10, measured: made here at once it held the first visit to the battle page frozen 640 of its 650) */
    primeAudio(idleMoment);
    atlasReady = paintOff().then(off => off || paintedBy(atlasStep));
    prewarming = atlasReady.then(() => paintedBy(ballStep));
  }
  return prewarming;
}
/* the first stage of a visit (the lobby's court) waits for the atlas, painted a frame's 8 ms at a time, and comes when it is there:
   mounted before it, the stage painted the whole atlas at once inside the page's first draw (2026-11-10, measured: 120 of a 270 stop
   on a desktop, four times that at a phone's speed) */
export const painted = atlasPainted;
export function whenPainted() { urgent = true; prewarm(); return atlasReady; }
/* a replay standing at its start readies the rest before its opening (Stage.jsx): its teams' pictures on the GPU (gl.js warm), the
   Poké Ball's frames on the GPU and the sound's graph; resolves when all are there or after a moment */
export async function warm(stage, srcs) {
  const e = glOf(stage);
  if (!e) return;
  urgent = true;
  const pictures = e.warm(srcs);
  await prewarm();
  ballTex(e);
  warmSound();
  await pictures;
}
export function hideAll(stage, { dark = false } = {}) {
  const e = glOf(stage);
  if (!e) return;
  e.sync();
  for (const a of e.actors.values()) { e.cancel(a); a.base.alpha = 0; }
  if (dark && !instant()) { e.canvas.getAnimations().forEach(a => a.cancel()); e.canvas.style.opacity = "0"; }
}
/* going in from the lobby (DESIGN.md "Battle", Going in): the court's Pokémon are called back and the stadium's lamps go down as they go,
   the mirror of the opening (2026-11-07, the user: 배틀 시작 on the lobby wants an entrance). The court dims toward the page's own ground,
   never to black or to a navy slab (2026-11-24, the almanac) */
let calledBack = null;
export async function goIn(stage) {
  const e = E(stage);
  if (!e || instant()) return;
  e.sync();
  calledBack = { stage, keys: [...e.actors].filter(([, a]) => a.base.alpha > 0).map(([key]) => key) };
  const lamps = done(e.canvas.animate([{ opacity: 1 }, { opacity: 1, offset: .4 }, { opacity: .18 }], { duration: reduced() ? DUR.leave : 1100, easing: INOUT, fill: "forwards" }));
  await Promise.all([lamps, ...[...e.actors.keys()].map(key => leave(stage, key))]);
}
/* the going in refused: those it called back come out of the light again, as they do when the lobby's court first stands */
export function standBack(stage) {
  if (stage && calledBack?.stage === stage) calledBack.keys.forEach(key => enter(stage, key, { ball: false }));
  calledBack = null;
}
/* the opening: the court tones in out of the page's ground hideAll left it at, in one 420 (2026-11-24, the almanac: three banks of
   lamps from a black slab read as the scoreboard switching on), and the throws come on its rise. No board or veil stands over it
   (2026-11-07, the user: the 배틀 시작 popup made the start stutter; the strips and the team preview have said who plays) */
export async function opening(stage) {
  const e = E(stage);
  if (!e) return;
  const darkened = lampsDown(e);
  if (instant()) { lampsOn(e); return; }
  // two frames first: the lead the stage has just mounted (a render and a layout read) lands before the light starts, not in its
  // first frames (2026-11-07, measured: one stop as a replay opened)
  for (let i = 0; i < 2; i++) await new Promise(resolve => requestAnimationFrame(resolve));
  sfx("lamps");
  /* the court comes up from the ground in the same turn as its hold on the ground is let go, so no frame draws it lit in between
     (2026-11-07, the user: the arena flashed as a battle started) */
  if (darkened) {
    e.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced() ? DUR.tone : DUR.light, easing: OUT });
    e.canvas.style.removeProperty("opacity");
  }
  await wait(reduced() ? DUR.tone : DUR.light);
}
/* the end (2026-11-09 second round, the user: the match board over the arena was ugly): no board stands over the stage; the arena's
   own frame says it, in one beat (2026-11-24, the almanac: the winner's rule and the result band came about 1.1 s apart): the loser's
   strip mutes by tone with 패배 by its name, the winner's 2px lit rule draws in under its strip from the start edge (420, battle.css
   [data-won]) while its words rise 12 with 승리, and the stage lets the tape end at once, so the message window turns to the result
   band (Say, rising 12) in the same beat; a tie mutes both under 무승부. The strips keep it while the end is looked at; a jump of the
   replay takes it back (clearFinal) */
export async function final(stage, { winner, perspective }) {
  const arena = stage?.closest(".bt-arena");
  if (!arena || instant()) return;
  const them = perspective === "p1" ? "p2" : "p1";
  const strip = side => arena.querySelector(side === perspective ? ".bt-band.own" : ".bt-band.foe");
  const tie = winner === "tie" || !winner;
  sfx(tie ? "draw" : winner === perspective ? "win" : "lose", { at: 580 });
  const losers = tie ? [them, perspective] : [winner === perspective ? them : perspective];
  for (const side of losers) {
    const el = strip(side);
    if (!el) continue;
    el.dataset.result = "";
    el.style.setProperty("--result", `"${tie ? t("무승부") : t("패배")}"`);
    el.dataset.lost = "";
    [...el.children].forEach(c => c.animate([{ opacity: 1 }, { opacity: .382 }], { duration: DUR.tone, easing: OUT, fill: "backwards" }));
  }
  if (tie) return;
  /* the winner's strip lights in the same frame the loser's mutes and the message and the deck turn to the result: lit 420 after
     them, it came late, after everything else had changed (2026-11-10, the user: "다른 것 다 전환되고 뒤늦게 따라오는 느낌") */
  const won = strip(winner);
  if (!won) return;
  won.dataset.result = "";
  won.style.setProperty("--result", `"${t("승리")}"`);
  won.dataset.won = "";
  [...won.children].forEach(c => c.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: DUR.light, easing: OUT, fill: "backwards" }));
}
// a jump of the replay away from the end takes the strips' result back
export function clearFinal(stage) {
  stage?.closest(".bt-arena")?.querySelectorAll(".bt-band[data-result]").forEach(el => { delete el.dataset.result; delete el.dataset.won; delete el.dataset.lost; el.style.removeProperty("--result"); });
}
/* sent in: the ball opens in a burst of light, a column of it rises, the Pokémon grows out of it white and settles into its colours */
// cry: called as it appears; the entrance lasts until the cry has been heard
// out: called as it comes out of its ball (the stage lights its plate then)
export async function enter(stage, key, { ball = true, cry = null, out = null } = {}) {
  const e = E(stage);
  if (!e || instant()) return;
  e.sync();
  const a = actorOf(stage, key);
  if (!a) return;
  e.cancel(a);
  a.base.alpha = 0;
  await Promise.all([a.ready, ball && !reduced() ? throwBall(stage, key) : null]);
  a.base.alpha = 1;
  out?.();
  if (ball) sfx("ballOpen", { pan: panOf(e, centre(stage, key)) });
  const heard = cry?.();
  if (reduced()) { await Promise.all([e.anim(a, { alpha: [0, 1] }, { dur: 260 }), heard]); return; }
  const at = centre(stage, key, .45), s = sizeOf(stage, key), feet = centre(stage, key, 0);
  glow(e, at, s * 1.2, "normal", { dur: 420, ramp: "white", alpha: .6 });
  glow(e, at, s * 2.2, "normal", { dur: 600, ramp: "blue", alpha: .3 });
  sparks(e, at, 18, "normal", { ramp: "white", speed: [s * 2, s * 4.5], len: [6, 12] });
  e.emit({ n: 12, at, r: s * .3, tex: "spark", ramp: "blue", size: [s * .18, 0], life: [400, 700], delay: 80 });
  e.emit({ at: [feet[0], feet[1] - s * .6], tex: "streak", ramp: "white", size: [s * .9, s * .9], aspect: .3, rot: Math.PI / 2, life: 520, alpha: .7 });
  ring(e, feet, s * 1.8, "normal", { flat: .26, dur: 640, ramp: "blue", layer: 0, delay: 100 });
  shock(e, at, s * 2.2, { dur: 500 });
  await Promise.all([e.anim(a, { sx: [.35, 1.08, 1], sy: [.35, 1.08, 1], flash: [2, .8, 0], alpha: [0, 1, 1], rimA: [1, .6, 0] }, { dur: 540, at: [0, .55, 1], eases: ["out", "inout"] }), heard]);
}
/* called back, as sent in played backwards (DESIGN.md "Battle", What the stage plays): red light takes it from its edge in while
   motes gather to its heart and a ring on the floor closes on its feet; it swells a breath, folds into its own middle as one red
   light, and that light flies home to its trainer's corner on the arc the ball came in on, a comet with a tail that thins behind it.
   Dragged out (울부짖기), it is blown off its side on gusts. */
export async function leave(stage, key, { drag = false } = {}) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return;
  e.cancel(a);
  const at = centre(stage, key, .45), s = sizeOf(stage, key), feet = centre(stage, key, 0);
  sfx(drag ? "drag" : "recall", { pan: panOf(e, at) });
  if (reduced()) { await e.anim(a, { alpha: [1, 0] }, { dur: 260, fill: true }); return; }
  if (drag) {
    const d = (a.own ? -1 : 1) * s * 1.4;
    e.emit({ n: 12, at: [at[0] - Math.sign(d) * s * .5, at[1]], r: [s * .1, s * .4], vel: () => [Math.sign(d) * rand(s * 4, s * 6), 0], tex: "streak", ramp: "white", face: true, size: [2.5, 2.5], aspect: [14, 24], life: 320, over: 140 });
    await e.anim(a, { x: [0, d], rot: [0, Math.sign(d) * .3], alpha: [1, 0] }, { dur: 360, ease: "in2", fill: true });
    return;
  }
  const { W, H } = e, ball = a.own ? [-W * .03, H * 1.03] : [W * 1.03, -H * .03];
  const FOLD = 680;
  glow(e, at, s * 1.5, "normal", { ramp: "recall.h", dur: FOLD, alpha: .22, s0: .9 });
  // motes drawn in to its heart from round its body
  for (let i = 0; i < 18; i++) {
    const ang = around(18, i), r = s * rand(.55, .9), st = [at[0] + Math.cos(ang) * r, at[1] + Math.sin(ang) * r * .9], life = rand(380, 520);
    e.emit({ at: st, vel: [(at[0] - st[0]) / life * 1000, (at[1] - st[1]) / life * 1000], tex: "spark", ramp: "recall", size: [s * .09, s * .02], life, delay: 60 + i * 14, emis: 1 });
  }
  // the ring at its feet closes in, the mirror of the one that opens as it comes out
  ring(e, feet, s * .5, "normal", { flat: .26, dur: FOLD, ramp: "recall.h", layer: 0, s0: 3.4, alpha: .8 });
  // it folds into its own middle: the scale keeps the heart where it is, so the picture closes on its centre, not its feet
  const lift = at[1] - feet[1];
  await e.anim(a, {
    // the ball's red (1, .16, .2) and a pink-red rim (colour channels are set, gl.js ASSIGN)
    tintR: [1, 1], tintG: [.16, .16], tintB: [.2, .2], tintA: [0, .82, .94, .96],
    rimR: [1, 1], rimG: [.42, .42], rimB: [.42, .42], rimA: [0, .7, .8, .8],
    flash: [0, 0, .08, .7], sx: [1, 1.04, .96, .04], sy: [1, 1.04, .96, .04], y: [0, -lift * .04, lift * .04, lift * .96], alpha: [1, 1, 1, 0],
  }, { dur: FOLD, at: [0, .3, .5, 1], eases: ["out", "inout", "in2"], fill: true });
  // what it became: one red light, a flash, and the light running home up the beam
  glow(e, at, s * .7, "normal", { ramp: "recall", dur: 260, alpha: .8, s0: .5 });
  e.emit({ at, tex: "spark", ramp: "recall", size: [s * .45, 0], life: 260, emis: 1 });
  // home on the ball's own arc, mirrored: up and over, then down into the corner it was thrown from
  const peak = Math.min(at[1], ball[1]) - H * (a.own ? .22 : .1), HOME = 460;
  const arc = u => [lerp(at[0], ball[0], u), (1 - u) * (1 - u) * at[1] + 2 * (1 - u) * u * peak + u * u * ball[1]];
  pathStrip(e, arc, { color: "#FF4A55", width: Math.max(5, s * .08), dur: HOME, head: .62, tailLag: .34, n: 28 });
  for (let i = 0; i < 12; i++) { const u = i / 12; e.emit({ at: arc(u), tex: "glow", ramp: "recall", size: [s * .28, s * .06], life: 240, delay: u * HOME * .62, alpha: .85, emis: 1 }); }
  await e.after(HOME * .7);
}
/* Mega Evolution, as the games play it (2026-11-06 remake, the user: "원작과 거의 똑같이, 고퀄리티로"). The stage goes dark round it;
   from its trainer's corner (the Key Stone) two strands of rainbow light twist round each other as a helix and fly into the Pokémon,
   where its Mega Stone flares in a four-rayed star. The Pokémon whites out inside a cocoon of light, a glossy sphere lit from the upper
   left as the HOME renders are, its rim turning through the rainbow, and the Mega Evolution emblem (the user's image, drawn as given)
   rises on it while it swells twice. megaEnd breaks the cocoon: the stadium flashes once, shards of rainbow light fly out with a
   shockwave and a ring across the floor, and the new form stands lit, settling to its own colours as it roars (Stage.jsx plays the cry) */
let cocoonCanvas = null, emblemImg = null;
function paintCocoon() {
  // 512x512 high-resolution prismatic light cocoon: blazing white-gold heart, opalescent
  // cyan/magenta/violet/gold swirling ribbons, crisp specular highlight, feathered outer edge.
  const N = 512, C = N / 2, c = Object.assign(document.createElement("canvas"), { width: N, height: N }), g = c.getContext("2d"), R = C * .92;
  g.save(); g.beginPath(); g.arc(C, C, R, 0, Math.PI * 2); g.clip();
  let gr = g.createRadialGradient(C * .94, C * .92, R * .04, C, C, R);
  gr.addColorStop(0, "rgba(255,254,250,1)");
  gr.addColorStop(.28, "rgba(244,234,255,.96)");
  gr.addColorStop(.58, "rgba(182,164,255,.88)");
  gr.addColorStop(.84, "rgba(116,142,248,.76)");
  gr.addColorStop(1, "rgba(92,68,214,.62)");
  g.fillStyle = gr; g.fillRect(0, 0, N, N);

  const BANDS = [
    "#FFFFFF", "#8CEEFF", "#FF8CEB", "#F6EEFF", "#FFE694",
    "#7ED8FF", "#B88CFF", "#FFFFFF", "#FF9CE8", "#9AE8FF", "#E2D4FF",
  ];
  BANDS.forEach((col, i) => {
    const mid = (BANDS.length - 1) / 2;
    const y = C + (i - mid) * R * .175, bend = (i % 2 ? 1 : -1) * R * .22;
    g.globalAlpha = .42 + .42 * (1 - Math.abs(i - mid) / mid);
    g.strokeStyle = col;
    g.lineWidth = R * (.065 + .045 * ((i * 5) % 3));
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(C - R * 1.15, y + bend * .55);
    g.bezierCurveTo(C - R * .42, y - bend, C + R * .42, y + bend, C + R * 1.15, y - bend * .55);
    g.stroke();
  });

  // subtle diagonal prismatic sheen across the sphere
  const sheen = g.createLinearGradient(C - R, C - R, C + R, C + R);
  sheen.addColorStop(0, "rgba(120,238,255,.22)");
  sheen.addColorStop(.5, "rgba(255,255,255,.12)");
  sheen.addColorStop(1, "rgba(255,120,230,.24)");
  g.globalAlpha = 1;
  g.fillStyle = sheen;
  g.fillRect(0, 0, N, N);
  g.restore();

  // feathered outer edge so the cocoon melts cleanly into the darkened arena
  gr = g.createRadialGradient(C, C, R * .76, C, C, R);
  gr.addColorStop(0, "rgba(0,0,0,0)");
  gr.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = gr; g.beginPath(); g.arc(C, C, R, 0, Math.PI * 2); g.fill();
  g.globalCompositeOperation = "source-over";

  // upper-left specular gloss matching HOME render lighting
  gr = g.createRadialGradient(C * .64, C * .52, 0, C * .64, C * .52, C * .36);
  gr.addColorStop(0, "rgba(255,255,255,.88)");
  gr.addColorStop(.5, "rgba(232,248,255,.35)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.ellipse(C * .64, C * .52, C * .36, C * .2, -.58, 0, Math.PI * 2); g.fill();
  return c;
}
const megaTex = e => {
  if (!e.megaTex) {
    cocoonCanvas ||= paintCocoon();
    e.megaTex = { cocoon: upload(e.gl, cocoonCanvas), emblem: null };
    if (!emblemImg) { emblemImg = new Image(); emblemImg.src = `${import.meta.env?.BASE_URL ?? "/"}brand/mega-evolution.png`; }
    const take = () => { if (!e.disposed && e.megaTex && !e.megaTex.emblem && emblemImg.naturalWidth) e.megaTex.emblem = upload(e.gl, emblemImg); };
    if (emblemImg.complete) take(); else emblemImg.addEventListener("load", take, { once: true });
  }
  return e.megaTex;
};
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export async function megaStart(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return;
  const at = centre(stage, key), s = sizeOf(stage, key), { W, H } = e, own = ownKey(stage, key), tex = megaTex(e);
  a.lit = true;
  sfx("megaStart", { pan: panOf(e, at) });
  e.anim(e.grade, { dim: [1, .18] }, { dur: DUR.light, fill: true }).then(() => {});
  e.megaDim = true;
  e.shot(at[0], at[1], 1.28, { smooth: .48 });

  // Phase 1: Key Stone resonance flare & silky 3D double-helix DNA ribbons flying to the Mega Stone
  const from = own ? [W * .04, H * .94] : [W * .96, H * .06];
  const dx = at[0] - from[0], dy = at[1] - from[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const FLY = 680;
  e.emit({ at: from, tex: "glint", ramp: "glint", size: [s * .16, s * .95], life: 420, grow: true, emis: 1 });
  e.emit({ at: from, tex: "glow", ramp: "rainbow", size: [s * .2, s * .9], life: 480, alpha: .75, grow: true, emis: 1 });
  const helixAt = (u, phase) => {
    const amp = s * .22 * Math.sin(Math.PI * Math.min(1, u * 1.12));
    const w = Math.sin(u * Math.PI * 6 + phase) * amp;
    return [from[0] + dx * u + nx * w, from[1] + dy * u + ny * w];
  };
  pathStrip(e, u => helixAt(u, 0), { color: "#5CE6FF", width: Math.max(8, s * .09), dur: FLY + 260, mode: 2, head: .64, tailLag: .36, n: 64, emis: 1 });
  pathStrip(e, u => helixAt(u, Math.PI), { color: "#FF5CE6", width: Math.max(8, s * .09), dur: FLY + 260, mode: 2, head: .64, tailLag: .36, n: 64, emis: 1 });
  pathStrip(e, u => [from[0] + dx * u, from[1] + dy * u], { color: "#FFFFFF", width: Math.max(4, s * .045), dur: FLY + 200, mode: 2, head: .66, tailLag: .3, n: 40, emis: 1 });
  for (let i = 0; i <= 36; i++) {
    const u = i / 36;
    e.emit({ at: helixAt(u, (i % 2) * Math.PI), tex: "dot", ramp: "rainbow", size: [s * .05, 0], life: 420, delay: u * FLY, alpha: .9, emis: 1 });
  }

  // Phase 2: Mega Stone resonance burst where the DNA helix connects
  const stone = [at[0], at[1] - s * .05];
  e.at(FLY - 40, () => {
    e.emit({ at: stone, tex: "glint", ramp: "glint", size: [s * .22, s * 1.35], life: 640, grow: true, emis: 1 });
    e.emit({ at: stone, tex: "glow", ramp: "rainbow", size: [s * .3, s * 1.45], life: 740, alpha: .78, grow: true, emis: 1 });
    shock(e, stone, s * 1.9, { dur: 460 });
  });

  // Prismatic motes spiral inward into the cocoon
  for (let i = 0; i < 64; i++) {
    const ang = i / 64 * Math.PI * 8, r = s * rand(1.05, 1.75);
    const st = [at[0] + Math.cos(ang) * r, at[1] + Math.sin(ang) * r * .78], life = rand(400, 620);
    e.emit({ at: st, vel: [(at[0] - st[0]) / life * 1000, (at[1] - st[1]) / life * 1000], tex: "glow", ramp: "rainbow", size: [s * .09, s * .02], life, delay: FLY + i * 11, emis: 1 });
  }

  // Phase 3: Dual-layer prismatic light cocoon (counter-rotating inner core + outer veil) + Mega Emblem
  const t0 = e.T + FLY + 110, m = { burst: Infinity };
  e.mega = m;
  const R = s * 1.54;
  // Outer prismatic shell with rhythmic heartbeat swell + pre-burst anticipation squeeze
  const HOLD = 840;
  const squeeze = t => (t > HOLD - 180 ? 1 - .24 * easeOut((t - (HOLD - 180)) / 160) : 1);
  e.sprites.push({ tex: tex.cocoon, at: T => {
    const t = T - t0;
    if (t > 5200 || T > m.burst + 240) return null;
    if (t < 0) return { x: at[0], y: at[1], w: 0, h: 0, alpha: 0 };
    const beat = t > 340 && t <= HOLD - 180 ? 1 + .065 * Math.sin((t - 340) / 300 * Math.PI * 2) : 1;
    const k = T > m.burst ? .76 + (T - m.burst) / 240 * .85 : easeOut(t / 340) * beat * squeeze(t);
    const al = T > m.burst ? 1 - (T - m.burst) / 240 : Math.min(1, t / 200) * .94;
    return { x: at[0], y: at[1], w: R * k, h: R * k * 1.05, alpha: al, rot: t / 1600 };
  } });
  // Counter-rotating inner luminous core for depth
  e.sprites.push({ tex: tex.cocoon, at: T => {
    const t = T - t0;
    if (t > 5200 || T > m.burst + 200) return null;
    if (t < 0) return { x: at[0], y: at[1], w: 0, h: 0, alpha: 0 };
    const beat = t > 340 && t <= HOLD - 180 ? 1 + .08 * Math.sin((t - 340) / 300 * Math.PI * 2 + .6) : 1;
    const k = T > m.burst ? .72 + (T - m.burst) / 200 * .95 : easeOut(t / 300) * beat * squeeze(t) * .76;
    const al = T > m.burst ? (1 - (T - m.burst) / 200) * .7 : Math.min(1, t / 180) * .58;
    return { x: at[0], y: at[1], w: R * k, h: R * k, alpha: al, rot: -t / 1100 };
  } });
  // Mega Evolution Emblem rising crisp in front of the cocoon with lock-in pulse + pre-burst squeeze
  e.sprites.push({ tex: tex.cocoon, at: T => {
    if (T - t0 > 5200 || T > m.burst + 360) return null;
    const t = T - t0 - 280;
    if (t < 0 || !tex.emblem) return { x: at[0], y: at[1], w: 0, h: 0, alpha: 0 };
    const sq = squeeze(T - t0);
    const k = T > m.burst ? .82 + (T - m.burst) / 360 * 1.15 : easeOut(t / 240) * (1 + .07 * Math.sin(t / 300 * Math.PI * 2)) * sq;
    const al = T > m.burst ? 1 - (T - m.burst) / 360 : Math.min(1, t / 160);
    const h = s * .66 * k;
    return { tex: tex.emblem, x: at[0], y: at[1], w: h * 185 / 225, h, alpha: al };
  } });
  e.at(FLY + 460, () => {
    if (e.T > m.burst) return;
    e.emit({ at, tex: "glint", ramp: "glint", size: [s * .18, s * 1.1], life: 420, grow: true, emis: 1 });
  });

  // Orbital 3D DNA light ribbons + crisp speed streaks while the cocoon holds
  const COLS = ["#FFFFFF", "#6BE8FF", "#FF7BE6", "#FFE484", "#B08CFF"];
  for (let k = 0; k < 10; k++) e.at(FLY + 180 + k * 380, () => {
    if (e.T > m.burst) return;
    for (let i = 0; i < 4; i++) {
      const tilt = rand(-.52, .52), ph = rand(0, 6.28), ry = R * rand(.12, .28), yy = rand(-.26, .26) * R;
      pathStrip(e, u => {
        const th = ph + u * Math.PI * 2.4;
        return [at[0] + Math.cos(th) * R * .55, at[1] + yy + Math.sin(th) * ry + Math.cos(th) * R * .55 * tilt];
      }, { color: COLS[(k + i) % COLS.length], width: rand(5, 11), dur: 500, mode: 2, head: .36, tailLag: .42, n: 44, emis: 1 });
    }
    for (const sg of [-1, 1]) e.emit({ n: 2, at: [at[0] + sg * R * .92, at[1] + rand(-.32, .32) * R], vel: [sg * R * 3.2, 0], tex: "streak", ramp: "white", face: true, size: [4, 2], aspect: [32, 52], life: 240, alpha: .75 });
  });

  // Pokémon fades into prismatic light inside the cocoon (tighter 840ms hold + anticipation squeeze)
  await e.anim(a, { alpha: [1, 1, .1, .1], rimA: [0, .95, 1, 1], rimR: [.45, 1, .88], rimG: [.88, .55, .78], rimB: [1, .95, 1] }, { dur: FLY + 840, at: [0, FLY / (FLY + 840), .74, 1], fill: true, ease: "inout" });
}
export async function megaEnd(stage, key) {
  const e = E(stage);
  if (!e) return;
  e.sync();
  const a = actorOf(stage, key);
  if (a) { e.cancel(a); a.lit = false; }
  if (e.megaDim) { e.cancel(e.grade); e.megaDim = false; }
  if (e.mega) { e.mega.burst = e.T; e.mega = null; }
  if (instant() || !a) return;
  const at = centre(stage, key), s = sizeOf(stage, key), { W, H } = e;
  sfx("megaEnd");

  // Phase 4: Emblem & cocoon prism shatter -> heroic Mega form reveal
  flashStage(stage, .34, 380, "#EFE6FF");
  e.emit({ at, tex: "glint", ramp: "glint", size: [s * .35, s * 1.9], life: 480, grow: true, emis: 1 });
  e.emit({ at, tex: "glow", ramp: "magenta.h", size: [s * 1.7, s * 3.6], life: 1150, alpha: .36, layer: 0, grow: true });

  // Iridescent prism shards shattering radially across the rainbow spectrum
  for (const [ramp, n] of [["magenta.h", 12], ["ice.c", 12], ["fire.c", 6], ["white.h", 8]]) {
    e.emit({ n, at, r: s * .34, tex: "crystal", lit: true, ramp, speed: [s * 2.4, s * 5.6], drag: 2.2, size: [[s * .05, s * .11], s * .018], aspect: .58, rot: "rand", spin: [-11, 11], life: [520, 880], emis: .65, occ: .55 });
  }
  // Three grand chromatic arcs framing the transformed Pokémon
  for (const [col, a0, d] of [["#FF6BE6", -.55, 0], ["#66E8FF", .55, 70], ["#FFE066", 1.7, 130]]) {
    pathStrip(e, u => {
      const th = a0 + Math.PI * (.18 + u * 1.15);
      return [at[0] + Math.cos(th) * s * 1.32, at[1] + Math.sin(th) * s * .72];
    }, { color: col, width: 13, dur: 740, delay: d, mode: 2, head: .38, tailLag: .52, n: 44, emis: .9 });
  }
  // Floating prismatic stardust rising across the arena
  for (const ramp of ["white.h", "magenta.h", "guard"]) {
    e.emit({ n: 28, at: () => [rand(0, 1) * W, rand(0, 1) * H], tex: "dot", ramp, vel: () => [rand(-14, 14), rand(-26, 2)], size: [[s * .015, s * .042], 0], life: [760, 1320], over: 420, emis: 1 });
  }
  sparks(e, at, 30, "psychic", { ramp: "magenta.h", speed: [s * 2.8, s * 6.4], len: [10, 22] });
  // Double concentric shockwave (snappy inner ring + sweeping outer wave)
  shock(e, at, s * 2.2, { dur: 420 });
  shock(e, at, s * 3.8, { dur: 720, delay: 60 });
  e.shake(.45);

  // Pure-white silhouette flash for ~130ms before resolving into full Mega form color
  await Promise.all([
    e.anim(a, { alpha: [.1, 1, 1, 1], flash: [1, .94, .12, 0], rimR: [1, .85, .75], rimG: [1, .65, .62], rimB: [1, 1, 1], rimA: [1, .9, .55, 0], sx: [1.18, 1.06, 1], sy: [1.18, 1.06, 1] }, { dur: 1020, at: [0, .14, .34, 1] }),
    e.anim(e.grade, { dim: [.18, 1] }, { dur: 1020 }),
  ]);
  e.wide(.6);
}

// 신규 3대 기믹(Z기술 / 다이맥스 / 테라스탈) 전용 프로시저럴 WebGL2 텍스처 캐시
let zCrestCanvas = null, dmaxCloudCanvas = null, dmaxPillarCanvas = null, teraFacetCanvas = null, teraCrownCanvas = null;

function paintZCrest() {
  const N = 256, C = N / 2;
  const c = Object.assign(document.createElement("canvas"), { width: N, height: N });
  const g = c.getContext("2d");
  // 황금빛 6각 Z-크리스탈 배경 광채
  const gr = g.createRadialGradient(C, C, 6, C, C, C * .95);
  gr.addColorStop(0, "rgba(255,255,240,.95)");
  gr.addColorStop(.35, "rgba(255,216,74,.78)");
  gr.addColorStop(.72, "rgba(255,164,24,.32)");
  gr.addColorStop(1, "rgba(255,140,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, N, N);
  // 외곽 6각형 Z-크리스탈 프레임
  g.save();
  g.translate(C, C);
  g.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * 86, y = Math.sin(a) * 96;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.strokeStyle = "rgba(255,244,180,.92)";
  g.lineWidth = 6;
  g.stroke();
  // 날카로운 백금/황금 Z 문양
  g.beginPath();
  g.moveTo(-48, -44); g.lineTo(48, -44); g.lineTo(-48, 44); g.lineTo(48, 44);
  g.strokeStyle = "#FFFFFF";
  g.lineWidth = 18;
  g.lineJoin = "miter";
  g.lineCap = "square";
  g.stroke();
  g.strokeStyle = "#FFE055";
  g.lineWidth = 9;
  g.stroke();
  g.restore();
  return c;
}

function paintDmaxClouds() {
  const W = 256, H = 96;
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const g = c.getContext("2d");
  // 원작 소드·실드 머리 위 3겹 붉은 다이맥스 구름 링
  const drawLobe = (cx, cy, rx, ry, col, alpha) => {
    const gr = g.createRadialGradient(cx, cy - ry * .25, rx * .1, cx, cy, rx);
    gr.addColorStop(0, col);
    gr.addColorStop(.65, "rgba(255,36,108,.85)");
    gr.addColorStop(1, "rgba(140,12,68,0)");
    g.globalAlpha = alpha;
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  drawLobe(68, 52, 54, 24, "#FF8CC0", .88);
  drawLobe(188, 52, 54, 24, "#FF8CC0", .88);
  drawLobe(128, 38, 66, 28, "#FFD1E8", .95);
  // 중심 링 광선
  g.globalAlpha = .72;
  g.strokeStyle = "#FF5CA8";
  g.lineWidth = 4;
  g.beginPath();
  g.ellipse(128, 50, 102, 22, 0, 0, Math.PI * 2);
  g.stroke();
  return c;
}

function paintDmaxPillar() {
  const W = 256, H = 512;
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, "rgba(180,20,96,0)");
  gr.addColorStop(.2, "rgba(255,36,112,.45)");
  gr.addColorStop(.5, "rgba(255,220,238,.95)");
  gr.addColorStop(.8, "rgba(255,36,112,.45)");
  gr.addColorStop(1, "rgba(180,20,96,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  // 상단 페이드
  const v = g.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, "rgba(0,0,0,1)");
  v.addColorStop(.22, "rgba(0,0,0,0)");
  v.addColorStop(.85, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  return c;
}

function paintTeraFacet() {
  const N = 256, C = N / 2;
  const c = Object.assign(document.createElement("canvas"), { width: N, height: N });
  const g = c.getContext("2d");
  // 다면체 다이아몬드 프리즘 결계
  const pts = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
    pts.push([C + Math.cos(a) * 108, C + Math.sin(a) * 116]);
  }
  const gr = g.createRadialGradient(C * .8, C * .7, 8, C, C, 118);
  gr.addColorStop(0, "rgba(255,255,255,.94)");
  gr.addColorStop(.45, "rgba(215,244,255,.72)");
  gr.addColorStop(.85, "rgba(176,220,255,.45)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.closePath();
  g.fillStyle = gr; g.fill();
  g.strokeStyle = "rgba(255,255,255,.92)";
  g.lineWidth = 3;
  g.stroke();
  // 내부 다이아몬드 패싯 절단선
  g.strokeStyle = "rgba(255,255,255,.65)";
  g.lineWidth = 2;
  for (const [x, y] of pts) {
    g.beginPath(); g.moveTo(C, C); g.lineTo(x, y); g.stroke();
  }
  g.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
    const x = C + Math.cos(a) * 58, y = C + Math.sin(a) * 62;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.stroke();
  return c;
}

function paintTeraCrown() {
  const N = 160, C = N / 2;
  const c = Object.assign(document.createElement("canvas"), { width: N, height: N });
  const g = c.getContext("2d");
  // 머리 위 테라 주얼(다이아몬드 크라운)
  const gr = g.createRadialGradient(C, C, 4, C, C, 72);
  gr.addColorStop(0, "rgba(255,255,255,.95)");
  gr.addColorStop(.5, "rgba(220,248,255,.5)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, N, N);
  g.beginPath();
  g.moveTo(C, 16); g.lineTo(C + 42, C - 4); g.lineTo(C + 26, C + 44);
  g.lineTo(C - 26, C + 44); g.lineTo(C - 42, C - 4);
  g.closePath();
  g.fillStyle = "rgba(255,255,255,.88)";
  g.fill();
  g.strokeStyle = "#FFFFFF";
  g.lineWidth = 3;
  g.stroke();
  g.beginPath();
  g.moveTo(C - 42, C - 4); g.lineTo(C + 42, C - 4);
  g.moveTo(C, 16); g.lineTo(C - 16, C + 44);
  g.moveTo(C, 16); g.lineTo(C + 16, C + 44);
  g.strokeStyle = "rgba(180,235,255,.85)";
  g.lineWidth = 2;
  g.stroke();
  return c;
}

const gimmickTex = e => {
  if (!e.gimmickTex) {
    zCrestCanvas ||= paintZCrest();
    dmaxCloudCanvas ||= paintDmaxClouds();
    dmaxPillarCanvas ||= paintDmaxPillar();
    teraFacetCanvas ||= paintTeraFacet();
    teraCrownCanvas ||= paintTeraCrown();
    e.gimmickTex = {
      zCrest: upload(e.gl, zCrestCanvas),
      dmaxClouds: upload(e.gl, dmaxCloudCanvas),
      dmaxPillar: upload(e.gl, dmaxPillarCanvas),
      teraFacet: upload(e.gl, teraFacetCanvas),
      teraCrown: upload(e.gl, teraCrownCanvas),
    };
  }
  return e.gimmickTex;
};

// Z기술 발동 연출: Z-링 공명 → 3획 황금 Z자 궤적 절단 → Z-크리스탈 엠블럼 락인 & 폭발 → 전신 황금 오라
export async function zMoveStart(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return;
  const at = centre(stage, key), s = sizeOf(stage, key), { W, H } = e, own = ownKey(stage, key);
  const tex = gimmickTex(e);
  a.lit = true;
  sfx("zMoveStart", { pan: panOf(e, at) });
  e.anim(e.grade, { dim: [1, .16] }, { dur: DUR.light, fill: true }).then(() => {});
  e.megaDim = true;
  e.shot(at[0], at[1], 1.28, { smooth: .44 });

  // Phase 1: 트레이너 측 Z-링에서 황금빛 3겹 공명 리본 수렴
  const from = own ? [W * .04, H * .94] : [W * .96, H * .06];
  const dx = at[0] - from[0], dy = at[1] - from[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const FLY = 520;
  e.emit({ at: from, tex: "glint", ramp: "gold", size: [s * .2, s * 1.1], life: 420, grow: true, emis: 1 });
  pathStrip(e, u => [from[0] + dx * u + nx * Math.sin(u * Math.PI * 4) * s * .14, from[1] + dy * u + ny * Math.sin(u * Math.PI * 4) * s * .14], { color: "#FFE055", width: Math.max(10, s * .11), dur: FLY + 200, mode: 2, head: .64, tailLag: .34, n: 48, emis: 1 });
  pathStrip(e, u => [from[0] + dx * u - nx * Math.sin(u * Math.PI * 4) * s * .14, from[1] + dy * u - ny * Math.sin(u * Math.PI * 4) * s * .14], { color: "#FFA824", width: Math.max(8, s * .08), dur: FLY + 200, mode: 2, head: .62, tailLag: .36, n: 48, emis: 1 });
  pathStrip(e, u => [from[0] + dx * u, from[1] + dy * u], { color: "#FFFFFF", width: Math.max(4, s * .05), dur: FLY + 160, mode: 2, head: .66, tailLag: .3, n: 36, emis: 1 });

  // Phase 2: 포켓몬 정면에 날카로운 황금 Z자 3획 궤적 + 8방향 빛기둥 고속 수렴
  const zW = s * .72, zH = s * .64;
  e.at(FLY - 120, () => {
    pathStrip(e, u => [at[0] - zW + zW * 2 * u, at[1] - zH], { color: "#FFF6B8", width: 12, dur: 260, mode: 2, head: .7, tailLag: .25, n: 18, emis: 1 });
    pathStrip(e, u => [at[0] + zW - zW * 2 * u, at[1] - zH + zH * 2 * u], { color: "#FFE055", width: 14, dur: 280, delay: 90, mode: 2, head: .7, tailLag: .25, n: 20, emis: 1 });
    pathStrip(e, u => [at[0] - zW + zW * 2 * u, at[1] + zH], { color: "#FFF6B8", width: 12, dur: 260, delay: 180, mode: 2, head: .7, tailLag: .25, n: 18, emis: 1 });
    for (let i = 0; i < 12; i += 1) {
      const ang = (i / 12) * Math.PI * 2;
      const r = s * 1.85;
      const st = [at[0] + Math.cos(ang) * r, at[1] + Math.sin(ang) * r * .76];
      e.emit({ at: st, vel: [(at[0] - st[0]) * 2.5, (at[1] - st[1]) * 2.5], tex: "streak", ramp: "gold", face: true, size: [4.5, 2], aspect: [22, 38], life: 380, delay: i * 18, emis: 1 });
    }
  });

  // Phase 3: Z-크리스탈 엠블럼 락인 → 폭발적 황금 광채 해방
  const crestT0 = e.T + FLY + 40;
  e.sprites.push({
    tex: tex.zCrest,
    at: T => {
      const t = T - crestT0;
      if (t < 0) return { x: at[0], y: at[1], w: 0, h: 0, alpha: 0 };
      if (t > 680) return null;
      const burst = t > 340;
      const k = burst ? 1.05 + (t - 340) / 340 * 1.25 : easeOut(t / 220) * (1 + .06 * Math.sin(t / 120 * Math.PI));
      const al = burst ? Math.max(0, 1 - (t - 340) / 340) : Math.min(1, t / 140);
      return { x: at[0], y: at[1], w: s * 1.48 * k, h: s * 1.48 * k, alpha: al };
    },
  });

  await wait(FLY + 360);
  sfx("zMoveEnd", { pan: panOf(e, at) });
  flashStage(stage, .42, 360, "#FFF4B8");
  e.emit({ at, tex: "glint", ramp: "gold", size: [s * .35, s * 2.4], life: 560, grow: true, emis: 1 });
  e.emit({ at, tex: "glow", ramp: "electric.h", size: [s * 1.2, s * 3.4], life: 880, alpha: .62, layer: 0, grow: true, emis: 1 });
  shock(e, at, s * 2.4, { dur: 420 });
  shock(e, at, s * 4.0, { dur: 680, delay: 50 });
  sparks(e, at, 42, "electric", { ramp: "gold", speed: [s * 2.8, s * 7.2], len: [12, 28], size: 3.4 });
  e.shake(.52);

  // Phase 4: 전신 황금 Z파워 오라
  if (e.megaDim) { e.cancel(e.grade); e.megaDim = false; }
  await Promise.all([
    e.anim(a, { flash: [.55, .12, 0], rimR: [1, 1], rimG: [.88, .78], rimB: [.22, .12], rimA: [1, .85, 0], sx: [1.14, 1], sy: [1.14, 1] }, { dur: 760, at: [0, .28, 1] }),
    e.anim(e.grade, { dim: [.16, 1] }, { dur: 760 }),
  ]);
  a.lit = false;
  e.wide(.55);
}

// 다이맥스 / 거다이맥스 연출: 진홍 파워스팟 빔 → 바닥 균열 & 빛기둥 분출 → 2단 거대화 + 지진 → 머리 위 3겹 붉은 구름 링 지속
export async function dynamaxStart(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return;
  const at = centre(stage, key), feet = centre(stage, key, 0.08), s = sizeOf(stage, key), { W, H } = e, own = ownKey(stage, key);
  const tex = gimmickTex(e);
  a.lit = true;
  sfx("dynamaxStart", { pan: panOf(e, at) });
  e.anim(e.grade, { dim: [1, .14] }, { dur: DUR.light, fill: true }).then(() => {});
  e.megaDim = true;
  e.shot(at[0], at[1], .86, { smooth: .55 });

  // Phase 1: 트레이너 다이맥스 밴드에서 진홍빛 에너지 빔 투사 + 바닥 파워스팟 균열
  const from = own ? [W * .04, H * .94] : [W * .96, H * .06];
  const dx = feet[0] - from[0], dy = feet[1] - from[1];
  pathStrip(e, u => [from[0] + dx * u, from[1] + dy * u], { color: "#FF1F6B", width: Math.max(12, s * .14), dur: 520, mode: 2, head: .6, tailLag: .35, n: 36, emis: 1 });
  pathStrip(e, u => [from[0] + dx * u, from[1] + dy * u], { color: "#FFD6EC", width: Math.max(5, s * .06), dur: 480, mode: 2, head: .64, tailLag: .3, n: 36, emis: 1 });
  e.at(260, () => {
    stamp(e, feet, s * 1.15, 1.2, "rock");
    for (let i = 0; i < 4; i += 1) {
      ring(e, feet, s * (1.8 + i * .65), "psychic", { dur: 680, flat: .32, alpha: .85, delay: i * 95, ramp: "magenta.h" });
    }
  });

  // Phase 2: 가라르 파워스팟 진홍 빛기둥 하늘로 분출 + 상승 에너지 입자
  const pillarT0 = e.T + 300;
  e.sprites.push({
    tex: tex.dmaxPillar,
    at: T => {
      const t = T - pillarT0;
      if (t < 0) return { x: feet[0], y: feet[1], w: 0, h: 0, alpha: 0 };
      if (t > 920) return null;
      const grow = easeOut(t / 240);
      const fade = t > 620 ? Math.max(0, 1 - (t - 620) / 300) : 1;
      const pw = s * (1.2 + .5 * grow) * (.6 + .4 * fade);
      return { x: feet[0], y: feet[1] - H * .42, w: pw, h: H * 1.15 * grow, alpha: .88 * fade };
    },
  });
  e.emit({ n: 40, at: feet, r: [s * .7, s * .18], tex: "streak", ramp: "magenta.h", vel: () => [rand(-40, 40), -rand(s * 3.5, s * 7.5)], face: true, size: [4, 2], aspect: [14, 28], life: [420, 760], delay: 280, over: 420, emis: 1 });

  await wait(620);

  // Phase 3: 2단 거대화 임팩트 + 대형 충격파 2연발 + 강진
  sfx("dynamaxEnd", { pan: panOf(e, at) });
  flashStage(stage, .38, 380, "#FFD1EC");
  shock(e, at, s * 2.6, { dur: 460 });
  shock(e, at, s * 4.4, { dur: 760, delay: 60 });
  e.emit({ n: 22, at: [at[0], at[1] - s * .55], r: [s * .68, s * .16], tex: "billow", lit: true, ramp: "magenta.h", vel: () => [rand(-28, 28), -rand(16, 48)], size: [[s * .18, s * .28], [s * .42, s * .56]], life: [680, 1100], erode: .45, emis: .75, occ: .5, grow: true });
  e.shake(.7);

  // Phase 4: 머리 위 3겹 붉은 다이맥스 구름 링 지속 부착 (dynamaxEnd까지 유지)
  if (a.dmaxCloud) a.dmaxCloud.alive = false;
  const cloudHandle = { alive: true };
  a.dmaxCloud = cloudHandle;
  e.sprites.push({
    tex: tex.dmaxClouds,
    at: T => {
      if (!cloudHandle.alive || !e.actors.has(key) || a.st.alpha < .05) return null;
      const top = centre(stage, key, 1.02);
      const cs = sizeOf(stage, key);
      const bob = Math.sin(T * .0032) * cs * .04;
      const sway = Math.cos(T * .0021) * cs * .06;
      return { x: top[0] + sway, y: top[1] - cs * .14 + bob, w: cs * 1.42, h: cs * .52, alpha: .92 * a.st.alpha };
    },
  });

  if (e.megaDim) { e.cancel(e.grade); e.megaDim = false; }
  await Promise.all([
    e.anim(a, { sx: [1, 1.22, 1.44], sy: [1, 1.22, 1.44], flash: [.45, .08, 0], rimR: [1, .98], rimG: [.18, .24], rimB: [.48, .58], rimA: [1, .58] }, { dur: 820, at: [0, .35, 1], fill: true }),
    e.anim(e.grade, { dim: [.14, 1] }, { dur: 820 }),
  ]);
  a.lit = false;
  e.wide(.65);
}

export async function dynamaxEnd(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return;
  if (a.dmaxCloud) { a.dmaxCloud.alive = false; a.dmaxCloud = null; }
  const at = centre(stage, key), s = sizeOf(stage, key);
  sfx("swoosh", { pan: panOf(e, at) });
  ring(e, at, s * 2.1, "psychic", { dur: 420, flat: .38, alpha: .58, ramp: "magenta.h" });
  e.cancel(a);
  await e.anim(a, { sx: [1.44, 1], sy: [1.44, 1], rimA: [.58, 0] }, { dur: 520 });
}

// 테라스탈 연출: 테라스탈 오브 공명 → 다면체 다이아몬드 프리즘 결계 형성 → 결정 산산조각 폭발 → 머리 위 테라 주얼 왕관 지속
export async function teraStart(stage, key, type = "Normal") {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return;
  const at = centre(stage, key), s = sizeOf(stage, key), { W, H } = e, own = ownKey(stage, key);
  const tex = gimmickTex(e);
  const tid = typeId(type);
  const hex = TYPE_COLOR[tid] || "#FFFFFF";
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  a.lit = true;
  sfx("teraStart", { pan: panOf(e, at) });
  e.anim(e.grade, { dim: [1, .16] }, { dur: DUR.light, fill: true }).then(() => {});
  e.megaDim = true;
  e.shot(at[0], at[1], 1.28, { smooth: .42 });

  // Phase 1: 트레이너 테라스탈 오브에서 프리즘 광선 수렴
  const from = own ? [W * .04, H * .94] : [W * .96, H * .06];
  const dx = at[0] - from[0], dy = at[1] - from[1];
  pathStrip(e, u => [from[0] + dx * u, from[1] + dy * u], { color: hex, width: Math.max(9, s * .1), dur: 480, mode: 2, head: .64, tailLag: .32, n: 36, emis: 1 });
  pathStrip(e, u => [from[0] + dx * u, from[1] + dy * u], { color: "#FFFFFF", width: Math.max(4, s * .05), dur: 440, mode: 2, head: .68, tailLag: .28, n: 36, emis: 1 });

  // Phase 2: 다면체 다이아몬드 프리즘 결계 형성 + 32개 결정 파편 흡입
  const facetT0 = e.T + 260;
  const facet = { burst: Infinity };
  e.sprites.push({
    tex: tex.teraFacet,
    at: T => {
      const t = T - facetT0;
      if (t < 0) return { x: at[0], y: at[1], w: 0, h: 0, alpha: 0 };
      if (T > facet.burst + 240 || t > 2600) return null;
      const k = T > facet.burst ? 1 + (T - facet.burst) / 240 * .85 : easeOut(t / 320);
      const al = T > facet.burst ? Math.max(0, 1 - (T - facet.burst) / 240) : Math.min(.92, t / 180);
      return { x: at[0], y: at[1], w: s * 1.62 * k, h: s * 1.68 * k, alpha: al, rot: t / 2200 };
    },
  });
  for (let i = 0; i < 32; i += 1) {
    const ang = (i / 32) * Math.PI * 2;
    const rad = s * rand(.95, 1.75);
    const st = [at[0] + Math.cos(ang) * rad, at[1] + Math.sin(ang) * rad * .82];
    e.emit({ at: st, vel: [(at[0] - st[0]) * 2.2, (at[1] - st[1]) * 2.2], tex: "crystal", lit: true, ramp: `${tid}.h`, size: [[s * .06, s * .13], s * .02], aspect: .58, rot: "rand", spin: [-12, 12], life: 420, delay: 180 + i * 11, emis: .85, occ: .45 });
  }
  await e.anim(a, { flash: [0, .62], rimR: [r, 1], rimG: [g, 1], rimB: [b, 1], rimA: [0, 1] }, { dur: 680, fill: true });

  // Phase 3: 프리즘 결계 산산조각 폭발 + 타입 광채 해방
  facet.burst = e.T;
  sfx("teraEnd", { pan: panOf(e, at) });
  flashStage(stage, .44, 380, hex);
  e.emit({ at, tex: "glint", ramp: "glint", size: [s * .32, s * 2.3], life: 560, grow: true, emis: 1 });
  e.emit({ at, tex: "glow", ramp: `${tid}.h`, size: [s * 1.2, s * 3.4], life: 920, alpha: .55, layer: 0, grow: true, emis: 1 });
  for (const [ramp, n] of [[`${tid}.h`, 28], ["white.h", 18], ["ice.c", 10]]) {
    e.emit({ n, at, r: s * .32, tex: "crystal", lit: true, ramp, speed: [s * 2.4, s * 6.2], drag: 2.1, size: [[s * .05, s * .13], s * .018], aspect: .56, rot: "rand", spin: [-14, 14], life: [520, 920], emis: .8, occ: .45 });
  }
  shock(e, at, s * 2.2, { dur: 420 });
  shock(e, at, s * 3.9, { dur: 700, delay: 55 });
  e.shake(.46);

  // Phase 4: 포켓몬 머리 위 빛나는 테라 주얼(왕관) 지속 부착
  if (a.teraCrown) a.teraCrown.alive = false;
  const crownHandle = { alive: true };
  a.teraCrown = crownHandle;
  e.sprites.push({
    tex: tex.teraCrown,
    at: T => {
      if (!crownHandle.alive || !e.actors.has(key) || a.st.alpha < .05) return null;
      const top = centre(stage, key, 1.0);
      const cs = sizeOf(stage, key);
      const bob = Math.sin(T * .004) * cs * .04;
      const pulse = 1 + .05 * Math.sin(T * .0065);
      return { x: top[0], y: top[1] - cs * .22 + bob, w: cs * .62 * pulse, h: cs * .62 * pulse, alpha: .92 * a.st.alpha };
    },
  });

  if (e.megaDim) { e.cancel(e.grade); e.megaDim = false; }
  await Promise.all([
    e.anim(a, { flash: [.62, .12, 0], rimR: [r, r], rimG: [g, g], rimB: [b, b], rimA: [1, .56], sx: [1.12, 1], sy: [1.12, 1] }, { dur: 820, at: [0, .28, 1], fill: true }),
    e.anim(e.grade, { dim: [.16, 1] }, { dur: 820 }),
  ]);
  a.lit = false;
  e.wide(.55);
}
// a stat change: arrows rise (warm) or fall (cold) through it in columns, a band of light passing the same way
export function boost(stage, key, amount) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant() || !amount) return Promise.resolve();
  const up = amount > 0, [x, y] = centre(stage, key, .45), s = sizeOf(stage, key), n = Math.min(3, Math.abs(amount)) * 5;
  const ramp = up ? "fire.h" : "water.h";
  sfx(up ? "statUp" : "statDown", { n: Math.abs(amount), pan: panOf(e, [x, y]) });
  e.emit({ n, at: () => [x + rand(-.42, .42) * s, y + (up ? s * .5 : -s * .5)], vel: [0, (up ? -1 : 1) * s * 1.6], tex: "chevron", ramp, size: [s * .12, s * .12], rot: up ? 0 : Math.PI, life: 620, over: 360, emis: .9, occ: .3 });
  // (round 3: the glow is held red-orange behind it; the "fire" light ramp opens white and lay a white sheet over the body)
  e.emit({ at: [x, y], tex: "glow", ramp: up ? "fire.h" : "water.h", size: [s * 1.2, s * 1.3], aspect: 1.1, life: 600, alpha: .2, layer: 0 });
  return e.anim(a, { rimR: up ? [1, 1] : [.4, .4], rimG: up ? [.45, .45] : [.7, .7], rimB: up ? [.2, .2] : [1, 1], rimA: [0, .9, 0], bright: [1, up ? 1.07 : .9, 1] }, { dur: 700 });
}
export function status(stage, key, id) {
  const e = E(stage);
  if (!e || instant() || !actorOf(stage, key)) return Promise.resolve();
  // the status shows in its own matter on the Pokémon (flames, crystals, bubbles), with no ring round it
  return Promise.all([ailment(stage, key, id), flashMon(stage, key, .5)]);
}
// Protect and its kin: a sphere of hexagonal panels closes round it, a glint crossing it; the guards that hurt show their teeth
const GUARD_TYPE = { protect: "grass", detect: "fighting", kingsshield: "steel", spikyshield: "grass", banefulbunker: "poison", silktrap: "bug", burningbulwark: "fire", obstruct: "dark", wideguard: "rock", quickguard: "fighting", maxguard: "normal" };
export function shield(stage, key, id = "protect") {
  const e = E(stage);
  if (!e || instant() || !actorOf(stage, key)) return Promise.resolve();
  const at = centre(stage, key), s = sizeOf(stage, key) * 1.5, t = GUARD_TYPE[id] || "grass";
  sfx("protect", { pan: panOf(e, at), spiky: /spiky|kings|baneful|bulwark|obstruct/.test(id) });
  // 2026-11-07, matched to Scarlet and Violet: Protect is a pale sky-blue ball of hexagonal panes sinking to a deep blue violet at its
  // rim; its kin keep the ball in their own colour
  const pane = id === "protect" ? "guard" : `${t}.h`, rim = id === "protect" ? "guard.rim" : `${t}.h`;
  e.emit({ at, tex: "glow", ramp: rim, size: [s * .8, s * 1.15], life: 900, alpha: .45, layer: 0, grow: true });
  e.emit({ at, tex: "hexball", ramp: pane, size: [s * .72, s * 1.02], life: 900, alpha: .7, emis: 1, grow: true });
  e.emit({ at, tex: "bubble", ramp: rim, size: [s * .74, s * 1.04], life: 900, alpha: .5, emis: 1, grow: true });
  if (/spiky|kings|baneful|bulwark|obstruct/.test(id)) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; e.emit({ at: [at[0] + Math.cos(a) * s * .5, at[1] + Math.sin(a) * s * .5], tex: "shard", ramp: `${t}.h`, size: [s * .04, s * .16], aspect: .45, rot: a + Math.PI / 2, life: 600, delay: 100 + i * 15, emis: .9, grow: true }); }
  return e.after(900);
}
/* an ability or an item (2026-11-09 second round): a cell joined to its owner's band (2026-12-26, the bands), from the stage's top edge
   under the foe's half of it, so whose it is reads before the words do, and at the stage's right corner over ours, where no Pokémon of
   ours stands; with no plate standing (it has fallen) it stands at its side's edge. Either way it arrives as everything does, rising 12 from its side as it lights (420), and leaves by opacity alone (260,
   ease-in); it slid in from off the stage until 2026-11-24 */
const POPUP = 1500;
const popupFrames = from => [
  { transform: from, opacity: 0 }, { transform: "none", opacity: 1, offset: DUR.light / POPUP, easing: OUT },
  { transform: "none", opacity: 1, offset: 1 - DUR.leave / POPUP, easing: IN }, { transform: "none", opacity: 0 },
];
// kind: "item" or "ability", what was revealed
export function popup(stage, key, owner, name, own, kind = "ability") {
  const over = overOf(stage);
  if (!over || instant()) return Promise.resolve();
  sfx(kind === "item" ? "item" : "ability", { pan: own ? -.4 : .4 });
  const el = document.createElement("i");
  el.className = `bt-popup${own ? " own" : ""}`;
  const small = document.createElement("small"); small.textContent = owner;
  const big = document.createElement("b"); big.textContent = name;
  el.append(small, big);
  const plate = stage.closest(".bt-arena")?.querySelector(`.bt-plate[data-bar="${key}"]:not(.out)`);
  if (plate) {
    const o = over.getBoundingClientRect(), p = plate.getBoundingClientRect();
    el.classList.add("joined");
    if (own) el.style.bottom = `${o.bottom - plate.closest(".bt-band").getBoundingClientRect().top}px`;
    else {
      // under its owner's half the band names the Pokémon: the cell says only what it is
      small.textContent = kind === "item" ? t("도구") : t("특성");
      el.style.left = `${p.left - o.left}px`;
      el.style.maxWidth = `${p.width}px`;
    }
  }
  over.appendChild(el);
  // ours rises from under its place, the foe's comes down onto it, each from its own side
  return done(el.animate(popupFrames(`translateY(${own ? 12 : -12}px)`), { duration: ms(POPUP), fill: "both" })).then(() => el.remove());
}

/* ---------------------------------------------------------------- the pieces a move is built of ---------------------------------------------------------------- */
// light gathering at the user: motes drawn in from all round it, a heart of light swelling, a ring closing
// a pale type's rim is drawn in a deeper tone of it, so the outline reads as its colour and not as white
const RIM_OF = { normal: "#F0B830", steel: "#7F93B8", flying: "#6F9CFF", rock: "#B89A4A", ice: "#4FC0F0", ground: "#C8964A", fairy: "#FF6FC8" };
export function charge(stage, key, type, duration = 420) {
  const e = E(stage);
  if (!e || instant()) return Promise.resolve();
  const at = centre(stage, key), s = sizeOf(stage, key), t = typeId(type), D = duration;
  sfx("charge", { type: t, dur: D, pan: panOf(e, at) });
  for (let i = 0; i < 26; i++) {
    const ang = rand(0, Math.PI * 2), r = s * rand(.8, 1.3), st = [at[0] + Math.cos(ang) * r, at[1] + Math.sin(ang) * r], life = D * rand(.45, .7);
    e.emit({ at: st, vel: [(at[0] - st[0]) / life * 1000, (at[1] - st[1]) / life * 1000], tex: "streak", ramp: t, face: true, size: [3, 1.5], aspect: 6, life, delay: rand(0, D - life), emis: 1 });
  }
  // 2026-11-07: no ring round it (a flat circle read as a sign); the light is drawn in as lit motes and swells into a sphere at its heart
  // (round 3: motes, not four-rayed glints; a ring of glints over a pale type read as white stars)
  e.emit({ n: 16, at: () => { const ang = rand(0, Math.PI * 2), r = s * rand(.7, 1.1); return [at[0] + Math.cos(ang) * r, at[1] + Math.sin(ang) * r * .8]; }, tex: "dot", ramp: `${t}.h`, size: [s * .03, s * .05], life: D * .6, over: D * .35, emis: 1 });
  e.emit({ at, tex: "glow", ramp: `${t}.h`, size: [s * .1, s * .6], life: D + 120, alpha: .2, grow: true });
  e.emit({ at, tex: "orb", lit: true, ramp: `${t}.h`, size: [s * .04, s * .2], life: D + 120, occ: .3, emis: .9, grow: true });
  e.emit({ at, tex: "dot", ramp: "white.h", size: [s * .02, s * .05], life: D + 120, alpha: .5, grow: true });
  e.at(D * .85, () => { e.emit({ at, tex: "spark", ramp: `${t}.m`, size: [s * .2, s * .8], rot: rand(0, Math.PI), life: 200, alpha: .7, grow: true }); });
  const a = actorOf(stage, key), c = RIM_OF[t] || colorOf(t), [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  if (a) e.anim(a, { rimR: [r, r], rimG: [g, g], rimB: [b, b], rimA: [0, .9, 0] }, { dur: D + 200 });
  return e.after(D).then(() => fxMark("emit"));
}
// the type's light rising round the user (a cloak of flames, a shine of steel)
export function aura(stage, key, type, rounds = 1, duration = 600) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a || instant()) return Promise.resolve();
  const t = typeId(type), s = sizeOf(stage, key), [x, y] = centre(stage, key, .05), c = RIM_OF[t] || colorOf(t), [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  sfx("aura", { type: t, dur: duration, pan: panOf(e, [x, y]) });
  if (t === "fire") fire(e, [x, y], s, Math.round(14 * rounds), { r: [.38, .06], up: 1.3, size: [.14, .3], over: duration * .7, embers: false });
  else if (["steel", "rock", "ground", "bug"].includes(t)) {
    // (2026-11-07 round 3) stone and metal rise off it as lit chips of their matter; white flames of their pale colour read as a white-out
    e.emit({ n: 14 * rounds, at: [x, y], r: [s * .4, s * .06], tex: "chip", lit: true, ramp: { steel: "steel.c", rock: "stone", ground: "earth", bug: "bug.m" }[t], vel: () => [rand(-14, 14), -rand(s * .7, s * 1.2)], size: [[s * .05, s * .1], "same"], rot: "rand", spin: [-5, 5], life: [500, 800], over: duration * .7, occ: 1, emis: .15 });
  } else if (t === "flying" || t === "normal" || t === "electric") {
    e.emit({ n: 16 * rounds, at: [x, y], r: [s * .42, s * .1], tex: "streak", ramp: t === "normal" ? "gold" : t, vel: () => [rand(-6, 6), -rand(s * 1.4, s * 2.2)], face: true, size: [3, 2], aspect: [10, 18], life: [300, 460], over: duration * .7 });
  } else {
    const tex = t === "water" ? "bubble" : t === "grass" ? "leaf" : t === "electric" ? "glint" : t === "ice" ? "crystal" : "flame", lit = tex === "bubble" || tex === "leaf" || tex === "crystal";
    e.emit({ n: 22 * rounds, at: [x, y], r: [s * .38, s * .06], tex, lit, ramp: tex === "leaf" ? "leaf.c" : tex === "bubble" ? "water.l" : tex === "crystal" ? "ice.c" : `${t}.h`, vel: () => [rand(-10, 10), -rand(s * .9, s * 1.6)], size: [[s * .1, s * .18], s * .03], life: [500, 800], over: duration * .7, erode: tex === "flame" ? .55 : 0, emis: lit ? .5 : 1, occ: lit ? .8 : 0 });
  }
  // 2026-11-07: a soft rim of its colour, no flash (a full rim and a flash read as the body turning white)
  return e.anim(a, { rimR: [r, r], rimG: [g, g], rimB: [b, b], rimA: [0, .55, .4, 0] }, { dur: duration, at: [0, .3, .7, 1] });
}
// the user dashes to its target and back; the promise is the instant it strikes
function lunge(stage, from, to, type, { quick = false, short = false, dur = null, arc = 0, spin = 0 } = {}) {
  const e = E(stage), a = actorOf(stage, from);
  if (!e || !a || reduced()) return wait(200);
  const [ax, ay] = centre(stage, from), [bx, by] = centre(stage, to), k = short ? .45 : .78, dx = (bx - ax) * k, dy = (by - ay) * k;
  const D = dur || (quick ? 440 : 640), strike = .42;
  sfx("dash", { dur: D * strike, pan: panOf(e, [ax, ay]) });
  a.trail = true; a.hist = []; a.ghostColor = colorOf(typeId(type));
  e.anim(a, { ghost: [0, 0, 1, 1, 0] }, { dur: D, at: [0, .18, .3, .5, .7] });
  // lines of speed streaming back off it as it dashes, in its type's light
  for (let i = 0; i < 6; i++) e.at(D * (.18 + i * .04), () => { const [x, y] = [ax + a.st.x, ay + a.st.y], s = sizeOf(stage, from); e.emit({ n: 4, at: [x, y], r: [s * .45, s * .4], vel: [-(bx - ax) * 1.2, -(by - ay) * 1.2], tex: "streak", ramp: typeId(type), face: true, size: [3, 2], aspect: [12, 22], life: 200, alpha: .75 }); });
  const back = -.08;
  e.anim(a, { x: [0, dx * back, dx, dx * .94, 0], y: [0, dy * back - arc * .3, dy - arc, dy * .94, 0], rot: [0, -spin * .2, spin, spin, 0], sx: [1, 1.04, 1.08, 1.04, 1], sy: [1, .96, .95, 1, 1] }, { dur: D, at: [0, .2, strike, .56, 1], eases: ["out", "in2", "linear", "inout"] }).then(() => { a.trail = false; });
  // the camera rides with it
  const p = e.placed(a);
  if (p) { e.follow(() => [ax + a.st.x * .85, ay + a.st.y * .85], 1.16, .14); e.at(D * strike, () => e.shot(bx, by, 1.2, { smooth: .22 })); }
  return e.after(D * strike);
}
// the field answers a quake: the court cracks under the user's feet out to every side, dust and stones jump, the picture shakes
function quake(stage, from, { big = true } = {}) {
  const e = E(stage);
  if (!e) return;
  const [x, y] = centre(stage, from, 0), s = sizeOf(stage, from), { W, H } = e;
  sfx("quake", { pan: panOf(e, [x, y]) });
  for (let i = 0; i < 7; i++) { const at = [rand(.1, .9) * W, rand(.46, .98) * H], f = clamp(.18 + (at[1] / H - .42) * .55, .16, .5); e.emit({ at, tex: "crack", ramp: e.light ? "ink" : "dust", size: [W * .22 * f, W * .26 * f], aspect: 1 / f, life: 1600, delay: i * 60, occ: .9, emis: e.light ? 0 : .3, alpha: .9, layer: 0, grow: true }); }
  stamp(e, [x, y], s, 1.6);
  shock(e, [x, y], W * .9, { flat: .35, dur: 700 });
  for (let i = 0; i < 14; i++) dust(e, [rand(.05, .95) * W, rand(.5, 1) * H], s * .9, 1, 60 + i * 30);
  e.shake(big ? .9 : .55);
}

/* move: { ident, targets, type, category, verb, spread, miss, still, move, priority } from the reader and the move's data;
   ahead: what the lines right after it say about the blow: power by target, the targets missed, the ones whose guard holds.
   The promise is the impact: the blow's result plays with it. */
export async function move(stageNode, event, keyOf, ahead = {}) {
  const stage = stageNode?.closest?.(".bs-stage") || stageNode;
  const e = E(stage);
  if (!e || instant() || event.still) return;
  e.sync();
  fxMark("play");
  const from = keyOf(event.ident);
  const targets = (event.targets || []).map(keyOf).filter(k => slotEl(stage, k));
  const type = event.type || "Normal";
  setMoveType(typeId(type));
  const id = event.move;
  const power = k => Math.max(.6, ahead.power?.[k] || 1);
  const missed = k => ahead.missed?.has(k) || (event.miss && k === targets[0]);
  const blocked = k => ahead.blocked?.has(k);
  const mark = event.category === "Physical" ? markOf(id || "") : null;
  const land = (k, o = {}) => {
    fxMark("hit");
    if (blocked(k)) return null;
    if (missed(k)) return dodge(stage, k);
    return burst(stage, k, o.type || type, power(k) * (o.power || 1), { shards: o.shards ?? event.category !== "Status", mark: o.mark === undefined ? mark : o.mark, flash: o.flash });
  };
  const recipe = recipeOf(id);
  const at = (k, lift) => centre(stage, k, lift);
  const c = { stage, e, from, targets, type, id, event, power, missed, blocked, land, at };
  if (recipe && (await playScript(DRAW, c, recipe)) !== false) return;
  if (event.verb === "self" || !targets.length) { await aura(stage, from, type); return; }
  // no recipe (Struggle, a move the regulation never brings): the type's own flight
  await charge(stage, from, type, 300);
  await Promise.all(targets.map(t => DRAW.flight(c, t)));
  targets.forEach(t => land(t));
}
// a target that is missed steps aside and back, a faint copy where it stood
function dodge(stage, key) {
  const e = E(stage), a = actorOf(stage, key);
  if (!e || !a) return Promise.resolve();
  const d = sizeOf(stage, key) * .3 * (a.own ? -1 : 1);
  sfx("miss", { pan: panOf(e, centre(stage, key)) });
  a.trail = true; a.hist = [];
  return e.anim(a, { x: [0, d, d, 0], ghost: [0, 1, 1, 0] }, { dur: 460, at: [0, .3, .55, 1], eases: ["out", "linear", "inout"] }).then(() => { a.trail = false; });
}

/* the kit every move's recipe (moveFx.js) is drawn with */
const kit = {
  E, centre, sizeOf, unitOf, actorOf, ownKey, rand, lerp, clamp, times, around, typeId, colorOf,
  glow, ring, shock, sparks, smoke, dust, fire, splash, glints, stamp, beamStrip, boltStrip, slashStrip, pathStrip, orbs, DEBRIS, MARK, bladeOf,
  fxMark, burst, hit, charge, aura, lunge, quake, dodge, flashMon, flashStage, darken, heal, boost, ailment, sway, morph, leave, shake: shakeOf, wait, reduced,
};
const DRAW = makeDraw(kit);
