/* 기술의 재질을 무대에 놓는 손 (matter.js 위). 기술의 각본은 그대로 두고, 그 각본이 부르는 부품들(폭발, 줄기, 구체, 베기, 번개,
   모으기, 돌진)이 여기서 재질로 선다. mat()은 입자로 쓰인 덩어리(불꽃, 연기, 빛의 별)를 하나의 형태로 바꾼다 */
import { matterOf, MATTER } from "./matter.js";
import { reduced } from "../../components/common/motion.js";

const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const out3 = q => 1 - Math.pow(1 - cl(q), 3), rand = (a, b) => a + Math.random() * (b - a), mean = v => (Array.isArray(v) ? (v[0] + (v[1] === "same" ? v[0] : v[1])) / 2 : v ?? 0);
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

// a particle's ramp is named for its light; the matter it stands for
const OF = { foam: "water", spray: "water", steam: "mist", snow: "mist", mist: "mist", "smoke.l": "smoke", smoke: "smoke", dust: "dust", "dust.c": "dust", earth: "dust", mud: "ground", sand: "dust", toxic: "toxin", "toxic.c": "poison", ink: "void", shadow: "shadow", shadowball: "umbra", magenta: "psychic", "magenta.h": "psychic", recall: "dark", "recall.h": "dark", gold: "normal", "gold.c": "normal", leaf: "grass", stone: "rock", scorch: "smoke", "psy.wave": "psychic" };
export const ofRamp = r => { if (!r) return null; if (OF[r]) return OF[r]; const b = String(r).split(".")[0]; return OF[b] || (MATTER[b] ? b : null); };

/* ---------- shapes ---------- */
export function floorLight(e, of, at, s, { dur = 640, delay = 0, k = 1 } = {}) {
  matterOf(e).add({ kind: "floor", of, layer: 0, delay, dur, at: q => ({ x: at[0], y: at[1], unit: s, box: [0, .2, 3, 1.1], k: [mix(.6, 2.3, sm(0, .4, q)), k * sm(0, .18, q) * (1 - sm(.55, 1, q)), .8, 0] }) });
}
export function burstAt(e, of, at, s, { p = 1, dur = 460, delay = 0, layer = 1, ang = 0, rays = 1, z = 2 } = {}) {
  matterOf(e).add({ kind: "burst", of, layer, z, delay, dur: dur * (.85 + .15 * p), at: q => ({ x: at[0], y: at[1], ang, unit: s * p, box: [0, 0, 1.75, 1.75], k: [mix(.55, 1.02, out3(q * 3.2)) + q * .22, q, 0, rays], a: 1 - sm(.86, 1, q) }) });
}
export function cloudAt(e, of, at, r0, r1, { dur = 900, delay = 0, layer = 1, vel = [0, 0], acc = [0, 0], a = 1, glow = 0, hold = 0, squash = 1, z = 0 } = {}) {
  // water does not hang in lumps: it throws drops and leaves a mist
  if (of === "water") { of = "mist"; a *= .6; e.at(delay, () => spray(e, "water", at, r1 * 1.2, 34, { p: .8, dir: -Math.PI / 2 })); }
  matterOf(e).add({ kind: "cloud", of, layer, z, delay, dur, at: (q, ms) => { const t = ms / 1000, g = q < hold ? 0 : (q - hold) / Math.max(.01, 1 - hold); return { x: at[0] + vel[0] * t + acc[0] * t * t / 2, y: at[1] + vel[1] * t + acc[1] * t * t / 2, unit: mix(r0, r1, out3(q * 1.3)), box: [0, 0, 1.55, 1.5], k: [1, .06 + g * .9, squash, glow * (1 - q)], a: a * sm(0, .08, q) * (1 - sm(.82, 1, q)) }; } });
}
export function plumeAt(e, of, at, w, h, { dur = 700, delay = 0, layer = 1, hollow = 0, spread = .8, a = 1, z = 0 } = {}) {
  matterOf(e).add({ kind: "plume", of, layer, z, delay, dur, at: q => { const H = h / w * mix(.35, 1, out3(q * 2.6)); return { x: at[0], y: at[1], unit: w, box: [0, -H * .62, 1.7, H * .62 + .5], k: [H, hollow, sm(.55, 1, q), spread], a: a * sm(0, .06, q) }; } });
}
export function beamOf(e, of, a, b, { width = 40, dur = 700, reach = .16, tail = .74, flare = 1, delay = 0, z = 1 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), u = width, l = L / u;
  matterOf(e).add({ kind: "beam", of, z, delay, dur, at: q => ({ x: a[0], y: a[1], ang, unit: u * (1 - .35 * sm(.8, 1, q)), box: [l / 2, 0, l / 2 + 3, 1.6 * Math.max(1, flare) + .8], k: [l, mix(0, 1.02, sm(0, reach, q)), sm(tail, 1, q) * 1.15, flare], a: 1 }) });
}
// a ball carried along pos(q) (q 0..1), its tail streaming off the way it came
export function orbOf(e, of, pos, r, { dur = 360, delay = 0, tail = 3.4, spin = 2, hot = .4, grow = null, fade = .94, z = 1 } = {}) {
  matterOf(e).add({ kind: "orb", of, z, delay, dur, at: q => { const p = pos(q), n = pos(Math.min(1, q + .02)), m = pos(Math.max(0, q - .02)), v = Math.hypot(n[0] - m[0], n[1] - m[1]), ang = v > .4 ? Math.atan2(n[1] - m[1], n[0] - m[0]) : 0, t = v > .4 ? tail * sm(0, .25, q) : 0; return { x: p[0], y: p[1], ang, unit: r * (grow ? grow(q) : 1), box: [-t / 2, 0, 1.35 + t / 2, 1.7], k: [t, spin, 0, hot], a: 1 - sm(fade, 1, q) }; } });
}
export function slashOf(e, of, at, ang, len, { dur = 340, delay = 0, thick = .30, curve = .2, z = 3, layer = 1 } = {}) {
  const sg = curve < 0 ? -1 : 1, R = Math.max(1.04, 1 / Math.max(.12, Math.min(.95, Math.abs(curve) * 3.2)));
  matterOf(e).add({ kind: "slash", of, layer, z, delay, dur, at: q => ({ x: at[0], y: at[1], ang: ang + (sg < 0 ? Math.PI : 0), unit: len / 2, box: [0, .28, 1.12, .75], k: [mix(-.05, 1.12, out3(q * 2.2)), mix(-.3, 1.05, sm(.22, 1, q)), thick, R], a: 1 - sm(.85, 1, q) }) });
}
export function boltOf(e, of, a, b, { width = 9, dur = 380, delay = 0, depth = .2, forks = 2, z = 3 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  matterOf(e).add({ kind: "bolt", of, z, delay, dur, at: q => ({ x: a[0], y: a[1], ang, unit: L, box: [.5, 0, .54, Math.max(.3, width * 5 / L)], k: [width * .42 / L * (1 - .4 * q), Math.min(.6, depth * 1.7), Math.min(3, forks), 0], a: 1 - sm(.72, 1, q) }) });
}
export function vortexOf(e, of, at, w, h, { dur = 900, delay = 0, layer = 1, top = 1, foot = .42, a = 1, pos = null } = {}) {
  matterOf(e).add({ kind: "vortex", of, layer, delay, dur, at: q => { const H = h / w, [x, y] = pos ? pos(q) : at; return { x, y, unit: w, box: [0, -H / 2, 1.5 * top + .3, H / 2 + .4], k: [H, top, foot, sm(0, .28, q) * 1.15], a: a * sm(0, .1, q) * (1 - sm(.78, 1, q)) }; } });
}
export function waveOf(e, of, at, w, h, { dur = 1000, delay = 0, layer = 1, to = at, foam = 1, a = 1 } = {}) {
  const u = h / 2.2; matterOf(e).add({ kind: "wave", of, layer, delay, dur, at: q => ({ x: mix(at[0], to[0], q), y: mix(at[1], to[1], q), unit: u, box: [0, -1.4, w / 2 / u, 2.0], k: [2.2 * sm(-.12, .26, q) * (1 - .7 * sm(.74, 1, q)), q, 0, foam], a: a * sm(0, .06, q) * (1 - sm(.84, 1, q)) }) });
}
// a fist, a hand or a horn of the matter, thrown in along ang and torn away after it lands
export function limbOf(e, of, which, at, ang, s, { from = 1, dur = 420, delay = 0 } = {}) {
  const up = Math.cos(ang) < -.01 ? -1 : 1;
  matterOf(e).add({ kind: "limb", of, z: 3, delay, dur, at: q => { const go = (1 - out3(q * 3.2)) * from * s; return { x: at[0] - Math.cos(ang) * (go + s * .12), y: at[1] - Math.sin(ang) * (go + s * .12), ang, unit: s * (.42 + .06 * sm(.3, .5, q)), box: [-.25, 0, 1.75, 1.35], k: [which, sm(.52, 1, q), 0, up], a: sm(0, .08, q) }; } });
}
export function jawOf(e, of, at, s, { dur = 520, delay = 0 } = {}) {
  matterOf(e).add({ kind: "jaw", of, z: 3, delay, dur, at: q => ({ x: at[0], y: at[1], unit: s * .52, box: [0, 0, 1.7, 2.3], k: [mix(1.0, .02, Math.pow(cl(q / .30), 2.4)), sm(.56, 1, q), 0, 0], a: sm(0, .10, q) }) });
}
export function gustOf(e, of, { dur = 1100, own = true, thick = 1, layer = 1, tilt = -.06, delay = 0 } = {}) {
  const u = e.H / 4, hw = e.W / 2 / u * 1.12; matterOf(e).add({ kind: "gust", of, layer, z: -1, delay, dur, at: q => ({ x: e.W / 2, y: e.H / 2, ang: own ? tilt : Math.PI + tilt, unit: u, box: [0, 0, hw, 2.6], k: [q, thick, hw, 0], a: 1 }) });
}
export function bubbleOf(e, of, at, r, { dur = 700, delay = 0, layer = 1, light = 1, grow = q => mix(.3, 1, out3(q * 3)), a = 1, z = 2 } = {}) {
  matterOf(e).add({ kind: "bubble", of, layer, z, delay, dur, at: q => { const [x, y] = typeof at === "function" ? at(q) : at; return { x, y, unit: Math.max(1, r * grow(q)), box: [0, 0, 1.6, 1.6], k: [1, .8, light, 0], a: a * sm(0, .08, q) * (1 - sm(.8, 1, q)) }; } });
}
export function soundOf(e, of, a, b, w, { dur = 760, delay = 0, n = 4 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.12, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), u = Math.max(20, w), l = L / u;
  matterOf(e).add({ kind: "sound", of, z: 1, delay, dur, at: q => ({ x: a[0], y: a[1], ang, unit: u, box: [l / 2, 0, l / 2 + .3, Math.max(1.4, l * .55)], k: [l, q, .62, n], a: 1 }) });
}
// drops of real water, or sparks and embers of anything else
export function spray(e, of, at, s, n, { p = 1, dir = null, arc = 2.6 } = {}) {
  const w = matterOf(e);
  if (of !== "water") return;
  w.spray(n, i => { const an = dir == null ? rand(0, 6.283) : dir + rand(-arc / 2, arc / 2), lens = i % 9 === 0, v = Math.pow(Math.random(), .7) * s * p * (lens ? 3 : 4.6) + s * .3; return { x: at[0] + rand(-.2, .2) * s, y: at[1] + rand(-.2, .2) * s, vx: Math.cos(an) * v, vy: Math.sin(an) * v - s * .8, g: s * 3.6, drag: 2.8, r: s * (lens ? rand(.007, .019) : rand(.0025, .007)), big: lens ? 1 : 0, st: lens ? .004 : .0035, len: lens ? 3.6 : 7, life: rand(380, 860), t0: e.T + rand(0, 60) }; });
}
/* ---------- the solid things (solids.js) ---------- */
// pos(q) → [x, y]; a thing that points where it flies (seed, spear) turns with its path
export const SOLID = { rock: 0, gem: 1, coin: 2, seed: 3, spear: 4, cube: 5, apple: 6 };
export function solidOf(e, which, of, pos, r, { dur = 400, delay = 0, spin = 5, ang = null, layer = 1, z = 2, glow = 0, grow = null, fade = .96, inn = .06, a = 1 } = {}) {
  const w = SOLID[which], aim = w === 3 || w === 4, wide = w === 4 ? 1.9 : 1.3;
  matterOf(e).add({ kind: "solid", of, layer, z, delay, dur, at: q => { const p = pos(q); let an = typeof ang === "function" ? ang(q) : ang; if (an == null && aim) { const n = pos(Math.min(1, q + .02)), m = pos(Math.max(0, q - .02)); an = Math.atan2(n[1] - m[1], n[0] - m[0]); } return { x: p[0], y: p[1], ang: an || 0, unit: r * (grow ? grow(q) : 1), box: [0, 0, wide, 1.3], k: [w, spin, glow, sm(fade, 1, q)], a: a * sm(0, inn, q) }; } });
}
// a cord wound round a body: its far half behind the body, its near half before it. squeeze(q): its radius over its life
export function coilOf(e, of, at, R, { turns = 3, width = .16, style = 0, dur = 900, delay = 0, squeeze = () => 1, wind = .3, end = .84 } = {}) {
  const k3 = width + 10 * style, hh = turns * .52 / 2 + .24 + width + .1;
  for (const side of [-1, 1]) matterOf(e).add({ kind: "coil", of, layer: side > 0 ? 1 : 0, z: 1, delay, dur, at: q => ({ x: at[0], y: at[1], ang: -.05, unit: R * squeeze(q), box: [0, 0, 1.1 + width, hh], k: [turns, 1.1 * sm(0, wind, q), side, k3], a: 1 - sm(end, 1, q) }) });
}
export function vineOf(e, of, at, h, { sway = .3, width = .10, style = 0, unit = 1, dur = 800, delay = 0, layer = 1, ang = 0, rise = .4 } = {}) {
  const H = h / unit; matterOf(e).add({ kind: "vine", of, layer, z: 1, delay, dur, at: q => ({ x: at[0], y: at[1], ang, unit, box: [0, -H / 2, sway * 1.9 + .55, H / 2 + .12], k: [H, out3(q / rise) * (1 - sm(.80, 1, q)), sway, width + 10 * style], a: 1 }) });
}
// a chain run out from a to b; slack(q): how far it hangs, in links
export function chainOf(e, of, a, b, link, { dur = 900, delay = 0, layer = 1, run = .3, slack = () => 0, end = .86, z = 2 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = L / link; matterOf(e).add({ kind: "chain", of, layer, z, delay, dur, at: q => { const g = slack(q); return { x: a[0], y: a[1], ang: Math.atan2(b[1] - a[1], b[0] - a[0]), unit: link, box: [n / 2, g / 2, n / 2 + .6, .75 + Math.abs(g) / 2], k: [n, (n + 1) / n * out3(q / run), sm(end, 1, q), g], a: 1 }; } });
}
export function webOf(e, of, pos, r, { dur = 800, delay = 0, open = .3, run = 0, ang = 0, z = 2, layer = 1 } = {}) {
  matterOf(e).add({ kind: "web", of, layer, z, delay, dur, at: q => { const [x, y] = typeof pos === "function" ? pos(q) : pos; return { x, y, ang, unit: r, box: [0, 0, 1.3, 1.3], k: [mix(.15, 1, out3(q / open)), sm(.7, 1, q), run, 0], a: sm(0, .05, q) }; } });
}
// feathers, petals or leaves let go at a point: each falls as such a thing does, swinging from side to side
export function driftOf(e, which, of, at, s, { n = 10, r = [1, .3], fall = 1, size = .13, dur = 1400, delay = 0, over = 300, burst = 0 } = {}) {
  const w = { feather: 0, petal: 1, leaf: 2 }[which];
  for (let i = 0; i < n; i++) {
    const a0 = (i + rand(.1, .9)) / n * 6.283, x0 = at[0] + Math.cos(a0) * r[0] * s * (burst ? .12 : rand(.35, 1)), y0 = at[1] + Math.sin(a0) * r[1] * s * (burst ? .12 : 1), ph = rand(0, 6.28), w0 = rand(.9, 1.4), u = size * s * rand(.75, 1.2), f = fall * rand(.75, 1.15), turn = rand(0, 6.28), bx = Math.cos(a0) * burst * s * rand(.7, 1.2), by = Math.sin(a0) * burst * s * rand(.6, 1.1);
    matterOf(e).add({ kind: "leaf", of, layer: i % 3 ? 1 : 0, z: 2, delay: delay + over * i / n, dur: dur * rand(.85, 1.1), at: q => { const t = ph + q * 6.28 * w0, g = burst ? out3(q * 1.6) : 0; return { x: x0 + bx * g + Math.sin(t) * s * .16 * (burst ? q : 1), y: y0 + by * g + f * s * (burst ? q * q : q) - Math.abs(Math.cos(t)) * s * .05, ang: burst ? turn + q * 2.4 * (i % 2 ? 1 : -1) : Math.cos(t) * .75 + (i % 2 ? 3.14 : 0), unit: u, box: [0, 0, 1.12, .82], k: [w, Math.cos(t * (burst ? 1.3 : 1) + .6) >= 0 ? mix(.25, 1, Math.abs(Math.cos(t * (burst ? 1.3 : 1) + .6))) : -mix(.25, 1, Math.abs(Math.cos(t * (burst ? 1.3 : 1) + .6))), 0, 0], a: sm(0, .08, q) * (1 - sm(.80, 1, q)) }; } });
  }
}
// one of them on a path of its own: pos(q), turned by ang(q), its face showing by face(q)
export function leafOf(e, which, of, pos, r, ang, { dur = 500, delay = 0, layer = 1, face = () => 1 } = {}) {
  const w = { feather: 0, petal: 1, leaf: 2 }[which];
  matterOf(e).add({ kind: "leaf", of, layer, z: 2, delay, dur, at: q => { const p = pos(q), f = face(q); return { x: p[0], y: p[1], ang: ang(q), unit: r, box: [0, 0, 1.12, .82], k: [w, (f < 0 ? -1 : 1) * mix(.25, 1, Math.abs(f)), 0, 0], a: sm(0, .06, q) * (1 - sm(.93, 1, q)) }; } });
}
export function petalOf(e, of, pos, r, a0, { dur = 400, delay = 0 } = {}) {
  leafOf(e, "petal", of, q => { const p = pos(q), a = a0 + q * 5; return [p[0] + Math.cos(a) * r * .62, p[1] + Math.sin(a) * r * .62]; }, r * .62, q => a0 + q * 5, { dur, delay });
}
export function veinOf(e, of, at, r, { dur = 900, delay = 0, beats = 3, ang = .2 } = {}) {
  matterOf(e).add({ kind: "vein", of, z: 4, delay, dur, at: q => { const b = (q * beats) % 1, puff = sm(0, .14, b) * (1 - sm(.14, .8, b)); return { x: at[0], y: at[1], ang, unit: r * mix(.4, 1, out3(q * 7)) * (1 + .14 * puff), box: [0, 0, 1.35, 1.35], k: [.9 + .3 * puff, sm(.86, 1, q), 0, 0], a: sm(0, .05, q) }; } });
}
export function gearOf(e, of, at, r, { teeth = 10, speed = 3, phase = 0, dur = 1000, delay = 0, layer = 1, z = 1 } = {}) {
  matterOf(e).add({ kind: "gear", of, layer, z, delay, dur, at: (q, ms) => ({ x: at[0], y: at[1], unit: r * mix(.5, 1, out3(q * 5)), box: [0, 0, 1.08, 1.08], k: [teeth, phase + speed * ms / 1000, sm(.86, 1, q), 0], a: sm(0, .08, q) }) });
}
// a small thing with a shape of its own (a star, a heart, a note, a Z) or a sword. pos(q) → [x, y]; near(q) > 0: before the body, else behind it
const TOY = { star: 0, heart: 1, note: 2, z: 3, sword: 4 };
const toyMat = r => (/^(gold|electric|fire)/.test(r) ? "gold" : /^(fairy|psychic|magenta)/.test(r) ? "rose" : /^(ghost|dark|shadow|poison)/.test(r) ? "hexed" : /^steel/.test(r) ? "iron" : "silk");
export const isToy = tex => tex in TOY;
export function toyOf(e, which, ramp, pos, r, { dur = 600, delay = 0, layer = 1, ang = 0, grow = null, face = () => 1, glow = .5, near = null, a = 1, z = 3 } = {}) {
  const w = TOY[which], box = w === 4 ? [.25, 0, 1.45, .55] : [0, 0, 1.4, 1.4];
  for (const side of near ? [1, -1] : [0]) matterOf(e).add({ kind: "toy", of: toyMat(String(ramp)), layer: side ? (side > 0 ? 1 : 0) : layer, z, delay, dur, at: q => { const p = pos(q); return { x: p[0], y: p[1], ang: typeof ang === "function" ? ang(q) : ang, unit: Math.max(1, r * (grow ? grow(q) : 1)), box, k: [w, face(q), glow, q], a: side && (near(q) > 0) !== (side > 0) ? 0 : a * sm(0, .10, q) * (1 - sm(.80, 1, q)) }; } });
}
// the matter called in to a point; at D it is full
export function gatherAt(e, of, at, s, D, { hold = 90, layer = 1 } = {}) {
  matterOf(e).add({ kind: "gather", of, layer, z: 1, dur: D + hold, at: (q, ms) => { const u = cl(ms / D), go = sm(D, D + hold, ms); return { x: at[0], y: at[1], unit: s * (1 + go * .25), box: [0, 0, 1.5, 1.5], k: [sm(0, .5, u), sm(.15, 1, u) * .85, 0, 0], a: sm(0, .12, u) * (1 - go) }; } });
}
// a body on the run and what streams off it. at(q) → [x, y]
export function cometOf(e, of, pos, s, ang, { dur = 300, delay = 0, a = 1, layer = 1, len = 3.6 } = {}) {
  matterOf(e).add({ kind: "comet", of, layer, z: 1, delay, dur, at: q => { const [x, y] = pos(q); return { x, y, ang, unit: s, box: [-len * .6, 0, len * .6 + .3, 1.9], k: [mix(1.2, len, sm(0, .4, q)), 1, 0, 0], a: a * sm(0, .1, q) * (1 - sm(.86, 1, q)) }; } });
}

/* ---------- particles that stood for a mass of matter, as one shape ---------- */
const MASS = { billow: 1, cloud: 1, flame: 1, wisp: 1, splat: 2, spark: 2, orb: 3 };
export function mat(e, s) {
  if (s.tex in TOY && s.lit && e.surge) {
    const n = Math.min(12, Math.max(0, Math.round(s.n ?? 1))), pick = v => (Array.isArray(v) ? rand(v[0], v[1] === "same" ? v[0] : v[1]) : v ?? 0), r = Array.isArray(s.r) ? s.r : [s.r || 0, s.r || 0];
    for (let i = 0; i < n; i++) {
      const o = s.each ? { ...s, ...s.each(i, n) } : s, p = typeof o.at === "function" ? o.at(i, n) : o.at, an = (i + rand(0, 1)) / n * 6.283, k = n > 1 ? rand(.4, 1) : 0, x = p[0] + Math.cos(an) * r[0] * k, y = p[1] + Math.sin(an) * r[1] * k;
      const v = o.vel ? (typeof o.vel === "function" ? o.vel(i, n, x, y) : o.vel) : o.speed ? [Math.cos(an) * pick(o.speed), Math.sin(an) * pick(o.speed)] : [0, 0], L = pick(o.life ?? 600) / 1000, d = o.drag || 0, sz = Array.isArray(o.size) ? o.size : [o.size, o.size], s0 = pick(sz[0]), s1 = sz[1] === "same" ? s0 : pick(sz[1]), m = Math.max(s0, s1), rot = o.rot === "rand" ? rand(-.5, .5) : o.rot || 0, spin = pick(o.spin), bob = pick(o.bob), ph = rand(0, 6.28);
      toyOf(e, s.tex, o.ramp, q => { const t = q * L, g = d ? (1 - Math.exp(-d * t)) / d : t; return [x + v[0] * g + Math.sin(t * 5 + ph) * bob, y + v[1] * g + (o.acc?.[1] || 0) * t * t / 2]; }, m * .56, { dur: L * 1000, delay: (o.delay || 0) + (o.over || 0) * i / n, layer: o.layer === 0 ? 0 : 1, ang: q => rot + spin * q * L + (bob ? Math.sin(q * L * 4 + ph) * .22 : 0), grow: q => mix(s0, s1, out3(q * 1.4)) / m });
    }
    return undefined;
  }
  const kind = MASS[s.tex], of = kind && !s.loop && !s.field && !s.distort && !s.hold ? ofRamp(s.tint || s.ramp) : null;
  if (!of || !e.surge) { if (s.tex === "glow" && s.alpha !== 0) s = { ...s, alpha: mean(s.alpha ?? 1) * .55 }; return e.emit(s); }
  const n = Math.max(0, Math.round(s.n ?? 1)); if (!n) return undefined;
  const size = Array.isArray(s.size) ? s.size : [s.size ?? 20, s.size ?? 20], s0 = mean(size[0]), s1 = size[1] === "same" ? s0 : mean(size[1]), over = s.over || 0, layer = s.layer === 0 ? 0 : 1, delay = s.delay || 0, life = mean(s.life ?? 600), al = mean(s.alpha ?? 1);
  const at = i => (typeof s.at === "function" ? s.at(i, n) : s.at || [0, 0]), vel = (i, p) => (s.vel ? (typeof s.vel === "function" ? s.vel(i, n, p[0], p[1]) : s.vel) : s.speed && s.arc != null ? [Math.cos(s.dir ?? 0) * mean(s.speed), Math.sin(s.dir ?? 0) * mean(s.speed)] : [0, 0]);
  if (kind === 2) { const p = at(0); if (s.speed && n > 1) return e.emit({ ...s, tex: "streak", face: true, size: [3, 1], aspect: [8, 18] }); return burstAt(e, of, p, Math.max(s0, s1) * .62, { dur: life * 1.5, delay, layer, ang: s.rot === "rand" ? rand(0, 6) : 0 }); }
  if (kind === 3) { for (let i = 0; i < Math.min(n, 8); i++) { const p = at(i), v = vel(i, p), ax = s.acc?.[0] || 0, ay = s.acc?.[1] || 0, L = life / 1000, m = Math.max(s0, s1); orbOf(e, of, q => [p[0] + v[0] * q * L + ax * q * q * L * L / 2, p[1] + v[1] * q * L + ay * q * q * L * L / 2], m * .44, { dur: life, delay: delay + over * i / n, tail: Math.hypot(...v) * L > m * 1.5 ? 2.6 : 0, grow: q => mix(s0, s1, q) / m, fade: .9 }); } return undefined; }
  // a mass. pieces scattered over the field stand apart, a heap of them is one
  const apart = typeof s.at === "function", groups = apart ? Math.min(n, 6) : 1, r = Array.isArray(s.r) ? s.r : [s.r || 0, s.r || 0], drag = s.drag || 0, go = drag ? (1 - Math.exp(-drag * life / 1000)) / drag : life / 1000;
  for (let g = 0; g < groups; g++) {
    const p = at(Math.floor(g * n / groups)); let vx = 0, vy = 0; for (let i = 0; i < 4; i++) { const v = vel(i, p); vx += v[0] / 4; vy += v[1] / 4; }
    const per = n / groups, push = s.speed && s.arc == null ? mean(s.speed) * go * .55 : 0, wide = r[0] * .8 + push, few = per < 1.5 ? .5 : .58 + Math.min(.3, per * .02), dur = life + over, d = delay + (apart ? over * g / groups * .8 : 0);
    const up = -vy * life / 1000 - (s.acc?.[1] || 0) * life * life / 2e6;
    if ((s.tex === "flame" || (of === "fire" && s.tex === "billow")) && up > s1 * .5 && Math.abs(vx) < Math.abs(vy)) { plumeAt(e, of, [p[0], p[1] + r[1] + s1 * .2], Math.max(s1 * .5, wide + s1 * .35), up * .9 + s1 + r[1], { dur: dur * 1.05, delay: d, layer, a: Math.min(1, al * 1.1) }); continue; }
    cloudAt(e, of, p, wide * .5 + Math.max(s0, s1 * .45) * few, wide + s1 * few * 1.05, { dur: dur * 1.1, delay: d, layer, vel: [vx * (drag ? go * 1000 / life : 1), vy * (drag ? go * 1000 / life : 1)], acc: s.acc || [0, 0], a: Math.min(1, al * 1.1), hold: over / Math.max(1, dur) * .7, glow: of === "fire" ? .5 : 0 });
  }
  return undefined;
}

/* ---------- the frame, the light and the body ---------- */
export const tintsOf = of => { const c = (MATTER[of] || MATTER.normal).c.map(rgb); return { wash: [0, 1, 2].map(i => mix(c[3][i], c[2][i], .42)), day: c[2], lamp: c[1], rim: [0, 1, 2].map(i => mix(c[1][i], c[2][i], .35)) }; };
const inkOf = (p, m) => { const [x0, y0, x1, y1] = m.ink || [0, 0, 1, 1]; return [p.w * (x1 - x0), p.h * (y1 - y0)]; };
/* one move's frame. user(): a cut to the one who acts. to(t, ms): a cut to its target ms later, or at the blow at the latest. wide(): the whole court.
   end(ms): back to the whole court and the arena's own light */
export function framing(e, of, { from, spread, centre, sizeOf, keys }) {
  const A = e.actors.get(from); if (!A || reduced() || !e.surge) return null;
  const { W, H } = e, tint = tintsOf(of), T0 = e.T; let shot = null, over = false, hidden = [], gone = null;
  const F = e.framed = { of, on: () => shot };
  const place = (key, z, fw, fh, ox, oy) => { const m = e.actors.get(key), p = m && e.placed(m); if (!p) return null; const [cx, cy] = centre(key), s = sizeOf(key), own = [...e.actors.values()].filter(a => a.own).map(a => e.placed(a)?.fy || 0), VIS = Math.min(H, Math.max(...own, p.fy) + H * .02), [iw, ih] = inkOf(p, m), zz = Math.max(1, Math.min(z, W * fw / iw, VIS * fh / ih)); return [cx + ox * s, cy + oy * s + (H - VIS) / 2 / zz, zz]; };
  const apply = () => { e.cut(...(shot || [W / 2, H / 2, 1])); e.hid = shot ? hidden : null; e.blurK = shot ? 1.5 : 0; };
  const cam = Object.getPrototypeOf(e).camera;
  e.camera = function (dt) {
    cam.call(this, dt); if (shot) Object.assign(this.cam, { x: shot[0], y: shot[1], z: shot[2], tx: shot[0], ty: shot[1], tz: shot[2], vx: 0, vy: 0, vz: 0, follow: null });
    const k = sm(0, 220, this.T - T0) * (gone == null ? 1 : 1 - sm(gone, gone + 420, this.T)); this.washC = [...(this.light ? tint.day : tint.wash), k * (this.light ? .40 : .46)]; this.grade.bg *= 1 - .34 * k; this.grade.lamp = Math.max(this.grade.lamp || 0, k);
    if (gone != null && this.T > gone + 430) { delete this.camera; this.washC = null; if (this.framed === F) this.framed = null; }
  };
  e.lampTo = tint.lamp;
  const sgn = A.own ? 1 : -1, others = (...keep) => keys().filter(k => !keep.includes(k)).map(k => e.actors.get(k));
  F.user = () => { if (over || shot && F.at === "user" || F.at === "wide") return; shot = place(from, 1.62, .80, .92, sgn * .16, -.06); hidden = others(from); F.at = "user"; apply(); };
  F.stay = ms => { F.hold = Math.max(F.hold || 0, ms); };
  F.to = (t, ms = 0, keepUser = false) => { if (over || F.at === "wide") return; if (spread || !t || t === from) { if (spread) F.wide(); return; } const go = () => { if (over || F.at === t) return; const s = place(t, 2.0, .62, .80, -sgn * .30, .04); if (!s) return; shot = s; hidden = keepUser ? others(from, t) : others(t); F.at = t; apply(); F.met?.(t); }; if (ms > 0) e.at(ms, go); else go(); };
  F.wide = () => { if (over) return; shot = null; F.at = "wide"; apply(); };
  F.stop = () => { over = true; shot = null; apply(); delete e.camera; e.washC = null; if (e.framed === F) e.framed = null; };
  F.end = (ms = 0) => { if (over || F.ending) return; F.ending = true; e.at(Math.max(ms, F.hold || 0), () => { if (over) return; over = true; shot = null; gone = e.T; apply(); }); };
  return F;
}
// it draws back and sinks as it gathers, and springs forward as it lets go
export function gestureCharge(e, a, s, D) {
  const g = a.own ? 1 : -1; if (reduced()) return;
  e.anim(a, { crouch: [0, .09, .11, -.03, 0], bend: [0, -g * .09, -g * .11, g * .10, 0], puff: [0, .06, .08, -.02, 0], x: [0, -g * s * .045, -g * s * .055, g * s * .07, 0] }, { dur: D + 260, at: [0, .4 * D / (D + 260), .9 * D / (D + 260), (D + 80) / (D + 260), 1], ease: "inout" });
}
export function gestureHit(e, b, s, p = 1) {
  const g = b.own ? -1 : 1; if (reduced()) return;
  e.anim(b, { bend: [0, g * .22 * p, g * .10 * p, -g * .035, 0], crouch: [0, .07 * p, .12 * p, -.02, 0], puff: [0, -.08 * p, .05, 0, 0] }, { dur: 620, at: [0, .13, .36, .72, 1], ease: "out2" });
}
