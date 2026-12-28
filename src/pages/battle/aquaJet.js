import { sfx } from "./sfx.js";
import { matterOf } from "./matter.js";

const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;

/* ---------- 아쿠아제트. 원작(2026-12-28, 랭크 배틀 영상 132.30초부터)의 박자:
   0 쓰는 쪽으로 컷 / 160 물줄기가 꽂히고 물막이 닫힘 / 260 속이 빛으로 참 / 380 뻗어 나감, 카메라가 함께 감 / 760 맞음 / 1200 전체 ---------- */
export async function aquaJet(k, c, t) {
  const { stage, e, from } = c, { centre, sizeOf, actorOf, rand } = k, w = matterOf(e);
  const a = actorOf(stage, from), b = actorOf(stage, t), s = sizeOf(stage, from), sT = sizeOf(stage, t), { W, H } = e;
  const [ax, ay] = centre(stage, from), [bx, by] = centre(stage, t), [fx, fy] = centre(stage, from, .02), [tx, ty] = centre(stage, t, .02), dx = bx - ax, dy = by - ay, sg = Math.sign(dx) || 1;
  const hits = !c.blocked(t) && !c.missed(t), pan = cl(ax / W * 2 - 1, -1, 1) * .55, T0 = e.T, HIT = 760, GO = 370, OUT = 1230;
  const pa = e.placed(a), pb = e.placed(b), VIS = Math.min(H, (a.own ? pa.fy : pb.fy) + H * .02);
  const ink = (p, m) => { const [x0, y0, x1, y1] = m.ink || [0, 0, 1, 1]; return [p.w * (x1 - x0), p.h * (y1 - y0)]; };
  const zoomOf = (p, m, z, fw, fh) => { const [iw, ih] = ink(p, m); return Math.max(1, Math.min(z, W * fw / iw, VIS * fh / ih)); };
  const z1 = zoomOf(pa, a, 1.62, .80, .92), z2 = zoomOf(pb, b, 2.0, .62, .80), low = z => (H - VIS) / 2 / z;
  const shotA = [ax + sg * s * .16, ay - s * .06 + low(z1), z1], shotB = [bx - sg * sT * .34, by + sT * .04 + low(z2), z2];

  // the frame: a cut to the one who moves, a ride along with the water, a cut back out
  const ang = Math.atan2(dy, dx), ux = Math.cos(ang), uy = Math.sin(ang), CUT = GO + 205, uA = s * 1.30, uB = sT * 1.45;
  const nose = ms => { const inB = ms >= CUT, q = inB ? cl((ms - CUT) / (HIT - CUT)) : cl((ms - GO + 40) / (CUT - GO + 40)); const far = inB ? mix(sT * .78, sT * .14, q * q * .6 + q * .4) : mix(s * .42, W * .5 / shotA[2] + s * .75, q * q * (1.5 - .5 * q)); return inB ? [bx - ux * far, by - uy * far, uB] : [ax + ux * far, ay + uy * far, uA]; };
  const cam = Object.getPrototypeOf(e).camera, rest = keep => [...e.actors.values()].filter(m => m !== keep);
  e.camera = function (dt) {
    cam.call(this, dt); const ms = this.T - T0; this.hid = ms < CUT ? rest(a) : ms < OUT ? rest(b) : null; if (ms > OUT) { delete this.camera; this.uncut(); this.blurK = 0; this.washC = null; return; }
    const [x, y, z] = ms < CUT ? shotA : shotB; Object.assign(this.cam, { x, y, z, tx: x, ty: y, tz: z, vx: 0, vy: 0, vz: 0 });
    this.blurK = 1.5; this.washC = this.light ? [.10, .34, .66, sm(60, 260, ms) * (1 - sm(HIT + 60, OUT, ms)) * .55] : [.02, .24, .46, sm(130, 300, ms) * (1 - sm(HIT + 60, OUT, ms)) * .42];
  };
  e.lampTo = [.42, .86, 1];
  e.anim(e.grade, { bg: [1, .62, .62, 1], lamp: [0, 1, 1, 0] }, { dur: OUT + 250, at: [0, .12, .75, 1], ease: "linear" });

  e.at(CUT, () => c.frame?.met?.(t));

  // 1. a breath: it draws back and sinks, and the water comes to it
  sfx("charge", { type: "water", dur: 340, pan });
  e.anim(a, { crouch: [0, .10, .13, .02], bend: [0, -sg * .10, -sg * .12, sg * .14], lean: [0, 0, 0, sg * .16], puff: [0, .08, .10, 0], x: [0, -sg * s * .05, -sg * s * .06, sg * s * .16] }, { dur: GO + 20, at: [0, .4, .78, 1], ease: "inout" });
  e.anim(a, { tintR: [.62, .62], tintG: [.93, .93], tintB: [1, 1], tintA: [0, 0, .25, .5], rimR: [.6, .6], rimG: [.92, .92], rimB: [1, 1], rimA: [0, .5, .8, 0] }, { dur: GO, at: [0, .4, .68, 1], ease: "linear" });
  e.anim(a, { alpha: [1, 0] }, { dur: 90, delay: GO - 90, ease: "linear" }); e.anim(a, { alpha: [0, 0] }, { dur: OUT - GO, delay: GO });
  const cx = ax, cy = ay + s * .04;
  for (const [ang, delay, len, wd] of [[-2.55, 70, 1.9, .10], [-1.95, 95, 2.1, .085], [-2.98, 125, 1.7, .07], [-.75, 165, 1.8, .06], [-2.3, 215, 1.8, .045], [-1.3, 240, 1.9, .04]]) {
    const an = sg > 0 ? ang : Math.PI - ang, R = s * .50, L = s * len, dur = 230, bow = (delay % 2 ? .16 : -.13);
    w.add({ kind: "jet", t0: T0 + delay, dur, at: q => { const near = mix(1.7, 0, sm(0, .42, q)) * s, r = R + near; return { x: cx + Math.cos(an) * (r + L), y: cy + Math.sin(an) * (r + L) * .92, ang: an + Math.PI, unit: L, box: [.5, 0, .54, .34], k: [mix(-.5, .75, sm(.35, 1, q)), wd * mix(1.05, .4, q), bow, 0], a: 1 - sm(.72, 1, q) }; } });
  }
  w.add({ kind: "floor", layer: 0, t0: T0 + 110, dur: 720, at: (q, ms) => { const u = ms + 110 < CUT ? 0 : 1; return { x: mix(fx, tx, u), y: mix(fy, ty, u), unit: u ? sT * .95 : s, box: [0, .2, 3, 1.1], k: [mix(.6, 2.3, sm(0, .4, q)), 1.05 * sm(0, .18, q) * (1 - sm(.78, 1, q)), 0, 0] }; } });
  w.add({ kind: "dome", t0: T0 + 150, dur: 300, at: (q, ms) => { const go = sm(200, 290, ms), r = mix(.34, .94, 1 - Math.pow(1 - cl(ms / 120), 3)); return { x: cx + sg * s * .30 * go, y: cy - s * .06 * go, unit: s * .86, box: [0, 0, 1.45, 1.3], k: [r * (1 + .10 * go), sm(50, 230, ms), sm(195, 292, ms), 0], a: sm(0, 50, ms) }; } });
  // the floor throws up where it stands
  e.at(170, () => w.spray(70, i => { const an = rand(0, 6.283), v = rand(.5, 2.1) * s; return { x: fx + Math.cos(an) * s * .5, y: fy + Math.sin(an) * s * .10, vx: Math.cos(an) * v, vy: -rand(.4, 2.6) * s, g: s * 6.5, r: s * (i % 5 ? rand(.003, .008) : rand(.008, .018)), big: i % 5 ? 0 : 1, life: rand(300, 520), t0: e.T + rand(0, 130), floor: fy + s * .16 }; }));
  await e.after(GO);

  // 2. it goes: the body is water now
  const run = HIT - GO; sfx("dash", { dur: run, pan });
  for (const [from0, to] of [[GO - 40, CUT], [CUT, HIT + 130]]) w.add({ kind: "comet", t0: T0 + from0, dur: to - from0, at: (q, m) => { const ms = m + from0, [x, y, u] = nose(Math.min(ms, to === CUT ? CUT - 1 : HIT)), after = sm(HIT, HIT + 120, ms); return { x, y, ang, unit: u, box: [-2.4, 0, 2.4, 1.9], k: [to === CUT ? mix(1.3, 3.8, sm(0, 130, m)) : 4.4 - 1.6 * after, 1, 0, 0], a: (to === CUT ? sm(0, 45, m) : 1) * (1 - after) }; } });
  for (let i = 0; i < 18; i++) e.at(i * run / 18, () => { const [x, y, u] = nose(GO + i * run / 18); w.spray(9, j => { const d = rand(.1, 1.5) * u, o = rand(-.75, .75) * u * Math.sqrt(d / u + .1), lens = j < 2; return { x: x - Math.cos(ang) * d - Math.sin(ang) * o, y: y - Math.sin(ang) * d + Math.cos(ang) * o, vx: dx * rand(.2, 1.1) - Math.sin(ang) * o * 2.4, vy: dy * rand(.2, 1.1) + Math.cos(ang) * o * 2.4, g: u * 1.6, r: u * (lens ? rand(.010, .024) : rand(.0025, .007)), big: lens ? 1 : 0, st: lens ? .0035 : .003, len: lens ? 4 : 7, life: rand(240, 520) }; }); });
  await e.after(run);

  // 3. the blow
  const quiet = () => {}; e.emit = quiet; e.strip = quiet; b.blinkUntil = performance.now() + 900; c.land(t, { power: 1.1, flash: 0 }); delete e.emit; delete e.strip;
  const px = bx - sg * sT * .06, py = by + sT * .02;
  const miss = c.missed(t); if (!miss) w.add({ kind: "burst", dur: 430, at: q => ({ x: px, y: py, ang: ang * .5, unit: sT, box: [0, 0, 1.7, 1.7], k: [mix(.7, 1.45, 1 - Math.pow(1 - cl(q * 3.4), 3)) + q * .16, q, 0, 0], a: 1 - sm(.8, 1, q) }) });
  w.spray(miss ? 40 : 230, i => { const back = rand(-1.25, 1.25), an = ang + Math.PI + back * 1.5 + (i % 4 ? 0 : Math.PI), lens = i % 9 === 0, v = Math.pow(Math.random(), .7) * sT * (lens ? 3.2 : 5.2) + sT * .3; return { x: px + rand(-.2, .2) * sT, y: py + rand(-.2, .2) * sT, vx: Math.cos(an) * v, vy: Math.sin(an) * v - sT * .9, g: sT * 3.6, drag: 2.8, r: sT * (lens ? rand(.007, .019) : rand(.0025, .007)), big: lens ? 1 : 0, st: lens ? .004 : .0035, len: lens ? 3.6 : 7, life: rand(380, 900), t0: e.T + rand(0, 60) }; });
  if (hits) {
    e.anim(b, { bend: [0, sg * .26, sg * .12, -sg * .04, 0], crouch: [0, .08, .14, -.02, 0], puff: [0, -.1, .06, 0, 0], x: [0, sg * sT * .13, sg * sT * .09, 0, 0] }, { dur: 640, at: [0, .13, .36, .72, 1], ease: "out2" });
    e.anim(b, { rimR: [.6, .6], rimG: [.93, .93], rimB: [1, 1], rimA: [0, 0, 0, 0] }, { dur: 420, at: [0, .15, .5, 1] });
  }
  // back on its own side as the frame opens: it lands out of the last of the water
  e.at(OUT - HIT - 10, () => { e.cancel(a); w.spray(46, i => { const an = -rand(.2, 2.94), v = rand(.6, 2.2) * s; return { x: fx + rand(-.35, .35) * s, y: fy, vx: Math.cos(an) * v, vy: Math.sin(an) * v * .9, g: s * 6, r: s * (i % 6 ? rand(.004, .009) : rand(.012, .022)), big: i % 6 ? 0 : 1, life: rand(260, 460), floor: fy + s * .1 }; }); e.anim(a, { crouch: [.13, .04, -.01, 0], bend: [sg * .08, -sg * .03, 0, 0], y: [-s * .05, 0, 0, 0] }, { dur: 420, ease: "out2" }); });
  return undefined;
}
