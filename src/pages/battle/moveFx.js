/* 기술마다의 연출 (DESIGN.md "Battle", What the stage plays). 기술 하나는 게임의 기술 설명문을 읽고 쓴 짧은 각본이다
   (scripts/move-anims.mjs → src/data/move-fx.json): "hit fist fast", "rain boulder 4", "spikes stone", "beam wide gather".
   각본은 "then"으로 이은 단계들이고, 단계는 동사 하나와 그 말들이다. 동사마다 GPU 무대(gl.js)에 그린다: 불은 혀처럼 핥는
   불꽃과 불티와 연기, 물은 물방울과 물보라와 물줄기의 리본, 전기는 매 순간 다시 꺾이는 번개, 빔은 흐르는 심을 가진 빛의 띠.
   타입이 같아도 기술의 이름이 모양을 정한다(화염방사는 입에서 뿜는 불길, 불대문자는 大 자로 터지는 불).
   동사 하나는 promise를 돌려주고, 그것이 맞는 순간이다(결과 줄이 그때 함께 뜬다). */
import MOVE_FX from "../../data/move-fx.json";
import { aquaJet } from "./aquaJet.js";
import { sfx, verbSound } from "./sfx.js";
import { rockPieces, spikePieces, webThreads, wallSheet, pieceSheet } from "./arena.js";

export const recipeOf = id => MOVE_FX[id] || "";
export function parse(phase) {
  const [verb, ...rest] = phase.trim().split(/\s+/);
  const words = new Set(), opts = {};
  let count = 0, noun = null;
  for (const w of rest) {
    if (/^\d+$/.test(w)) count = Number(w);
    else if (w.includes(":")) { const [key, v] = w.split(":"); opts[key] = v !== "" && !Number.isNaN(Number(v)) ? Number(v) : v; }
    else { if (!noun) noun = w; words.add(w); }
  }
  return { verb, noun, count, opts, has: w => words.has(w) };
}

export function makeDraw(k) {
  const { centre, sizeOf, unitOf, actorOf, rand, lerp, clamp, times, around, typeId, colorOf, glow, ring, shock, sparks, smoke, dust, fire, splash, glints, stamp, boltStrip, slashStrip, pathStrip, orbs, mat, ofRamp, floorLight, burstAt, cloudAt, plumeAt, beamOf, orbOf, vortexOf, waveOf, gustOf, slashOf, limbOf, bubbleOf, soundOf, spray, cometOf, boltOf, toyOf, isToy, solidOf, coilOf, vineOf, chainOf, webOf, driftOf, leafOf, petalOf, veinOf, gearOf, jawOf, matterOf, DEBRIS, MARK, bladeOf, charge: charge0, aura, lunge, quake, flashMon, flashStage, darken, heal, boost, ailment, sway, morph, reduced } = k;
  const D = {};
  // a script that gives its own gathering time (c:) is gathered once before its verb (D.pre), and the verb's own gathering is passed over
  let pre = false;
  const charge = (stage, key, type, dur) => (pre ? Promise.resolve() : charge0(stage, key, type, dur));
  /* ---------- where, how big, which way ---------- */
  const A = (c, lift = .5) => centre(c.stage, c.from, lift);
  const B = (c, t, lift = .45) => centre(c.stage, t, lift);
  // where one blow of a flurry lands: each a little apart over the body (c.jit, set by hit), as a barrage of fists does
  const BJ = (c, t, lift) => { const b = B(c, t, lift); return c.jit ? [b[0] + c.jit[0], b[1] + c.jit[1]] : b; };
  const S = (c, key) => sizeOf(c.stage, key ?? c.from);
  const U = c => unitOf(c.stage);
  const T = c => typeId(c.type);
  const COL = c => colorOf(T(c));
  const mouth = c => A(c, .66);
  const live = (c, t) => !c.blocked(t) && !c.missed(t);
  const landAll = (c, o) => c.targets.forEach(t => c.land(t, o));
  const after = (c, n) => c.e.after(n);
  const aim = c => c.targets.find(t => t !== c.from) || c.targets[0];
  /* a move's own times, measured in 포켓몬 챔피언스 frame by frame and written in its script (docs/move-fx-work/segments.tsv):
     c: how long it gathers, t: from the matter leaving to the blow, r: how long what is left takes to go. A verb keeps its own
     times where the script gives none. */
  const O = (a, key, d) => (typeof a?.opts?.[key] === "number" ? a.opts[key] : d);
  // what a blow leaves on its target, going out over ms: fire burns down in small flames and falling embers, anything else sheds motes
  const linger = (c, at, s0, ms, k = 1) => {
    const e = c.e, ty = T(c), s = s0 * k;
    if (!(ms > 0)) return;
    ms *= 1.3; // the last small flame is under what the measure counts a little before it is gone (match.tsv: ends came at .77 of r)
    if (ty === "fire") {
      // 포켓몬 챔피언스: the fire of a blow swallows its target for a moment, then burns down on it (lobes with no white heart: `fire.s`)
      burstAt(e, "fire", at, s * (.50 + .10 * k), { dur: Math.min(460, ms * .4), delay: 60, rays: 0 });
      fire(e, [at[0], at[1] + s * .12], s, 12, { r: .36, size: [.14, .30], over: ms * .3, life: [ms * .25, ms * .32], alpha: .85, hollow: .9 });
    }
    mat(e, { n: 22, at, r: s * .4, vel: () => [rand(-1, 1) * s * .9, -rand(.2, 1.1) * s], acc: [0, s * 3], tex: "dot", ramp: ty === "fire" ? "fire.c" : `${ty}.m`, size: [4 * U(c), 1], life: [ms * .55, ms], over: ms * .2 });
  };
  const foes = c => c.targets.filter(t => t !== c.from);
  const dirTo = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  // where a sound stands between the ears (sfx.js): ours on the left, theirs on the right
  const panAt = (c, p) => (c.e.W && p ? clamp(p[0] / c.e.W * 2 - 1, -1, 1) * .55 : 0);
  // where a thing aimed at t ends: short of a guard that holds, past one it misses
  function endOf(c, t, lift = .45) {
    const a = mouth(c), b = B(c, t, lift), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (c.blocked(t)) { const r = S(c, t) * .62; return [b[0] - (b[0] - a[0]) / d * r, b[1] - (b[1] - a[1]) / d * r]; }
    if (c.missed(t)) return [a[0] + (b[0] - a[0]) * 1.5, a[1] + (b[1] - a[1]) * 1.5];
    return b;
  }
  /* ---------- the camera: on the user as it gathers, on both as it lets go, on the target as it lands ---------- */
  const camUser = c => c.frame?.user();
  const camOn = (c, t) => c.frame?.to(t);
  const camTwo = (c, t) => c.frame?.to(t, 150);
  const camWide = c => c.frame?.wide();
  const camFor = (c, smooth) => { const t = aim(c); if (c.event.spread || foes(c).length > 1 || !t) camWide(c, smooth); else camTwo(c, t, smooth); };

  /* ---------- a thing in flight ---------- */
  // carried from a to b over dur (an arc raises it by arc of the distance at its height), its light about it and its trail behind
  const MASSY = new Set(["orb", "billow", "glow", "splat", "flame", "dot", "spark"]);
  // the things with faces: the piece a script names, the solid it is and what it is made of (null: by its ramp)
  const HARD = { rock: ["rock", "stone"], crystal: ["gem", "frost"], shard: ["spear", "frost"], coin: ["coin", "gold"], seed: ["seed", "seedling"], ball: ["apple", "apple"], cube: ["cube", "salt"] };
  const hard = (tex, ramp) => { const h = HARD[tex]; return h && (ramp === "apple" ? ["apple", "apple"] : ramp === "white.h" ? ["cube", "salt"] : tex === "crystal" && ramp === "ice.c" ? ["rock", "frost"] : [h[0], ramp === "stone" ? "stone" : /^fairy/.test(ramp) ? "rose" : h[1]]); };
  // a flower on its way: petals set round its heart
  const flower = (e, pos, r, { dur = 400, delay = 0 } = {}) => { for (let i = 0; i < 6; i++) for (const [k, of] of [[1, "rose"], [.62, "fairy"]]) petalOf(e, of, pos, r * k, i / 6 * 6.283 + (k < 1 ? .5 : 0), { dur, delay }); };
  function fly(c, a, b, { tex = "orb", ramp = null, size = 18, dur = 360, arc = 0, spin = 0, face = false, rot = 0, trail = true, aspect = 1, occ = 0, emis = 1, delay = 0, alpha = 1, erode = 0, lit = false } = {}) {
    const e = c.e, sec = Math.max(.05, dur / 1000), dx = b[0] - a[0], dy = b[1] - a[1], dist = Math.hypot(dx, dy), of = ofRamp(ramp) || T(c);
    const g = arc ? 8 * arc * dist / (sec * sec) : 0, vx = dx / sec, vy = dy / sec - .5 * g * sec;
    const at = q => { const t = q * sec; return [a[0] + vx * t, a[1] + vy * t + .5 * g * t * t]; };
    sfx("shot", { type: T(c), dur, at: delay, pan: panAt(c, a) });
    if (MASSY.has(tex)) orbOf(e, of, at, size * (size < 26 ? .85 : .62), { dur, delay, tail: 3.6, spin: 3, fade: .97 });
    else {
      const h = hard(tex, ramp);
      if (trail) { const w = size * .5; orbOf(e, T(c), at, w * (h?.[0] === "spear" ? .26 : .8), { dur, delay, tail: h?.[0] === "spear" ? 9 : 5, spin: 3, fade: .95, z: 0 }); }
      if (h) { solidOf(e, h[0], h[1], at, size * (h[0] === "spear" ? .44 : .56), { dur, delay, spin: spin || 4, fade: .99 }); return e.after(dur + delay); }
      e.emit({ at: a, vel: [vx, vy], acc: [0, g], tex, ramp: ramp || `${T(c)}.h`, size: [size, size], aspect, life: dur, delay, spin, face, rot, occ, emis, alpha, erode, lit });
    }
    return e.after(dur + delay);
  }
  // a stream from a toward b: n pieces over `over`, each flying the distance in `travel`, spreading and growing as they go
  function stream(c, a, b, { n = 90, over = 600, travel = 300, spread = .12, tex = "flame", ramp = "fire", size = [8, 40], erode = .5, occ = 0, emis = 1, life = 1.25, drag = 0, spin = 0, rot = "rand", face = false, aspect = 1, delay = 0, alpha = 1, layer = 1, vj = 0, lit = false } = {}) {
    const e = c.e, ang = dirTo(a, b), dist = Math.hypot(b[0] - a[0], b[1] - a[1]), sp = dist / (travel / 1000), of = ofRamp(ramp);
    sfx("stream", { type: T(c), dur: over + travel * .5, at: delay, pan: panAt(c, a) });
    if (MASSY.has(tex) && of) {
      // one breath is one stream: the layers a script lays over each other were its heart and its smoke, and the matter has both
      if (!(e.lastStream && e.T - e.lastStream.T < 2 && Math.hypot(e.lastStream.b[0] - b[0], e.lastStream.b[1] - b[1]) < 4)) { e.lastStream = { T: e.T, b }; const end = Math.max(16, size[1] * .62), w = Math.max(9, end * .52); beamOf(e, of, a, b, { width: w, flare: end / w, dur: over + travel, reach: travel / (over + travel), tail: over / (over + travel), delay }); }
    } else e.emit({ n: Math.round(n * .7), at: a, dir: ang, arc: spread * 2, speed: [sp * .88, sp * 1.12], size, life: [travel * life * .9, travel * life * 1.1], over, tex, ramp, erode, occ, emis, drag, spin, rot, face, aspect, delay, alpha, layer, vj, lit, grow: true });
    return c.e.after(travel + delay);
  }
  // pieces falling from above onto a point, each in its turn, landing on it with their own debris
  function fallOn(c, at, { n = 4, tex = "rock", ramp = "stone", size = 30, dur = 420, gap = 110, spread = .4, slant = .25, occ = 1, emis = .1, spin = 4, land = null, type = "rock", trail = null, glowK = 0, aspect = 1, face = false, rot = 0, lit = true } = {}) {
    const e = c.e, H = e.H, s = size;
    const h = hard(tex, ramp), hr = s * (h?.[0] === "spear" ? .46 : .56), tilt = Math.atan2(1, slant);
    if (tex === "rock" || tex === "shard") for (let i = 0; i < n * 2; i++) { const k = rand(.20, .42), x = at[0] + rand(-1.1, 1.1) * s * 2, y = at[1] + rand(0, .9) * s; solidOf(e, h[0], h[1], q => [x - H * slant * (1 - q), y - H * 1.05 * (1 - q)], hr * k, { dur, delay: rand(0, gap * n), spin: spin * 1.6, layer: i % 2, ang: h[0] === "spear" ? tilt : null }); }
    for (let i = 0; i < n; i++) {
      const x = at[0] + rand(-spread, spread) * s * 2, y = at[1] + rand(-.2, .3) * s, from = [x - H * slant, y - H * 1.05], d = gap * i;
      const sec = dur / 1000, v = [(x - from[0]) / sec, (y - from[1]) / sec];
      sfx("fall", { dur, at: d, pan: panAt(c, [x, y]) }); sfx("impact", { type, p: .6, at: d + dur, pan: panAt(c, [x, y]) });
      const pos = q => [lerp(from[0], x, q), lerp(from[1], y, q)], of = MASSY.has(tex) ? ofRamp(ramp) || type : null;
      if (of) orbOf(e, of, pos, s * .55, { dur, delay: d, tail: 5, spin: 3 });
      else { if (trail || glowK) orbOf(e, trail ? ofRamp(trail[1]) || type : type, pos, s * .46, { dur, delay: d, tail: 4.5, z: 0 }); if (h) solidOf(e, h[0], h[1], pos, hr, { dur, delay: d, spin, fade: .99 }); else e.emit({ at: from, vel: v, tex, ramp, size: [s, s], aspect, life: dur, delay: d, occ, emis, spin, rot: face ? rot : "rand", face, lit }); }
      e.at(d + dur, () => { (land || (p => DEBRIS[type]?.(e, p, s * 1.6, .7)))([x, y], i); e.shake(.14); });
    }
    return e.after(dur + gap * (n - 1));
  }
  // pieces drawn round a point and turning, from r0 to r1 (shares of size), squashed by flat, rising by rise
  function orbit(c, at, size, { n = 10, r0 = .8, r1 = .5, turns = 1, flat = .45, dur = 800, tex = "glow", ramp = null, sz = 8, rise = 0, steps = 10, delay = 0, occ = 0, emis = 1, aspect = 1, face = false, lit = false, upright = false } = {}) {
    const e = c.e, seg = dur / steps;
    if (MASSY.has(tex)) { const m = Math.min(n, 6); for (let i = 0; i < m; i++) orbOf(e, ofRamp(ramp) || T(c), q => { const an = (i / m + q * turns) * Math.PI * 2, R = size * lerp(r0, r1, q); return [at[0] + Math.cos(an) * R, at[1] + Math.sin(an) * R * flat - rise * size * q]; }, Math.max(4, Math.min(size * .075, sz * .7)), { dur, delay: delay + i * 12, tail: 6, spin: 3 }); return e.after(dur + delay); }
    if (isToy(tex)) { for (let i = 0; i < n; i++) { const an = q => (i / n + q * turns) * Math.PI * 2; toyOf(e, tex, ramp, q => { const R = size * lerp(r0, r1, q); return [at[0] + Math.cos(an(q)) * R, at[1] + Math.sin(an(q)) * R * flat - rise * size * q]; }, sz * .6, { dur, delay: delay + i * 12, near: q => Math.sin(an(q)), ang: upright ? -Math.PI / 2 : q => Math.sin(q * 6 + i) * .3, face: q => .6 + .4 * Math.abs(Math.sin(an(q) * .5)) }); } return e.after(dur + delay); }
    for (let i = 0; i < n; i++) for (let j = 0; j < steps; j++) {
      const p0 = j / steps, p1 = (j + 1) / steps, a0 = i / n * Math.PI * 2, at0 = a0 + p0 * turns * Math.PI * 2, at1 = a0 + p1 * turns * Math.PI * 2;
      const q0 = [at[0] + Math.cos(at0) * size * lerp(r0, r1, p0), at[1] + Math.sin(at0) * size * lerp(r0, r1, p0) * flat - rise * size * p0];
      const q1 = [at[0] + Math.cos(at1) * size * lerp(r0, r1, p1), at[1] + Math.sin(at1) * size * lerp(r0, r1, p1) * flat - rise * size * p1];
      const front = Math.sin(at0) > 0;
      mat(e, { at: q0, vel: [(q1[0] - q0[0]) / seg * 1000, (q1[1] - q0[1]) / seg * 1000], tex, ramp: ramp || `${T(c)}.h`, size: [sz, sz], aspect, life: seg + 8, delay: delay + j * seg + i * 12, alpha: front ? 1 : .5, layer: front ? 1 : 0, occ, emis, face, rot: upright ? -Math.PI / 2 : face ? 0 : at0, lit, erode: tex === "billow" ? .4 : 0 });
    }
    return e.after(dur + delay);
  }
  // pieces jutting out of the floor under a point, standing a moment, breaking
  function pillars(c, t, { n = 5, tex = "shard", ramp = "chip", w = .22, h = .9, occ = 1, type = "rock" } = {}) {
    const e = c.e, [x, y] = B(c, t, 0), s = S(c, t);
    dust(e, [x, y], s * 1.2, 6);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2), px = x + off * s * .22, tall = s * h * (1 - Math.abs(off) * .14), lean = off * .2;
      const up = q => Math.max(.12, 1 - Math.pow(1 - clamp(q * 5), 3)), near = i % 2, r0 = tall * (near ? .36 : .50), fy = y + (near ? .10 : -.03) * s;
      solidOf(e, "spear", type === "ice" ? "frost" : "crag", q => { const r = r0 * up(q); return [px + Math.sin(lean) * r * 1.1, fy - Math.cos(lean) * r * 1.1]; }, r0, { grow: up, dur: 860, delay: Math.abs(off) * 45, spin: 0, ang: -Math.PI / 2 + lean, fade: .8, layer: near, z: 1 });
    }
    e.at(150, () => { DEBRIS[type]?.(e, [x, y - s * .3], s, .8); e.shake(.3); });
    return e.after(170);
  }
  // the user's picture moves on top of what it does
  const move = (c, key, chans, o) => (actorOf(c.stage, key) ? c.e.anim(actorOf(c.stage, key), chans, o) : Promise.resolve());
  const hop = (c, h = .3, dur = 560) => move(c, c.from, { y: [0, -S(c) * h, 0], sy: [1, 1.06, 1] }, { dur, eases: ["out2", "in2"] });
  // light of the type travelling with the user while it moves (a cloak of flames as it charges)
  // the sound of something sweeping through the air
  // (n, gap: a sweep that goes on is heard again every gap ms)
  const swish = (c, at, dur = 340, n = 1, gap = 60, from = 0) => { for (let i = 0; i < n; i++) sfx("swoosh", { dur, at: from + i * gap, pan: panAt(c, at) }); };
  const cloak = c => aura(c.stage, c.from, c.type, 1, 420);
  const gatherUp = (c, hold = 420) => (pre ? Promise.resolve() : Promise.all([charge(c.stage, c.from, c.type, hold), flashMon(c.stage, c.from, .3)]));
  // the light at the mouth as it lets go
  // (round 4: no white dot; it lit the user's face white before every shot)
  const muzzle = (c, at, size, dur = 400, ramp = null) => burstAt(c.e, ofRamp(ramp) || T(c), at, size * .42, { dur: Math.min(360, dur), rays: 0 });
  // a continuous splash where a stream or beam is hitting
  const splashOn = (c, at, t, dur, power = 1) => { const n = Math.max(1, Math.round(dur / 210)); for (let i = 0; i < n; i++) burstAt(c.e, T(c), at, S(c, t) * (.62 + .1 * power), { dur: 330, delay: i * dur / n, rays: .5 }); };
  /* ---------- the marks a blow of the body leaves, at the instant it lands ---------- */
  const thrust = (c, t, tex, { w = .5, h = w, from = .5, face = 0, ramp = "white.h", dur = 260, angle = null, alpha = 1 } = {}) => {
    const [bx, by] = BJ(c, t), s = S(c, t), a = angle ?? dirTo(A(c), [bx, by]), st = [bx - Math.cos(a) * s * from, by - Math.sin(a) * s * from], sec = dur * .4 / 1000;
    // the blow's own shape, thrown in made of its type's matter, as 포켓몬 챔피언스 throws a fist of fire or ice at the target
    void st; void alpha; void face; limbOf(c.e, ofRamp(ramp) && ramp !== "white.h" ? ofRamp(ramp) : T(c), { fist: 0, hand: 2, needle: c.id && /drill/.test(c.id) ? 4 : 3 }[tex] ?? 0, [bx, by], a, s * (tex === "needle" ? w * 1.5 : Math.max(w, h) * 2.1), { from: from * 1.4, dur: dur + 200 });
    // the blow's own light: its type round the fist, streaks of its speed behind it
    mat(c.e, { n: 8, at: st, r: s * h * .5, vel: [(bx - st[0]) / sec * .3, (by - st[1]) / sec * .3], tex: "streak", ramp: T(c), face: true, rot: a, size: [3, 2], aspect: [10, 18], life: 200, alpha: .8 });
    if (T(c) === "fire") c.e.at(dur * .35, () => fire(c.e, [bx, by], s, 6, { r: .42, size: [.2, .46] }));
    // (round 3: no glow for the pale types, whose glow is a white sheet over the target)
    if (!["steel", "normal", "flying", "ice"].includes(T(c))) mat(c.e, { at: [bx, by], tex: "glow", ramp: `${T(c)}.m`, size: [s * .3, s * 1.1], life: dur, delay: dur * .35, alpha: .16, grow: true });
    if (tex !== "needle") impact(c, t, .8);
  };
  // the instant a body meets a body: lines of force converge on the point, a star of the type bursts from it, the air rings out
  const impact = (c, t, p = 1) => {
    const e = c.e, at = BJ(c, t), s = S(c, t), ty = T(c);
    for (let i = 0; i < 14; i++) { const ang = around(14, i, .15), r = s * rand(.9, 1.3), st = [at[0] + Math.cos(ang) * r, at[1] + Math.sin(ang) * r * .85]; mat(e, { at: st, vel: [(at[0] - st[0]) / .12, (at[1] - st[1]) / .12], tex: "streak", ramp: ["flying", "steel", "ice", "rock"].includes(ty) ? `${ty}.d` : `${ty}.m`, face: true, size: [3.4, 2], aspect: [14, 22], life: 120, alpha: .9 }); }
    // (2026-11-07 round 3: the star and the debris are the landing's own, burst() in stageFx; drawn here too they stacked two stars and
    // two sprays on one point into a white blob. The contact keeps its converging lines, crescents of force and the bent air)
    // (round 4: no crescent of force; a big C of the type's colour stood round the body after every blow, a sign, not a blow)
    e.at(90, () => shock(e, at, s * 2.8 * p, { dur: 460 }));
  };
  const MARKS = {
    body: (c, t) => impact(c, t, 1),
    // Cross Chop (Scarlet and Violet): two great orange blades come in from either side and cross on it
    cross: (c, t) => { const at = B(c, t), s = S(c, t), [b0, b1] = bladeOf(T(c)); for (const [a, d] of [[.75, 0], [Math.PI - .75, 60]]) { slashStrip(c.e, at, a, s * 2.3, { color: b0, width: 40, dur: 340, curve: .08, delay: d, mode: 0 }); slashStrip(c.e, at, a, s * 2.1, { color: b1, width: 10, dur: 320, curve: .08, delay: d + 20 }); } },
    axe: (c, t) => { const [b0, b1] = bladeOf(T(c)); slashStrip(c.e, B(c, t), Math.PI / 2 - .2, S(c, t) * 1.8, { color: b0, width: 26, dur: 280, curve: .1, mode: 0 }); slashStrip(c.e, B(c, t), Math.PI / 2 - .2, S(c, t) * 1.7, { color: b1, width: 9, dur: 260, curve: .1 }); pillars(c, t, { n: 4, h: .7, ramp: "chip" }); },
    chop: (c, t) => {
      const at = B(c, t), s = S(c, t), [b0, b1] = bladeOf(T(c));
      slashStrip(c.e, at, Math.PI / 2 + .25, s * 1.6, { color: b0, width: 26, dur: 260, curve: .05, mode: 0 }); slashStrip(c.e, at, Math.PI / 2 + .25, s * 1.5, { color: b1, width: 8, dur: 240, curve: .05 });
      // Brick Break (Scarlet and Violet): the chop breaks something unseen, pale blue panes of glass fly apart round it
      if (c.id === "brickbreak") c.e.at(120, () => { mat(c.e, { n: 16, at, r: s * .25, tex: "shard", lit: true, ramp: "ice.c", speed: [s * 1.6, s * 3.2], drag: 2.4, acc: [0, s * 2], rot: "rand", spin: [-7, 7], size: [[s * .08, s * .16], s * .05], aspect: .55, life: [500, 800], occ: .7, emis: .5 }); glints(c.e, at, s, 6, "ice.h", { r: .5 }); });
    },
    fist: (c, t) => thrust(c, t, "fist", { w: .42, h: .37, face: 0, from: .7 }),
    hammer: (c, t) => { thrust(c, t, "fist", { w: .5, h: .42, from: 1, angle: Math.PI / 2, dur: 300 }); c.e.shake(.4); },
    palm: (c, t) => thrust(c, t, "hand", { w: .4, h: .44, from: .5 }),
    // a kick is the sweep of it: a broad arc of its matter cutting round through the target
    kick: (c, t) => { const at = BJ(c, t), s = S(c, t), g = actorOf(c.stage, c.from)?.own ? 1 : -1; slashOf(c.e, T(c), at, g > 0 ? -.35 : Math.PI + .35, s * 2.2, { thick: .40, dur: 380, curve: .28 }); impact(c, t, 1); },
    knee: (c, t) => { const at = BJ(c, t), s = S(c, t); slashOf(c.e, T(c), at, -Math.PI / 2 + .3, s * 1.8, { thick: .34, dur: 340, curve: .2 }); impact(c, t, .9); },
    horn: (c, t) => thrust(c, t, "needle", { w: .9, h: .2, from: .9, dur: 260 }),
    sting: (c, t) => thrust(c, t, "needle", { w: .7, h: .12, from: .8, dur: 220, ramp: `${T(c)}.h` }),
    beak: (c, t) => { thrust(c, t, "needle", { w: .55, h: .18, from: .6, dur: 240 }); if (c.id === "beakblast") { const at = B(c, t), s = S(c, t); fire(c.e, at, s * 1.2, 14, { r: .4, size: [.2, .46] }); DEBRIS.fire(c.e, at, s, 1); } },
    drill: (c, t) => {
      swish(c, B(c, t));
      // Drill Peck, Drill Run (Scarlet and Violet): a cone of spiralling stripes, silver (earth for Ground), turning into the target
      const at = B(c, t), s = S(c, t);
      thrust(c, t, "needle", { w: .9, h: .26, from: .9, dur: 300 }); orbit(c, at, s, { n: 8, r0: .5, r1: .2, turns: 1.4, flat: .9, dur: 300, tex: "streak", ramp: T(c), sz: 4, aspect: 6 }); sparks(c.e, at, 14, T(c), { speed: [s * 3, s * 6], len: [10, 20] }); },
    head: (c, t) => { const at = B(c, t, .6), s = S(c, t); mat(c.e, { at, tex: "spark", ramp: T(c), size: [s * .3, s * 1.4], life: 280, rot: "rand", grow: true }); mat(c.e, { n: 5, at, r: s * .3, tex: "star", lit: true, ramp: `${T(c)}.h`, speed: [s, s * 2.2], drag: 3, size: [s * .1, s * .04], rot: "rand", spin: [-6, 6], life: 600, occ: .5, emis: .8 }); },
    slam: (c, t) => { mat(c.e, { at: B(c, t), tex: "star", ramp: "white", size: [S(c, t) * .3, S(c, t) * 1.3], life: 300, rot: "rand", grow: true }); c.e.shake(.4); },
    tail: (c, t) => { const at = B(c, t), s = S(c, t), [b0, b1] = bladeOf(T(c)); slashStrip(c.e, at, -.3, s * 1.9, { color: b0, width: 32, dur: 340, curve: .35, mode: 0 }); slashStrip(c.e, [at[0], at[1] + s * .1], -.2, s * 1.6, { color: b1, width: 10, dur: 320, curve: .35, delay: 40 }); sparks(c.e, at, 10, T(c), { speed: [s * 3, s * 6], len: [10, 18] }); },
    // a lash comes down over it in one long arc
    whip: (c, t) => { swish(c, B(c, t)); const at = B(c, t), s = S(c, t), g = actorOf(c.stage, c.from)?.own ? 1 : -1; slashOf(c.e, T(c), [at[0] - g * s * .1, at[1] - s * .1], g > 0 ? .55 : Math.PI - .55, s * 2.6, { thick: .26, dur: 420, curve: .24 }); if (T(c) === "fire") c.e.at(300, () => fire(c.e, at, s, 12, { r: .3, size: [.14, .3] })); },
    wing: (c, t) => { const at = BJ(c, t), s = S(c, t), [b0, b1] = bladeOf(T(c) === "steel" ? "steel" : "flying"); for (const sg of [-1, 1]) { slashStrip(c.e, at, sg * .5, s * 1.6, { color: b0, width: 24, dur: 300, curve: .3, delay: sg > 0 ? 60 : 0, mode: 0 }); slashStrip(c.e, at, sg * .5, s * 1.5, { color: b1, width: 7, dur: 280, curve: .3, delay: sg > 0 ? 60 : 0 }); } DEBRIS.flying(c.e, at, s, .6); },
    pincer: (c, t) => { const at = B(c, t), s = S(c, t); for (const sg of [-1, 1]) mat(c.e, { at: [at[0], at[1] + sg * s * .55], vel: [0, -sg * s * 3.4], drag: 9, tex: "crescent", lit: true, ramp: T(c) === "water" ? "water.m" : `${T(c)}.m`, size: [s * .45, s * .45], aspect: 2.2, rot: sg > 0 ? Math.PI : 0, life: 380, occ: .9, emis: .3 }); if (T(c) === "water") c.e.at(150, () => splash(c.e, at, s, 1.2)); },
    arms: (c, t) => { const at = B(c, t), s = S(c, t); slashStrip(c.e, at, 0, s * 2, { color: COL(c), width: 30, dur: 340, curve: .45, mode: 0 }); slashStrip(c.e, at, Math.PI, s * 2, { color: COL(c), width: 30, dur: 340, curve: .45, delay: 90, mode: 0 }); DEBRIS[T(c)]?.(c.e, at, s, .8); },
    bone: (c, t) => { const at = B(c, t), s = S(c, t); mat(c.e, { at: [at[0] - s, at[1] - s * .3], vel: [s * 5, s * 1.5], tex: "bone", lit: true, ramp: "chip", size: [s * .42, s * .42], aspect: 1.7, spin: 22, life: 200, occ: 1, emis: .25 }); },
    brawl: (c, t) => { const at = B(c, t), s = S(c, t); mat(c.e, { n: 12, at, r: s * .35, tex: "billow", lit: true, ramp: "fairy.m", vel: () => [rand(-30, 30), rand(-20, 10)], size: [[s * .28, s * .38], [s * .44, s * .6]], life: [700, 1000], erode: .45, rot: "rand", occ: .85, emis: .12, alpha: .8, grow: true }); ["star", "heart", "fist", "star", "heart", "fist", "star", "heart"].forEach((tex, i) => mat(c.e, { at: [at[0] + rand(-.45, .45) * s, at[1] + rand(-.4, .25) * s], tex, lit: true, ramp: tex === "heart" ? "fairy.m" : tex === "star" ? "gold.c" : "white.h", size: [s * .12, s * .3], life: 360, delay: i * 70, rot: rand(-.3, .3), occ: .5, emis: .8, grow: true })); glints(c.e, at, s, 10, "fairy.h", { r: .6, over: 500 }); },
    throw: (c, t) => { const s = S(c, t); move(c, t, { y: [0, -s * .6, 0, 0], rot: [0, -.5, .1, 0], sy: [1, 1, .9, 1] }, { dur: 720, at: [0, .4, .62, 1], eases: ["out", "in2", "out"] }); c.e.at(450, () => { stamp(c.e, B(c, t, 0), s, 1); c.e.shake(.5); }); },
  };
  const OWN_MARK = { fang: "fang", claw: "claw", slash: "slash", cross: null, axe: null, wing: null };

  /* ---------- verbs: a blow in person ---------- */
  // over it from above (Fly, Bounce, Flying Press): it rises out of the picture and comes down on the target
  async function dropOnto(c, t) {
    const e = c.e, s = S(c), [ax, ay] = A(c), [bx, by] = B(c, t), H = e.H;
    if (reduced()) return lunge(c.stage, c.from, t, c.type);
    move(c, c.from, { y: [0, -H * 1.2, -H * 1.2, by - ay - H * .4, by - ay, 0, 0], x: [0, 0, bx - ax, bx - ax, bx - ax, 0, 0], alpha: [1, 1, 0, 1, 1, 0, 1] }, { dur: 1100, at: [0, .28, .3, .44, .58, .6, 1], eases: ["in2", "linear", "linear", "in2", "linear", "linear"] });
    camUser(c, 1.1, .2);
    e.at(320, () => camOn(c, t, 1.12, .3));
    await after(c, 640);
    stamp(e, B(c, t, 0), S(c, t), 1.3); e.shake(.6); (DEBRIS[T(c)] || DEBRIS.normal)(e, B(c, t, .2), S(c, t), .8);
  }
  // under the ground or a shadow (Dig, Dive, Phantom Force, Sucker Punch): it sinks and comes up at the target
  async function underneath(c, t, shadow) {
    const e = c.e, s = S(c), [ax, ay] = A(c), [bx, by] = B(c, t), kind = shadow ? "shadow" : T(c) === "water" ? "spray" : "dust";
    if (reduced()) return lunge(c.stage, c.from, t, c.type);
    smoke(e, A(c, 0), s, 6, { ramp: kind, rise: 20 });
    const dx = (bx - ax) * .82, dy = (by - ay) * .82;
    move(c, c.from, { sy: [1, .1, .1, 1, 1, 1, 1], alpha: [1, 0, 0, 1, 1, 0, 1], x: [0, 0, dx, dx, dx, 0, 0], y: [0, 0, dy, dy, dy, 0, 0] }, { dur: 980, at: [0, .2, .28, .42, .7, .8, 1], eases: ["in2", "linear", "out", "linear", "in2", "linear"] });
    e.at(230, () => camOn(c, t));
    await after(c, 300);
    smoke(e, B(c, t, 0), S(c, t), 6, { ramp: kind, rise: 40 });
    await after(c, 160);
  }
  D.hit = async (c, a) => {
    if (c.id === "aquajet" && aim(c) && c.frame) return aquaJet(k, c, aim(c));
    const t = aim(c);
    if (!t) return false;
    const mark = a.noun || "body", n = Math.max(1, a.opts.multi || 1), e = c.e;
    // Beak Blast (Scarlet and Violet): the beak heats red-hot first, and the blow goes off in a burst of flame
    if (a.has("gather")) { camUser(c, 1.16); await (c.id === "beakblast" ? Promise.all([charge(c.stage, c.from, "fire", 520), move(c, c.from, { rimR: [1, 1], rimG: [.45, .45], rimB: [.15, .15], rimA: [0, .9, .7] }, { dur: 520 })]) : gatherUp(c)); }
    if (a.has("bow")) await move(c, c.from, { y: [0, S(c) * .06, 0], sy: [1, .88, 1] }, { dur: 420, ease: "inout" });
    if (a.has("flex")) await D.flex(c, a, true);
    if (a.has("rage")) { const [x, y] = A(c, .85), s = S(c); mat(e, { at: [x + s * .22, y], tex: "cross", ramp: "fire.h", size: [s * .1, s * .3], life: 520, grow: true }); move(c, c.from, { rimR: [1, 1], rimG: [.2, .2], rimB: [.15, .15], rimA: [0, .95, .6] }, { dur: 500 }); mat(e, { n: 12, at: A(c, .05), r: [s * .4, s * .05], tex: "streak", ramp: "recall", vel: () => [rand(-6, 6), -rand(s * 1.4, s * 2.2)], face: true, size: [3, 2], aspect: [10, 18], life: [260, 380], over: 300 }); await after(c, 220); }
    if (a.has("leaves")) { const [x, y] = A(c), s = S(c); mat(e, { n: 14, at: [x, y], tex: "leaf", ramp: "grass.m", speed: [s * 1.2, s * 2], drag: 2, rot: "rand", spin: [-8, 8], size: [s * .14, s * .14], aspect: 1.9, life: 700, occ: .8 }); }
    if (a.has("wrap") || a.has("zap")) {
      // the rush is heard all the way in: water pouring past, electricity crackling
      if (T(c) === "water") swish(c, A(c), 260, a.has("fast") ? 7 : 11);
      if (T(c) === "electric") for (let i = 0; i < 11; i++) sfx("zap", { dur: 160, at: i * 60, type: "electric", pan: panAt(c, A(c)) });
      if (a.has("gather")) sfx("aura", { type: T(c), dur: 420, pan: panAt(c, A(c)) }); else { cloak(c); await after(c, 100); }
    }
    if (a.has("dance")) await D.dance(c, a, true);
    if (a.has("above")) await dropOnto(c, t);
    else if (a.has("burrow") || a.has("shadow")) await underneath(c, t, a.has("shadow"));
    else {
      if (a.has("jump") || a.has("stomp")) hop(c, a.has("stomp") ? .2 : .34, 640);
      if (a.has("spin") || a.has("roll")) move(c, c.from, { rot: [0, Math.PI * 2 * (actorOf(c.stage, c.from)?.own ? -2 : 2)] }, { dur: 600, ease: "inout" });
      if (a.has("glide")) { const [x, y] = A(c, 0); mat(e, { n: 10, at: [x, y], r: S(c) * .3, tex: "leaf", ramp: "grass.m", vel: () => [rand(-20, 20), -rand(10, 40)], spin: [-6, 6], size: [10, 10], aspect: 1.9, life: 600, over: 300, occ: .8 }); }
      await lunge(c.stage, c.from, t, c.type, { quick: a.has("fast") || c.event.priority > 0, short: c.blocked(t), wrap: a.has("wrap") || a.has("zap") });
    }
    const hits = live(c, t);
    for (let i = 0; i < n; i++) {
      if (i) await after(c, 120);
      const sj = S(c, t); c.jit = n > 1 ? [rand(-.32, .32) * sj, rand(-.38, .22) * sj] : null;
      if (hits && MARKS[mark]) MARKS[mark](c, t);
      if (n > 1) (e.burstAt ||= new Map()).set(t, performance.now());
      c.jit = null;
      if (i < n - 1 && hits) { const at = B(c, t), s = S(c, t); mat(e, { at: [at[0] + rand(-.3, .3) * s, at[1] + rand(-.3, .2) * s], tex: "spark", ramp: `${T(c)}.m`, size: [s * .15, s * .6], life: 220, rot: "rand", grow: true }); k.hit(c.stage, t, { share: .15 }); e.shake(.12); }
    }
    landAll(c, { mark: OWN_MARK[mark] === undefined ? undefined : OWN_MARK[mark], power: a.has("wrap") || a.has("above") || mark === "hammer" ? 1.15 : 1, flash: O(a, "f", undefined) });
    if (!hits) return;
    const s = S(c, t);
    linger(c, B(c, t), s, O(a, "r", 0), O(a, "k", 1));
    if (a.has("stomp") || a.has("jump") || mark === "hammer") { stamp(e, B(c, t, 0), s, a.has("stomp") || mark === "hammer" ? 1.2 : .9); e.shake(a.has("stomp") ? .5 : .35); }
    if (a.has("item")) { const [x, y] = B(c, t), sg = actorOf(c.stage, t)?.own ? -1 : 1; mat(e, { at: [x, y], vel: [sg * s * 2, -s * 2.4], acc: [0, s * 7], tex: "seed", lit: true, ramp: "apple", size: [s * .2, s * .2], life: 700, spin: 10, occ: .9, emis: .3 }); glints(e, [x, y], s, 4, "glint", { r: .3 }); }
    if (a.has("drain")) flowBack(c, t, 10);
    if (a.has("low")) { const [x, y] = B(c, t, 0); sparks(e, [x, y], 10, T(c), { dir: 0, arc: .3, speed: [s * 4, s * 6], len: [12, 20] }); }
    if (a.has("back")) { const a0 = A(c), b0 = B(c, t); orbs(e, b0, a0, c.type, { n: 10, dur: 300, over: 160, wave: .05, size: 6 }); }
  };
  const flowBack = (c, t, n = 14) => orbs(c.e, B(c, t), A(c), "grass", { n: n + 8, dur: 560, over: 340, wave: .16, size: 10 * U(c) });
  // two hands clap at the target (Fake Out, Encore, Helping Hand)
  D.clap = async c => {
    const t = aim(c) || c.from, e = c.e;
    const [x, y] = B(c, t, .55), s = Math.max(S(c, t), 60), hit = c.event.category === "Physical";
    // two great hands of light come in from either side and clap together before it; the user does not run in (a lunge read as a tackle)
    camOn(c, t);
    for (const sg of [-1, 1]) limbOf(e, "gold", 2, [x + sg * s * .36, y], sg > 0 ? Math.PI - .12 : .12, s * 1.15, { from: .8, dur: 520 });
    await after(c, 200);
    burstAt(e, "gold", [x, y], s * (hit ? .62 : .45), { dur: 420, z: 2 });
    // Fake Out as Scarlet and Violet draw it: at the clap, a startle of yellow jags bursting out of the point between the palms
    if (hit) for (let i = 0; i < 7; i++) { const a0 = around(7, i, .2), r0 = s * .2, r1 = s * rand(.65, .95); boltStrip(e, [x + Math.cos(a0) * r0, y + Math.sin(a0) * r0], [x + Math.cos(a0) * r1, y + Math.sin(a0) * r1], { color: "#FFE14A", width: 5, dur: 300, depth: .28, forks: 0, delay: i * 6 }); }
    glints(e, [x, y], s, 7, "glint", { r: .6, over: 260 });
    shock(e, [x, y], s * 1.4);
    e.shake(.25);
    if (c.targets.length) landAll(c, { shards: hit });
  };
  // a body coiled round the target squeezes it (Bind, Wrap, Octolock)
  // a body coiled round the target squeezes it: a rope of a tail (Bind, Wrap), an arm with its suckers (Octolock), a great hand (Crush Grip)
  D.squeeze = async c => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, arm = c.id === "octolock", grip = c.id === "crushgrip";
    if (!grip) await lunge(c.stage, c.from, t, c.type, { short: true });
    const [x, y] = B(c, t), s = S(c, t);
    if (grip) for (const sg of [-1, 1]) limbOf(e, T(c), 2, [x + sg * s * .22, y], sg > 0 ? Math.PI - .2 : .2, s * 1.5, { from: .9, dur: 760 });
    else coilOf(e, arm ? "arm" : c.id === "firespin" ? "fire" : "rope", [x, y + s * .04], s * .50, { turns: arm ? 2.6 : 3, width: arm ? .20 : .15, style: arm ? 1 : 0, dur: 1060, squeeze: q => 1 - .20 * clamp((q - .26) * 9) + .05 * clamp((q - .42) * 8) - .05 * clamp((q - .55) * 9) });
    move(c, t, { sx: [1, 1, .84, .92, .86, 1], sy: [1, 1, 1.07, 1.03, 1.06, 1] }, { dur: 1000 });
    e.at(380, () => { burstAt(e, T(c), [x, y], s * .5, { dur: 340, p: .7, layer: 0 }); e.shake(.2); });
    await after(c, 380);
    landAll(c, { shards: c.event.category !== "Status" });
  };
  // jaws shut on the target's feet (Snap Trap, Grass Knot)
  D.trap = async c => {
    // Grass Knot: thick vines lash up out of the floor round its feet; Snap Trap: steel jaws snap shut on them
    const t = aim(c);
    if (!t) return false;
    const [x, y] = B(c, t, .05), s = S(c, t), grass = T(c) === "grass", elec = T(c) === "electric", e = c.e;
    if (grass) { swish(c, [x, y], 600, 5, 50); for (let i = 0; i < 5; i++) vineOf(e, "vine", [x + (i - 2) * s * .21, y + (i % 2 ? .03 : .09) * s], s * rand(.75, 1.0), { unit: s * .55, sway: .26, width: .085, dur: 900, delay: i * 40, layer: i % 2, ang: -(i - 2) * .12 }); driftOf(e, "leaf", "vine", [x, y - s * .3], s, { n: 8, burst: .7, fall: .5, size: .09, over: 60, delay: 200, dur: 900 }); }
    else if (elec) {
      swish(c, [x, y], 760);
      // Thunder Cage (Regieleki): crackling golden-yellow electric prison bars + top & bottom rings closing around the target
      const cy = B(c, t, .45)[1];
      for (let i = 0; i < 6; i++) {
        const ang = i / 6 * Math.PI * 2, bx = x + Math.cos(ang) * s * .56;
        boltStrip(e, [bx, cy - s * .68], [bx, cy + s * .52], { color: "#FFE84A", width: 7, dur: 740, delay: i * 28, jagged: s * .06 });
      }
      for (const ry of [cy - s * .62, cy + s * .46]) {
        for (let i = 0; i < 6; i++) { const p = k => [x + Math.cos(k / 6 * Math.PI * 2) * s * .56, ry + Math.sin(k / 6 * Math.PI * 2) * s * .15]; boltOf(e, "electric", p(i), p(i + 1), { width: 5, dur: 740, delay: 60 + i * 28, depth: .10, forks: 0 }); }
      }
      sparks(e, [x, cy], 22, "electric", { speed: [s * 1.8, s * 4.5], len: [10, 18] });
      e.shake(.25);
    }
    else jawOf(e, "steel", [x, y - s * .12], s * 1.15, { dur: 760 });
    await after(c, 240);
    stamp(e, [x, y], s, .6);
    move(c, t, { rot: [0, -.15, 0], y: [0, s * .04, 0] }, { dur: 520 });
    landAll(c);
  };
  // the target's own item rises, glows and strikes it (Poltergeist)
  D.possess = async c => {
    // Poltergeist: a shadow takes the target's own thing; it rises, glowing violet, and strikes it
    const t = aim(c);
    if (!t) return false;
    const [x, y] = B(c, t), s = S(c, t), e = c.e;
    darken(c.stage, .45, 900);
    camOn(c, t);
    vortexOf(e, "shadow", B(c, t, 0), s * .62, s * 1.25, { dur: 900, layer: 0, a: .9 });
    // it lifts off the target in a wide turn, wrapped in ghost light, hangs over it and comes down
    const g = actorOf(c.stage, t)?.own ? -1 : 1, path = q => { const u = clamp(q / .68), v = clamp((q - .68) / .32), an = u * 5.2, p = [x + g * Math.cos(an) * s * .62, y + s * .30 - u * s * .95 + Math.sin(an) * s * .12]; return [lerp(p[0], x, v * v), lerp(p[1], y, v * v)]; };
    orbOf(e, "ghost", path, s * .20, { dur: 640, tail: 5, spin: 3 });
    solidOf(e, "gem", "hexed", path, s * .15, { dur: 640, spin: 7, glow: .6, z: 3, fade: .99 });
    e.at(620, () => { burstAt(e, "ghost", [x, y], s * .9, { dur: 480 }); e.shake(.2); });
    await after(c, 620);
    landAll(c);
  };

  /* ---------- verbs: from afar ---------- */
  // a projectile's look: its picture, its type when it is not the move's, its scale and how it flies
  /* 2026-11-06 remake: matter is lit (a stone has its faces, a drop its gloss), an energy is a lit sphere with its halo */
  const M = { lit: true, glowK: 0, core: false };
  const SHOT = {
    seed: ["seed", "grass", 1.4, { ...M, ramp: "leaf.c", occ: 1, emis: .2, trail: false }], rock: ["rock", "rock", 1.3, { ...M, occ: 1, spin: 8, trail: false, ramp: "stone" }], boulder: ["rock", "rock", 2.8, { ...M, occ: 1, spin: 5, arc: .2, trail: false, ramp: "stone" }],
    ice: ["crystal", "ice", 1.9, { ...M, ramp: "ice.c", occ: .85, emis: .4, spin: 6, trailRamp: "ice.h" }], shard: ["shard", "ice", 1.2, { ...M, ramp: "ice.c", occ: .85, emis: .4, face: true, rot: Math.PI / 2, aspect: .45, trailRamp: "ice.h" }], icicle: ["shard", "ice", 1.8, { ...M, ramp: "ice.c", occ: .85, emis: .4, face: true, rot: Math.PI / 2, aspect: .4, trailRamp: "ice.h" }],
    needle: ["needle", null, 2, { face: true, aspect: 4, lit: true, occ: .5, emis: .8, glowK: 1.4, core: false }], dart: ["needle", "dragon", 1.8, { face: true, aspect: 4, lit: true, occ: .6, emis: .5, glowK: 1.2, core: false, ramp: "dragon.m" }], arrow: ["needle", null, 2, { face: true, aspect: 5, lit: true, occ: .7, emis: .4, glowK: 1, core: false }],
    scale: ["scale", null, 1.7, { ...M, spin: 14, ramp: "dragon.m", occ: 1, emis: .35, glowK: .9, trailRamp: "dragon.h" }], orb: ["orb", null, 1.5, { lit: true, occ: .3, glowK: 2 }], fireball: ["billow", "fire", 2.2, { lit: true, glowK: 1.6, core: false, trailTex: "billow", trailLit: true, trailRamp: "fire.b", ramp: "fire.c", erode: .15, occ: .4, emis: 1 }],
    item: ["seed", "normal", 2.4, { ...M, arc: .3, spin: 10, ramp: "apple", occ: 1, emis: .2, trail: false }], bouquet: ["flower", "grass", 2.8, { ...M, spin: 6, ramp: "fairy.m", occ: 1, emis: .3 }], garbage: ["billow", "poison", 2.2, { ...M, occ: 1, arc: .2, ramp: "toxic.c", emis: .2, trail: false }],
    salt: ["crystal", "rock", 1.9, { ...M, ramp: "white.h", occ: 1, emis: .2, spin: 5, trail: false }], apple: ["ball", "grass", 2.4, { ...M, occ: 1, emis: .1, ramp: "apple", trail: false }], star: ["star", null, 1.4, { lit: true, spin: 10, occ: .4, glowK: 1.4, core: false }],
    leaf: ["leaf", "grass", 1.4, { ...M, spin: 10, aspect: 1.9, occ: 1, emis: .2, ramp: "leaf.c", trailRamp: "grass.h" }], feather: ["feather", "flying", 1.3, { ...M, spin: 4, aspect: 2.2, occ: 1, emis: .2, ramp: "white.h", trail: false }], bubble: ["bubble", "water", 1.4, { ...M, ramp: "water.l", occ: .9, emis: .4, trail: false }],
    mud: ["billow", "ground", 2.2, { ...M, occ: 1, emis: .05, ramp: "earth", trail: false }], shell: ["orb", "poison", 2.2, { lit: true, occ: .45, emis: .9, glowK: 1.3, core: false, ramp: "toxic.c", trailRamp: "toxic.h", trailTex: "billow", trailLit: true }], coin: ["coin", "steel", 1, { ...M, ramp: "gold.c", spin: 12, occ: 1, emis: .4, trail: false }],
    comet: ["orb", "dragon", 2.4, { lit: true, occ: .3, glowK: 2.4, core: false, trailTex: "billow", trailLit: true, trailRamp: "dragon.m" }], water: ["drop", "water", 1.6, { ...M, face: true, rot: -Math.PI / 2, aspect: .72, ramp: "water.l", occ: .9, emis: .4, trailRamp: "foam" }],
  };
  D.shoot = async (c, a) => {
    const t = aim(c), e0 = c.e;
    if (!t) return false;
    // Infernal Parade (Scarlet and Violet): its fireballs are ghost-fire, violet and blue, not orange
    const ghostFire = c.id === "infernalparade" ? { ramp: "ghost.h", trailRamp: "ghost" } : null;
    const [tex, type, scale, o0] = (a.noun === "star" && T(c) === "water" ? ["star", "water", 2.2, { ...M, ramp: "water.l", spin: 14, occ: .85, emis: .5, trailRamp: "water" }] : c.id === "clearsmog" ? ["billow", "poison", 2.4, { ...M, arc: .2, ramp: e0.light ? "smoke.l" : "steam", occ: .9, emis: .15, erode: .3, trail: false }] : SHOT[a.noun]) || SHOT.orb, o = ghostFire ? { ...o0, ...ghostFire } : o0, n = Math.max(1, a.count || 1), e = c.e, ty = ghostFire ? "ghost" : type || T(c);
    const size = 19 * U(c) * scale * (a.has("big") ? 1.5 : 1), dur = a.opts.t ? Math.max(160, a.opts.t - (Math.max(1, a.count) - 1) * 90) : a.has("fast") ? 240 : 400 + (a.has("big") ? 120 : 0);
    camUser(c, 1.12, .25);
    muzzle(c, mouth(c), size * 3, 260, `${ty}.h`);
    if (a.opts.c) await charge(c.stage, c.from, c.type, a.opts.c); else await after(c, 160);
    camFor(c, .32);
    let first = null;
    // Salt Cure: a handful of crystals, not one
    if (a.noun === "salt") { const b = endOf(c, t), a0 = mouth(c), s = S(c, t); for (let i = 0; i < 9; i++) { const jx = rand(-.3, .3) * s, jy = rand(-.3, .3) * s; solidOf(e, "cube", "salt", q => [lerp(a0[0], b[0] + jx, q), lerp(a0[1], b[1] + jy, q) - Math.sin(q * 3.14) * s * .15], size * rand(.16, .34), { dur, delay: rand(0, 70), spin: 6, fade: .99 }); } }
    for (let i = 0; i < n; i++) {
      const tt = c.targets.length > 1 ? c.targets[i % c.targets.length] : t, b = endOf(c, tt), s = S(c, tt), j = n > 1 ? [rand(-.25, .25) * s, rand(-.2, .2) * s] : [0, 0];
      if (tex === "flower") { const a0 = mouth(c), pos = q => [lerp(a0[0], b[0], q), lerp(a0[1], b[1], q) - Math.sin(q * 3.14) * s * .25]; sfx("shot", { type: ty, dur, pan: panAt(c, a0) }); flower(e, pos, s * .30, { dur }); orbOf(e, "fairy", pos, s * .13, { dur, tail: 5, z: 1 }); e.at(dur, () => { burstAt(e, "fairy", b, s * .7, { dur: 420 }); driftOf(e, "petal", "rose", b, s, { n: 22, burst: .95, fall: .75, size: .085, dur: 1300, over: 40 }); if (live(c, tt)) { DEBRIS[ty]?.(e, B(c, tt), s, .5); e.shake(.1); } }); first ??= after(c, dur); continue; }
      const p = fly(c, mouth(c), [b[0] + j[0], b[1] + j[1]], { tex, size, dur, arc: (o.arc || 0) + (a.has("arc") ? .25 : 0), ramp: o.ramp || (["steel", "ice", "flying", "rock"].includes(ty) ? `${ty}.d` : `${ty}.h`), trailRamp: o.trailRamp || `${ty}.m`, trailTex: o.trailTex, trailLit: o.trailLit, spin: o.spin || 0, face: o.face, rot: o.rot || 0, aspect: o.aspect || 1, occ: o.occ || 0, emis: o.emis ?? (o.occ ? .2 : 1), delay: i * 90, trail: o.trail !== false, erode: o.erode || 0, lit: o.lit, glowK: o.glowK ?? 2.4, core: o.core ?? true });
      // Shell Side Arm (Sword and Shield): the shot bursts into a spatter of violet poison over the target
      e.at(dur + i * 90, () => { if (live(c, tt)) { (e.burstAt ||= new Map()).set(tt, performance.now()); if (a.noun === "shell") { mat(e, { at: B(c, tt), tex: "splat", ramp: "toxic.c", size: [s * .4, s * 1.5], rot: rand(0, 6), life: 520, occ: .9, emis: .25, lit: true, grow: true }); smoke(e, B(c, tt, .1), s * 1.2, 6, { ramp: "toxic", alpha: .6, rise: 24, spread: .5 }); } if (c.id === "clearsmog") smoke(e, B(c, tt, .2), s * 1.5, 10, { ramp: e.light ? "smoke.l" : "steam", alpha: .75, rise: 20, spread: .6 }); DEBRIS[ty]?.(e, B(c, tt), s, .6); mat(e, { at: B(c, tt), tex: "spark", ramp: ty === "normal" ? "gold" : `${ty}.m`, size: [s * .2, s * 1.1], rot: rand(0, 3), life: 200, grow: true }); if (n > 1) k.hit(c.stage, tt, { share: .1 }); e.shake(.1); } });
      first ??= p;
    }
    await after(c, dur + (n - 1) * 90);
    // Spirit Shackle pins its shadow: the arrow stands in the floor at its feet, violet shadow-flame licking up round it (no sigil
    // on the floor, a flat circle reads as a sign)
    if (a.has("pin")) { const b = B(c, t, 0), s = S(c, t), sg = actorOf(c.stage, t)?.own ? -1 : 1; mat(e, { at: [b[0] + sg * s * .25, b[1] - s * .12], tex: "needle", lit: true, ramp: "ghost.h", size: [s * .12, s * .12], aspect: 4, rot: Math.PI / 2 + sg * .3, face: true, life: 800, occ: .5, emis: .8 }); smoke(e, b, s, 5, { ramp: "shadow", rise: 16, alpha: .7, spread: .4 }); mat(e, { n: 8, at: b, r: [s * .3, s * .04], tex: "flame", ramp: "ghost", vel: () => [rand(-10, 10), -rand(40, 90)], size: [[s * .08, s * .14], s * .03], life: [400, 600], erode: .6, emis: .8 }); }
    landAll(c, { type: ty });
    for (const tt of c.targets) if (a.opts.r && live(c, tt)) linger(c, B(c, tt), S(c, tt), a.opts.r, O(a, "k", 1));
  };
  D.rain = async (c, a) => {
    const t = aim(c), e = c.e;
    if (!t && !c.targets.length) return false;
    const shape = a.noun, n = Math.max(1, a.count || 3), U0 = U(c);
    if (shape === "comet") {
      // Draco Meteor: the user fires a light into the sky, the sky darkens and comets streak down in flames
      camUser(c, 1.1, .25);
      mat(e, { at: A(c, .8), vel: [0, -e.H * 3.2], tex: "orb", ramp: "dragon.h", size: [22, 22], life: 400, emis: 1 });
      mat(e, { at: A(c, .8), vel: [0, -e.H * 3.2], tex: "glow", ramp: "dragon.h", size: [60, 60], life: 400, alpha: .6 });
      darken(c.stage, .4, 1500, 400);
      await after(c, 420);
      camWide(c, .5);
      flashStage(c.stage, .2, 300, "#8A90FF");
    } else if (shape === "coin") {
      // Make It Rain: a storm of gold coins pours over the foes
      mat(e, { n: 26, at: A(c, .9), r: 20, vel: () => [rand(-120, 120), -rand(400, 700)], acc: [0, 900], tex: "coin", lit: true, ramp: "gold.c", size: [[9 * U0, 15 * U0], "same"], aspect: [.35, 1], spin: [-12, 12], life: 900, over: 300, occ: 1, emis: .12 });
      camWide(c, .45);
      await after(c, 300);
    } else { camUser(c, 1.08, .3); await after(c, 200); camFor(c, .35); }
    const list = c.targets.length ? c.targets : [t];
    const look = {
      boulder: { tex: "rock", ramp: "stone", size: 54 * U0, type: "rock", emis: .2 }, ice: { tex: "crystal", ramp: "ice.c", size: 84 * U0, type: "ice", occ: .85, emis: .45, aspect: .7, trail: ["billow", "steam"] },
      icicle: { tex: "shard", ramp: "ice.c", size: 78 * U0, type: "ice", occ: .85, emis: .5, face: true, rot: Math.PI / 2, aspect: .4, slant: .05 }, seed: { tex: "seed", ramp: "leaf.c", size: 26 * U0, type: "grass", occ: 1, emis: .3 },
      apple: { tex: "ball", ramp: "apple", size: 70 * U0, type: "grass", n: 1, slant: 0, emis: .2 }, coin: { tex: "coin", ramp: "gold.c", size: 30 * U0, type: "steel", occ: 1, emis: .12, gap: 22, n: n * 5, spread: .8 },
      comet: { tex: "orb", ramp: "dragon.h", size: 26 * U0, type: "dragon", occ: .3, emis: 1, trail: ["billow", "dragon.m"], glowK: 3, slant: .45, dur: 360, gap: 150 },
    }[shape] || { tex: "rock", ramp: "stone", size: 26 * U0, type: "rock" };
    await Promise.all(list.map((tt, i) => fallOn(c, B(c, tt, .2), { n: look.n || n, ...look, lit: shape !== "comet", land: shape === "comet" ? p => { DEBRIS.fire(e, p, S(c, tt), .6); DEBRIS.dragon(e, p, S(c, tt), .8); shock(e, p, S(c, tt) * 2); e.shake(.35); } : null, gap: (look.gap || 110) + i * 20 })));
    if (a.has("ring")) for (let i = 0; i < 4; i++) { const [x, y] = B(c, t, 0), s = S(c, t), ang = i / 4 * Math.PI * 2; mat(e, { at: [x + Math.cos(ang) * s * .55, y + Math.sin(ang) * s * .2], tex: "rock", ramp: "stone", lit: true, size: [s * .3, s * .3], life: 900, occ: 1, emis: .05, layer: 0 }); }
    if (shape === "coin") for (const tt of list) if (live(c, tt)) burstAt(e, "gold", B(c, tt), S(c, tt) * 1.1, { dur: 620, z: 3 });
    landAll(c, { type: look.type });
  };
  // pieces jut out of the floor under each target (Stone Edge, Frenzy Plant, Drum Beating)
  D.spikes = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    camOn(c, t, 1.12, .3);
    charge(c.stage, c.from, c.type, 260);
    await after(c, 200);
    const root = a.noun === "root";
    await Promise.all(c.targets.map(tt => (root
      ? (() => { const [x, y] = B(c, tt, 0), s = S(c, tt), e = c.e; swish(c, [x, y], 600, 5, 50); for (let i = 0; i < 6; i++) vineOf(e, "root", [x + (i - 2.5) * s * .20, y + (i % 2 ? .02 : .10) * s], s * rand(.95, 1.35), { unit: s * .62, sway: .30, width: .135, style: 1, dur: 1000, delay: i * 40, layer: i % 2, ang: -(i - 2.5) * .11 }); dust(e, [x, y], s * 1.2, 6); stamp(e, [x, y], s, .8); e.shake(.3); return after(c, 260); })()
      // (round 3: Stone Edge's spears are tall dark stone, standing out of the floor round it; pale chips read as dust)
      : pillars(c, tt, { n: 6, tex: "shard", ramp: "stone", occ: 1, w: .3, h: 1.25 }))));
    landAll(c);
  };
  // the ground under the target glows and bursts upward (Earth Power, Rising Voltage)
  D.erupt = async c => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, ty = T(c);
    camFor(c, .35);
    await Promise.all(c.targets.map(async tt => {
      const [x, y] = B(c, tt, 0), s = S(c, tt), f = .3;
      // (round 3: the crack burns orange, not its pale type light, and what bursts up is lit fire and thrown earth; forty
      // emissive flames over a cream glow read as a white column)
      const hot = ty === "electric" ? "electric.h" : "fire.s";
      mat(e, { at: [x, y], tex: "crack", ramp: hot, size: [s * 1.6 * f, s * 1.8 * f], aspect: 1 / f, life: 900, layer: 0, grow: true });
      mat(e, { at: [x, y], tex: "glow", ramp: ty === "electric" ? "electric.h" : "fire.m", size: [s * 2 * f, s * 2 * f], aspect: 1 / f, life: 900, alpha: .35, layer: 0 });
      await after(c, 320);
      if (ty === "electric") mat(e, { n: 30, at: [x, y], r: [s * .3, 4], vel: () => [rand(-30, 30), -rand(s * 5, s * 8)], drag: 2.5, tex: "spark", ramp: "electric", size: [[s * .2, s * .32], s * .05], life: [400, 600], over: 260 });
      else { fire(e, [x, y], s, 12, { r: [.45, .06], up: 2.2, size: [.24, .5], life: [500, 800] }); mat(e, { n: 12, at: [x, y], tex: "chip", lit: true, ramp: "earth", speed: [s * 2, s * 4], dir: -Math.PI / 2, arc: 1.2, acc: [0, s * 6], size: [[s * .06, s * .12], "same"], rot: "rand", spin: [-8, 8], life: [600, 900], occ: 1, emis: .1 }); }
      if (ty === "electric") for (let i = 0; i < 3; i++) boltStrip(e, [x + rand(-.2, .2) * s, y], [x + rand(-.3, .3) * s, y - s * 1.6], { width: 6, dur: 320, delay: i * 70 });
      dust(e, [x, y], s * 1.2, 6);
      e.shake(.45);
    }));
    landAll(c);
  };
  // a beam: gathered light let go in one burning line (Hyper Beam, Ice Beam, Solar Beam, Flash Cannon)
  D.beam = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    if (c.id === "triattack") return triAttack(c, t);
    const e = c.e, ty = T(c), wide = a.has("wide"), id = c.id, s0 = S(c);
    camUser(c, 1.16, .3);
    if (a.has("gather")) { await gatherUp(c, id === "solarbeam" ? 620 : 460); if (id === "solarbeam") { mat(e, { at: [A(c)[0], -10], vel: [0, e.H * 2], tex: "streak", ramp: "gold", size: [s0 * .8, s0 * .8], aspect: .25, rot: Math.PI / 2, life: 400, alpha: .6 }); } }
    else await charge(c.stage, c.from, c.type, 300);
    if (wide) darken(c.stage, .45, 1100);
    camFor(c, .38);
    const look = { hyperbeam: ["#FFB060", 38], gigaimpact: ["#FFB060", 38], icebeam: ["#9FF0FF", 18], solarbeam: ["#FFF2A0", 40], flashcannon: ["#E8F6FF", 24], chargebeam: ["#FFE45A", 16], ficklebeam: ["#FF9AE0", 20], electroshot: ["#FFE45A", 32], lightofruin: ["#FFB0F0", 40], meteorbeam: ["#FFE0A0", 34], aurorabeam: ["#B0FFE0", 20], psybeam: ["#FF8AD0", 16], bubblebeam: ["#9FD0FF", 16], signalbeam: ["#D0FF8A", 16], dragonenergy: ["#FF3B6B", 42], lusterpurge: ["#FFD6F8", 34] }[id] || [colorOf(ty), wide ? 34 : 20];
    const dur = wide ? 900 : 700, list = c.targets.length > 1 && a.has("tri") ? c.targets : [t];
    let reach = 0;
    for (const [i, tt] of list.entries()) {
      const a0 = mouth(c), b = endOf(c, tt), w = look[1] * U(c);
      const twin = a.has("twin") ? [-1, 1] : [0], of = { solarbeam: "grass", meteorbeam: "rock", dragonenergy: "dragon" }[id] || ty;
      sfx("beam", { dur, at: i * 80, pan: panAt(c, a0) });
      for (const off of twin) { const nx = -(b[1] - a0[1]), ny = b[0] - a0[0], L = Math.hypot(nx, ny) || 1, o = off * w * .7, p0 = [a0[0] + nx / L * o, a0[1] + ny / L * o], p1 = [b[0] + nx / L * o, b[1] + ny / L * o]; beamOf(e, of, p0, p1, { width: w * (wide ? 1.25 : .95), dur, reach: .14, tail: .72, flare: 1.15, delay: i * 80 }); }
      muzzle(c, a0, w * 3, dur);
      const sec = dur / 1000, ang = dirTo(a0, b), len = Math.hypot(b[0] - a0[0], b[1] - a0[1]);
      // what rides the beam: shards of ice, motes of the sun, sparks
      const rider = { icebeam: ["shard", "ice.h", .45], solarbeam: ["glow", "gold", 1], hyperbeam: ["streak", "fire", 6], gigaimpact: ["streak", "fire", 6] }[id] || ["streak", ty, 6];
      mat(e, { n: 50, at: a0, dir: ang, arc: .12, speed: [len * 2.2, len * 3], tex: rider[0], ramp: rider[1], size: [w * .3, w * .1], aspect: rider[2], face: rider[0] !== "glow", rot: rider[0] === "shard" ? Math.PI / 2 : 0, life: [200, 340], over: dur * .8, delay: dur * .1 + i * 80 });
      if (id === "icebeam") mat(e, { n: 26, at: a0, dir: ang, arc: .4, speed: [len * .6, len * 1.4], tex: "flake", ramp: "snow", size: [w * .25, w * .1], spin: [-3, 3], life: [500, 800], over: dur * .8 });
      e.at(dur * .14 + i * 80, () => { if (live(c, tt)) splashOn(c, b, tt, dur * .7, wide ? 1.4 : 1); e.shake(wide ? .5 : .25); shock(e, b, S(c, tt) * 2.4, { dur: dur * .7 }); });
      reach = Math.max(reach, sec * .14 * 1000 + i * 80);
    }
    await after(c, reach);
    c.frame?.stay(dur * .82);
    landAll(c, { power: wide ? 1.2 : 1 });
    await after(c, dur * .4);
  };
  // Tri Attack: a triangle of fire, ice and lightning spins out at it and each corner bursts in its own matter
  async function triAttack(c, t) {
    const e = c.e, s0 = S(c);
    camUser(c, 1.14, .3);
    const a0 = mouth(c), b = endOf(c, t), sT = S(c, t), r = s0 * .38, looks = ["fire", "ice", "electric"], dur = 520, corner = (i, u) => -Math.PI / 2 + i * Math.PI * 2 / 3 + u * Math.PI * 3;
    // the triangle forms in front of it, its corners balls of fire, ice and lightning; they turn round each other all the way in
    looks.forEach((of, i) => orbOf(e, of, () => [a0[0] + Math.cos(corner(i, 0)) * r, a0[1] + Math.sin(corner(i, 0)) * r], s0 * .15, { dur: 420, tail: 0, spin: 4, grow: q => Math.max(.05, 1 - Math.pow(1 - q, 3)), fade: .99 }));
    await after(c, 400);
    camFor(c, .34);
    looks.forEach((of, i) => orbOf(e, of, u => { const rr = r * (1 - u * .75), an = corner(i, u); return [lerp(a0[0], b[0], u) + Math.cos(an) * rr, lerp(a0[1], b[1], u) + Math.sin(an) * rr]; }, s0 * .16, { dur, tail: 5, spin: 5 }));
    e.at(dur, () => { if (live(c, t)) { DEBRIS.fire(e, b, sT, .7); DEBRIS.ice(e, b, sT, .7); DEBRIS.electric(e, b, sT, .7); shock(e, b, sT * 2.4); e.shake(.3); } });
    await after(c, dur);
    landAll(c);
  }
  // a stream from the mouth (Flamethrower, Hydro Pump, Scald, Frost Breath, Torch Song)
  D.stream = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, ty = T(c), id = c.id, big = a.has("big"), s0 = S(c);
    camUser(c, 1.12, .28);
    if (a.has("dance")) move(c, c.from, { rot: [0, Math.PI * 2] }, { dur: 600, ease: "inout" });
    await charge(c.stage, c.from, c.type, O(a, "c", 240));
    camFor(c, .36);
    const list = c.targets.length > 1 ? c.targets : [t];
    const travel = big ? 260 : 300, hitAt = O(a, "t", travel), over = a.opts.t ? Math.max(240, hitAt - travel) : big ? 760 : 620, res = O(a, "r", 0);
    for (const tt of list) {
      const a0 = mouth(c), b = endOf(c, tt), sT = S(c, tt), U0 = U(c), dist = Math.hypot(b[0] - a0[0], b[1] - a0[1]);
      if (ty === "fire" || id === "torchsong" || id === "burningjealousy") {
        stream(c, a0, b, { over, travel, tex: "billow", ramp: "fire", size: [12 * U0, sT * .95] });
        e.emit({ n: 60, at: a0, dir: dirTo(a0, b), arc: .5, speed: [dist * 1.5, dist * 3], tex: "dot", ramp: "fire.c", size: [[2, 4], .6], acc: [0, 120], drag: 1.5, life: [500, 800], over });
        e.at(travel + over * .5, () => { if (live(c, tt)) fire(e, [b[0], b[1] + sT * .1], sT, 10, { r: .38, size: [.25, .6] }); });
      } else if (ty === "water" || id === "chillingwater" || id === "matchagotcha") {
        swish(c, a0, over + travel);
        stream(c, a0, b, { over, travel, tex: "billow", ramp: id === "matchagotcha" ? "grass" : "water", size: [12 * U0, sT * (big ? .8 : .55)] });
        for (let i = 0; i < 7; i++) e.at(travel + i * over / 7, () => { if (live(c, tt)) spray(e, "water", b, sT, 34, { p: .9 }); });
      } else if (ty === "ice") {
        stream(c, a0, b, { n: 100, over, travel, spread: .14, tex: "billow", lit: true, ramp: "steam", size: [8 * U0, sT * .5], erode: .5, emis: .5, occ: .5, life: 1.3 });
        stream(c, a0, b, { n: 50, over, travel, spread: .1, tex: "crystal", lit: true, ramp: "ice.c", size: [6 * U0, 4], aspect: .6, emis: .4, occ: .85, spin: [-6, 6] });
        stream(c, a0, b, { n: 30, over, travel, spread: .2, tex: "flake", ramp: "snow", size: [3, 10 * U0], spin: [-4, 4] });
      } else {
        // anything else breathed out: a stream of its type's light (Belch, Fiery Dance's kin)
        stream(c, a0, b, { n: 110, over, travel, spread: .12, tex: "billow", lit: true, ramp: ty, size: [8 * U0, sT * .5], erode: .5, emis: .8, occ: .4, life: 1.3 });
        stream(c, a0, b, { n: 40, over, travel, spread: .05, tex: "glow", ramp: ty, size: [6 * U0, sT * .3] });
      }
      muzzle(c, a0, s0 * .6, over);
      e.at(travel, () => { if (live(c, tt)) splashOn(c, b, tt, over, 1); e.shake(.2); });
    }
    await after(c, hitAt);
    c.frame?.stay(over * .9);
    landAll(c);
    for (const tt of list) if (res && live(c, tt)) linger(c, B(c, tt), S(c, tt), res, O(a, "k", 1));
    await after(c, res ? res * .5 : over * .5);
  };
  // lightning from the user to its target (Thunderbolt, Volt Switch)
  D.bolt = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, s0 = S(c);
    camUser(c, 1.12, .28);
    await charge(c.stage, c.from, "electric", 300);
    const [x, y] = A(c);
    for (let i = 0; i < 4; i++) { const ang = around(4, i); boltStrip(e, [x, y], [x + Math.cos(ang) * s0 * .7, y + Math.sin(ang) * s0 * .7], { width: 4, dur: 200, flicker: 3, forks: 0, steps: 5 }); }
    camFor(c, .3);
    for (const tt of c.targets) {
      const b = endOf(c, tt);
      boltStrip(e, [x, y], b, { width: 13 * U(c), dur: 460, flicker: 9, depth: .12, forks: 4 });
      boltStrip(e, [x, y - s0 * .2], b, { width: 7 * U(c), dur: 420, flicker: 7, depth: .2, forks: 2, delay: 50 });
      boltStrip(e, [x, y + s0 * .1], b, { width: 5 * U(c), dur: 380, flicker: 6, depth: .24, forks: 1, delay: 110 });
      glow(e, b, S(c, tt) * 1.2, "electric", { dur: 360, alpha: .5 });
    }
    flashStage(c.stage, .14, 260, "#FFF6A0");
    e.shake(.35);
    await after(c, 120);
    landAll(c);
    if (a.has("back")) { await after(c, 200); orbs(e, B(c, t), A(c), "electric", { n: 8, dur: 260, over: 100, size: 7 }); }
  };
  // a bolt from the sky (Thunder): the stage darkens under a cloud, a pillar of lightning drops onto it
  D.sky = async c => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, [x, y] = B(c, t), s = S(c, t);
    darken(c.stage, .35, 900);
    mat(e, { n: 5, at: [x, -e.H * .05], r: [s, s * .2], tex: "cloud", ramp: "storm", size: [s * 1.5, s * 2], aspect: 1.8, life: 1200, occ: .8, emis: 0 });
    camOn(c, t, 1.08, .4);
    await after(c, 380);
    for (let i = 0; i < 3; i++) boltStrip(e, [x + rand(-.3, .3) * s, -e.H * .05], [x, y], { width: (16 - i * 4) * U(c), dur: 520, flicker: 9, depth: .09, forks: 4, delay: i * 50, steps: 16 });
    flashStage(c.stage, .5, 360, "#FFF6C0");
    glow(e, [x, y], s * 1.6, "electric", { dur: 480, alpha: .5 });
    stamp(e, B(c, t, 0), s, 1.2); DEBRIS.electric(e, B(c, t, 0), s, 1.2);
    shock(e, [x, y], s * 3);
    e.shake(.7);
    landAll(c, { power: 1.2 });
  };
  // a wall of water sweeps the field (Surf, Muddy Water, Sludge Wave): it rises behind the user and rolls across to the far side,
  // a crest of foam along its top, spray thrown off its face
  D.wave = async c => {
    const e = c.e, { W, H } = e, id = c.id, own = actorOf(c.stage, c.from)?.own;
    const look = id === "muddywater" ? { body: "earth", foam: "dust", crest: "#D8B27A" } : id === "sludgewave" ? { body: "toxic.c", foam: "toxic.c", crest: "#D9A0FF" } : { body: "water.m", foam: "foam", crest: "#EAF8FF" };
    camUser(c, 1.06, .35);
    await charge(c.stage, c.from, c.type, 260);
    camWide(c, .45);
    const of = id === "muddywater" ? "mud" : id === "sludgewave" ? "poison" : "water", dur = 1050, foot = own ? H * .98 : H * .52, end = own ? H * .60 : H * 1.04;
    // two walls of it: a low one behind for depth, the great one in front, both rolling the way the user faces
    waveOf(e, of, [W * .5, foot - H * .08], W * 1.3, H * .46, { dur, layer: 0, to: [W * .5, end - H * .05] });
    waveOf(e, of, [W * .5, foot + H * .03], W * 1.3, H * .54, { dur, delay: 90, to: [W * .5, end + H * .03] });
    for (let i = 0; i < 9; i++) e.at(140 + i * 90, () => { const q = i / 9, y = lerp(foot, end, q) - H * .34; for (let k = 0; k < 4; k++) spray(e, "water", [rand(.05, .95) * W, y], H * .5, of === "water" ? 9 : 0, { p: .5, dir: -Math.PI / 2, arc: 2 }); });
    e.shake(.3);
    await after(c, dur * .5);
    landAll(c, { type: id === "muddywater" ? "ground" : undefined });
    await after(c, dur * .35);
  };
  // gusts across the field (Heat Wave, Blizzard, Icy Wind, Petal Blizzard, Scorching Sands)
  D.wind = async (c, a) => {
    const e = c.e, { W, H } = e, ty = T(c), own = actorOf(c.stage, c.from)?.own, sg = own ? 1 : -1;
    camUser(c);
    await charge(c.stage, c.from, c.type, O(a, "c", 240));
    camWide(c);
    const dur = a.opts.t ? a.opts.t + O(a, "r", 400) : 900, sp = W * 1.6, of = a.has("petal") ? "fairy" : { ice: "mist", ground: "dust", fire: "fire", bug: "bug" }[ty] || ty;
    // the wind is a few broad bands of its matter crossing the whole field, one behind the other, what it carries flying in them
    gustOf(e, of, { own, dur: dur + 420, layer: 0, thick: 1.6 }); gustOf(e, of, { own, dur: dur + 420, delay: 80, thick: ty === "fire" ? .9 : .8, tilt: -.10 });
    const look = a.has("petal") ? ["petal", "fairy.m", [6, 11], .7] : ty === "ice" ? ["crystal", "ice.c", [4, 10], .6] : ty === "ground" ? ["chip", "earth", [3, 7], 1] : ty === "bug" ? ["chip", "bug.m", [4, 8], 1] : ty === "fire" ? null : ["leaf", ty === "grass" ? "leaf.c" : `${ty}.m`, [7, 12], 1.7];
    const at = () => [own ? -W * rand(0, .3) : W * (1 + rand(0, .3)), rand(.08, 1) * H], vel = () => [sg * rand(.8, 1.3) * sp, -sg * rand(.02, .2) * sp];
    e.emit({ n: 70, at, vel, tex: "streak", ramp: ty === "fire" ? "fire" : "white", face: true, size: [2, 2], aspect: [24, 44], life: [600, 900], over: dur * .7, alpha: .45 });
    if (look) e.emit({ n: 80, at, vel: () => { const v = vel(); return [v[0] * .75, v[1] + rand(-60, 60)]; }, tex: look[0], ramp: look[1], lit: true, size: [[look[2][0] * U(c), look[2][1] * U(c)], "same"], spin: [-9, 9], rot: "rand", aspect: look[3], life: [900, 1300], over: dur * .7, occ: 1, emis: .25 });
    else { e.emit({ n: 90, at, vel, tex: "dot", ramp: "fire.c", size: [[2, 5], .6], life: [600, 1000], over: dur * .8 }); mat(e, { n: 12, at: () => [rand(0, 1) * W, rand(.2, 1) * H], tex: "glow", ramp: "white.h", size: [W * .2, W * .3], life: 800, over: dur, alpha: .5, distort: true }); }
    e.shake(.25);
    await after(c, O(a, "t", dur * .5));
    c.frame?.stay(dur * .6);
    landAll(c, a.has("soft") ? { flash: 0 } : undefined);
    await after(c, dur * .3);
  };
  // a whirl round the target (Fire Spin, Hurricane, Leaf Storm, Sand Tomb, Whirlpool)
  D.vortex = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, ty = T(c), id = c.id;
    camUser(c);
    await charge(c.stage, c.from, c.type, O(a, "c", 280));
    const hitAt = O(a, "t", 520), spin = Math.max(1000, hitAt + 460), of = a.has("sand") ? "dust" : ty;
    camOn(c, t);
    c.frame?.stay(spin - hitAt);
    for (const tt of c.targets) {
      const [x, y] = B(c, tt, 0), s = S(c, tt) * (a.has("big") ? 1.25 : 1);
      // the column closes round it: one behind the body, one in front
      vortexOf(e, of, [x, y + s * .10], s * .92, s * 1.9, { dur: spin, layer: 0, top: 1.05, foot: .5 });
      vortexOf(e, of, [x, y + s * .16], s * .86, s * 1.75, { dur: spin, top: 1.05, foot: .52, a: ty === "fire" ? .85 : .75 });
      floorLight(e, of === "dust" ? "ground" : of, [x, y], s, { dur: spin });
      cloudAt(e, ty === "fire" ? "fire" : ty === "water" ? "mist" : "dust", [x, y + s * .06], s * .4, s * .85, { dur: spin * .8, squash: 3, a: .8 });
      if (id === "hurricane" || id === "magmastorm") darken(c.stage, .6, 950);
      const solid = id === "magmastorm" ? ["rock", "fire.c", .12] : { grass: ["leaf", "leaf.c", .11], bug: ["chip", "bug.m", .06], flying: null, water: null }[ty] ?? (a.has("sand") ? ["chip", "earth", .07] : null);
      if (solid) for (let i = 0; i < 26; i++) { const a0 = rand(0, 6.283), h = rand(0, 1.5), steps = 8, seg = spin * .7 / steps, dl = rand(0, spin * .3); for (let j = 0; j < steps; j++) { const p = q => { const an = a0 + q * 7, r = s * (.42 + h * .3 + q * .1); return [x + Math.cos(an) * r, y - s * (h * .6 + q * .7) + Math.sin(an) * r * .26, Math.sin(an)]; }, p0 = p(j / steps), p1 = p((j + 1) / steps); e.emit({ at: p0, vel: [(p1[0] - p0[0]) / seg * 1000, (p1[1] - p0[1]) / seg * 1000], tex: solid[0], lit: true, ramp: solid[1], size: [s * solid[2], s * solid[2]], aspect: solid[0] === "leaf" ? 1.7 : 1, rot: a0 + j, spin: 6, life: seg + 8, delay: dl + j * seg, occ: 1, emis: solid[1] === "fire.c" ? .7 : .2, layer: p0[2] > 0 ? 1 : 0 }); } }
      if (ty === "water") for (let i = 0; i < 6; i++) e.at(i * spin / 7, () => spray(e, "water", [x, y - s * .2], s, 22, { p: .6 }));
      if (ty === "fire") e.emit({ n: 40, at: [x, y], r: [s * .6, s * .15], vel: () => [rand(-1, 1) * s, -rand(s * .8, s * 2.2)], tex: "dot", ramp: "fire.c", size: [[2, 5], .6], life: [500, 900], over: spin * .6 });
    }
    e.shake(.2);
    await after(c, hitAt);
    landAll(c);
    for (const tt of c.targets) if (a.opts.r && live(c, tt)) linger(c, B(c, tt, .1), S(c, tt), a.opts.r, O(a, "k", 1));
  };
  // waves of sound rolling out (Bug Buzz, Hyper Voice, Boomburst)
  D.rings = async (c, a) => {
    const e = c.e, big = a.has("big"), ty = T(c);
    sfx("sound", { at: 120, pan: panAt(c, A(c)) });
    camUser(c, 1.12, .25);
    move(c, c.from, { sx: [1, 1.08, 1], sy: [1, .94, 1] }, { dur: 600 });
    await after(c, 120);
    camFor(c, .4);
    const a0 = mouth(c);
    for (const tt of c.targets.length ? c.targets : []) {
      const b = endOf(c, tt), sT = S(c, tt);
      soundOf(e, ty, a0, b, sT * (big ? .85 : .68), { n: big ? 5 : 4, dur: 760 });
      for (let i = 0; i < 4; i++) shock(e, [lerp(a0[0], b[0], .35 + i * .2), lerp(a0[1], b[1], .35 + i * .2)], sT * 1.5, { dur: 380, delay: 60 + i * 80 });
      e.at(340, () => { if (live(c, tt)) { move(c, tt, { x: [0, 3, -3, 3, -3, 0] }, { dur: 420, ease: "linear" }); } });
    }
    if (big) { shock(e, a0, e.W * 1.2, { dur: 800 }); e.shake(.6); }
    else e.shake(.25);
    await after(c, 360);
    landAll(c);
  };
  // energy pulsing out from the user (Dark Pulse, Dragon Pulse, Water Pulse, Psyshock, Heal Pulse)
  D.pulse = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, ty = T(c), id = c.id;
    camUser(c, 1.12, .28);
    await charge(c.stage, c.from, c.type, a.has("fast") ? 160 : 300);
    camFor(c, .36);
    const a0 = mouth(c);
    for (const tt of c.targets) {
      const b = endOf(c, tt), sT = S(c, tt);
      const ang = dirTo(a0, b), d = Math.hypot(b[0] - a0[0], b[1] - a0[1]);
      if (ty !== "dark" && id !== "bittermalice") sfx("shot", { type: ty, dur: 380, pan: panAt(c, a0) });
      if (id === "dragonpulse" || id === "vacuumwave") swish(c, a0, 380);
      if (id === "nightdaze") {
        // Night Daze (Scarlet and Violet): a dome of violet-black opens round the user and rolls over the target on a darkened stage
        darken(c.stage, .5, 900);
        bubbleOf(e, "void", q => [lerp(a0[0], b[0], q), lerp(a0[1], b[1], q)], sT * 1.1, { dur: 620, light: 1.4 });
        cometOf(e, "dark", q => [lerp(a0[0], b[0], Math.min(1, q * 1.5)), lerp(a0[1], b[1], Math.min(1, q * 1.5))], sT * .9, ang, { dur: 600 });
      } else if (id === "psyshock") {
        // Psyshock: balls of psychic glass stand in the air round the target and close on it
        for (let i = 0; i < 7; i++) { const an = around(7, i, .2), R = sT * rand(.85, 1.15); orbOf(e, "psychic", q => { const g = 1 - Math.pow(Math.max(0, (q - .45) / .55), 2); return [b[0] + Math.cos(an) * R * g, b[1] + Math.sin(an) * R * .8 * g]; }, sT * rand(.09, .15), { dur: 430 - i * 12, delay: i * 14, tail: 3, spin: 4, hot: .2, grow: q => Math.min(1, q * 5) }); }
      } else {
        // a pulse is a thick wave of the matter itself with its heart running ahead (Dark, Dragon, Water Pulse, Heal Pulse, Vacuum Wave)
        const of = id === "vacuumwave" ? "flying" : ty === "dark" ? "void" : ty;
        beamOf(e, of, a0, b, { width: sT * .20, flare: 1.9, dur: 640, reach: .5, tail: .55 });
        orbOf(e, ty === "dark" ? "dark" : of, q => [lerp(a0[0], b[0], q), lerp(a0[1], b[1], q)], sT * .24, { dur: 380, tail: 3, spin: 5 });
        for (let i = 0; i < 3; i++) shock(e, [lerp(a0[0], b[0], (i + 1) / 4), lerp(a0[1], b[1], (i + 1) / 4)], sT * 1.3, { dur: 360, delay: i * 90 });
        if (ty === "water") for (let i = 0; i < 6; i++) e.at(i * 60, () => spray(e, "water", [lerp(a0[0], b[0], i / 6), lerp(a0[1], b[1], i / 6)], sT, 12, { p: .5 }));
        if (ty === "dark" || id === "bittermalice") darken(c.stage, .6, 700);
        void d;
      }
      e.at(380, () => { if (live(c, tt)) shock(e, b, sT * 2); });
    }
    await after(c, a.has("big") ? 460 : 400);
    landAll(c, { power: a.has("big") ? 1.15 : 1 });
  };
  // Fire Blast: a ball of fire flies and bursts into the five-armed flame of the character 大; Overheat and Blast Burn are a blaze
  D.blast = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, id = c.id;
    camUser(c, 1.14, .28);
    await gatherUp(c, O(a, "c", 380));
    camFor(c, .34);
    const a0 = mouth(c);
    for (const tt of c.targets) {
      const b = endOf(c, tt), sT = S(c, tt);
      if (id === "fireblast") {
        await fly(c, a0, b, { tex: "billow", lit: true, ramp: "fire.c", size: 30 * U(c), dur: O(a, "t", 300), trailTex: "billow", trailLit: true, trailRamp: "fire.b", erode: .15, occ: .4, emis: 1, core: false, glowK: 1.6 });
        if (!live(c, tt)) continue;
        // the arms of 大: up, left, right, and two legs down, each a line of billowing fire thrown out from a white-hot heart
        for (const ang of [-Math.PI / 2, Math.PI, 0, Math.PI * .72, Math.PI * .28]) {
          const reach = sT * (ang === Math.PI || ang === 0 ? 1.15 : 1) * 1.15;
          beamOf(e, "fire", b, [b[0] + Math.cos(ang) * reach, b[1] + Math.sin(ang) * reach], { width: sT * .22, flare: .7, dur: 620, reach: .28, tail: .5, z: 2 });
        }
        glow(e, b, sT * 1.8, "fire", { dur: 600, ramp: "fire.c" }); shock(e, b, sT * 3, { dur: 600 }); e.shake(.6); DEBRIS.fire(e, b, sT, 1.2);
        flashStage(c.stage, .16, 360, "#FFB060");
      } else {
        // a blaze that swallows it (Overheat, Blast Burn, Burn Up)
        darken(c.stage, .5, 1000);
        stream(c, a0, b, { n: 170, over: 700, travel: 260, spread: .2, tex: "billow", lit: true, ramp: "fire.b", size: [16 * U(c), sT * 1.05], erode: .4, life: 1.4, emis: .9, occ: .55 });
        e.at(260, () => { if (live(c, tt)) { fire(e, b, sT, 26, { r: .45, up: 1.4, size: [.3, .7], over: 600 }); DEBRIS.fire(e, b, sT, 1.4); shock(e, b, sT * 3); e.shake(.7); } });
        await after(c, 260);
      }
    }
    landAll(c, { power: 1.2 });
    for (const tt of c.targets) if (a.opts.r && live(c, tt)) linger(c, B(c, tt), S(c, tt), a.opts.r, O(a, "k", 1));
  };
  // the user bursts with everything it has (Explosion, Self-Destruct, Discharge, Lava Plume, Misty Explosion)
  D.burst = async (c, a) => {
    const e = c.e, ty = T(c), at = A(c), s = S(c), id = c.id, big = a.has("big");
    camUser(c, 1.08, .3);
    await Promise.all([charge(c.stage, c.from, c.type, big ? 520 : 320), move(c, c.from, { sx: [1, 1.12, .96], sy: [1, 1.12, .96], flash: [0, .1, .12] }, { dur: big ? 520 : 320 })]);
    camWide(c, .5);
    sfx("boom", { p: big ? 1.2 : .9, pan: panAt(c, at) });
    if (ty === "electric") {
      // Discharge: lightning thrown out on every side, a crackling sphere of it round the user, sparks raining
      for (let i = 0; i < 12; i++) { const ang = around(12, i); boltStrip(e, at, [at[0] + Math.cos(ang) * e.W * .5, at[1] + Math.sin(ang) * e.H * .5], { width: 8, dur: 460, flicker: 7, delay: i * 25, forks: 2 }); }
      for (let i = 0; i < 8; i++) { const a0 = around(8, i), a1 = a0 + rand(1, 1.8); boltStrip(e, [at[0] + Math.cos(a0) * s * .7, at[1] + Math.sin(a0) * s * .7], [at[0] + Math.cos(a1) * s * .7, at[1] + Math.sin(a1) * s * .7], { width: 5, dur: 400, flicker: 6, forks: 0, steps: 7, delay: i * 30 }); }
      DEBRIS.electric(e, at, s * 1.6, 1.4);
    }
    else {
      const ramp = id === "mistyexplosion" ? "fairy.m" : ty === "fire" || /explosion|selfdestruct/.test(id) ? "fire.s" : `${ty}.m`;
      // a fireball of lit lobes, white-hot only at its heart, browning into smoke at its rim (a page of white read as a raw flash)
      mat(e, { n: 46, at, r: s * .3, tex: "billow", lit: true, ramp, speed: [s * 2, s * 5], drag: 3, size: [[s * .26, s * .4], [s * .6, s * .9]], life: [600, 950], erode: .46, rot: "rand", spin: [-1, 1], emis: .7, occ: .65, alpha: .9, grow: true });
      mat(e, { n: 10, at, r: s * .15, tex: "billow", lit: true, ramp: ramp === "fire.b" ? "fire.c" : ramp, speed: [s, s * 2], drag: 3, size: [[s * .2, s * .3], [s * .4, s * .55]], life: [300, 450], erode: .4, rot: "rand", emis: .9, occ: .3, grow: true });
      smoke(e, at, s * 2, 14, { ramp: id === "mistyexplosion" ? "mist" : undefined, rise: 90, alpha: .55, spread: .5, delay: 260, life: [700, 1000] });
    }
    glow(e, at, s * 2.4 * (big ? 1.3 : 1), ty, { dur: 500, alpha: .25 });
    mat(e, { at, tex: "spark", ramp: id === "mistyexplosion" ? "fairy" : big ? "fire" : ty, size: [s * .5, s * 3.4 * (big ? 1.3 : 1)], rot: rand(0, Math.PI), life: 380, alpha: .9, grow: true });
    sparks(e, at, 30, big ? "fire" : ty, { speed: [s * 5, s * 11], len: [16, 34], size: 3.4 });
    shock(e, at, e.W * 1.4, { dur: 800 });
    if (big) flashStage(c.stage, .3, 420, "#FFD8A0");
    e.shake(big ? 1 : .6);
    e.kick(.05);
    await after(c, 160);
    landAll(c, { power: big ? 1.3 : 1.1 });
  };
  // the mind seizes the target: it is lifted and wrung in a bending of the air (Psychic, Extrasensory, Night Shade, Expanding Force)
  D.mind = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, ty = T(c), big = a.has("big");
    camUser(c, 1.14, .28);
    await Promise.all([charge(c.stage, c.from, c.type, 300), move(c, c.from, { rimA: [0, 1, 0] }, { dur: 400 })]);
    if (c.id === "nightshade") darken(c.stage, .5, 900);
    camOn(c, t);
    // 포켓몬 챔피언스's Psychic: the picture washes magenta, rings of light close and open round the target, streaks run out of it,
    // the colours part at the edges
    if (ty === "psychic") { flashStage(c.stage, .10, 900, "#FF5ADC"); e.anim(e.grade, { ca: [0, .014, 0] }, { dur: 900 }); }
    for (const tt of c.targets) {
      const b = B(c, tt), sT = S(c, tt), rr = ty === "psychic" ? "magenta" : null;
      const of = ofRamp(rr) || ty;
      bubbleOf(e, of, b, sT * .98, { dur: 780, light: 1.1, grow: q => 1.25 - .35 * Math.min(1, q * 1.5) });
      vortexOf(e, of, [b[0], b[1] + sT * .75], sT * .8, sT * 1.7, { dur: 760, top: 1, foot: .7, layer: 0, a: .7 });
      floorLight(e, of, B(c, tt, .02), sT, { dur: 860 });
      for (let i = 0; i < 4; i++) mat(e, { at: b, tex: "wave", ramp: "white", size: [sT * .2, sT * 2.2], life: 500, delay: i * 130, distort: true, grow: true });
      mat(e, { n: 24, at: b, r: sT * .2, tex: "streak", ramp: rr || `${ty}.h`, speed: [sT * 3, sT * 6], face: true, size: [2.4, 1], aspect: [12, 24], life: [300, 500], over: 400, delay: 200 });
      if (live(c, tt)) move(c, tt, { y: [0, -sT * .18, -sT * .14, 0], x: [0, 4, -4, 0], rot: [0, .08, -.08, 0], tintR: [1, 1], tintG: [.4, .4], tintB: [.8, .8], tintA: [0, .35, .35, 0] }, { dur: 760, ease: "inout" });
    }
    if (big) { shock(e, [e.W / 2, e.H * .6], e.W, { flat: .35, dur: 700 }); e.shake(.4); }
    await after(c, 460);
    landAll(c);
  };
  // a sphere gathered and thrown (Shadow Ball, Energy Ball, Aura Sphere, Focus Blast, Sludge Bomb)
  D.orb = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, ty = T(c), big = a.has("big"), id = c.id, s0 = S(c);
    camUser(c, 1.16, .28);
    // the games' spheres are big, about a third of the user (2026-11-06: a 24 dot read as a spark)
    const at = A(c, .55), size = Math.max((big ? 34 : 24) * U(c), s0 * (big ? .5 : .4));
    if (a.has("gather")) await gatherUp(c, 420);
    /* it grows in front of the user, a lit sphere with a halo of its type (Shadow Ball: nearly black with a violet rim and purple
       sparkles round it, as 포켓몬 챔피언스 draws it; Sludge Bomb a glossy ball of sludge; Energy Ball a green sphere) */
    const look = id === "shadowball" ? { ramp: "shadowball", halo: "ghost.h", trailRamp: "ghost", occ: .9, emis: .5 } : id === "sludgebomb" ? { ramp: "toxic.c", halo: "poison.h", trailRamp: "toxic", occ: .9, emis: .4 }
      : id === "aurasphere" ? { ramp: "water.h", halo: "water.h", trailRamp: "water", occ: .2, emis: 1 } : id === "focusblast" ? { ramp: "fighting.h", halo: "fighting.h", trailRamp: "fighting", occ: .2, emis: 1 } : id === "mistball" ? { ramp: "psychic.h", halo: "white.h", trailRamp: "psychic", occ: .32, emis: 1 } : { ramp: `${ty}.h`, halo: `${ty}.h`, trailRamp: ty, occ: .25, emis: 1 };
    orbOf(e, ofRamp(look.ramp) || ty, () => at, size * .44, { dur: 380, tail: 0, spin: 3, grow: q => Math.max(.05, 1 - Math.pow(1 - q, 3)), fade: .99 });
    await charge(c.stage, c.from, c.type, 340);
    camFor(c, .34);
    for (const tt of c.targets) {
      const b = endOf(c, tt);
      fly(c, at, b, { tex: "orb", lit: true, size, dur: big ? 460 : 380, ramp: look.ramp });
      e.at(big ? 460 : 380, () => { if (live(c, tt)) { glow(e, b, S(c, tt) * 1.6, ty, { dur: 420 }); shock(e, b, S(c, tt) * 2.4); if (id === "shadowball") DEBRIS.ghost(e, b, S(c, tt), 1.2); } });
    }
    await after(c, big ? 460 : 380);
    landAll(c, { power: big ? 1.15 : 1 });
    void s0;
  };
  // blades of air or light thrown (Air Slash, Air Cutter, Psycho Cut, Aqua Cutter)
  D.cut = async c => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, ty = T(c), id = c.id;
    camUser(c, 1.12, .26);
    move(c, c.from, { rot: [0, -.15, .1, 0] }, { dur: 420 });
    await after(c, 160);
    camFor(c, .32);
    const n = id === "aircutter" ? 3 : 2, a0 = A(c);
    for (const tt of c.targets) {
      const b = endOf(c, tt), ang = dirTo(a0, b);
      for (let i = 0; i < n; i++) fly(c, a0, [b[0] + rand(-10, 10), b[1] + rand(-10, 10)], { tex: "crescent", ramp: id === "aquacutter" ? "spray" : `${ty}.h`, size: S(c, tt) * .55, aspect: 2, rot: ang + Math.PI / 2, dur: 300, delay: i * 80, trail: false });
      e.at(300, () => { if (live(c, tt)) for (let i = 0; i < n; i++) slashStrip(e, b, rand(-.6, .6) + Math.PI / 4, S(c, tt) * 1.4, { color: id === "aquacutter" ? "#9FD8FF" : "#FFFFFF", width: 10, dur: 240, delay: i * 80 }); });
    }
    await after(c, 300 + (n - 1) * 80);
    landAll(c);
  };
  // the target's strength is drawn out in green motes back to the user (Giga Drain, Draining Kiss, Strength Sap, Pain Split)
  D.drain = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e;
    camFor(c, .36);
    if (a.has("kiss")) { const b = B(c, t, .6), s = S(c, t); orbs(e, mouth(c), b, "fairy", { n: 3, dur: 360, over: 120, wave: .1, size: s * .14, tex: "heart", ramp: "fairy.m", trail: false }); await after(c, 380); mat(e, { at: b, tex: "heart", lit: true, ramp: "fairy.m", size: [s * .12, s * .5], life: 520, occ: .8, emis: .4, grow: true }); glints(e, b, s, 6, "fairy.h", { r: .45 }); await after(c, 260); }
    else { const b = B(c, t), s = S(c, t); mat(e, { at: b, tex: "glow", ramp: "grass.h", size: [s * .3, s * 1.4], life: 600, alpha: .45, grow: true }); mat(e, { n: 26, at: () => [b[0] + rand(-.5, .5) * s, b[1] + rand(-.3, .5) * s], vel: () => [rand(-10, 10), -rand(s * .5, s * 1)], tex: "glow", ramp: "grass.h", size: [s * .07, s * .03], life: [400, 600], over: 300, emis: 1 }); glints(e, b, s, 8, "grass.h", { r: .5, over: 300 }); await after(c, 300); }
    landAll(c);
    if (live(c, t)) { if (a.has("kiss")) orbs(e, B(c, t), A(c), "fairy", { n: 20, dur: 560, over: 340, wave: .16, size: 9 * U(c), ramp: "fairy.m" }); else flowBack(c, t, 16); }
    await after(c, 420);
  };
  // a net is shot and wraps the target (Electroweb, String Shot, Toxic Thread)
  D.web = async c => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, ty = T(c), of = { electric: "electric", poison: "poison" }[ty] || "silk";
    camFor(c, .32);
    for (const tt of c.targets) {
      const b = endOf(c, tt), sT = S(c, tt), a0 = mouth(c);
      // thrown balled up, it opens as it flies and hangs on the target, every thread sagging
      sfx("shot", { type: ty, dur: 360, pan: panAt(c, a0) });
      webOf(e, of, q => { const k = clamp(q * 1500 / 360); return [lerp(a0[0], b[0], k), lerp(a0[1], b[1], k) - Math.sin(Math.PI * k) * sT * .12]; }, sT * .86, { dur: 1500, open: .42, run: ty === "electric" ? 1 : .15, ang: rand(-.3, .3) });
      e.at(360, () => {
        if (ty === "electric") { for (let i = 0; i < 6; i++) { const ang = around(6, i, .2); boltStrip(e, b, [b[0] + Math.cos(ang) * sT * .75, b[1] + Math.sin(ang) * sT * .75], { width: 4, dur: 520, depth: .2, forks: 1, delay: i * 60 }); } DEBRIS.electric(e, b, sT, .5); }
        else glints(e, b, sT, 6, ty === "poison" ? "poison.h" : "glint", { r: .6, over: 500 });
        if (live(c, tt)) move(c, tt, { sx: [1, .93, 1.02, 1], sy: [1, 1.03, .99, 1] }, { dur: 420 });
      });
    }
    await after(c, 380);
    landAll(c, { shards: false });
  };
  // a column shot into the sky comes down on every foe (Eruption, Water Spout)
  D.volcano = async (c, a) => {
    const e = c.e, ty = T(c), at = A(c, .8), s = S(c), water = ty === "water";
    camUser(c, 1.08, .3);
    await charge(c.stage, c.from, c.type, O(a, "c", 300));
    const up = a.opts.t ? Math.max(500, a.opts.t - 640) : 500;
    if (water) { beamOf(e, "water", [at[0], at[1] + s * .1], [at[0], at[1] - e.H * .9], { width: s * .24, flare: 1.7, dur: up + 260, reach: .3, tail: .72 }); for (let i = 0; i < 8; i++) e.at(i * up / 8, () => spray(e, "water", at, s, 30, { dir: -Math.PI / 2, arc: 1.6 })); }
    else { beamOf(e, "fire", [at[0], at[1] + s * .1], [at[0], at[1] - e.H * .9], { width: s * .26, flare: 2, dur: up + 260, reach: .3, tail: .72 }); smoke(e, [at[0], at[1] - s * .5], s * 1.3, 8, { rise: 120, alpha: .6, delay: 160 }); e.emit({ n: 60, at, vel: () => [rand(-1, 1) * s * 1.6, -rand(s * 2, s * 5)], acc: [0, s * 5], tex: "dot", ramp: "fire.c", size: [[2, 6], 1], life: [700, 1100], over: up }); }
    e.shake(.4);
    await after(c, up);
    camWide(c, .5);
    await Promise.all(c.targets.map(tt => fallOn(c, B(c, tt, .2), { n: 5, tex: "billow", ramp: water ? "water" : "fire", size: 46 * U(c), dur: 360, gap: 90, slant: 0, occ: water ? .85 : .4, emis: water ? .4 : 1, type: ty, glowK: water ? 0 : 1.6, face: water, rot: -Math.PI / 2, aspect: water ? .72 : 1 })));
    landAll(c, { power: 1.15 });
    for (const tt of c.targets) if (a.opts.r && live(c, tt)) linger(c, B(c, tt), S(c, tt), a.opts.r, O(a, "k", 1));
  };
  // the court quakes (Earthquake, Bulldoze)
  D.quake = async (c, a) => {
    const e = c.e;
    camUser(c, 1.06, .3);
    await hop(c, a.has("stomp") ? .16 : .26, 520);
    camWide(c, .3);
    quake(c.stage, c.from, { big: !a.has("stomp") });
    for (const tt of c.targets) move(c, tt, { y: [0, -S(c, tt) * .08, 0, -S(c, tt) * .04, 0] }, { dur: 600, ease: "out2" });
    await after(c, 200);
    landAll(c, { type: "ground" });
    await after(c, 300);
    void e;
  };
  // the ground splits under the target (Fissure)
  D.crack = async c => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, [x, y] = B(c, t, 0), s = S(c, t);
    // Fissure as Scarlet and Violet play it: the floor under the target splits, a great slab of earth heaves up carrying it, gold light
    // breaks out of the crack beneath, and the slab falls apart
    camOn(c, t, 1.08, .3);
    mat(e, { at: [x, y], tex: "crack", ramp: "scorch", size: [s * .6, s * 1.2], aspect: 3, life: 1600, occ: 1, emis: 0, layer: 0, grow: true });
    dust(e, [x, y], s * 1.4, 8);
    e.shake(.5);
    for (let i = 0; i < 11; i++) {
      const u = i / 10 - .5, near = i % 2, big = 1 - Math.abs(u) * 1.5, px = x + u * s * 1.35, py = y + s * (near ? .20 : .04), up = s * (.10 + .26 * big) * rand(.9, 1.15), out = u * s * .5;
      solidOf(e, "rock", "crag", q => { const g = 1 - Math.pow(1 - clamp(q * 4), 3), f = Math.max(0, (q - .58) / .42); return [px + out * f, py - up * g + s * .75 * f * f]; }, s * (.12 + .14 * big) * rand(.85, 1.1), { dur: 1100, delay: Math.abs(u) * 140, spin: rand(-.5, .5), layer: near, fade: .86 });
    }
    if (live(c, t)) move(c, t, { y: [0, -s * .3, -s * .3, s * .1, 0] }, { dur: 1100, at: [0, .2, .62, .8, 1], eases: ["out", "linear", "in2", "out"] });
    e.at(420, () => {
      plumeAt(e, "fire", [x, y + s * .12], s * 1.0, s * .7, { dur: 620, layer: 0 });
      mat(e, { n: 18, at: [x, y + s * .15], r: [s * .6, s * .05], tex: "streak", ramp: "gold", vel: () => [rand(-10, 10), -rand(s * 2.5, s * 4)], face: true, size: [4, 2], aspect: [14, 26], life: [260, 420], over: 220 });
      e.shake(.6);
    });
    e.at(700, () => { DEBRIS.ground(e, [x, y], s * 1.3, 1.4); DEBRIS.rock(e, [x, y - s * .1], s * 1.2, 1); e.shake(.8); });
    await after(c, 700);
    landAll(c);
  };

  /* ---------- verbs: on itself ---------- */
  const selfAt = c => A(c, .45);
  D.blades = async c => {
    // Swords Dance: solid lit blades of steel turn round the user, rise, and cross over its head in a flash
    const e = c.e, at = selfAt(c), s = S(c);
    camUser(c, 1.16, .3);
    orbit(c, [at[0], at[1] + s * .22], s, { n: 6, r0: .84, r1: .62, turns: 1.2, flat: .30, dur: 900, tex: "sword", ramp: "steel.c", sz: s * .46, rise: .12, upright: true });
    vortexOf(e, "steel", A(c, .02), s * .85, s * 1.1, { dur: 900, layer: 0, a: .5 });
    e.at(900, () => {
      for (const sg of [-1, 1]) toyOf(e, "sword", "steel.c", q => { const g = 1 - Math.pow(1 - clamp(q * 3), 3); return [at[0] - sg * s * (.75 - .57 * g), at[1] - s * (.12 + .06 * g)]; }, s * .27, { dur: 620, ang: -Math.PI / 2 + sg * .72, glow: .7 });
      burstAt(e, "steel", [at[0], at[1] - s * .56], s * .5, { dur: 300, delay: 170, p: .6 });
      sparks(e, [at[0], at[1] - s * .56], 14, "steel", { ramp: "gold" });
    });
    await Promise.all([after(c, 1050), aura(c.stage, c.from, "fighting", 1, 900)]);
    await boost(c.stage, c.from, 2);
  };
  D.dance = async (c, a, inner = false) => {
    // Dragon Dance: a blue-violet blaze climbs round the user as it moves; Quiver Dance: shining scales of light lift off it
    const e = c.e, at = selfAt(c), s = S(c), ty = T(c), id = c.id;
    if (!inner) camUser(c, 1.14, .3);
    move(c, c.from, { rot: [0, .12, -.12, .08, 0], y: [0, -s * .05, 0, -s * .04, 0] }, { dur: 900, ease: "sine" });
    if (id === "dragondance" || ty === "dragon") {
      swish(c, at, 900, 5);
      const [x, y] = A(c, .05);
      // 2026-11-07 round 3, from Scarlet and Violet: a magenta dome of dragon power closes round it, streams of pink and violet
      // swirling over its face (no white blaze; forty emissive lobes summed to white)
      vortexOf(e, "dragon", [x, y], s * 1.25, s * 1.55, { dur: 960, layer: 0, a: .9 });
      vortexOf(e, "dragon", [x, y], s * 1.05, s * .62, { dur: 960, a: .75 });
      floorLight(e, "dragon", [x, y], s, { dur: 960 });
      mat(e, { n: 20, at, r: s * .55, tex: "dot", ramp: "magenta", vel: () => [rand(-15, 15), -rand(20, 60)], size: [s * .03, s * .01], life: [500, 800], over: 700 });
      move(c, c.from, { rimR: [.88, .88], rimG: [.24, .24], rimB: [.8, .8], rimA: [0, .8, 0] }, { dur: 900 });
    } else {
      orbit(c, at, s, { n: 14, r0: .75, r1: .55, turns: 1.5, flat: .3, dur: 900, tex: "glint", ramp: `${ty}.h`, sz: s * .16, rise: .9, steps: 12 });
      mat(e, { n: 24, at, r: s * .5, tex: "petal", lit: true, ramp: `${ty}.m`, vel: () => [rand(-30, 30), -rand(40, 100)], spin: [-4, 4], rot: "rand", size: [s * .08, s * .05], aspect: .7, life: [700, 1000], over: 600, occ: .5, emis: .6 });
      aura(c.stage, c.from, c.type, 1, 900);
    }
    await after(c, 920);
    if (!inner) await boost(c.stage, c.from, 1);
  };
  D.flex = async (c, a, inner = false) => {
    // Bulk Up: it tenses, red-orange power swells off it in rising streaks and a heat of light
    const e = c.e, at = selfAt(c), s = S(c), grow = c.id === "growth", ty = grow ? "grass" : T(c) === "normal" ? "fighting" : T(c);
    if (!inner) camUser(c, 1.16, .3);
    mat(e, { n: 20, at: A(c, .1), r: [s * .45, s * .1], tex: "streak", ramp: grow ? "grass" : `${ty}.h`, vel: () => [0, -rand(s * 1.6, s * 2.6)], face: true, size: [3, 2], aspect: [10, 18], life: [300, 450], over: 520, alpha: .9 });
    if (grow) mat(e, { n: 14, at: A(c, .1), r: [s * .45, s * .1], tex: "leaf", lit: true, ramp: "leaf.c", vel: () => [rand(-30, 30), -rand(s * .8, s * 1.4)], spin: [-6, 6], rot: "rand", size: [s * .1, s * .1], aspect: 1.9, life: 800, over: 500, occ: 1, emis: .2 });
    else plumeAt(e, ty, A(c, .02), s * .85, s * 1.25, { dur: 900, layer: 0 });
    await Promise.all([move(c, c.from, { sx: [1, 1.1, 1.1, 1], sy: [1, .94, 1.05, 1] }, { dur: 620 }), aura(c.stage, c.from, ty, 1, 620)]);
    glints(e, at, s, 4, `${ty}.h`, { r: .5 });
    if (!inner) await boost(c.stage, c.from, 1);
  };
  D.gears = async c => {
    // Shift Gear: two machined wheels mesh and turn against each other, sparks thrown off their teeth
    const e = c.e, at = selfAt(c), s = S(c), R = s * .33, r = R * .7, a = .5, meet = [at[0] + s * .08, at[1] + s * .06];
    camUser(c, 1.16, .3);
    // the pitch lines touch, and the small wheel (7 teeth to 10) turns 10/7 as fast the other way
    const c1 = [meet[0] - Math.cos(a) * R * .9, meet[1] - Math.sin(a) * R * .9], c2 = [meet[0] + Math.cos(a) * r * .9, meet[1] + Math.sin(a) * r * .9];
    gearOf(e, "iron", c1, R, { teeth: 10, speed: 2.8, phase: a, dur: 1100 });
    gearOf(e, "gold", c2, r, { teeth: 7, speed: -4, phase: a + Math.PI + Math.PI / 7, dur: 1100, z: 2 });
    for (let i = 0; i < 4; i++) e.at(200 + i * 160, () => sparks(e, meet, 8, "steel", { ramp: "gold", speed: [s * 2, s * 4], len: [6, 12] }));
    await after(c, 900);
    await boost(c.stage, c.from, 2);
  };
  D.shell = async c => {
    // Shell Smash: it cracks its own shell, lit fragments burst off, a flash of power
    const e = c.e, at = selfAt(c), s = S(c);
    camUser(c, 1.16, .3);
    await move(c, c.from, { sx: [1, .9, 1.1], sy: [1, 1.1, .92] }, { dur: 400 });
    mat(e, { n: 18, at, r: s * .35, tex: "chip", lit: true, ramp: "chip", speed: [s * 1.6, s * 3.4], acc: [0, s * 5], rot: "rand", spin: [-8, 8], size: [[s * .08, s * .15], "same"], life: [600, 900], occ: 1, emis: .2 });
    // (round 3: no flames over its body; the shell bursts, a gold star of the crack, and its power shows as a red-orange rim)
    mat(e, { at, tex: "spark", ramp: "gold", size: [s * .3, s * 1.3], rot: rand(0, 3), life: 240, grow: true });
    shock(e, at, s * 2.6); e.shake(.35);
    move(c, c.from, { rimR: [1, 1], rimG: [.42, .42], rimB: [.15, .15], rimA: [0, .9, 0] }, { dur: 700 });
    await boost(c.stage, c.from, 2);
  };
  D.drum = async c => {
    // Belly Drum: it beats its belly, each beat a puff of force off it, then red power blazes up
    const e = c.e, at = selfAt(c), s = S(c);
    camUser(c, 1.18, .3);
    for (let i = 0; i < 4; i++) e.at(i * 160, () => { move(c, c.from, { sx: [1, 1.08, 1], sy: [1, .92, 1] }, { dur: 150 }); mat(e, { at: [at[0], at[1] + s * .1], tex: "spark", ramp: "fire", size: [s * .2, s * .9], rot: rand(0, 3), life: 160, grow: true }); shock(e, at, s * 1.8, { dur: 260 }); e.shake(.14); });
    await after(c, 680);
    fire(e, A(c, .05), s, 22, { r: [.45, .08], up: 1.6, size: [.16, .34], over: 600 });
    await Promise.all([aura(c.stage, c.from, "fire", 2, 700), boost(c.stage, c.from, 6)]);
  };
  D.sigil = async c => {
    // Calm Mind, Nasty Plot: its mind gathers: the air about its head bends, light of its type circles in and settles into it
    const e = c.e, s = S(c), ty = T(c), head = A(c, .82), dark = c.id === "nastyplot";
    camUser(c, 1.16, .3);
    if (dark) darken(c.stage, .35, 1000);
    for (let i = 0; i < 3; i++) mat(e, { at: head, tex: "wave", ramp: "white", size: [s * 1.6, s * .2], life: 600, delay: i * 200, distort: true, grow: true });
    orbit(c, head, s * .7, { n: 10, r0: 1.1, r1: .2, turns: 1.4, flat: .45, dur: 900, tex: "glint", ramp: `${ty}.h`, sz: s * .12, steps: 12 });
    mat(e, { at: head, tex: "glow", ramp: `${ty}.h`, size: [s * .1, s * .9], life: 900, alpha: .5, grow: true });
    if (dark) mat(e, { at: head, tex: "eye", ramp: "dark.h", size: [s * .1, s * .32], aspect: 1.7, life: 800, emis: .8, grow: true });
    await Promise.all([aura(c.stage, c.from, c.type, 1, 900), after(c, 920)]);
    glints(e, head, s, 6, `${ty}.h`, { r: .3 });
    await boost(c.stage, c.from, dark ? 2 : 1);
  };
  D.focus = async c => {
    // Focus Energy: a wind of power spirals up round it, orange-white, and it braces
    const e = c.e, at = selfAt(c), s = S(c);
    camUser(c, 1.18, .3);
    orbit(c, [at[0], at[1] + s * .35], s, { n: 12, r0: .8, r1: .45, turns: 1.4, flat: .3, dur: 800, tex: "streak", ramp: "fire", sz: 5, rise: 1.2, aspect: 7 });
    orbit(c, [at[0], at[1] + s * .35], s, { n: 8, r0: .7, r1: .4, turns: 1.2, flat: .3, dur: 800, tex: "flame", ramp: "fire.h", sz: s * .14, rise: 1.1, delay: 80 });
    await Promise.all([move(c, c.from, { sy: [1, .95, 1.03, 1] }, { dur: 800 }), aura(c.stage, c.from, "fire", 1, 800), after(c, 820)]);
    glints(e, A(c, .8), s, 4, "fire.h", { r: .3 });
  };
  D.harden = async c => {
    // a sheen runs down it: Iron Defense a mirror shine of steel, Acid Armor a gloss of liquid, Cosmic Power stars, Cotton Guard cotton
    const e = c.e, at = selfAt(c), s = S(c), id = c.id;
    camUser(c, 1.16, .3);
    if (id === "minimize") await move(c, c.from, { sx: [1, .5, 1], sy: [1, .5, 1] }, { dur: 600 });
    if (id === "cottonguard") for (let i = 0; i < 9; i++) { const an = around(9, i, .2); cloudAt(e, "cotton", [at[0] + Math.cos(an) * s * .5, at[1] + s * .1 + Math.sin(an) * s * .42], s * .10, s * .24, { dur: 900, delay: i * 20, a: .95, hold: .4, layer: Math.sin(an) < .1 ? 0 : 1 }); }
    else if (id === "acidarmor") { bubbleOf(e, "poison", at, s * .72, { dur: 900, light: .5, a: .8 }); }
    else if (id === "cosmicpower") { orbit(c, at, s, { n: 10, r0: .9, r1: .5, turns: 1, flat: .4, dur: 800, tex: "star", ramp: "gold.c", sz: s * .1, lit: true, emis: .8, occ: .4 }); }
    else if (id === "stockpile") { for (let i = 0; i < 3; i++) { const an = [2.75, .4, 1.6][i]; orbOf(e, T(c), q => { const g = 1 - q * q; return [at[0] + Math.cos(an) * s * .95 * g, at[1] + Math.sin(an) * s * .75 * g]; }, s * .13, { dur: 440, delay: i * 170, tail: 3.4, spin: 3, hot: .2, grow: q => Math.min(1, q * 4) * (1 - .5 * q) }); } }
    glints(e, at, s, 6, "glint", { r: .45, delay: 250, over: 350 });
    const steel = id === "irondefense" || id === "shelter";
    await Promise.all([move(c, c.from, { tintR: [1, steel ? .82 : 1], tintG: [1, steel ? .88 : 1], tintB: [1, 1], tintA: [0, steel ? .35 : .15, 0], rimR: [.85, .85], rimG: [.92, .92], rimB: [1, 1], rimA: [0, .8, 0] }, { dur: 700 }), move(c, c.from, { sheen: [0, 1, 0, 1, 0], }, { dur: 980, at: [0, .48, .481, .999, 1], ease: "linear" }), after(c, 600)]);
    await boost(c.stage, c.from, 2);
  };
  D.speed = async c => {
    // Agility: it darts side to side faster than the eye, copies of it left behind and the wind of each dart streaming off it
    const e = c.e, a = actorOf(c.stage, c.from), s = S(c), [x, y] = A(c), rock = c.id === "rockpolish" || c.id === "autotomize";
    camUser(c, 1.14, .3);
    if (a) { a.trail = true; a.hist = []; }
    swish(c, [x, y], 240, 6, 100, 60);
    [[-1, 0], [1, 140], [-1, 300], [1, 450]].forEach(([sg, d], i) => { const y0 = y + s * [.12, -.16, .26, 0][i], span = s * [.7, .8, .6, .5][i]; cometOf(e, rock ? "rock" : "flying", q => [x + sg * span * lerp(-1, .9, 1 - Math.pow(1 - q, 2)), y0], s * .15, sg > 0 ? 0 : Math.PI, { dur: 300, delay: d, layer: i % 2, len: 5.5, a: .85 }); });
    const dust0 = A(c, 0); for (const d of [40, 330]) e.at(d, () => cloudAt(e, "dust", [dust0[0], dust0[1] - s * .03], s * .12, s * .34, { dur: 520, a: .55, squash: 2, layer: 0 }));
    await Promise.all([move(c, c.from, { x: [0, -s * .3, s * .3, -s * .2, s * .15, 0], ghost: [0, 1, 1, 1, 1, 0], rimR: [.45, .45], rimG: [.72, .72], rimB: [1, 1], rimA: [0, .8, 0] }, { dur: 700, ease: "inout" }), rock ? move(c, c.from, { sheen: [0, 1] }, { dur: 640, ease: "linear" }) : null]);
    if (a) a.trail = false;
    await boost(c.stage, c.from, 2);
  };
  D.charge = async c => { camUser(c, 1.16, .3); await Promise.all([charge(c.stage, c.from, "electric", 600), aura(c.stage, c.from, "electric", 1, 600)]); for (let i = 0; i < 4; i++) { const [x, y] = selfAt(c), s = S(c), a0 = around(4, i); boltStrip(c.e, [x, y], [x + Math.cos(a0) * s * .6, y + Math.sin(a0) * s * .6], { width: 4, dur: 240, flicker: 3, forks: 0, steps: 5, delay: i * 50 }); } await after(c, 300); };
  // Conversion: blocks of light gather out of the air and set themselves about it, then it is another; Transform: a glass of light closes on it
  const recast = c => {
    const e = c.e, at = selfAt(c), s = S(c), cols = ["electric", "ice", "psychic", "grass"];
    camUser(c, 1.14, .3);
    if (c.id === "transform") { vortexOf(e, "psychic", A(c, .0), s * .62, s * 1.15, { dur: 820, a: .75, layer: 0 }); bubbleOf(e, "psychic", at, s * .74, { dur: 860, light: .9 }); return; }
    for (let i = 0; i < 14; i++) { const an = i * 2.39996, l = i % 2, rr = s * (.34 + .30 * ((i * 7) % 5) / 5); solidOf(e, "cube", cols[i % 4], q => { const k = 1 - Math.pow(1 - clamp(q * 1.8), 3), o = q > .72 ? (q - .72) / .28 : 0; return [at[0] + Math.cos(an + (1 - k) * 2) * lerp(s * 1.5, rr, k) * (1 + o * o * 1.6), at[1] + Math.sin(an + (1 - k) * 2) * lerp(s * 1.1, rr * .95, k) * (1 + o * o * 1.6)]; }, s * (.055 + .03 * (i % 3)), { dur: 900, delay: i * 14, spin: 3, glow: .7, layer: l, fade: .9, grow: q => (q > .72 ? 1 - (q - .72) * 2 : 1) }); }
    floorLight(e, "electric", A(c, 0), s * .7, { dur: 900 });
  };
  D.heal = async c => { camUser(c, 1.12, .3); await heal(c.stage, c.from); };
  D.roost = async c => { const e = c.e, at = selfAt(c), s = S(c); camUser(c, 1.12, .3); driftOf(e, "feather", "down", [at[0], at[1] - s * .75], s, { n: 9, r: [.75, .22], fall: 1.15, size: .18, dur: 1300, over: 380 }); await heal(c.stage, c.from); };
  D.sunheal = async c => {
    // Synthesis, Morning Sun, Moonlight: a shaft of light comes down on it, motes of it fall and soak in
    const e = c.e, [x, y] = A(c, 0), s = S(c), moon = c.id === "moonlight";
    camUser(c, 1.1, .3);
    if (moon) darken(c.stage, .35, 1100);
    mat(e, { at: [x, y - e.H * .45], tex: "glow", ramp: moon ? "fairy.h" : "gold", size: [s * 1.6, s * 1.9], aspect: s * 1.9 / (e.H * 1.1), life: 1100, alpha: .18, grow: true });
    mat(e, { at: [x, y - s * .3], tex: "glow", ramp: moon ? "fairy.h" : "gold", size: [s * .6, s * 1.4], life: 1000, alpha: .16, grow: true });
    mat(e, { n: 40, at: () => [x + rand(-.55, .55) * s, y - e.H * .6], vel: () => [0, e.H * rand(.9, 1.3)], tex: "glint", ramp: moon ? "fairy.h" : "gold", size: [s * .06, s * .12], life: 600, over: 700, emis: 1 });
    glints(e, [x, y - s * .9], s, 6, moon ? "fairy.h" : "gold", { r: .5, delay: 300 });
    await heal(c.stage, c.from);
  };
  D.rest = async c => {
    const e = c.e, s = S(c), [x, y] = A(c, .85);
    camUser(c, 1.12, .3);
    move(c, c.from, { sy: [1, .94, 1], y: [0, s * .03, 0] }, { dur: 1200, ease: "sine" });
    mat(e, { n: 3, at: [x + s * .30, y + s * .20], each: i => ({ delay: i * 330, size: [s * .08, s * (.15 + i * .035)] }), tex: "z", lit: true, ramp: "white.h", vel: [s * .40, -s * .32], life: 1200, rot: -.15 });
    await after(c, 500);
    await heal(c.stage, c.from);
  };
  D.wish = async c => {
    // a star falls from the sky onto it (Wish, Healing Wish)
    const e = c.e, [x, y] = A(c, .6), s = S(c);
    camUser(c, 1.1, .35);
    toyOf(e, "star", "gold", q => [lerp(x - e.W * .3, x, q), lerp(-20, y, q)], s * .17, { dur: 620, ang: q => q * 3.4, glow: 1 });
    for (let i = 0; i < 16; i++) { const t2 = i / 16; mat(e, { at: [lerp(x - e.W * .3, x, t2), lerp(-20, y, t2)], tex: "spark", ramp: "gold", size: [s * .2, 0], life: 400, delay: t2 * 600 }); }
    await after(c, 600);
    glow(e, [x, y], s * 1.4, "electric", { dur: 600, ramp: "gold", alpha: .2 });
    glints(e, [x, y], s, 10, "gold", { r: .6, over: 300 });
    await heal(c.stage, c.from);
  };
  D.protect = async c => {
    // it braces and a light of its guard gathers round it (the guard itself closes when the line says it holds)
    const e = c.e, at = selfAt(c), s = S(c), t = { kingsshield: "steel", banefulbunker: "poison", spikyshield: "grass", detect: "fighting", obstruct: "dark", silktrap: "bug", burningbulwark: "fire" }[c.id] || "grass";
    camUser(c, 1.14, .3);
    // 2026-11-07: Scarlet and Violet close the ball at once; no rim light on the body (it read as the body turning white), the panes'
    // own pale blue gathers as motes drawn in to it
    const ramp = c.id === "protect" ? "guard" : `${t}.h`;
    for (let i = 0; i < 14; i++) { const a0 = around(14, i), r = s * rand(.9, 1.2), st = [at[0] + Math.cos(a0) * r, at[1] + Math.sin(a0) * r * .85]; mat(e, { at: st, vel: [(at[0] - st[0]) * 3, (at[1] - st[1]) * 3], drag: 2, tex: "dot", ramp, size: [s * .05, s * .02], life: 260, delay: i * 8, emis: 1 }); }
    await Promise.all([move(c, c.from, { sy: [1, .95, 1] }, { dur: 300 }), after(c, 240)]);
  };
  D.endure = async c => {
    // Endure: it clenches, a red heat of will blazes up round it
    const e = c.e, s = S(c);
    camUser(c, 1.16, .3);
    // (2026-11-07 round 3, Scarlet and Violet: no flames; its outline burns red and red strokes of will rise off it, twice)
    const [x, y] = A(c, .05);
    for (let k = 0; k < 2; k++) mat(e, { n: 14, at: [x, y], r: [s * .4, s * .05], tex: "streak", ramp: "recall", vel: () => [rand(-8, 8), -rand(s * 1.6, s * 2.4)], face: true, size: [4, 2], aspect: [10, 18], life: [260, 380], over: 200, delay: k * 280 });
    // its will stands up behind it, the body itself left clear
    plumeAt(e, "rage", A(c, -.04), s * .56, s * 1.25, { dur: 760, layer: 0, spread: .7, a: .9 }); floorLight(e, "rage", A(c, 0), s * .7, { dur: 760, k: .9 });
    await Promise.all([move(c, c.from, { sy: [1, .92, 1, .94, 1], rimR: [1, 1], rimG: [.25, .25], rimB: [.22, .22], rimA: [0, .9, .3, .9, 0] }, { dur: 640 }), after(c, 640)]);
  };
  D.guard = async c => {
    // Wide Guard, Quick Guard: a wall of lit panels rises in front of the whole side, a glint running along it
    const e = c.e, [x, y] = A(c, .4), s = S(c), ty = T(c), own = actorOf(c.stage, c.from)?.own, fx = x + (own ? s * .8 : -s * .8);
    camUser(c, 1.06, .35);
    bubbleOf(e, ty, [fx - (own ? s : -s) * .5, y], s * .78, { dur: 950, light: .8, a: .85 });
    glints(e, [fx, y], s, 8, "glint", { r: .7, over: 500 });
    await after(c, 760);
  };
  D.spotlight = async c => {
    // Follow Me, Rage Powder: a light comes down on it and draws every eye
    const e = c.e, [x, y] = A(c, 0), s = S(c), rage = c.id === "ragepowder";
    camUser(c, 1.12, .3);
    darken(c.stage, .5, 1000);
    mat(e, { at: [x, y - e.H * .45], tex: "glow", ramp: rage ? "fire.h" : "white.h", size: [s * 1.6, s * 1.8], aspect: s * 1.8 / (e.H * 1.1), life: 1000, alpha: .2, layer: 0, grow: true });
    mat(e, { at: [x, y], tex: "glow", ramp: rage ? "fire.h" : "white.h", size: [s * .6, s * 1.6], aspect: 3, life: 1000, alpha: .14, layer: 0, grow: true });
    mat(e, { n: 30, at: () => [x + rand(-.5, .5) * s, y - s * rand(.3, 1.4)], vel: () => [rand(-8, 8), rand(10, 30)], tex: rage ? "dot" : "glint", ramp: rage ? "fire.h" : "white.h", size: [s * .03, s * .06], life: 900, over: 500, emis: 1 });
    move(c, c.from, { y: [0, -s * .05, 0] }, { dur: 900 });
    await after(c, 900);
  };
  D.sub = async c => {
    const e = c.e, s = S(c);
    camUser(c, 1.12, .3);
    move(c, c.from, { x: [0, (actorOf(c.stage, c.from)?.own ? -1 : 1) * s * .18, 0], sy: [1, .9, 1], rot: [0, -.08, 0] }, { dur: 520 });
    smoke(e, A(c, .2), s * 1.4, 10, { ramp: e.light ? "smoke.l" : "steam", rise: 50, alpha: .85, spread: .5 });
    glints(e, A(c, .4), s, 6, "white.h", { r: .5, delay: 200 });
    await after(c, 400);
  };
  D.morph = async c => { recast(c); await after(c, 300); await morph(c.stage, c.from); };
  D.aura = async c => {
    // the user wraps itself in its type: Aqua Ring a veil of water rings and bubbles, Ingrain roots, Magnet Rise a hum of current
    const e = c.e, s = S(c), at = selfAt(c), ty = T(c), id = c.id;
    camUser(c, 1.14, .3);
    if (id === "aquaring") {
      // 2026-11-07: three ribbons of running water wind round it at three heights, each only an arc of a ring at a time (never a
      // closed circle), bubbles rising inside them
      const col = e.light ? "#3F9CEB" : "#5DB4FF";
      for (let i = 0; i < 3; i++) {
        const hy = at[1] + s * (.38 - i * .3), rx = s * (.66 - Math.abs(i - 1) * .08), sg = i % 2 ? -1 : 1;
        const path = u => { const th = sg * u * Math.PI * 3.4 + i * 2; return [at[0] + Math.cos(th) * rx, hy + Math.sin(th) * rx * .26 - u * s * .06]; };
        pathStrip(e, path, { color: col, width: 12, dur: 1000, delay: i * 110, mode: 4, head: .28, tailLag: .28, n: 56, occ: .8, emis: .35 });
        pathStrip(e, path, { color: "#CFEBFF", width: 3, dur: 1000, delay: i * 110 + 30, mode: 1, head: .28, tailLag: .22, n: 56 });
      }
      mat(e, { n: 18, at: [at[0], at[1] + s * .4], r: [s * .5, s * .1], tex: "bubble", lit: true, ramp: "water.l", vel: () => [rand(-8, 8), -rand(s * .5, s)], size: [[s * .05, s * .1], s * .03], life: [600, 900], over: 700, occ: .9, emis: .4 });
    }
    else if (id === "ingrain") { const [x, y] = A(c, 0); swish(c, [x, y], 800, 3, 80); for (let i = 0; i < 6; i++) vineOf(e, "root", [x + (i - 2.5) * s * .19, y + (i % 2 ? .10 : -.02) * s], s * rand(.42, .62), { unit: s * .5, sway: .26, width: .11, style: 1, dur: 1100, delay: i * 50, layer: i % 2, ang: (i - 2.5) * .22 }); driftOf(e, "leaf", "vine", [x, y - s * .5], s, { n: 8, r: [.7, .3], fall: .45, size: .08, over: 400, dur: 900 }); }
    else if (id === "magnetrise") { for (let i = 0; i < 5; i++) { const a0 = rand(0, 6.28); boltStrip(e, [at[0] + Math.cos(a0) * s * .5, at[1] + s * .5], [at[0] + Math.cos(a0 + 1) * s * .5, at[1] + s * .55], { width: 4, dur: 300, delay: i * 120, forks: 0, steps: 6 }); } }
    else orbit(c, at, s, { n: 10, r0: .8, r1: .6, turns: 1, flat: .35, dur: 800, tex: "glint", ramp: `${ty}.h`, sz: s * .12, rise: .6, steps: 10 });
    await aura(c.stage, c.from, c.type, 1, 800);
  };

  /* ---------- verbs: at another ---------- */
  // will-o'-wisp: pale flames circle the user and float across to the target
  D.wisp = async (c, a) => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, at = A(c), s = S(c), cD = Math.min(O(a, "c", 480), GATHER_MAX), tD = O(a, "t", 620);
    camUser(c, 1.12, .3);
    // 포켓몬 챔피언스: small red-orange balls of flame turn round the user and float across, a violet light in the user
    aura(c.stage, c.from, "ghost", 1, cD + 220);
    orbit(c, at, s, { n: 4, r0: .62, r1: .62, turns: .6 * cD / 480, flat: .5, dur: cD + 20, tex: "billow", ramp: "fire.c", sz: s * .17, steps: 6, lit: true, occ: .3, emis: 1 });
    await after(c, cD);
    k.fxMark("emit");
    camFor(c, .36);
    for (const tt of c.targets) orbs(e, at, B(c, tt), "fire", { n: 4, dur: tD - 20, over: 200, wave: .2, size: S(c, tt) * .18, tex: "billow", ramp: "fire.c" });
    e.at(tD, () => c.targets.forEach(tt => live(c, tt) && DEBRIS.fire(e, B(c, tt), S(c, tt), .6)));
    await after(c, tD);
    landAll(c, { shards: false });
    for (const tt of c.targets) if (a.opts.r && live(c, tt)) linger(c, B(c, tt), S(c, tt), a.opts.r, O(a, "k", 1));
  };
  D.zap = async c => {
    // Thunder Wave: a crackling wave of current runs at it and closes round it in a cage of sparks
    const t = aim(c);
    if (!t) return false;
    const e = c.e;
    camFor(c, .32);
    await charge(c.stage, c.from, "electric", 240);
    for (const tt of c.targets) {
      const b = B(c, tt), sT = S(c, tt), a0 = mouth(c);
      orbOf(e, "electric", q => [lerp(a0[0], b[0], q), lerp(a0[1], b[1], q)], sT * .2, { dur: 300, tail: 4, spin: 6 });
      boltStrip(e, a0, b, { width: 6, dur: 320, flicker: 6, forks: 2 });
      e.at(260, () => { for (let i = 0; i < 8; i++) { const a1 = around(8, i), a2 = a1 + .9; boltStrip(e, [b[0] + Math.cos(a1) * sT * .55, b[1] + Math.sin(a1) * sT * .6], [b[0] + Math.cos(a2) * sT * .55, b[1] + Math.sin(a2) * sT * .6], { width: 5, dur: 420, flicker: 6, forks: 0, steps: 6, delay: i * 20 }); } DEBRIS.electric(e, b, sT, .9); });
    }
    await after(c, 460);
    landAll(c, { shards: false });
  };
  D.splash = async c => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, ty = T(c);
    camFor(c, .32);
    move(c, c.from, { sy: [1, .92, 1.04, 1] }, { dur: 360 });
    for (const tt of c.targets) {
      const b = endOf(c, tt), sT = S(c, tt), a0 = mouth(c);
      const liquid = { water: "water.l", poison: "toxic.c", grass: "leaf.c", fire: "fire.c" }[ty] || `${ty}.m`;
      // a gout: one big glossy blob leading, a string of smaller ones behind it
      if (ty === "water") for (let i = 0; i < 6; i++) fly(c, a0, [b[0] + rand(-.1, .1) * sT, b[1] + rand(-.1, .1) * sT], { tex: i ? "bubble" : "drop", lit: true, ramp: liquid, size: sT * (i ? rand(.12, .2) : .32), dur: 380, delay: i * 30, arc: .25, face: !i, rot: -Math.PI / 2, aspect: i ? 1 : .72, trail: false, glowK: 0, core: false, occ: .9, emis: .45 });
      else { for (let i = 0; i < 3; i++) sfx("shot", { type: ty, dur: 380, at: i * 60, pan: panAt(c, a0) }); for (let i = 0; i < 6; i++) { const k = i ? rand(.07, .13) : .24, jx = rand(-.14, .14) * sT, jy = rand(-.14, .14) * sT, up = rand(.20, .34); orbOf(e, ty, q => [lerp(a0[0], b[0] + jx, q), lerp(a0[1], b[1] + jy, q) - Math.sin(q * 3.14) * sT * up * 2], sT * k, { dur: 380, delay: i * 26, tail: i ? 2.2 : 4.2, spin: 2 }); } }
      e.at(380, () => { if (live(c, tt)) {
        if (ty !== "water") burstAt(e, ty, b, sT * .8, { dur: 560, rays: 0 });
        mat(e, { n: 26, at: b, tex: "drop", lit: true, ramp: liquid, speed: [sT * 1.2, sT * 2.8], dir: -Math.PI / 2, arc: 2.6, acc: [0, sT * 5], face: true, rot: -Math.PI / 2, aspect: .72, size: [[sT * .07, sT * .12], sT * .04], life: [500, 800], occ: .9, emis: .4 });
        mat(e, { n: 10, at: b, r: sT * .3, tex: "billow", lit: true, ramp: liquid, speed: [sT * .5, sT * 1.4], drag: 3, size: [[sT * .14, sT * .22], [sT * .3, sT * .45]], life: [400, 600], erode: .5, rot: "rand", occ: .8, emis: .45, grow: true });
        if (ty === "poison") DEBRIS.poison(e, b, sT, 1); if (ty === "water") splash(e, b, sT, 1.2);
      } });
    }
    await after(c, 400);
    landAll(c, { shards: false });
  };
  D.powder = async c => {
    // Sleep Powder, Spore, Stun Spore: a glittering cloud of spores puffs out and settles over it
    const t = aim(c);
    if (!t) return false;
    const e = c.e, id = c.id;
    const ramp = id === "stunspore" ? "electric.h" : id === "poisonpowder" ? "poison.h" : id === "cottonspore" ? "white.h" : id === "magicpowder" ? "psychic.h" : id === "spore" ? "fire.h" : "grass.h";
    camFor(c, .36);
    move(c, c.from, { y: [0, -S(c) * .06, 0] }, { dur: 400 });
    for (const tt of c.targets) {
      const [x, y] = B(c, tt, .5), sT = S(c, tt);
      orbs(e, mouth(c), [x, y - sT * .5], "grass", { n: 10, dur: 500, over: 200, wave: .12, size: sT * .06, ramp, trail: false });
      if (id === "cottonspore") mat(e, { n: 22, at: () => [x + rand(-.6, .6) * sT, y - sT * rand(.4, 1.1)], vel: () => [rand(-12, 12), rand(30, 70)], bob: [4, 8], period: [1, 2], tex: "tuft", lit: true, ramp: "white.h", size: [[sT * .08, sT * .14], sT * .06], rot: "rand", spin: [-1, 1], life: [900, 1300], delay: 450, over: 500, occ: 1, emis: .1 });
      else mat(e, { n: 60, at: () => [x + rand(-.6, .6) * sT, y - sT * rand(.4, 1.1)], vel: () => [rand(-12, 12), rand(30, 70)], bob: [4, 8], period: [1, 2], tex: "glow", ramp, size: [[sT * .04, sT * .08], sT * .02], life: [900, 1300], delay: 450, over: 500 });
      mat(e, { n: 26, at: () => [x + rand(-.6, .6) * sT, y - sT * rand(.4, 1.1)], vel: () => [rand(-12, 12), rand(30, 70)], tex: "glint", ramp, size: [sT * .03, sT * .08], life: [700, 1000], delay: 450, over: 500, emis: 1, grow: true });
      mat(e, { n: 6, at: [x, y - sT * .2], r: sT * .4, tex: "cloud", ramp: id === "poisonpowder" ? "toxic" : "mist", size: [sT * .4, sT * .9], life: 1100, delay: 450, alpha: .35, occ: .3, emis: .5, grow: true });
    }
    await after(c, 1100);
    landAll(c, { shards: false });
  };
  D.yawn = async c => {
    const t = aim(c);
    if (!t) return false;
    camUser(c, 1.16, .3);
    await move(c, c.from, { sy: [1, 1.08, 1], sx: [1, .96, 1], rot: [0, -.06, 0] }, { dur: 420, ease: "inout" });
    camFor(c, .36);
    for (const tt of c.targets) {
      // a glassy bubble of drowsiness, wobbling across and bursting on its brow
      const sT = S(c, tt), a0 = mouth(c), b = B(c, tt, .7), e = c.e;
      sfx("shot", { type: T(c), dur: 1000, pan: panAt(c, a0) });
      bubbleOf(e, "fairy", q => { const u = q * q * (3 - 2 * q); return [lerp(a0[0], b[0], u), lerp(a0[1], b[1], u) - Math.sin(u * 3.14) * sT * .35 + Math.sin(q * 14) * sT * .03]; }, sT * .32, { dur: 1040, light: .7, grow: q => .35 + .65 * Math.min(1, q * 1.8) + Math.sin(q * 22) * .02 });
      e.at(1000, () => { burstAt(e, "fairy", b, sT * .45, { dur: 420, p: .8, rays: .3 }); for (let i = 0; i < 6; i++) { const an = around(6, i, .3); bubbleOf(e, "fairy", q => [b[0] + Math.cos(an) * sT * .5 * Math.sqrt(q), b[1] + Math.sin(an) * sT * .4 * Math.sqrt(q) - q * sT * .15], sT * .055, { dur: 560 }); } glints(e, b, sT, 4, "fairy.h", { r: .4 }); });
    }
    await after(c, 1020);
    for (const tt of c.targets) if (live(c, tt)) sway(c.stage, tt);
    landAll(c, { shards: false });
  };
  D.hypnosis = async c => {
    // Hypnosis: fronts of pink light ripple from its eyes, the air bending with them, and close on the target's head
    const t = aim(c);
    if (!t) return false;
    const e = c.e;
    camFor(c, .36);
    const a0 = A(c, .78);
    for (const tt of c.targets) {
      const b = B(c, tt, .72), sT = S(c, tt);
      soundOf(e, "psychic", a0, b, sT * .55, { dur: 1050, n: 6 });
      for (let i = 0; i < 4; i++) mat(e, { at: a0, vel: [(b[0] - a0[0]) / .7, (b[1] - a0[1]) / .7], tex: "wave", ramp: "white", size: [sT * .1, sT * .8], life: 700, delay: i * 170, distort: true, grow: true });
      e.at(560, () => bubbleOf(e, "psychic", b, sT * .52, { dur: 760, light: .9, a: .8, grow: q => 1.25 - .35 * q }));
    }
    await after(c, 1000);
    landAll(c, { shards: false });
  };
  D.notes = async c => {
    // Sing, Perish Song, Heal Bell: big lit notes drift out and swim to their listeners, a soft light pulsing with the song
    const e = c.e, a0 = mouth(c), s = S(c), id = c.id;
    camWide(c, .5);
    const list = c.targets.length && !/healbell|perishsong/.test(id) ? c.targets : [];
    const ramp = id === "perishsong" ? "ghost.h" : id === "healbell" ? "gold" : "fairy.h";
    if (id === "perishsong") darken(c.stage, .45, 1100);
    if (list.length) for (const tt of list) orbs(e, a0, B(c, tt, .7), "fairy", { n: 7, dur: 900, over: 500, wave: .2, size: s * .26, tex: "note", ramp });
    else mat(e, { n: 18, at: a0, r: s * .3, tex: "note", lit: true, ramp: id === "healbell" ? "gold.c" : ramp, speed: [60, 160], bob: [6, 12], period: [1, 2], size: [s * .16, s * .22], life: [1000, 1400], over: 600, occ: .8, emis: .4 });
    for (let i = 0; i < 3; i++) mat(e, { at: a0, tex: "glow", ramp, size: [s * .3, s * 1.6], life: 500, delay: i * 260, alpha: .25, grow: true });
    glints(e, a0, s, 8, ramp, { r: .8, over: 700 });
    await after(c, 1000);
    landAll(c, { shards: false });
  };
  D.charm = async c => {
    // Charm, Attract: big lit hearts float over and circle the target, bursting pink
    const t = aim(c);
    if (!t) return false;
    const e = c.e;
    camFor(c, .36);
    move(c, c.from, { rot: [0, -.08, .08, 0] }, { dur: 500 });
    for (const tt of c.targets) orbs(e, mouth(c), B(c, tt, .6), "fairy", { n: 7, dur: 700, over: 400, wave: .18, size: S(c, tt) * .26, tex: "heart", ramp: "fairy.m" });
    await after(c, 760);
    for (const tt of c.targets) { const b = B(c, tt, .55), sT = S(c, tt); orbit(c, b, sT, { n: 6, r0: .7, r1: .55, turns: .7, flat: .4, dur: 700, tex: "heart", ramp: "fairy.m", sz: sT * .22, lit: true, occ: .75, emis: .4, rise: .3 }); glints(e, b, sT, 6, "fairy.h", { r: .6 }); if (live(c, tt)) move(c, tt, { tintR: [1, 1], tintG: [.55, .55], tintB: [.85, .85], tintA: [0, .35, 0] }, { dur: 800 }); }
    await after(c, 400);
    landAll(c, { shards: false });
  };
  D.tears = async c => {
    const t = aim(c);
    if (!t) return false;
    const e = c.e, [x, y] = A(c, .74), s = S(c);
    camUser(c, 1.16, .3);
    move(c, c.from, { y: [0, s * .03, 0, s * .03, 0], rot: [0, .04, -.04, .04, 0], crouch: [0, .05, .03, .05, 0] }, { dur: 800 });
    sfx("swoosh", { dur: 900, pan: panAt(c, [x, y]) });
    // great drops well up and leap from its eyes in two springs, catching the light as they fall
    for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) e.at(i * 190, () => matterOf(e).spray(5, j => ({ x: x + sg * s * .13, y: y + rand(-.02, .02) * s, vx: sg * s * rand(.35, 1.15), vy: -s * rand(.9, 1.7), g: s * 4.2, drag: .4, r: s * rand(j ? .012 : .030, j ? .022 : .040), big: 1, st: .0032, len: 2.1, life: rand(760, 960), t0: e.T + rand(0, 120), seed: Math.random(), a: 1 })));
    glints(e, [x, y], s, 6, "water.h", { r: .3, over: 600 });
    await after(c, 800);
    for (const tt of c.targets) if (live(c, tt)) move(c, tt, { tintR: [1, .7], tintG: [1, .8], tintB: [1, 1], tintA: [0, .3, 0] }, { dur: 500 });
    landAll(c, { shards: false });
  };
  D.confuse = async c => {
    // Confuse Ray, Swagger: a weaving lit orb floats to it and circles its head trailing light; it reels
    const t = aim(c);
    if (!t) return false;
    const e = c.e, swag = c.id === "swagger" || c.id === "flatter";
    camFor(c, .36);
    for (const tt of c.targets) {
      const sT = S(c, tt), h = B(c, tt, .85);
      fly(c, mouth(c), h, { tex: "orb", lit: true, ramp: swag ? "fire.m" : "ghost.m", size: sT * .32, dur: 760, arc: .18, glowK: 1.3, core: false, trailN: 24, emis: .7, occ: .5 });
      e.at(700, () => { orbit(c, h, sT * .5, { n: 3, r0: .8, r1: .8, turns: 1.5, flat: .4, dur: 700, tex: "orb", ramp: swag ? "fire.m" : "ghost.m", sz: sT * .16, lit: true, emis: .6, occ: .6 }); if (!swag && live(c, tt)) move(c, tt, { tintR: [.75, .75], tintG: [.55, .55], tintB: [1, 1], tintA: [0, .35, 0] }, { dur: 700 }); });
      e.at(700, () => orbit(c, h, sT * .5, { n: 6, r0: .8, r1: .8, turns: 1.5, flat: .4, dur: 700, tex: "glint", ramp: "white.h", sz: sT * .08, delay: 60 }));
    }
    await after(c, 760);
    for (const tt of c.targets) if (live(c, tt)) sway(c.stage, tt);
    await after(c, 300);
    landAll(c, { shards: false });
  };
  D.anger = async c => {
    // Taunt, Torment: the target flushes red, a swollen vein of temper throbs at its brow, steam and heat rising behind it
    const t = aim(c);
    if (!t) return false;
    const e = c.e;
    camFor(c, .36);
    move(c, c.from, { rot: [0, .1, -.1, 0] }, { dur: 400 });
    for (const tt of c.targets) {
      const [x, y] = B(c, tt, .85), sT = S(c, tt), g = actorOf(c.stage, tt)?.own ? 1 : -1, at = [x + g * sT * .30, y - sT * .02];
      veinOf(e, "rage", at, sT * .25, { delay: 160, dur: 1100 });
      plumeAt(e, "rage", B(c, tt, -.04), sT * .52, sT * 1.15, { delay: 120, dur: 900, layer: 0, spread: .7 });
      sparks(e, at, 10, "fire", { delay: 220, speed: [sT, sT * 2], len: [5, 9] });
      for (const sg of [-1, 1]) cloudAt(e, "mist", [x + sg * sT * .24, y - sT * .06], sT * .06, sT * .17, { delay: 420, dur: 520, vel: [sg * sT * .8, -sT * .5], a: .8 });
      move(c, tt, { rimR: [1, 1], rimG: [.3, .3], rimB: [.2, .2], rimA: [0, 1, 0], x: [0, 3, -3, 3, 0] }, { dur: 700, ease: "linear" });
    }
    await after(c, 800);
    landAll(c, { shards: false });
  };
  D.chain = async c => {
    // Block, Disable, Quash: chains fly out across it, hang a moment and snap taut
    const t = aim(c);
    if (!t) return false;
    const e = c.e, of = c.id === "block" ? "iron" : "hexed";
    camOn(c, t, 1.14, .3);
    for (const tt of c.targets) {
      const [x, y] = B(c, tt), sT = S(c, tt), l = sT * .185, taut = q => 3.0 * (1 - clamp((q - .10) * 6.5)) * Math.cos(Math.max(0, q - .25) * 60) * (q < .25 ? 1 : 0) + (q >= .25 ? .30 * Math.exp(-(q - .25) * 16) * Math.cos((q - .25) * 60) : 0);
      swish(c, [x, y], 500);
      for (const [sg, d, layer] of [[1, 0, 1], [-1, 70, 1], [0, 30, 0]]) chainOf(e, of, [x - sT * 1.7, y - sg * sT * .80], [x + sT * 1.7, y + sg * sT * .80], l, { dur: 1040, delay: d, layer, slack: taut });
      move(c, tt, { x: [0, 0, 4, -3, 0], sx: [1, 1, .93, .98, .97], sy: [1, 1, .97, 1, 1] }, { dur: 600, at: [0, .38, .5, .7, 1] });
      e.at(240, () => { burstAt(e, of === "iron" ? "steel" : "ghost", [x, y], sT * .55, { dur: 340, p: .7 }); glints(e, [x, y], sT, 6, "glint", { r: .5 }); e.shake(.2); });
    }
    await after(c, 600);
    landAll(c, { shards: false });
  };
  D.glare = async c => {
    // Glare, Scary Face, Mean Look: the stage dims, its eyes flare and a beam of their light stabs at the target, which flinches
    const e = c.e, [x, y] = A(c, .8), s = S(c), col = c.id === "glare" ? "electric" : c.id === "meanlook" ? "dark" : "psychic";
    camUser(c, 1.18, .3);
    darken(c.stage, .5, 900);
    for (const sg of [-1, 1]) { mat(e, { at: [x + sg * s * .08, y], tex: "glint", ramp: `${col}.h`, size: [s * .1, s * .5], life: 600, delay: 150, grow: true }); mat(e, { at: [x + sg * s * .08, y], tex: "glow", ramp: `${col}.h`, size: [s * .1, s * .3], life: 700, alpha: .7 }); }
    await after(c, 420);
    for (const tt of c.targets) {
      const b = B(c, tt, .5), sT = S(c, tt);
      if (col === "electric") for (let i = 0; i < 5; i++) { const a0 = around(5, i, .3), a1 = a0 + rand(1, 1.8); boltStrip(e, [b[0] + Math.cos(a0) * sT * .45, b[1] + Math.sin(a0) * sT * .5], [b[0] + Math.cos(a1) * sT * .45, b[1] + Math.sin(a1) * sT * .5], { width: 4, dur: 420, flicker: 5, depth: .3, forks: 0, steps: 6, delay: i * 50 }); }
      else smoke(e, b, sT, 5, { ramp: "shadow", rise: 20, alpha: .6 });
      move(c, tt, { x: [0, 4, -4, 3, -2, 0], sy: [1, .95, 1], rimR: [1, 1], rimG: [col === "electric" ? .85 : .4, col === "electric" ? .85 : .4], rimB: [col === "electric" ? .2 : .9, col === "electric" ? .2 : .9], rimA: [0, .8, 0] }, { dur: 520 });
    }
    await after(c, 300);
    landAll(c, { shards: false });
  };
  D.seed = async c => {
    // Leech Seed: seeds are lobbed onto it, take root and their vines wind up round it
    const t = aim(c);
    if (!t) return false;
    const e = c.e;
    camFor(c, .34);
    for (const tt of c.targets) for (let i = 0; i < 3; i++) fly(c, mouth(c), [B(c, tt, .2)[0] + (i - 1) * S(c, tt) * .24, B(c, tt, .2)[1]], { tex: "seed", lit: true, ramp: "leaf.c", size: S(c, tt) * .19, dur: 460, arc: .35, delay: i * 80, trail: false, occ: 1, emis: .3 });
    await after(c, 620);
    for (const tt of c.targets) if (live(c, tt)) {
      const [x, y] = B(c, tt, 0), sT = S(c, tt), m = B(c, tt, .42);
      swish(c, m, 900, 2, 80);
      coilOf(e, "vine", m, sT * .50, { turns: 3, width: .085, style: 2, dur: 1150, wind: .5, squeeze: q => 1 - .08 * clamp((q - .5) * 6) });
      for (let i = 0; i < 3; i++) vineOf(e, "vine", [x + (i - 1) * sT * .34, y + sT * (i === 1 ? .10 : .04)], sT * rand(.55, .8), { unit: sT * .5, sway: .24, width: .08, dur: 1100, delay: i * 40, ang: (i - 1) * .2 });
    }
    landAll(c, { shards: false });
  };
  D.cloud = async c => {
    const e = c.e, ty = T(c);
    camWide(c, .5);
    for (const tt of c.targets.length ? c.targets : []) { const b = B(c, tt), sT = S(c, tt), sweet = ty !== "poison"; if (sweet) driftOf(e, "petal", "rose", [b[0], b[1] - sT * .7], sT, { n: 14, r: [.9, .3], fall: 1.1, size: .10, over: 420, dur: 1100 }); mat(e, { n: 10, at: b, r: sT * .6, tex: "cloud", ramp: sweet ? "fairy" : "toxic", size: [sT * .4, sT * 1], life: [900, 1200], over: 400, alpha: sweet ? .34 : .6, occ: .4, emis: .4, grow: true }); }
    await after(c, 900);
    landAll(c, { shards: false });
  };
  D.curse = async c => {
    // Curse, Memento, Spite: a cold violet fire licks up round it under a shadow
    const t = aim(c) || c.from, e = c.e, [x, y] = B(c, t), s = S(c, t);
    camOn(c, t, 1.12, .3);
    darken(c.stage, .45, 1000);
    mat(e, { n: 20, at: [x, y + s * .3], r: [s * .45, s * .1], tex: "flame", ramp: "ghost.m", vel: () => [rand(-10, 10), -rand(80, 160)], acc: [0, -s * .6], size: [[s * .18, s * .3], s * .05], life: [600, 900], over: 600, erode: .5, emis: 1 });
    smoke(e, [x, y], s * 1.2, 8, { ramp: "shadow", alpha: .75 });
    glints(e, [x, y], s, 6, "ghost.h", { r: .5, delay: 300 });
    move(c, t, { tintR: [.6, .6], tintG: [.4, .4], tintB: [.9, .9], tintA: [0, .4, 0], rimR: [.65, .65], rimG: [.35, .35], rimB: [1, 1], rimA: [0, .9, 0], sy: [1, .96, 1] }, { dur: 900 });
    e.at(380, () => { mat(e, { at: [x, y], tex: "splat", ramp: "ink", size: [s * .3, s * 1.1], rot: rand(0, 6), life: 360, occ: .9, emis: 0, alpha: .85, grow: true }); e.shake(.15); });
    await after(c, 800);
    landAll(c, { shards: false });
  };
  D.link = async c => {
    const t = aim(c), e = c.e, a0 = A(c), s = S(c), [fx, fy] = A(c, 0);
    camUser(c, 1.12, .4);
    darken(c.stage, .55, 1100);
    smoke(e, [fx, fy - s * .2], s * 1.4, 12, { ramp: "shadow", rise: 30, alpha: .85, spread: .5 });
    mat(e, { n: 30, at: [fx, fy], r: [s * .5, s * .1], tex: "flame", ramp: "ghost", vel: () => [rand(-10, 10), -rand(90, 170)], acc: [0, -s * .6], size: [[s * .2, s * .32], s * .05], life: [600, 900], over: 700, erode: .5, emis: 1 });
    orbit(c, a0, s, { n: 6, r0: .9, r1: .5, turns: 1, flat: .4, dur: 900, tex: "flame", ramp: "ghost", sz: s * .22, rise: .4, steps: 10 });
    mat(e, { at: a0, tex: "eye", ramp: "ghost.h", size: [s * .1, s * .3], aspect: 1.7, life: 800, delay: 300, emis: .9, grow: true });
    move(c, c.from, { rimR: [.6, .6], rimG: [.3, .3], rimB: [1, 1], rimA: [0, 1, 0] }, { dur: 1000 });
    if (t && t !== c.from) pathStrip(e, u => [lerp(a0[0], B(c, t)[0], u), lerp(a0[1], B(c, t)[1], u) - Math.sin(Math.PI * u) * s * .5], { color: "#8F5BD6", width: 6, dur: 900, mode: 1, head: .5, tailLag: .8 });
    await after(c, 950);
  };
  D.swap = async c => {
    // Power Swap, Ally Switch, Court Change: two lights trade places in a twist of air
    const t = aim(c) || c.from, e = c.e, a0 = A(c), b0 = t === c.from ? [e.W - a0[0], a0[1] - S(c) * .6] : B(c, t), s = S(c);
    camFor(c, .45);
    for (const p of [a0, b0]) { mat(e, { at: p, tex: "glow", ramp: `${T(c)}.h`, size: [s * .2, s * 1.2], life: 700, alpha: .45, grow: true }); glints(e, p, s, 6, `${T(c)}.h`, { r: .5 }); }
    orbs(e, a0, b0, c.type, { n: 8, dur: 600, over: 200, wave: .25, size: s * .07, tex: "orb" });
    orbs(e, b0, a0, c.type, { n: 8, dur: 600, over: 200, wave: -.25, size: s * .07, tex: "orb" });
    move(c, c.from, { rot: [0, .2, -.2, 0], flash: [0, .2, 0] }, { dur: 600 });
    await after(c, 660);
    landAll(c, { shards: false });
  };
  D.gust = async c => {
    // Tailwind, Whirlwind, Defog: a strong wind sweeps across the whole court, and what lies loose goes with it
    const e = c.e, own = actorOf(c.stage, c.from)?.own, a0 = A(c), { W, H } = e, dir = own ? -.4 : Math.PI + .4, sg = own ? 1 : -1;
    camWide(c, .5);
    gustOf(e, "flying", { dur: 1150, own, thick: c.id === "tailwind" ? .75 : 1, tilt: -.10 });
    // (round 4: Tailwind is air alone; leaves only in a Whirlwind or Defog)
    if (c.id === "whirlwind") vortexOf(e, "flying", [W * .5, H * .86], H * .16, H * .72, { dur: 1050, top: 1.35, a: .85, pos: q => [W * (.5 + sg * (q - .45) * .7), H * .9 - q * H * .18] });
    if (c.id !== "tailwind") for (let i = 0; i < 14; i++) { const x0 = W * (own ? -.05 : 1.05), y0 = H * rand(.3, .95), k = rand(.8, 1.2), ph = rand(0, 6.28); leafOf(e, "leaf", "vine", q => [x0 + sg * q * k * W * 1.15, y0 - q * H * .22 + Math.sin(q * 9 + ph) * H * .05], 11 * U(c) * rand(.8, 1.3), q => ph + q * 8, { dur: rand(700, 1000), delay: rand(0, 420), layer: i % 3 ? 1 : 0, face: q => Math.cos(q * 11 + ph) }); }
    for (let i = 0; i < 4; i++) mat(e, { at: [a0[0] + sg * W * .2 * i, a0[1] - H * .1], vel: [Math.cos(dir) * W, Math.sin(dir) * W], tex: "wave", ramp: "white", size: [W * .1, W * .4], life: 600, delay: i * 120, distort: true, grow: true });
    if (c.id === "tailwind") swish(c, a0, 700, 4, 90);
    e.shake(.15);
    await after(c, 760);
    landAll(c, { shards: false });
  };
  D.clear = async c => {
    // Haze: a black-violet mist rolls over the whole court and lifts
    const e = c.e, { W, H } = e;
    camWide(c, .5);
    // (round 3, from Scarlet and Violet: a dense dark grey-brown smoke boils out of the user in clustered puffs and rolls over the
    // court, then thins to a grey haze; no violet discs and no glints)
    const [ux, uy] = A(c, .3);
    mat(e, { n: 30, at: [ux, uy], r: S(c) * .3, vel: () => { const tx = rand(.05, .95) * W, ty = rand(.35, .95) * H; return [(tx - ux) * 1.1, (ty - uy) * 1.1]; }, drag: 1.4, tex: "billow", lit: true, ramp: e.light ? "smoke.l" : "smoke", size: [W * .06, [W * .18, W * .3]], life: [1200, 1600], over: 450, occ: .85, emis: 0, erode: .4, rot: "rand", spin: [-.4, .4], alpha: .9, grow: true });
    mat(e, { n: 10, at: () => [rand(0, 1) * W, rand(.4, .95) * H], tex: "billow", lit: true, ramp: e.light ? "smoke.l" : "smoke", size: [W * .2, W * .36], life: [900, 1200], delay: 700, occ: .5, emis: 0, erode: .55, rot: "rand", alpha: .45, grow: true });
    await after(c, 1100);
  };
  /* hazards (2026-11-07 remake): the user throws the very pieces the field then keeps (arena.js paints both), so each lands where it
     stays and the field takes over without a jump: stones arc over and settle into their bob, caltrops hop once as they land, the web
     is spun thread by thread on the floor in the order a spider lays it. A thrown piece is a decal behind the Pokémon; it holds a
     while after the move so the field's own copy has faded in under it, then goes */
  const HANDOFF = 1200;
  const thrown = (c, sh, path, { from, end }) => {
    const e = c.e, t0 = e.T, [x, y, w, h] = sh.rect, cx = x + w / 2, cy = y + h / 2;
    return e.decal({ tex: e.texture(sh.c), until: t0 + end + 500, alpha: T => (T < t0 + from ? 0 : clamp((t0 + end + 500 - T) / 500)), rect: T => {
      const [px, py, k, r] = path(T - t0, cx, cy);
      return [px - w * k / 2, py - h * k / 2, w * k, h * k, r];
    } });
  };
  D.hazard = async c => {
    const e = c.e, own = actorOf(c.stage, c.from)?.own, id = c.id, a0 = A(c, .6), U0 = U(c), far = !own, side = own ? "foe" : "own";
    camWide(c, .5);
    // a piece's flight: from the user to its place over dur, arcing up, turning, its size going from the user's depth to its own
    const arcTo = ({ delay, dur, lift, spin, k0, settle = null }) => (t, cx, cy) => {
      const u = clamp((t - delay) / dur), q = 1 - Math.pow(1 - u, 2.2), px = lerp(a0[0], cx, q), py = lerp(a0[1], cy, q) - Math.sin(Math.PI * u) * lift;
      if (u < 1) return [px, py, lerp(k0, 1, q), (1 - q) * spin];
      return settle ? settle(t - delay - dur, cx, cy) : [cx, cy, 1, 0];
    };
    const k0 = far ? 1.5 : .7, lift = e.H * .28;
    if (id === "stealthrock") {
      // the stones arc over one after another and settle into the slow bob they keep
      const pieces = rockPieces(e, !own);
      pieces.forEach((p, i) => {
        const delay = 40 + i * 45, dur = 520, sh = pieceSheet(e, p), amp = sh.rect[3] * .05, mid = [sh.rect[0] + sh.rect[2] / 2, sh.rect[1] + sh.rect[3] / 2];
        thrown(c, sh, arcTo({ delay, dur, lift, spin: (i % 2 ? 1 : -1) * 2.4, k0, settle: (t, cx, cy) => { const T = e.T; return [cx, cy + Math.sin(T / p.period + p.phase) * amp - Math.max(0, 1 - t / 260) * amp * 2, 1, Math.sin(T / p.period * .7 + p.phase) * .045]; } }), { from: delay, end: delay + dur + HANDOFF });
        e.at(delay + dur, () => glints(e, mid, 26 * U0, 1, "glint", { r: .2, over: 40 }));
      });
      sfx("shot", { type: "rock", dur: 520, at: 40, pan: panAt(c, a0) });
      await after(c, 40 + pieces.length * 45 + 560);
      return;
    }
    if (id === "spikes" || id === "toxicspikes") {
      // the next row of caltrops: thrown low, each lands with one small hop and a puff of dust, the toxic ones a violet splash
      const toxic = id === "toxicspikes", keys = [...(e.fieldWant?.keys() || [])], mine = keys.find(k => k.startsWith(`${side}:${id}:`)), other = keys.some(k => k.startsWith(`${side}:${toxic ? "spikes" : "toxicspikes"}:`));
      const have = mine ? Number(mine.split(":")[2]) || 1 : 0, row = Math.min(have, toxic ? 1 : 2);
      const pieces = spikePieces(e, !own, row + 1, other, toxic, row);
      pieces.forEach((p, i) => {
        const delay = 60 + i * 110, dur = 460, sh = pieceSheet(e, p), hop = sh.rect[3] * .35;
        thrown(c, sh, arcTo({ delay, dur, lift: lift * .7, spin: 9, k0, settle: (t, cx, cy) => { const u = clamp(t / 240); return [cx, cy - Math.sin(Math.PI * u) * hop * (1 - u * .3), 1, (1 - u) * .5]; } }), { from: delay, end: delay + dur + HANDOFF });
        e.at(delay + dur, () => {
          dust(e, [p.shadow.x, p.shadow.y], p.size * 1.2, 5);
          glints(e, p.tip, 30 * U0, 1, toxic ? "poison.h" : "glint", { r: .2, over: 40 });
          if (toxic) mat(e, { n: 8, at: [p.shadow.x, p.shadow.y], r: p.size * .2, tex: "drop", lit: true, ramp: "toxic.c", vel: () => [rand(-60, 60), -rand(60, 140)], acc: [0, 500], face: true, size: [p.size * .14, p.size * .08], life: [300, 450], occ: .8, emis: .3, layer: 0 });
        });
      });
      sfx("shot", { type: "steel", dur: 460, at: 60, pan: panAt(c, a0) });
      await after(c, 60 + pieces.length * 110 + 500);
      return;
    }
    // Sticky Web: a ball of silk arcs over and bursts on the floor, then the web is spun out from it: the spokes run out, the frame
    // joins them, the spiral is wound from the outside in, the hub knits last
    const web = webThreads(e, !own), [wx, wy] = web.center;
    fly(c, a0, [wx, wy], { tex: "dot", ramp: e.light ? "ink" : "white.h", size: 9 * U0, dur: 460, arc: .4, trail: false, glowK: 1.4, core: false, alpha: .95 });
    await after(c, 460);
    glints(e, [wx, wy], 40 * U0, 3, "glint", { r: .3, over: 60 });
    const t0 = e.T, order = { anchor: [0, 160], spoke: [0, 240], frame: [200, 220], spiral: [380, 620], hub: [960, 160] }, count = {}, idx = {};
    for (const t of web.threads) count[t.kind] = (count[t.kind] || 0) + 1;
    const color = e.light ? "#2B4268" : "#EEF4FF", END = 1150 + HANDOFF;
    for (const t of web.threads) {
      const [start, span] = order[t.kind], i = idx[t.kind] = (idx[t.kind] ?? -1) + 1, n = count[t.kind], radial = t.kind === "spoke" || t.kind === "anchor";
      // the spiral goes on from its outer turn inward; the rest in the order they were drawn
      const at = start + span * (t.kind === "spiral" ? (n - 1 - i) / n : i / n) * (radial ? .3 : 1), grow = radial ? 220 : t.kind === "spiral" ? 60 : 120;
      e.strip({ dur: END, mode: 1, color, emis: e.light ? .2 : .5, occ: e.light ? .8 : .2, layer: 0, alpha: .9, points: () => {
        const age = e.T - t0, u = clamp((age - at) / grow);
        if (u <= 0) return null;
        const fade = clamp((END - age) / 500), m = t.pts.length - 1, upto = u * m, out = [];
        for (let j = 0; j <= Math.ceil(upto); j++) { const f = Math.min(j, upto), a = t.pts[Math.floor(f)], b = t.pts[Math.min(m, Math.floor(f) + 1)], r = f - Math.floor(f); out.push([lerp(a[0], b[0], r), lerp(a[1], b[1], r), t.w * 1.7, t.a * fade]); }
        return out.length > 1 ? out : null;
      } });
    }
    await after(c, 1150);
  };
  D.weather = async c => {
    // the user calls the weather and the sky answers: rain clouds roll in, the sun blazes out, sand whirls up, snow swirls down
    const e = c.e, a0 = A(c, .8), id = c.id, { W, H } = e, s = S(c);
    camUser(c, 1.06, .35);
    const ramp = { raindance: "water.h", sunnyday: "gold", sandstorm: "sand", snowscape: "snow", chillyreception: "snow" }[id] || "white.h";
    mat(e, { at: a0, vel: [0, -H * 2.4], tex: "orb", lit: true, ramp, size: [s * .2, s * .2], life: 420, emis: 1, occ: .2 });
    mat(e, { at: a0, vel: [0, -H * 2.4], tex: "glow", ramp, size: [s * .6, s * .6], life: 420, alpha: .6 });
    await after(c, 400);
    camWide(c, .6);
    if (id === "raindance") {
      darken(c.stage, e.light ? .66 : .8, 1100);
      for (let i = 0; i < 6; i++) cloudAt(e, "storm", [W * (i + .5) / 6, H * rand(-.06, .02)], W * .10, W * .17, { dur: 1100, delay: i % 3 * 60, squash: 1.5, vel: [W * .02, 0], a: .92 });
      mat(e, { n: 90, at: () => [rand(0, 1) * W, -10], vel: [-H * .15, H * 2.6], tex: "streak", ramp: "white.h", face: true, size: [4, 4], aspect: [16, 26], life: 460, over: 900, delay: 160, alpha: e.light ? 1 : .8, occ: e.light ? .7 : 0 });
    } else if (id === "sunnyday") {
      mat(e, { at: [W * .8, -H * .05], tex: "glow", ramp: "gold", size: [W * .2, W * .9], life: 1000, alpha: .7, grow: true });
      floorLight(e, "fire", [W * .5, H * .75], W * .4, { dur: 1000 });
      glints(e, [W * .8, H * .02], s, 8, "gold", { r: 1, over: 400 });
      flashStage(c.stage, .22, 700, "#FFE08A");
    } else if (id === "sandstorm") {
      mat(e, { n: 120, at: () => [-.1 * W, rand(.1, 1) * H], vel: () => [W * rand(1.2, 2), rand(-30, 30)], tex: "grain", lit: true, ramp: "sand", size: [4, 4], life: 900, over: 600, occ: .8, emis: .2 });
      gustOf(e, "ground", { dur: 1250, thick: 1.15 });
    } else {
      mat(e, { n: 90, at: () => [rand(0, 1) * W, rand(-.1, .4) * H], vel: () => [rand(-40, 40), H * rand(.4, .7)], bob: [10, 20], period: [1, 2], tex: "flake", ramp: "snow", size: [6, 10], spin: [-2, 2], life: 1200, over: 600 });
      gustOf(e, "ice", { dur: 1250, thick: .8 });
      flashStage(c.stage, .14, 600, "#C0F0FF");
    }
    await after(c, 700);
  };
  D.terrain = async c => {
    // each terrain comes in as 포켓몬 챔피언스 brings it (references: 2026-11-06 notes): a burst at the user's feet, then the floor
    // takes it from the user outward
    const e = c.e, [x, y] = A(c, 0), ty = T(c), s = S(c), id = c.id, { W } = e;
    camWide(c, .5);
    if (id === "psychicterrain") {
      // a great glowing ellipse opens on the floor, violet in its middle and white-lavender at its rim, light bursting out of its centre
      mat(e, { at: [x, y], tex: "glow", ramp: "psy.wave", size: [W * .1, W * 1.1], aspect: 3.2, life: 1000, alpha: .9, layer: 0, grow: true });
      for (let i = 0; i < 3; i++) mat(e, { at: [x, y], tex: "wave", ramp: "white", size: [W * .1, W * (.8 + i * .3)], aspect: 1 / .3, life: 900, delay: i * 150, distort: true, layer: 0, grow: true });
      mat(e, { n: 26, at: [x, y - s * .2], tex: "streak", ramp: "white", dir: -Math.PI / 2, arc: 2.2, speed: [s * 3, s * 6], face: true, size: [3, 2], aspect: [12, 24], life: [300, 500] });
      glints(e, [x, y - s * .3], s, 10, "psychic.h", { r: .7 });
    } else if (id === "electricterrain") {
      // four-rayed sparkles burst round the user, and a yellow-green shimmer sweeps out over the floor
      glints(e, A(c, .4), s, 22, "electric.h", { r: 1, size: .34, over: 400 });
      for (let i = 0; i < 10; i++) { const a0 = around(10, i), r = W * rand(.25, .5); boltStrip(e, [x, y], [x + Math.cos(a0) * r, y + Math.sin(a0) * r * .3], { width: 5, dur: 420, flicker: 5, forks: 1, delay: 300 + i * 40, depth: .2 }); }
      mat(e, { n: 40, at: () => [x + rand(-.6, .6) * W, y + rand(-.15, .2) * W * .3], tex: "spark", ramp: "electric", size: [0, 14], life: [300, 500], delay: 300, over: 600, rot: "rand", grow: true });
    } else if (id === "grassyterrain") {
      mat(e, { n: 30, at: [x, y], r: [s * .6, s * .2], tex: "leaf", lit: true, ramp: "leaf.c", vel: () => [rand(-60, 60), -rand(60, 160)], acc: [0, 60], spin: [-6, 6], rot: "rand", size: [s * .07, s * .07], aspect: 1.9, life: [900, 1300], over: 500, occ: 1, emis: .2 });
      mat(e, { n: 50, at: () => [x + rand(-.6, .6) * W, y + rand(-.12, .2) * W * .3], tex: "tuft", lit: true, ramp: "grass.l", size: [0, 26 * U(c)], life: 900, delay: 200, over: 600, occ: .9, emis: .3, layer: 0, grow: true });
      glints(e, A(c, .5), s, 10, "white.h", { r: 1 });
    } else {
      // misty: pink mist rolls out over the floor from the user, sparkling
      mat(e, { n: 14, at: [x, y], r: [s * .4, s * .1], tex: "wisp", ramp: "mist", vel: () => [rand(-1, 1) * W * .5, rand(-10, 10)], drag: 1.2, size: [s * .5, s * 1.6], aspect: 2.4, rot: "rand", life: [1100, 1500], alpha: .8, layer: 0, grow: true });
      glints(e, A(c, .4), s, 14, "fairy.h", { r: 1 });
    }
    flashStage(c.stage, .12, 700, colorOf(ty));
    await after(c, 800);
  };
  D.room = async c => {
    // the room goes up round the court (its walls of square tiles light one after another, arena.js) as the space turns
    const e = c.e, { W, H } = e;
    camWide(c, .5);
    await charge(c.stage, c.from, c.type, 360);
    // the space folds out from the user: panes of the room's light spread from its feet over the floor and rise into walls (Trick Room
    // pink-violet, Gravity deep blue, Wonder Room and Magic Room their own tint), then the room itself stands (arena.js)
    const [x, y] = A(c, 0), ramp = { trickroom: "psychic.h", gravity: "dragon.h", wonderroom: "fairy.h", magicroom: "ghost.h" }[c.id] || `${T(c)}.h`;
    bubbleOf(e, ofRamp(ramp) || T(c), [x, y - S(c) * .4], W * .75, { dur: 820, grow: q => .08 + .92 * (1 - Math.pow(1 - q, 2)), light: .7, a: .8 });
    floorLight(e, ofRamp(ramp) || T(c), [x, y], W * .4, { dur: 820 });
    glints(e, [W / 2, H * .4], W * .5, 20, "glint", { r: .9, over: 600, size: .06 });
    shock(e, [W / 2, H * .55], W * 1.2, { dur: 800 });
    if (c.id === "trickroom") await k.flashStage(c.stage, .1, 300, "#B08AFF");
    await after(c, 500);
  };
  D.screen = async c => {
    /* a wall goes up round the user's side (2026-11-07 remake): a line of light runs along the floor's arc from the middle out to its
       ends, the pane rises from it with its top edge lit, then its pattern lights (Reflect's hexagons, Light Screen's lattice, Aurora
       Veil's curtains, Safeguard's dome) and the field keeps the very same wall (arena.js) */
    const e = c.e, own = !!actorOf(c.stage, c.from)?.own, id = c.id;
    camWide(c, .5);
    const made = wallSheet(e, own, id);
    if (!made) { await after(c, 400); return; }
    const { sh, wall, color } = made, lay1 = wall.front ? 1 : 0, t0 = e.T, RISE = [260, 560], LIT = 760, END = LIT + 300 + HANDOFF, n = 40, U0 = U(c);
    const ts = Array.from({ length: n + 1 }, (_, j) => lerp(wall.t0, wall.t1, j / n)), mid = n / 2;
    const rise = () => { const u = clamp((e.T - t0 - RISE[0]) / RISE[1]); return 1 - Math.pow(1 - u, 3); };
    const fade = () => clamp((END - (e.T - t0)) / 400);
    // the foot: drawn out from the middle of the arc to both ends
    for (const dir of [1, -1]) e.strip({ dur: END, mode: 1, color, emis: e.light ? .25 : .45, occ: e.light ? .7 : .3, alpha: .85, layer: lay1, points: () => {
      const u = clamp((e.T - t0) / 320), m = Math.round(u * mid);
      if (m < 1) return null;
      return Array.from({ length: m + 1 }, (_, j) => { const [x, y] = wall.at(ts[mid + dir * j], 0); return [x, y, 2.2 * U0 * wall.k, fade() * (.45 + .55 * (1 - j / mid))]; });
    } });
    // the pane rising: its glass and its lit top edge, in the wall's colour, fading as the wall itself lights
    for (let j = 0; j < n; j++) e.strip({ dur: END, color, emis: e.light ? .2 : .4, occ: e.light ? .5 : .1, alpha: .1, layer: lay1, quad: () => {
      const u = rise();
      if (u <= 0 || e.T - t0 > LIT + 300) return null;
      return [wall.at(ts[j], 0), wall.at(ts[j + 1], 0), wall.up(ts[j + 1], u), wall.up(ts[j], u)];
    } });
    e.strip({ dur: END, mode: 1, color, emis: e.light ? .3 : .55, occ: e.light ? .7 : .3, alpha: .9, layer: lay1, points: () => {
      const u = rise();
      if (u <= 0) return null;
      const fl = 1 - clamp((e.T - t0 - LIT) / 300) * .7;
      return ts.map((t, j) => { const [x, y] = wall.up(t, u); return [x, y, 2.8 * U0 * wall.k, fl * fade() * (.55 + .45 * Math.sin(Math.PI * j / n))]; });
    } });
    // the wall itself lights, and stays until the field's copy is under it
    e.decal({ tex: e.texture(sh.c), rect: sh.rect, front: wall.front, until: t0 + END, alpha: T => clamp((T - t0 - LIT) / 260) * fade() });
    e.at(LIT, () => { for (let j = 1; j < 6; j++) glints(e, wall.up(lerp(wall.t0, wall.t1, j / 6), 1), 34 * U0, 1, "glint", { r: .2, over: 80 }); });
    await after(c, LIT + 300);
  };
  D.hex = async c => {
    // Hex: violet ghost-fire wells up round the target and bites into it
    const t = aim(c);
    if (!t) return false;
    const e = c.e, [x, y] = B(c, t, .1), s = S(c, t);
    camFor(c, .34);
    darken(c.stage, .55, 900);
    await after(c, 200);
    orbit(c, [x, y], s, { n: 10, r0: .75, r1: .4, turns: .9, flat: .3, dur: 640, tex: "flame", ramp: "ghost", sz: s * .34, rise: 1, steps: 10 });
    mat(e, { n: 24, at: [x, y + s * .2], r: [s * .5, s * .1], tex: "flame", ramp: "ghost", vel: () => [rand(-10, 10), -rand(80, 150)], size: [[s * .16, s * .26], s * .04], life: [500, 800], over: 500, erode: .5, emis: 1 });
    await after(c, 460);
    landAll(c);
  };
  D.lock = async c => {
    // Fairy Lock: two pink chains run in from either side of the court, meet in the middle and draw taut under a burst of light
    const e = c.e, { W, H } = e, mid = [W * .5, H * .62], l = 21 * U(c), slack = q => 5 * (1 - clamp((q - .1) * 3.2)) + .5;
    camWide(c, .5);
    flashStage(c.stage, .14, 600, "#FFC8EE");
    swish(c, mid, 1000);
    for (const sg of [-1, 1]) for (const dy of [-.10, .10]) chainOf(e, "rose", [W * (.5 + sg * .56), mid[1] - sg * dy * H], [mid[0] - sg * W * .02, mid[1]], l, { dur: 1350, delay: dy > 0 ? 60 : 0, run: .42, slack });
    e.at(480, () => { burstAt(e, "fairy", mid, 74 * U(c), { dur: 620, z: 3 }); glints(e, mid, 90 * U(c), 8, "fairy.h", { r: .7 }); e.shake(.1); });
    mat(e, { n: 24, at: () => [rand(.05, .95) * W, rand(.4, .95) * H], tex: "glint", ramp: "fairy.h", size: [4, 12], life: [500, 800], over: 600, emis: 1, grow: true });
    await after(c, 950);
  };
  D.frost = async (c, a) => {
    // the air round the target freezes into ice (Freeze-Dry, Sheer Cold)
    const t = aim(c);
    if (!t) return false;
    const e = c.e;
    camFor(c, .34);
    await charge(c.stage, c.from, "ice", 300);
    for (const tt of c.targets) {
      const b = B(c, tt), sT = S(c, tt) * (a.has("big") ? 1.3 : 1);
      mat(e, { n: 40, at: b, r: sT * .7, vel: () => [0, 0], tex: "flake", ramp: "snow", size: [0, sT * .14], spin: [-2, 2], life: 700, over: 300 });
      for (let i = 0; i < 12; i++) { const ang = around(12, i, .1); mat(e, { at: [b[0] + Math.cos(ang) * sT * .5, b[1] + Math.sin(ang) * sT * .55], tex: "shard", ramp: "ice.h", size: [sT * .05, sT * .35], aspect: .4, rot: ang + Math.PI / 2, life: 800, delay: 200 + i * 20, emis: .9, occ: .3, grow: true }); }
      e.at(520, () => { if (live(c, tt)) { DEBRIS.ice(e, b, sT, 1.2); shock(e, b, sT * 2); } });
    }
    flashStage(c.stage, .14, 600, "#C0F0FF");
    await after(c, 540);
    landAll(c, { power: a.has("big") ? 1.2 : 1 });
  };
  D.moon = async c => {
    // Moonblast: the moon rises behind the user, its light gathers into a pink sphere and is fired
    const t = aim(c);
    if (!t) return false;
    const e = c.e, [x, y] = A(c, .9), s = S(c), my = Math.max(y - s * .9, s * .75);
    camWide(c);
    if (c.frame) c.frame.at = "sky";
    darken(c.stage, .4, 1500, 300);
    // the full moon of the games, pale blue-white with its craters lit from the side, the night blue round it
    flashStage(c.stage, .22, 1400, "#3A5AD8");
    mat(e, { at: [x, my], tex: "glow", ramp: "water.h", size: [s * 1.2, s * 3], life: 1000, alpha: .45, grow: true });
    mat(e, { at: [x, my + s * .15], vel: [0, -s * .15], tex: "moon", lit: true, ramp: "moon", size: [s * .5, s * 1.3], life: 1000, alpha: 1, occ: 1, emis: .6, grow: true });
    glints(e, [x, my], s, 14, "fairy.h", { r: .9, over: 600, size: .2 });
    await after(c, 600);
    const at = A(c, .6);
    mat(e, { at, tex: "glow", ramp: "fairy.h", size: [4, 60 * U(c)], life: 260, alpha: .6, grow: true });
    orbOf(e, "fairy", () => at, s * .2, { dur: 300, tail: 0, grow: q => Math.max(.05, q), fade: .99 });
    await after(c, 260);
    camFor(c, .34);
    for (const tt of c.targets) fly(c, at, endOf(c, tt), { tex: "orb", lit: true, occ: .25, core: false, glowK: 2.2, ramp: "fairy.h", size: s * .4, dur: 380 });
    await after(c, 380);
    for (const tt of c.targets) if (live(c, tt)) { glow(e, B(c, tt), S(c, tt) * 1.8, "fairy", { dur: 500 }); shock(e, B(c, tt), S(c, tt) * 2.6); }
    landAll(c, { power: 1.1 });
  };
  D.flash = async c => {
    // a dazzling light bursts out of the user over every foe (Dazzling Gleam, Burning Jealousy)
    const e = c.e, at = A(c), s = S(c), ty = T(c);
    camUser(c, 1.1, .3);
    await charge(c.stage, c.from, c.type, 300);
    camWide(c, .45);
    burstAt(e, ty, at, s * 1.7, { dur: 620, rays: 2 });
    mat(e, { n: 40, at, tex: "spark", ramp: ty, speed: [s * 3, s * 7], drag: 2.5, size: [s * .3, 0], life: [400, 700] });
    flashStage(c.stage, .4, 400, ty === "fire" ? "#FF9A50" : "#FFE0F6");
    await after(c, 260);
    landAll(c);
  };
  D.shards = async c => {
    // stones or gems rise round the user, hang turning, and are hurled (Ancient Power, Power Gem)
    const t = aim(c);
    if (!t) return false;
    const e = c.e, [x, y] = A(c), s = S(c), gem = c.id === "powergem", kind = gem ? "gem" : "rock", of = gem ? "rose" : "stone", r = s * (gem ? .125 : .15), b = endOf(c, t), sT = S(c, t);
    camUser(c, 1.12, .3);
    const spots = times(6, i => { const an = around(6, i, .2); return [x + Math.cos(an) * s * .70, y - s * .22 + Math.sin(an) * s * .30, Math.sin(an) > 0 ? 1 : 0, rand(.8, 1.2)]; });
    floorLight(e, gem ? "fairy" : "psychic", A(c, 0), s * .8, { dur: 760, k: .9 });
    spots.forEach(([px, py, layer, k], i) => {
      if (!gem) orbOf(e, "psychic", q => [px, lerp(y + s * .55, py, 1 - Math.pow(1 - clamp(q * 1.6), 3))], r * k * .95, { dur: 500 + i * 50, tail: 3, z: 0 });
      solidOf(e, kind, of, q => [px, lerp(y + s * .55, py, 1 - Math.pow(1 - clamp(q * 1.6), 3))], r * k, { dur: 500 + i * 50, spin: 2.2, layer, glow: gem ? .5 : 0, fade: .995 });
    });
    await after(c, 480);
    camFor(c, .34);
    spots.forEach(([px, py, , k], i) => { const jx = rand(-.2, .2) * sT, jy = rand(-.2, .2) * sT, to = [b[0] + jx, b[1] + jy], pos = q => [lerp(px, to[0], q * q), lerp(py, to[1], q * q)]; sfx("shot", { type: T(c), dur: 300, at: i * 50, pan: panAt(c, [px, py]) }); if (gem) orbOf(e, "fairy", pos, r * .8, { dur: 320, delay: i * 50, tail: 5, z: 0 }); solidOf(e, kind, of, pos, r * k * 1.15, { dur: 320, delay: 20 + i * 50, spin: 9, glow: gem ? .5 : 0, fade: .995 }); });
    await after(c, 500);
    landAll(c, { type: gem ? "fairy" : "rock" });
  };
  D.feathers = async c => {
    // Feather Dance: a flurry of white down thrown over the target, swinging as it falls round it
    const t = aim(c);
    if (!t) return false;
    const e = c.e;
    camFor(c, .36);
    for (const tt of c.targets) {
      const [x, y] = B(c, tt, .5), sT = S(c, tt), a0 = mouth(c);
      sfx("motes", { type: "flying", dur: 600, pan: panAt(c, [x, y]) });
      for (let i = 0; i < 7; i++) { const bx = x + rand(-.5, .5) * sT, by = y - sT * rand(.6, .85), ph = rand(0, 6); leafOf(e, "feather", "down", q => [lerp(a0[0], bx, q), lerp(a0[1], by, q) - Math.sin(q * 3.14) * sT * .4], sT * .13, q => ph + q * 5, { dur: 460, delay: i * 40, face: q => Math.cos(q * 8 + ph) }); }
      driftOf(e, "feather", "down", [x, y - sT * .72], sT, { n: 16, r: [.95, .22], fall: 1.35, size: .185, dur: 1500, delay: 360, over: 460 });
    }
    await after(c, 1100);
    landAll(c, { shards: false });
  };

  // no recipe: the type's own flight to one target
  D.flight = (c, t) => fly(c, mouth(c), endOf(c, t), { tex: "orb", size: 16 * U(c), dur: 380 });
  D.pre = async (c, ms) => { camUser(c, 1.14, .3); await charge0(c.stage, c.from, c.type, ms); pre = true; };
  D.done = () => { pre = false; };
  return D;
}

/* plays a move's script: each phase in its turn. A phase that hands back false gives the move to stageFx.move's own drawing
   (only the first phase can: a later one has already drawn). Only the last phase lands the blow, so no target is hit twice. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const centreX = c => (c.at ? c.at(c.from, .5)[0] : 0);
// verbs that read c: themselves (their gathering is their own picture, not the common one)
const OWN_C = new Set(["wisp"]);
// the longest a move gathers before anything leaves (2026-11-21, the owner: "모으기 짧게"). 포켓몬 챔피언스 gathers for one to
// three seconds behind a scene of its own; here the same seconds were motes round the user and read as waiting. A script keeps the
// measured time in c:, and the stage plays this much of it at most.
export const GATHER_MAX = 600;
/* a script's own times, measured in 포켓몬 챔피언스 (docs/move-fx-work): c: ms it gathers before anything leaves, ts: how many times
   longer its matter travels than the verb draws it (the clock is slowed until the first landing), rs: how many times longer what the
   blow leaves lasts (the particles born at the landing live that much longer; bodies and the clock are not touched), f: the white of
   the blow (0 for none). t:, r: and k: are read by the verbs that know them. */
export async function playScript(D, c, script) {
  const phases = String(script || "").split(" then ").filter(Boolean);
  if (!phases.length) return false;
  const e = c.e;
  try {
    for (let i = 0; i < phases.length; i++) {
      const a = parse(phases[i]), o = a.opts, last = i === phases.length - 1;
      const draw = D[a.verb];
      if (!draw) return i > 0 ? undefined : false;
      verbSound(a.verb, { pan: e?.W ? clamp(centreX(c) / e.W * 2 - 1, -1, 1) * .55 : 0 });
      if (typeof o.c === "number" && !(c.id === "aquajet" && c.frame) && !OWN_C.has(a.verb) && D.pre) await D.pre(c, Math.min(o.c, GATHER_MAX));
      if (typeof o.ts === "number" && o.ts > 0 && e) e.moveK = 1 / o.ts;
      let landed = false;
      const land = (key, opt = {}) => {
        if (last && c.frame) { if (key !== c.from) c.frame.to(key); c.frame.end(c.event.category === "Status" ? 520 : 430); }
        if (!landed) { landed = true; if (e) { e.moveK = 1; if (typeof o.rs === "number" && o.rs > 0) e.lifeK = o.rs; } }
        return c.land(key, typeof o.f === "number" && opt.flash === undefined ? { ...opt, flash: o.f } : opt);
      };
      const out = await draw(last ? { ...c, land } : { ...c, land: () => null }, a);
      D.done?.();
      // what is born from the landing until a little after the verb is done lives rs times as long
      if (e) { e.moveK = 1; if (e.lifeK !== 1) e.at(260, () => { e.lifeK = 1; }); }
      if (out === false) return i > 0 ? undefined : false;
    }
    return undefined;
  } finally { D.done?.(); if (e) e.moveK = 1; }
}
