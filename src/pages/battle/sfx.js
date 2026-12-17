/* 배틀의 효과음 (DESIGN.md "Battle", Sound).
   100% 공식 포켓몬 효과음 스프라이트(public/sfx/sprite.m4a) 및 공식 결과 팡파르(win/lose/draw.m4a)를
   단일 Web Audio 마스터 버스(cries.js)로 재생한다. */
import { channel, duck, heard, madeAudio, primeAudio, whenAudio } from "./cries.js";
import SPRITE from "./sfxSprite.js";

const LEVEL = 0.58;
let speed = 1;
export const setSfxSpeed = s => { speed = s; };
let moveType = "normal";
export const setMoveType = t => { moveType = String(t || "normal").toLowerCase(); };

let bus = null, wetIn = null, buses = null, roomCtx = null, roomBuf = null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* 경기장 잔향 IR: 초기 반사음 + 고역 감쇠(2.2 kHz 1차 LPF)된 0.75초 감쇠 테일.
   순수 화이트 노이즈 IR의 금속성 치찰음(hiss)을 없애고 원음의 선명도를 지킨다. */
function room(ctx) {
  if (roomBuf && roomCtx === ctx) return roomBuf;
  const sr = ctx.sampleRate;
  const len = Math.round(sr * 0.75);
  const buf = ctx.createBuffer(2, len, sr);
  const tau = sr * 0.16;
  const alpha = Math.exp((-2 * Math.PI * 2200) / sr);
  const er = [Math.round(sr * 0.012), Math.round(sr * 0.021), Math.round(sr * 0.034)];
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.exp(-i / tau) * (i < 300 ? i / 300 : 1);
      const raw = (Math.random() * 2 - 1) * env;
      lp = lp * alpha + raw * (1 - alpha);
      d[i] = lp * 0.65;
    }
    for (let k = 0; k < er.length; k++) {
      const idx = er[k] + ch * 17;
      if (idx < len) d[idx] += (0.35 - k * 0.08) * (ch === 0 ? 1 : -1);
    }
  }
  roomCtx = ctx;
  roomBuf = buf;
  return buf;
}

const WET = 0.24;
const ALWAYS = new Set(["select", "tick"]);
const DUCK = {
  megaStart: 1.4, megaEnd: 1.2,
  teraStart: 1.3, teraEnd: 1.2,
  dynamaxStart: 1.4, dynamaxEnd: 1.3,
  zMoveStart: 1.4, zMoveEnd: 1.3,
  boom: 1.5, quake: 1.7, super: 0.7, crit: 0.7, lamps: 1.0,
};
const UI = new Set(["select", "tick", "turn", "lamps", "win", "lose", "draw", "lowHp"]);

function strip(ctx, out) {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 8;
  comp.ratio.value = 4;
  comp.attack.value = 0.002;
  comp.release.value = 0.16;
  const b = ctx.createGain();
  b.gain.value = LEVEL;
  b.connect(comp).connect(out);
  const verb = ctx.createConvolver();
  verb.buffer = room(ctx);
  const w = ctx.createGain();
  w.connect(verb).connect(b);
  return [b, w];
}

let wireCtx = null;
function ensureBus(ctx, ch) {
  if (!buses || wireCtx !== ctx) { buses = {}; wireCtx = ctx; }
  return (buses[ch] ||= strip(ctx, channel(ctx, ch)));
}

let wired = false;
function warmWire() {
  if (wired) return;
  wired = true;
  whenAudio(warmBuses);
}

function warmBuses(ctx) {
  const idle = (f, t0 = performance.now()) => (
    typeof requestIdleCallback === "function"
      ? requestIdleCallback(d => (d.timeRemaining() >= 40 || performance.now() - t0 > 3000 ? f() : idle(f, t0)))
      : setTimeout(f, 0)
  );
  idle(() => { ensureBus(ctx, "ui"); idle(() => ensureBus(ctx, "fx")); });
}

const OAC = typeof window !== "undefined" && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
let sprite = null, lead = 0, loading = null;
const bars = new Map();

function loadSprite() {
  if (!OAC || loading) return;
  const base = import.meta.env?.BASE_URL ?? "/";
  loading = fetch(`${base}sfx/sprite.m4a`)
    .then(res => (res.ok ? res.arrayBuffer() : null))
    .then(data => data && new Promise(resolve => new OAC(2, 1, SPRITE.rate).decodeAudioData(data, resolve, () => resolve(null))))
    .then(buffer => {
      if (buffer) {
        sprite = buffer;
        lead = Math.max(0, buffer.length - SPRITE.length);
        warmWire();
      } else {
        loading = null;
      }
    })
    .catch(() => { loading = null; });

  for (const id of ["win", "lose", "draw"]) {
    fetch(`${base}sfx/${id}.m4a`)
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(data => data && new Promise(resolve => new OAC(2, 1, SPRITE.rate).decodeAudioData(data, resolve, () => resolve(null))))
      .then(buffer => { if (buffer) bars.set(id, buffer); })
      .catch(() => {});
  }
}

function ready(always) {
  const ctx = madeAudio();
  if (!ctx) primeAudio();
  loadSprite();
  if (!ctx || ctx.state !== "running" || !sprite || (!speed && !always)) return null;
  return ctx;
}

export const warmSound = () => { loadSprite(); warmWire(); };

function outlet(ctx, pan, wet) {
  const g = ctx.createGain();
  let head = g;
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    g.connect(p);
    head = p;
  }
  head.connect(bus);
  if (wet) {
    const s = ctx.createGain();
    s.gain.value = wet * WET;
    head.connect(s).connect(wetIn);
  }
  return g;
}

function J(ctx, t, id, g) {
  const buffer = bars.get(id);
  if (!buffer) return;
  const src = ctx.createBufferSource(), out = outlet(ctx, 0, 0);
  src.buffer = buffer;
  out.gain.value = g;
  src.connect(out);
  src.start(t);
}

const lastTake = new Map();
function S(ctx, t0, id, { g = 1, rate = 1, pan = 0, wet = 0.15, at = 0, dur = 0, lp = null, hp = null } = {}) {
  const takes = SPRITE.clips[id];
  if (!takes || !sprite) return;
  const pick = takes.length > 1 ? (lastTake.get(id) + 1 + Math.floor(Math.random() * (takes.length - 1))) % takes.length || 0 : 0;
  lastTake.set(id, pick);
  const c = takes[pick];
  const r = rate * (1 + (Math.random() - 0.5) * 0.03);
  const t = t0 + at;
  const own = c[1] / SPRITE.rate / r;
  const len = dur ? Math.min(dur, own) : own;
  const fade = Math.min(0.06, len / 3);
  const src = ctx.createBufferSource(), out = outlet(ctx, pan, wet);
  src.buffer = sprite;
  src.playbackRate.value = r;
  let node = src;
  for (const [kind, f] of [["lowpass", lp], ["highpass", hp]]) {
    if (!f) continue;
    const flt = ctx.createBiquadFilter();
    flt.type = kind;
    const [a, b] = Array.isArray(f) ? f : [f, f];
    flt.frequency.setValueAtTime(a, t);
    if (b !== a) flt.frequency.exponentialRampToValueAtTime(b, t + len);
    node.connect(flt);
    node = flt;
  }
  node.connect(out);
  out.gain.setValueAtTime(g, t);
  out.gain.setValueAtTime(g, t + len - fade);
  out.gain.linearRampToValueAtTime(0, t + len);
  src.start(t, (lead + c[0]) / sprite.sampleRate, len * r + 0.01);
}

const PITCH = {
  normal: 1, fire: 0.94, water: 1.02, electric: 1.12, grass: 1.04, ice: 1.15,
  fighting: 0.9, poison: 0.88, ground: 0.82, flying: 1.1, psychic: 1.06, bug: 1.14,
  rock: 0.85, ghost: 0.84, dragon: 0.86, dark: 0.84, steel: 1.1, fairy: 1.16,
};
const rateOf = t => PITCH[t] || 1;

/* ---------------------------------------------------------------- 18타입 공식 타격 사운드 ---------------------------------------------------------------- */
export const TYPE_HIT = {
  normal: (c, t, p, pan) => S(c, t, "t_normal", { g: 0.78 * p, pan, dur: 0.72 }),
  fire: (c, t, p, pan) => S(c, t, "t_fire", { g: 0.78 * p, pan, wet: 0.2, dur: 0.72 }),
  water: (c, t, p, pan) => S(c, t, "t_water", { g: 0.78 * p, pan, wet: 0.2, dur: 0.72 }),
  electric: (c, t, p, pan) => S(c, t, "t_electric", { g: 0.8 * p, pan, wet: 0.2, dur: 0.72 }),
  grass: (c, t, p, pan) => S(c, t, "t_grass", { g: 0.78 * p, pan, wet: 0.2, dur: 0.72 }),
  ice: (c, t, p, pan) => S(c, t, "t_ice", { g: 0.78 * p, pan, wet: 0.25, dur: 0.72 }),
  fighting: (c, t, p, pan) => S(c, t, "t_fighting", { g: 0.82 * p, pan, dur: 0.72 }),
  poison: (c, t, p, pan) => S(c, t, "t_poison", { g: 0.76 * p, pan, wet: 0.2, dur: 0.72 }),
  ground: (c, t, p, pan) => S(c, t, "t_ground", { g: 0.82 * p, pan, wet: 0.2, dur: 0.72 }),
  flying: (c, t, p, pan) => S(c, t, "t_flying", { g: 0.76 * p, pan, wet: 0.2, dur: 0.72 }),
  psychic: (c, t, p, pan) => S(c, t, "t_psychic", { g: 0.78 * p, pan, wet: 0.3, dur: 0.72 }),
  bug: (c, t, p, pan) => S(c, t, "t_bug", { g: 0.76 * p, pan, dur: 0.72 }),
  rock: (c, t, p, pan) => S(c, t, "t_rock", { g: 0.8 * p, pan, wet: 0.2, dur: 0.72 }),
  ghost: (c, t, p, pan) => S(c, t, "t_ghost", { g: 0.78 * p, pan, wet: 0.3, dur: 0.72 }),
  dragon: (c, t, p, pan) => S(c, t, "t_dragon", { g: 0.82 * p, pan, wet: 0.25, dur: 0.72 }),
  dark: (c, t, p, pan) => S(c, t, "t_dark", { g: 0.8 * p, pan, wet: 0.2, dur: 0.72 }),
  steel: (c, t, p, pan) => S(c, t, "t_steel", { g: 0.8 * p, pan, wet: 0.25, dur: 0.72 }),
  fairy: (c, t, p, pan) => S(c, t, "t_fairy", { g: 0.78 * p, pan, wet: 0.3, dur: 0.72 }),
};

const MARK_SOUND = {
  slash: (c, t, pan) => S(c, t, "slash", { g: 0.72, pan }),
  claw: (c, t, pan) => [0, 0.06].forEach(at => S(c, t, "slash", { g: 0.55, pan, rate: 1.15, dur: 0.25, at })),
  cross: (c, t, pan) => [0, 0.08].forEach(at => S(c, t, "slash", { g: 0.62, pan, rate: 1.05, dur: 0.28, at })),
  fang: (c, t, pan) => S(c, t, "fang", { g: 0.78, pan }),
};

/* ---------------------------------------------------------------- 공식 효과음 라이브러리 ---------------------------------------------------------------- */
const LIB = {
  /* ---------- UI / 시계 / 핀치 ---------- */
  select: (c, t) => S(c, t, "select", { g: 0.65, wet: 0.04 }),
  tick: (c, t, o) => S(c, t, o.n <= 3 ? "tickHi" : "tick", { g: o.n <= 3 ? 0.85 : 0.6, wet: 0 }),
  turn: (c, t) => S(c, t, "turn", { g: 0.58, wet: 0.12 }),
  lowHp: (c, t) => S(c, t, "lowHp", { g: 0.62, wet: 0.05 }),

  /* ---------- 주요 배틀 이벤트 ---------- */
  lamps: (c, t) => [0, 0.26, 0.52].forEach((at, i) => S(c, t, "lamp", { g: 0.75, rate: 1 - i * 0.05, wet: 0.3, at })),
  throw: (c, t, o) => S(c, t, "throw", { g: 0.82, pan: o.pan, wet: 0.15, rate: o.sec ? clamp(0.65 / o.sec, 0.8, 1.35) : 1 }),
  ballOpen: (c, t, o) => S(c, t, "ballOpen", { g: 0.85, pan: o.pan, wet: 0.2 }),
  recall: (c, t, o) => S(c, t, "recall", { g: 0.8, pan: o.pan, wet: 0.25, rate: 1 / clamp(o.k || 1, 0.7, 1.4) }),
  drag: (c, t, o) => S(c, t, "drag", { g: 0.72, pan: o.pan, wet: 0.2, dur: 0.75 }),
  faint: (c, t, o) => S(c, t, "faint", { g: 0.9, pan: o.pan, wet: 0.25, rate: 1 / clamp(o.k || 1, 0.7, 1.45) }),

  /* ---------- 4대 기믹 전용 사운드 ---------- */
  megaStart: (c, t, o) => S(c, t, "megaStart", { g: 0.88, pan: o.pan, wet: 0.3 }),
  megaEnd: (c, t, o) => S(c, t, "megaEnd", { g: 0.95, pan: o.pan, wet: 0.35 }),
  teraStart: (c, t, o) => S(c, t, "teraStart", { g: 0.88, pan: o.pan, wet: 0.32 }),
  teraEnd: (c, t, o) => S(c, t, "teraEnd", { g: 0.95, pan: o.pan, wet: 0.35 }),
  dynamaxStart: (c, t, o) => S(c, t, "dynaStart", { g: 0.9, pan: o.pan, wet: 0.3 }),
  dynamaxEnd: (c, t, o) => S(c, t, "dynaEnd", { g: 0.96, pan: o.pan, wet: 0.35 }),
  zMoveStart: (c, t, o) => S(c, t, "zStart", { g: 0.88, pan: o.pan, wet: 0.3 }),
  zMoveEnd: (c, t, o) => S(c, t, "zEnd", { g: 0.96, pan: o.pan, wet: 0.35 }),

  /* ---------- 승·패·무승부 ---------- */
  win: (c, t) => J(c, t, "win", 1),
  lose: (c, t) => J(c, t, "lose", 1),
  draw: (c, t) => J(c, t, "draw", 0.95),

  /* ---------- 기술 시전 및 비행 ---------- */
  charge: (c, t, o) => S(c, t, "charge", { g: 0.68, pan: o.pan, wet: 0.22, rate: rateOf(o.type), dur: (o.sec || 0.45) + 0.15 }),
  aura: (c, t, o) => S(c, t, "charge", { g: 0.6, pan: o.pan, wet: 0.25, rate: rateOf(o.type) * 1.1, dur: o.sec || 0.6 }),
  dash: (c, t, o) => S(c, t, "swish", { g: 0.72, pan: o.pan, dur: (o.sec || 0.3) + 0.1 }),
  miss: (c, t, o) => S(c, t, "swish", { g: 0.62, pan: o.pan, rate: 1.25, dur: 0.35 }),
  fail: (c, t, o) => S(c, t, "fail", { g: 0.68, pan: o.pan, wet: 0.1 }),
  shot: (c, t, o) => S(c, t, "shot", { g: 0.72, pan: o.pan, rate: rateOf(o.type), dur: clamp(o.sec || 0.36, 0.15, 1.0) + 0.15 }),
  stream: (c, t, o) => {
    const s = clamp(o.sec || 0.6, 0.2, 1.8) + 0.2;
    const clip = o.type === "fire" ? "t_fire" : o.type === "water" ? "t_water" : o.type === "ice" ? "t_ice" : "beam";
    S(c, t, clip, { g: 0.72, pan: o.pan, dur: s, wet: 0.22, rate: clip === "beam" ? rateOf(o.type) : 1 });
  },
  beam: (c, t, o) => S(c, t, "beam", { g: 0.78, pan: o.pan, dur: clamp(o.sec || 0.7, 0.2, 1.8) + 0.18, rate: rateOf(o.type), wet: 0.25 }),
  zap: (c, t, o) => S(c, t, "t_electric", { g: o.big ? 0.92 : 0.78, pan: o.pan, dur: clamp(o.sec || 0.4, 0.15, 1.0) + 0.25, wet: 0.25 }),
  slash: (c, t, o) => MARK_SOUND.slash(c, t, o.pan),
  swoosh: (c, t, o) => S(c, t, "swish", { g: 0.62, pan: o.pan, dur: clamp(o.sec || 0.5, 0.15, 1.0) + 0.1, wet: 0.15 }),
  fall: (c, t, o) => S(c, t, "swish", { g: 0.55, pan: o.pan, rate: 0.85, dur: (o.sec || 0.42) + 0.1 }),
  motes: (c, t, o) => S(c, t, "cure", { g: 0.62, pan: o.pan, rate: rateOf(o.type), dur: clamp(o.sec || 0.6, 0.2, 1.2) + 0.15, wet: 0.3 }),
  quake: (c, t, o) => S(c, t, "t_ground", { g: 0.95, pan: o.pan, wet: 0.28 }),
  sound: (c, t, o) => S(c, t, "song", { g: 0.75, pan: o.pan, rate: rateOf(o.type), wet: 0.3 }),
  boom: (c, t, o) => S(c, t, "boom", { g: 0.96 * (o.p || 1), pan: o.pan, wet: 0.32 }),

  /* ---------- 타격 및 대미지 결과 ---------- */
  impact: (c, t, o) => {
    const ty = TYPE_HIT[o.type] ? o.type : "normal";
    const p = clamp(o.p || 1, 0.4, 1.5);
    if (o.soft) { S(c, t, "ability", { g: 0.55, pan: o.pan, rate: rateOf(ty), wet: 0.3 }); return; }
    TYPE_HIT[ty](c, t, p, o.pan || 0);
    MARK_SOUND[o.mark]?.(c, t, o.pan || 0);
  },
  damage: (c, t, o) => S(c, t, "hitN", { g: 0.88 * clamp(0.75 + (o.share || 0.2), 0.75, 1.25), pan: o.pan, wet: 0.18 }),
  super: (c, t, o) => S(c, t, "hitS", { g: 0.98, pan: o.pan, wet: 0.22 }),
  resist: (c, t, o) => S(c, t, "hitR", { g: 0.82, pan: o.pan, wet: 0.12 }),
  crit: (c, t, o) => S(c, t, "crit", { g: 0.96, pan: o.pan, wet: 0.25 }),
  knock: (c, t, o) => S(c, t, "knock", { g: 0.75, pan: o.pan, wet: 0.18 }),
  flinch: (c, t, o) => S(c, t, "flinch", { g: 0.72, pan: o.pan, wet: 0.15 }),

  /* ---------- 랭크·상태이상·회복·특성·도구 ---------- */
  statUp: (c, t, o) => S(c, t, "statUp", { g: 0.84, pan: o.pan, wet: 0.22, rate: 1 + (clamp(o.n || 1, 1, 3) - 1) * 0.08 }),
  statDown: (c, t, o) => S(c, t, "statDown", { g: 0.84, pan: o.pan, wet: 0.22, rate: 1 - (clamp(o.n || 1, 1, 3) - 1) * 0.06 }),
  st_brn: (c, t, o) => S(c, t, "burn", { g: 0.78 * (o.n || 1), pan: o.pan, wet: 0.22 }),
  st_par: (c, t, o) => S(c, t, "par", { g: 0.76 * (o.n || 1), pan: o.pan, wet: 0.18 }),
  st_psn: (c, t, o) => S(c, t, "psn", { g: 0.76 * (o.n || 1), pan: o.pan, wet: 0.2 }),
  st_slp: (c, t, o) => S(c, t, "slp", { g: 0.74, pan: o.pan, wet: 0.28 }),
  st_frz: (c, t, o) => S(c, t, "frz", { g: 0.78, pan: o.pan, wet: 0.28 }),
  confused: (c, t, o) => S(c, t, "conf", { g: 0.75, pan: o.pan, wet: 0.24 }),
  cure: (c, t, o) => S(c, t, "cure", { g: 0.72, pan: o.pan, wet: 0.28 }),
  heal: (c, t, o) => S(c, t, "heal", { g: 0.84, pan: o.pan, wet: 0.25 }),
  protect: (c, t, o) => S(c, t, "protect", { g: 0.82, pan: o.pan, wet: 0.28, rate: o.spiky ? 1.08 : 1 }),
  ability: (c, t, o) => S(c, t, "ability", { g: 0.68, pan: o.pan, wet: 0.22 }),
  item: (c, t, o) => S(c, t, "item", { g: 0.68, pan: o.pan, wet: 0.22 }),
  puff: (c, t, o) => S(c, t, "puff", { g: 0.78, pan: o.pan, wet: 0.22 }),
  boing: (c, t, o) => S(c, t, "puff", { g: 0.65, pan: o.pan, wet: 0.2 }),
  morph: (c, t, o) => S(c, t, "morph", { g: 0.75, pan: o.pan, wet: 0.28 }),
  glass: (c, t, o) => S(c, t, "glass", { g: 0.86, pan: o.pan, wet: 0.28 }),

  /* ---------- 날씨·필드·벽·장판·상태기술 ---------- */
  rain: (c, t) => S(c, t, "rain", { g: 0.78, wet: 0.28 }),
  sun: (c, t) => S(c, t, "sun", { g: 0.78, wet: 0.3 }),
  sand: (c, t) => S(c, t, "sand", { g: 0.78, wet: 0.25 }),
  snow: (c, t) => S(c, t, "snow", { g: 0.78, wet: 0.28 }),
  terrain: (c, t, o) => {
    const clip = o.type === "electric" ? "tElec" : o.type === "grass" ? "tGrass" : o.type === "fairy" ? "tMisty" : "tPsychic";
    S(c, t, clip, { g: 0.78, wet: 0.3 });
  },
  room: (c, t) => S(c, t, "room", { g: 0.8, wet: 0.35 }),
  screen: (c, t, o) => {
    const clip = o.id === "lightscreen" ? "lightScreen" : o.id === "auroraveil" ? "auroraVeil" : "reflect";
    S(c, t, clip, { g: 0.76, pan: o.pan, wet: 0.3 });
  },
  rocks: (c, t, o) => S(c, t, "rocks", { g: 0.78, pan: o.pan, wet: 0.22 }),
  spikes: (c, t, o) => S(c, t, "spikes", { g: 0.76, pan: o.pan, wet: 0.2 }),
  web: (c, t, o) => S(c, t, "web", { g: 0.76, pan: o.pan, wet: 0.22 }),
  wind: (c, t, o) => S(c, t, "wind", { g: 0.78, pan: o.pan, wet: 0.25 }),
  fieldOff: (c, t) => S(c, t, "swish", { g: 0.42, rate: 0.85, dur: 0.4, wet: 0.2 }),
  shine: (c, t, o) => S(c, t, "ability", { g: 0.65, pan: o.pan, rate: rateOf(o.type), wet: 0.28 }),
  blades: (c, t, o) => S(c, t, "slash", { g: 0.75, pan: o.pan, rate: 1.08, wet: 0.22 }),
  metal: (c, t, o) => S(c, t, "harden", { g: 0.76, pan: o.pan, wet: 0.24 }),
  drum: (c, t, o) => S(c, t, "drum", { g: 0.8, pan: o.pan, wet: 0.22 }),
  gears: (c, t, o) => S(c, t, "harden", { g: 0.72, pan: o.pan, rate: 1.2, wet: 0.2 }),
  crack: (c, t, o) => S(c, t, "glass", { g: 0.76, pan: o.pan, wet: 0.22 }),
  sweet: (c, t, o) => S(c, t, "cure", { g: 0.68, pan: o.pan, rate: 1.1, wet: 0.28 }),
  sob: (c, t, o) => S(c, t, "swish", { g: 0.45, pan: o.pan, rate: 0.75, wet: 0.2 }),
  growl: (c, t, o) => S(c, t, "t_normal", { g: 0.68, pan: o.pan, rate: 0.85, wet: 0.2 }),
  stare: (c, t, o) => S(c, t, "eerie", { g: 0.65, pan: o.pan, rate: 0.9, wet: 0.28 }),
  eerie: (c, t, o) => S(c, t, "eerie", { g: 0.72, pan: o.pan, wet: 0.32 }),
  song: (c, t, o) => S(c, t, "song", { g: 0.72, pan: o.pan, wet: 0.3 }),
  chain: (c, t, o) => S(c, t, "chain", { g: 0.76, pan: o.pan, wet: 0.24 }),
  clap: (c, t, o) => S(c, t, "flinch", { g: 0.75, pan: o.pan, rate: 1.15, wet: 0.2 }),
  squeeze: (c, t, o) => S(c, t, "psn", { g: 0.68, pan: o.pan, rate: 0.9, wet: 0.2 }),
  mist: (c, t, o) => S(c, t, "wind", { g: 0.58, pan: o.pan, rate: 0.9, dur: 0.75, wet: 0.3, lp: 2400 }),
  wish: (c, t, o) => S(c, t, "wish", { g: 0.72, pan: o.pan, wet: 0.32 }),
};

const VERB = {
  possess: "eerie", drain: "motes", crack: "quake", guard: "protect", spotlight: "shine", sub: "puff", powder: "mist", hypnosis: "eerie",
  tears: "sob", anger: "growl", glare: "stare", cloud: "mist", curse: "eerie", gust: "wind", clear: "mist", hex: "eerie", lock: "chain",
  feathers: "swoosh", harden: "metal", focus: "shine", speed: "swoosh", sigil: "shine", charm: "sweet", flex: "growl", gears: "gears",
  shell: "crack", blades: "blades", drum: "drum", notes: "song", link: "eerie", chain: "chain", wish: "wish", endure: "growl", clap: "clap",
  squeeze: "squeeze", trap: "squeeze", web: "web",
};
export const EVENT_VERBS = ["protect", "weather", "terrain", "screen", "room", "hazard"];
export const VERB_SOUNDS = VERB;
export const LIBRARY = LIB;
export const CLIPS = SPRITE.clips;

const last = new Map();
export function sfx(name, o = {}) {
  const ch = UI.has(name) ? "ui" : "fx";
  const make = LIB[name], ctx = make && heard(ch) && ready(ALWAYS.has(name));
  if (!ctx) return;
  [bus, wetIn] = ensureBus(ctx, ch);
  const t = ctx.currentTime + 0.008 + Math.max(0, o.at || 0) * (speed || 1) / 1000;
  const key = name + (o.type || "");
  if (Math.abs((last.get(key) ?? -1) - t) < 0.045) return;
  last.set(key, t);
  if (DUCK[name]) duck(DUCK[name] * (speed || 1), -7, t - ctx.currentTime);
  try {
    make(ctx, t, {
      ...o,
      type: o.type ? String(o.type).toLowerCase() : moveType,
      sec: o.dur ? o.dur * speed / 1000 : 0,
      k: speed,
    });
  } catch (err) {
    console.warn("sfx", name, err);
  }
}

export function verbSound(verb, o = {}) {
  const name = VERB[verb];
  if (name) sfx(name, o);
}

const TERRAIN = { electricterrain: "electric", grassyterrain: "grass", mistyterrain: "fairy", psychicterrain: "psychic" };
const SIDE = {
  reflect: ["screen", 988], lightscreen: ["screen", 1319], auroraveil: ["screen", 1175],
  safeguard: ["screen", 1568], mist: ["screen", 1568], luckychant: ["screen", 1568],
  tailwind: ["wind"], stealthrock: ["rocks"], spikes: ["spikes"], toxicspikes: ["st_psn"],
  stickyweb: ["web"], wideguard: ["protect"], quickguard: ["protect"], craftyshield: ["protect"], matblock: ["protect"],
};

export function conditionSound(id, on, pan = 0) {
  if (!on) { sfx("fieldOff"); return; }
  if (TERRAIN[id]) sfx("terrain", { type: TERRAIN[id] });
  else if (/room$|^gravity$/.test(id)) { if (id !== "trickroom") sfx("room"); }
  else if (SIDE[id]) sfx(SIDE[id][0], { id, f: SIDE[id][1], pan, type: id === "toxicspikes" ? "poison" : undefined });
  else sfx("shine", { pan, type: "normal" });
}
