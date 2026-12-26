/* 도전의 탑's scenes (docs/design/PAGES.md "The tower", 2026-12-25). The model, its colours and its camera are towerGL.js; here is what
   moves it, the words on it, and the calls the screens make:
     standTower   the tab's tower: comes in once, then moves to whatever the run becomes
     towerBreak   the break between games: the won slab sets and the light steps up, or the same slab lights again after a loss
     towerShow    a key was pressed: the camera leans in while the game is made (over a stage with no tower on it, the break's scene)
     towerDive    the lit slab comes out of the tower, and stands over the window while the screen changes (towerLand.js)
     liftArrive   it is laid down as the next screen's court
     towerDrop    the game was refused, or the battle page is left
     towerLeave   the tab's screen went, a slab that is out goes on
     towerFell    a run ended here: the next tower on the tab comes down from it
   Every value of a scene has its own path and a new scene starts from where each value is, so nothing jumps when a key is pressed in
   the middle of another. At rest nothing is drawn. */
import { DUR, EASE_IN, EASE_OUT, STAGGER, reduced } from "../../components/common/motion.js";
import { sfx } from "./sfx.js";
import { t } from "../../i18n/t.js";
import { lang } from "../../i18n/lang.js";
import { at, cameraOf, clamp, draw, faceOf, half, mix, onRestored, paletteOf, readyTower, ruleY, slabOf, ss, stand, towerReady, topY } from "./towerGL.js";
import { LANDING, laySlab } from "./towerLand.js";

const linear = x => x, soft = x => x * x * (3 - 2 * x), out3 = x => 1 - (1 - x) ** 3, inout = x => (x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
/* the tower's one motion: leaves from rest, arrives early, settles long. MID is when it passes halfway */
const settle = x => 1 - (1 - x ** 1.7) ** 3.4, MID = .37;
const READ = 260, MOVE = 420;
const pause = n => new Promise(done => setTimeout(done, n));
const settled = anim => anim.finished.catch(() => {});
const fade = (x, from, to, duration, o = {}) => settled(x.animate([{ opacity: from }, { opacity: to }], { duration, easing: EASE_OUT, fill: "both", ...o }));
const make = (tag, className, ...kids) => { const el = document.createElement(tag); if (className) el.className = className; el.append(...kids); return el; };
/* how high the stack is stone: the month's best, three floors at the least, so it is a tower on a month's first day too. The last best read
   is kept for the break, which knows no other climbers */
let known = 15;
const bestOf = climbers => { if (climbers) known = Math.max(15, ...climbers.map(c => c.wins)); return known; };
const gameOf = k => [t("첫 번째 판"), t("두 번째 판"), t("세 번째 판"), t("네 번째 판"), t("수문장")][k % 5];

if (typeof window !== "undefined") (window.requestIdleCallback || (f => setTimeout(f, 200)))(() => void readyTower(), { timeout: 2000 });

/* ---------- one tower on the screen ---------- */
function mount(el, { wins, climbers = null, brk = false }) {
  const over = make("div", "tw-over"), box = { W: 0, H: 0, small: false, brk, was: bestOf(climbers), best: bestOf(climbers) };
  el.replaceChildren(over);
  // on: a scene has begun, so there is a picture to move; going: a key was pressed; diving: the slab has set off; out: it has left
  const S = { wins, climbers, want: null, on: false, going: false, diving: false, out: false }, hand = { x: 0, v: 0, id: null };
  const rest = () => ({ glow: S.wins, spin: 1, rise: 99, yaw: 0, fade: 1, ground: 1, near: 1, amber: 1, open: 0, aim: 0, only: 0, rule: 1, ui: 1, fig: 1, num: 1, tags: 9999, others: 1, best: 1, turn: 0, turnA: -9, turnB: -9, cur: S.wins });
  const A = rest();
  let pal = paletteOf(), nodes = null;

  function size() {
    const W = el.clientWidth, H = el.clientHeight;
    if (W === box.W && H === box.H) return false;
    Object.assign(box, { W, H, small: W < 520 || H < 360, col: undefined, colWas: undefined });
    el.classList.toggle("small", box.small); nodes = null;
    return true;
  }
  function paint() {
    if (!box.W || !box.H || !towerReady()) return;
    const { canvas } = towerReady();
    if (canvas.parentNode !== el) el.prepend(canvas);
    canvas.style.visibility = S.out ? "hidden" : "";
    if (!nodes || nodes.lang !== lang()) build();
    const now = { ...A, yaw: A.yaw + hand.x }, cam = cameraOf(now, box, S.wins);
    draw(now, box, pal, S.wins, cam); words(cam);
  }

  /* ---------- the words: made once, then moved by transform and opacity alone ---------- */
  function build() {
    const floors = new Map(), all = brk ? [] : [...(S.climbers || [])].sort((a, b) => b.wins - a.wins), [first, ...others] = all;
    for (const c of others) { const g = Math.floor(c.wins / 5), x = floors.get(g) || floors.set(g, { g, n: 0, live: false }).get(g); x.n++; x.live ||= Boolean(c.live); }
    const tag = (live, name, n, unit, best) => make("div", `tw-tag${best ? " best" : ""}`, ...(live ? [make("i", "lamp sig")] : []), make("b", "", name), make("span", "", String(n), make("small", "", unit)));
    // the best climber stands at the top slab won, a floor at its middle; past: the rule is over it once the light is past this game
    const tags = [
      ...(first ? [{ at: Math.max(0, first.wins - 1), past: first.wins, tag: tag(first.live, first.name || t("{0}층", [Math.floor(first.wins / 5) + 1]), first.wins, t("연승"), true) }] : []),
      ...[...floors.values()].sort((a, b) => b.g - a.g).map(x => ({ at: x.g * 5 + 2, past: x.g * 5 + 2, tag: tag(x.live, box.small ? `${x.g + 1}${t("층")}` : t("{0}층", [x.g + 1]), x.n, t("명||player", [x.n])) })),
    ].map(x => ({ ...x, line: make("i", "tw-line") }));
    const figure = make("b"), fig = make("div", "tw-fig", figure, make("span", "", t("층"))), sub = make("div", "tw-sub");
    over.replaceChildren(fig, sub, ...tags.flatMap(x => [x.line, x.tag]));
    const widest = Math.max(0, ...tags.map(x => x.tag.offsetWidth)), fresh = box.col === undefined;
    if (tags.length) box.col = box.W - Math.min(Math.max(widest + (box.small ? 12 : 20), box.small ? 0 : 128), box.W * .42);
    if (fresh) box.colWas = box.col;
    nodes = { lang: lang(), fig, figure, sub, tags, cur: -1 };
  }
  function words(cam) {
    const { small, W, H, col } = box, y = ruleY(A, box, cam), dp = window.devicePixelRatio || 1, px = v => Math.round(v * dp) / dp, ui = A.ui * A.fade;
    const put = (x, left, top, o, more = "") => { x.style.opacity = o < .004 ? 0 : o.toFixed(3); x.style.transform = `translate(${left}px,${top}px)${more}`; };
    if (nodes.cur !== A.cur) {
      nodes.cur = A.cur; nodes.figure.textContent = Math.floor(A.cur / 5) + 1; nodes.figure.className = A.cur < 5 ? "one" : "";
      nodes.sub.textContent = gameOf(A.cur); nodes.sub.classList.toggle("boss", A.cur % 5 === 4);
    }
    put(nodes.fig, 0, (y - H - (small ? 8 : 12)).toFixed(2), ui * A.fig); put(nodes.sub, 0, (y + (small ? 7 : 11)).toFixed(2), ui * A.num);
    /* the others stand by their floors and the rule pushes them away; one it passes goes out and lights again on its other side */
    const lo = Math.floor(A.glow + .001), part = Math.max(0, A.glow - lo), passing = ss(0, .3, Math.abs(part - .5)), above = [], under = [];
    for (const x of nodes.tags) {
      const flips = x.past === lo + 1, [ex, ey] = at(cam, box, half(x.at) * 1.4, topY(x.at), 0);
      (x.past <= lo || (flips && part > .5) ? under : above).push({ ...x, ex, ey, o: flips ? passing : 1 });
    }
    const lay = (list, dir, gap) => { let c = y; list.forEach((q, i) => { const step = i || c !== y ? 20 : gap; q.y = dir > 0 ? Math.max(q.ey, c + step) : Math.min(q.ey, c - step); c = mix(c, q.y, q.o); }); };
    lay(above.reverse(), -1, small ? 16 : 20); lay(under, 1, small ? 19 : 23);
    [...above.reverse(), ...under].forEach((q, i) => {
      const o = ui * A.others * q.o * ss(0, DUR.tone, A.tags - i * STAGGER.row) * ss(10, 22, q.y) * ss(8, 18, H - q.y), len = col - q.ex - 24;
      put(q.tag, col, px(q.y - 10), o);
      put(q.line, (q.ex + 12).toFixed(1), px(q.y), len > 16 ? o * (1 - ss(2, 8, Math.abs(q.y - q.ey))) * ss(22, 32, Math.abs(q.y - y)) : 0, ` scaleX(${Math.max(0, len).toFixed(1)})`);
    });
  }

  /* ---------- the engine: a path for each value, picked up from where it is; it stops when nothing moves ---------- */
  const tracks = new Map(); let clock = 0, cues = [], ends = [], raf = 0, last = null;
  const play = spec => { for (const [k, [to, delay, dur, ease = settle, from = A[k]]] of Object.entries(spec)) { A[k] = from; tracks.set(k, { a: from, b: to, t: clock + delay, d: dur, e: ease }); } };
  const cue = (ms, f) => cues.push([clock + ms, f]);
  function move() {
    for (let i; (i = cues.findIndex(c => c[0] <= clock + .01)) >= 0;) cues.splice(i, 1)[0][1]();
    for (const [k, x] of tracks) { const p = clamp((clock - x.t) / x.d); A[k] = mix(x.a, x.b, x.e(p)); if (p >= 1) { A[k] = x.b; tracks.delete(k); } }
  }
  function frame(now) {
    raf = 0; if (el.tower !== T || !el.isConnected) { ends.splice(0).forEach(e => e[1]()); return; }
    // a late frame is taken up where the last one was, never skipped over; the model still being made holds the clock
    const dt = last === null || !towerReady() ? 0 : Math.min(34, now - last); last = now; clock += dt;
    move();
    // let go, the tower swings back to rest without overshoot (a critically damped spring)
    if (hand.id === null && (hand.x || hand.v)) {
      const w = 5.2, s = dt / 1000, k = Math.exp(-w * s), j = hand.v + w * hand.x;
      hand.x = (hand.x + j * s) * k; hand.v = (hand.v - w * j * s) * k;
      if (Math.abs(hand.x) < .0004 && Math.abs(hand.v) < .004) hand.x = hand.v = 0;
    }
    paint(); ends = ends.filter(([ms, f]) => clock < ms - .01 || (f(), false)); wake();
  }
  const wake = () => { if (raf) return; if (tracks.size || cues.length || ends.length || (hand.id === null && (hand.x || hand.v))) raf = requestAnimationFrame(frame); else last = null; };
  const finish = () => { while (tracks.size || cues.length) { cues.sort((a, b) => a[0] - b[0]); clock += 1e4; move(); } };
  const scene = (ms, f) => {
    S.on = true; f();
    if (reduced()) { finish(); paint(); return Promise.resolve(); }
    move(); paint();
    return new Promise(done => { ends.push([clock + ms, done]); wake(); });
  };
  const reset = () => { tracks.clear(); cues = []; ends.splice(0).forEach(e => e[1]()); hand.x = hand.v = 0; Object.assign(A, rest()); };
  // what switched brightens once
  const tone = (...keys) => play(Object.fromEntries(keys.map(k => [k, [1, 0, DUR.tone, out3, .382]])));

  /* one game up from delay d: the won slab turns and sets while the light goes over; past a gatekeeper the floor's five turn in turn */
  function climb(d) {
    const w = S.wins, gate = w % 5 === 4, lead = d + (gate ? 420 : 200), len = gate ? 680 : 620;
    S.wins = w + 1; A.turnA = gate ? w - 4 : w; A.turnB = w;
    play({ turn: [1, d, gate ? 940 : 640, linear, 0], glow: [w + 1, lead, len] });
    cue(d, () => sfx("select")); cue(lead, () => sfx("swoosh"));
    cue(lead + len * MID, () => { A.cur = w + 1; tone("num", ...(gate ? ["fig"] : [])); sfx("turn"); });
    cue(lead + len, () => { A.turnA = A.turnB = -9; A.turn = 0; });
  }
  const come = { fade: [1, 0, DUR.leave, soft, 0], near: [1, 0, MOVE, out3, .94] };

  const T = {
    get moving() { return Boolean(tracks.size || cues.length); },
    S, paint, size,
    recolour() { pal = paletteOf(); paint(); },
    /* coming to the tab: the stack rises and twists, the light climbs to the game stood on, then the rule, the figure and the others */
    enter() {
      reset(); const w = S.wins, len = 480 + Math.min(300, w * 20);
      return scene(1160, () => play({
        rise: [48, 0, 700, soft, 4], ground: [1, 0, 420, soft, 0], spin: [1, 60, 900, linear, 0], yaw: [0, 0, 1060, out3, -.42], amber: [1, w ? 60 : 420, 260, soft, 0], glow: [w, 900 - len, len, settle, 0],
        rule: [1, 680, 420, out3, 0], fig: [1, 760, 260, out3, 0], num: [1, 760 + STAGGER.row, 260, out3, 0], tags: [400, 760, 400, linear, 0],
      }));
    },
    /* the break: the tower comes up over the stage while the game just won sets */
    next() { S.wins--; reset(); return scene(S.wins % 5 === 4 ? 1420 : 1140, () => { play(come); climb(300); }); },
    /* a game lost with a heart left: it comes with its slab dark, and the same slab lights again */
    again() { reset(); return scene(MOVE * 2, () => play({ ...come, amber: [1, 320, 420, soft, 0], num: [1, 420, 260, out3, .382] })); },
    /* the tab after a run ended: it stands where the run fell, and the light comes down from there */
    fell(from) { const to = S.wins; S.wins = from; reset(); play(come); return pause(reduced() ? 0 : MOVE).then(() => (S.going ? null : T.to(to))); },
    to(wins) {
      const w = S.wins; if (wins === w) return Promise.resolve();
      finish();
      if (wins === w + 1) return scene(wins % 5 ? 840 : 1120, () => climb(0));
      const len = clamp(480 + Math.abs(wins - w) * 48, 480, 1100), far = Math.floor(wins / 5) !== Math.floor(w / 5); S.wins = wins;
      return scene(len + 60, () => {
        play({ glow: [wins, 0, len, inout], num: [0, 0, DUR.tone, soft], ...(far ? { fig: [0, 0, DUR.tone, soft] } : {}) });
        cue(len - 260, () => { A.cur = wins; play({ num: [1, 0, 260, out3], fig: [1, 0, 260, out3] }); });
      });
    },
    /* the others changed (the board read again, another month): they go out, the stack grows or sinks to the new best, they light again */
    others(climbers) {
      const change = () => { S.climbers = climbers; nodes = null; box.was = mix(box.was, box.best, A.best); box.best = bestOf(climbers); box.colWas = box.col; play({ best: [1, 0, box.was === box.best ? 1 : 620, settle, 0], others: [1, 0, 1, linear, 1], tags: [400, 0, 400, linear, 0] }); };
      if (S.climbers?.length) return scene(900, () => { play({ others: [0, 0, DUR.tone, soft] }); cue(DUR.tone, change); });
      return scene(620, change);
    },
    lean: on => S.on && !reduced() && void scene(on ? 1100 : MOVE, () => play({ near: [on ? 1.034 : 1, 0, on ? 1100 : MOVE] })),
    /* going in: the lit slab turns its face to the eye and comes out of the stack while the rest goes out, and the eye rises over it; then
       it is handed over as it stands, in the window's pixels */
    async takeOut() {
      S.going = S.diving = true; hand.id = null; hand.v = 0; if (hand.x) { A.yaw += hand.x; hand.x = 0; } el.classList.remove("held");
      await scene(680, () => play({
        ui: [0, 0, DUR.tone, soft], open: [.44, 0, 520], yaw: [-faceOf(S.wins), 0, 620, inout], only: [1, 40, 300, soft], aim: [1, 0, 680, inout],
        ...(Math.abs(A.glow - S.wins) > .001 ? { glow: [S.wins, 0, 320] } : {}), ...(A.amber < 1 ? { amber: [1, 0, DUR.tone, soft] } : {}),
      }));
      if (!S.diving || !el.isConnected) return null;
      const r = el.getBoundingClientRect(), { top, foot } = slabOf(A, box, S.wins, cameraOf(A, box, S.wins)), put = ([x, y]) => [x + r.left, y + r.top];
      const slab = laySlab({ top: top.map(put), foot: foot.map(put) }, pal.live);
      (document.querySelector(".ypl") || document.body).append(slab.el);
      S.out = true; paint();
      // on the screen and moving before the next one is made: that holds the page, and the slab goes on by itself only once it is drawn
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      return slab;
    },
    /* a new state of the run: moved to when nothing else holds the tower */
    want(st) {
      S.want = st; if (S.going) return;
      if (JSON.stringify(st.climbers || []) !== JSON.stringify(S.climbers || [])) void T.others(st.climbers);
      if (st.wins !== S.wins) void T.to(st.wins);
    },
    rest() { if (!S.going) return; S.going = S.diving = S.out = false; if (A.aim) { reset(); paint(); } else T.lean(false); if (S.want) T.want(S.want); },
  };

  /* a hand: pulled sideways the tower turns under the finger, resisting the further it goes; let go it glides back */
  const LIMIT = 1.7;
  if (!el.twHand && el.classList.contains("tw-hall")) {
    el.twHand = true;
    for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) el.addEventListener(type, e => el.tower?.pull(e));
  }
  T.pull = e => {
    if (e.type === "pointerdown") {
      if (e.button || S.going || hand.id !== null) return;
      Object.assign(hand, { id: e.pointerId, from: LIMIT * Math.atanh(clamp(hand.x / LIMIT, -.99, .99)), start: e.clientX, v: 0, trail: [[e.timeStamp, hand.x]] });
      el.setPointerCapture?.(e.pointerId); el.classList.add("held"); return;
    }
    if (e.pointerId !== hand.id) return;
    if (e.type === "pointermove") {
      const reach = half(A.glow) * stand(A.glow, box, box.best).F * box.H / 2 / 26;
      hand.x = LIMIT * Math.tanh((hand.from + (e.clientX - hand.start) / reach) / LIMIT);
      hand.trail.push([e.timeStamp, hand.x]); while (hand.trail.length > 2 && e.timeStamp - hand.trail[0][0] > 80) hand.trail.shift();
      if (!raf) raf = requestAnimationFrame(frame);
      return;
    }
    const a = hand.trail[0], b = hand.trail.at(-1), flung = e.type === "pointerup" && b[0] > a[0] && e.timeStamp - b[0] < 60;
    hand.id = null; el.classList.remove("held");
    if (reduced()) { hand.x = 0; paint(); } else { hand.v = flung ? clamp((b[1] - a[1]) / (b[0] - a[0]) * 1000, -9, 9) : 0; wake(); }
  };
  size();
  return T;
}

const towers = () => [...document.querySelectorAll(".tw")].map(el => el.tower).filter(Boolean);
onRestored(() => towers().forEach(x => x.paint()));
if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
  new MutationObserver(() => towers().forEach(x => x.recolour())).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-contrast"] });
}

/* ---------- what the screens call ---------- */
// slab: the one out of the tower, on its way; covers: the scene laid over a stage with no tower on it, which hides that stage until it goes
let scene = null, slab = null, covers = null, left = [], fellFrom = 0;
const letGo = () => { left.forEach(a => a.cancel()); left = []; };
export const towerFell = wins => { fellFrom = wins; };

export function standTower(el, st) {
  if (!el.tower) {
    if (!el.clientWidth || !el.clientHeight) return;
    const tw = el.tower = mount(el, st), from = fellFrom; fellFrom = 0;
    // its first drawing waits a frame, so the page it comes with is on the screen first
    void readyTower().then(() => requestAnimationFrame(() => { if (el.tower === tw && !tw.S.diving) void (from && !tw.S.wins ? tw.fell(from) : tw.enter()); }));
    return;
  }
  if (el.tower.size()) el.tower.paint();
  el.tower.want(st);
}
export function fitTower(el) { if (el.tower?.size()) el.tower.paint(); }

export async function towerBreak(el, { wins, again = false }) {
  if (!el.clientWidth || !el.clientHeight) return;
  const tw = el.tower = mount(el, { wins, brk: true });
  await readyTower();
  if (el.tower === tw && !tw.S.diving) await (again || !wins ? tw.again() : tw.next());
}

export async function towerShow(target, { wins, again = false }) {
  towerDrop(true);
  if (!target) return;
  if (target.classList.contains("tw-hall")) {
    scene = { el: target };
    const tw = target.tower;
    if (tw) { tw.S.going = true; tw.lean(true); }
    sfx("turn");
    await pause(READ);
    return;
  }
  // over a stage with no tower on it (a watcher following a run into its next game): the break's scene comes over it first
  const el = make("div", "tw over");
  el.setAttribute("aria-hidden", "true"); target.append(el);
  const mine = scene = { el, own: true };
  void fade(el, 0, 1, reduced() ? 1 : DUR.leave);
  await towerBreak(el, { wins, again });
  if (scene === mine) await pause(READ);
}

/* the slab of the game gone into comes out of the tower and stands over the window (towerLand.js); the screen it was on may go */
export async function towerDive() {
  if (!scene) return;
  const { el, own } = scene; scene = null;
  if (own) covers = el;
  if (reduced() || !el.tower || !towerReady()) return;
  // all that stands beside the tower goes out as the slab sets off
  const main = document.getElementById("ypl-main"), others = [];
  for (let x = el; x && x !== main && x.parentElement; x = x.parentElement) others.push(...[...x.parentElement.children].filter(y => y !== x && !y.classList.contains("tw")));
  const was = others.map(x => getComputedStyle(x).opacity);
  left = others.map((x, i) => x.animate([{ opacity: was[i] }, { opacity: 0 }], { duration: DUR.leave, easing: EASE_IN, fill: "both" }));
  sfx("swoosh");
  slab = await el.tower.takeOut();
}

/* the slab goes to the next screen's court and is laid down as it. Returns how long until what stands round the court may come */
export function liftArrive(target) {
  letGo(); covers?.remove(); covers = null;
  if (!slab || !target) return null;
  // from here it ends by itself
  const one = slab; slab = null;
  one.land(() => sfx("turn"));
  return LANDING;
}

// the tab is gone from the screen: its scene goes with it, but a slab already out is on its way to the next screen's court
export function towerLeave() { const out = slab; slab = null; towerDrop(true); slab = out; }
export function towerDrop(now = false) {
  const s = scene, c = slab, cut = now || reduced(); scene = null; slab = null;
  letGo(); covers?.remove(); covers = null;
  if (s?.own) { if (cut) s.el.remove(); else void fade(s.el, 1, 0, DUR.leave).then(() => s.el.remove()); }
  document.querySelectorAll(".tw-hall").forEach(el => el.tower?.rest());
  c?.drop(cut);
}
