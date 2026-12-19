/* 배틀 배경음악 (DESIGN.md "Battle", Sound).
   100% 공식 본가 포켓몬 BGM 트랙(public/music/*.m4a, -20 LUFS 정규화·심리스 루프)을 Web Audio 단일 마스터 버스(cries.js channel("music"))로 재생한다.
   HTML5 Audio 우회 없이 iOS/데스크톱 모두에서 사운드 시트 음량·음소거·덕킹(duck)·마스터 리미터가 동일하게 동작한다. */
import { useEffect } from "react";
import { channel, heard, onMix, whenAudio } from "./cries.js";
import { LENGTH, PAD } from "./musicMeta.js";

const LOBBY = ["lobby-bw-gts", "lobby-xy-gts"];
const TRAINERS = ["battle-trainer", "battle-rival", "battle-rival-2", "battle-rival-3"];
const GYMS = [
  "gym-kanto", "gym-johto", "gym-hoenn", "gym-sinnoh",
  "gym-unova", "gym-kalos", "gym-galar", "gym-paldea",
];
const BOSSES = [
  "boss-rocket", "boss-aqua-magma", "boss-galactic", "boss-plasma", "boss-colress",
  "boss-flare", "boss-skull", "boss-aether", "boss-mustard", "boss-star",
];
const ELITE4 = [
  "e4-hoenn", "e4-unova", "e4-kalos", "e4-alola", "e4-paldea", "e4-blueberry",
];
const CHAMPIONS = [
  "champ-kanto", "champ-johto", "champ-hoenn", "champ-sinnoh", "champ-iris",
  "champ-kalos", "champ-alola", "champ-galar", "champ-nemona", "champ-kieran",
];
const LEGENDARIES = [
  "leg-rayquaza", "leg-giratina", "leg-res-zek",
  "leg-ultra-nec", "leg-zac-zam", "leg-kor-mir",
];
const ALL_BATTLE = [...TRAINERS, ...GYMS, ...BOSSES, ...ELITE4, ...CHAMPIONS, ...LEGENDARIES];

export const POOLS = {
  lobby: LOBBY,
  battle: ALL_BATTLE,
  "tower-boss": [...ELITE4, ...CHAMPIONS, ...LEGENDARIES],
  "wt-r64": [...TRAINERS, ...GYMS, ...BOSSES],
  "wt-r32": [...TRAINERS, ...GYMS, ...BOSSES],
  "wt-r16": [...TRAINERS, ...GYMS, ...BOSSES],
  "wt-qf": [...ELITE4, "boss-colress", "boss-mustard", "boss-aether", "boss-galactic", "boss-plasma"],
  "wt-sf": [...LEGENDARIES, ...ELITE4],
  "wt-final": CHAMPIONS,
};

export const TRACK_TITLES = {
  "lobby-bw-gts": { ko: "하나 통신 배틀 준비", en: "Unova Battle Prep", ja: "イッシュ 通信バトル準備" }, // i18n-keep: track title catalog
  "lobby-xy-gts": { ko: "칼로스 통신 배틀 준비", en: "Kalos Battle Prep", ja: "カロス 通信バトル準備" }, // i18n-keep: track title catalog
  "battle-trainer": { ko: "트레이너 배틀", en: "Trainer Battle", ja: "トレーナー戦" }, // i18n-keep: track title catalog
  "battle-rival": { ko: "라이벌 배틀 I", en: "Rival Battle I", ja: "ライバル戦 I" }, // i18n-keep: track title catalog
  "battle-rival-2": { ko: "라이벌 배틀 II", en: "Rival Battle II", ja: "ライバル戦 II" }, // i18n-keep: track title catalog
  "battle-rival-3": { ko: "라이벌 배틀 III", en: "Rival Battle III", ja: "ライバル戦 III" }, // i18n-keep: track title catalog
  "gym-kanto": { ko: "관동 체육관 관장", en: "Kanto Gym Leader", ja: "カントー ジムリーダー" }, // i18n-keep: track title catalog
  "gym-johto": { ko: "성도 체육관 관장", en: "Johto Gym Leader", ja: "ジョウト ジムリーダー" }, // i18n-keep: track title catalog
  "gym-hoenn": { ko: "호연 체육관 관장", en: "Hoenn Gym Leader", ja: "ホウエン ジムリーダー" }, // i18n-keep: track title catalog
  "gym-sinnoh": { ko: "신오 체육관 관장", en: "Sinnoh Gym Leader", ja: "シンオウ ジムリーダー" }, // i18n-keep: track title catalog
  "gym-unova": { ko: "하나 체육관 관장", en: "Unova Gym Leader", ja: "イッシュ ジムリーダー" }, // i18n-keep: track title catalog
  "gym-kalos": { ko: "칼로스 체육관 관장", en: "Kalos Gym Leader", ja: "カロス ジムリーダー" }, // i18n-keep: track title catalog
  "gym-galar": { ko: "가라르 체육관 관장", en: "Galar Gym Leader", ja: "ガラル ジムリーダー" }, // i18n-keep: track title catalog
  "gym-paldea": { ko: "팔데아 체육관 관장", en: "Paldea Gym Leader", ja: "パルデア ジムリーダー" }, // i18n-keep: track title catalog
  "boss-rocket": { ko: "로켓단 보스 비주기", en: "Team Rocket Boss Giovanni", ja: "ロケット団 ボス サカキ" }, // i18n-keep: track title catalog
  "boss-aqua-magma": { ko: "마그마단, 아쿠아단 보스", en: "Team Magma & Aqua Boss", ja: "マグマ団、アクア団 ボス" }, // i18n-keep: track title catalog
  "boss-galactic": { ko: "갤럭시단 보스 태홍", en: "Team Galactic Boss Cyrus", ja: "ギンガ団 ボス アカギ" }, // i18n-keep: track title catalog
  "boss-plasma": { ko: "플라스마단 보스 게치스", en: "Team Plasma Boss Ghetsis", ja: "プラズマ団 ボス ゲーチス" }, // i18n-keep: track title catalog
  "boss-colress": { ko: "아크로마 배틀", en: "Colress Battle", ja: "アクロマ戦" }, // i18n-keep: track title catalog
  "boss-flare": { ko: "플레어단 보스 플라드리", en: "Team Flare Boss Lysandre", ja: "フレア団 ボス フラダリ" }, // i18n-keep: track title catalog
  "boss-skull": { ko: "스컬단 보스 구즈마", en: "Team Skull Boss Guzma", ja: "スカル団 ボス グズマ" }, // i18n-keep: track title catalog
  "boss-aether": { ko: "에테르재단 대표 루자미네", en: "Aether President Lusamine", ja: "エーテル財団 代表 ルザミーネ" }, // i18n-keep: track title catalog
  "boss-mustard": { ko: "마스터드 배틀", en: "Mustard Battle", ja: "マスタード戦" }, // i18n-keep: track title catalog
  "boss-star": { ko: "스타단 보스 카시오페아", en: "Team Star Boss Cassiopeia", ja: "スター団 ボス カシオペア" }, // i18n-keep: track title catalog
  "e4-hoenn": { ko: "호연 사천왕", en: "Hoenn Elite Four", ja: "ホウエン 四天王" }, // i18n-keep: track title catalog
  "e4-unova": { ko: "하나 사천왕", en: "Unova Elite Four", ja: "イッシュ 四天王" }, // i18n-keep: track title catalog
  "e4-kalos": { ko: "칼로스 사천왕", en: "Kalos Elite Four", ja: "カロス 四天王" }, // i18n-keep: track title catalog
  "e4-alola": { ko: "알로라 사천왕", en: "Alola Elite Four", ja: "アローラ 四天王" }, // i18n-keep: track title catalog
  "e4-paldea": { ko: "팔데아 사천왕", en: "Paldea Elite Four", ja: "パルデア 四天王" }, // i18n-keep: track title catalog
  "e4-blueberry": { ko: "블루베리 사천왕", en: "Blueberry Elite Four", ja: "ブルベリ 四天王" }, // i18n-keep: track title catalog
  "champ-kanto": { ko: "관동 챔피언 그린", en: "Kanto Champion Blue", ja: "カントー チャンピオン グリーン" }, // i18n-keep: track title catalog
  "champ-johto": { ko: "성도 챔피언 목호, 레드", en: "Johto Champion Lance & Red", ja: "ジョウト チャンピオン ワタル、レッド" }, // i18n-keep: track title catalog
  "champ-hoenn": { ko: "호연 챔피언 성호", en: "Hoenn Champion Steven", ja: "ホウエン チャンピオン ダイゴ" }, // i18n-keep: track title catalog
  "champ-sinnoh": { ko: "신오 챔피언 난천", en: "Sinnoh Champion Cynthia", ja: "シンオウ チャンピオン シロナ" }, // i18n-keep: track title catalog
  "champ-iris": { ko: "하나 챔피언 아이리스", en: "Unova Champion Iris", ja: "イッシュ チャンピオン アイリス" }, // i18n-keep: track title catalog
  "champ-kalos": { ko: "칼로스 챔피언 카르네", en: "Kalos Champion Diantha", ja: "カロス チャンピオン カルネ" }, // i18n-keep: track title catalog
  "champ-alola": { ko: "알로라 챔피언 쿠쿠이", en: "Alola Champion Kukui", ja: "アローラ チャンピオン ククイ" }, // i18n-keep: track title catalog
  "champ-galar": { ko: "가라르 챔피언 단델", en: "Galar Champion Leon", ja: "ガラル チャンピオン ダンデ" }, // i18n-keep: track title catalog
  "champ-nemona": { ko: "팔데아 챔피언 네모", en: "Paldea Champion Nemona", ja: "パルデア チャンピオン ネモ" }, // i18n-keep: track title catalog
  "champ-kieran": { ko: "블루베리 챔피언 카지", en: "Blueberry Champion Kieran", ja: "ブルベリ チャンピオン スグリ" }, // i18n-keep: track title catalog
  "leg-rayquaza": { ko: "초고대 포켓몬 레쿠쟈", en: "Rayquaza Battle", ja: "レックウザ戦" }, // i18n-keep: track title catalog
  "leg-giratina": { ko: "기라티나 배틀", en: "Giratina Battle", ja: "ギラティナ戦" }, // i18n-keep: track title catalog
  "leg-res-zek": { ko: "레시라무, 제크로무", en: "Reshiram & Zekrom", ja: "レシラム、ゼクロム" }, // i18n-keep: track title catalog
  "leg-ultra-nec": { ko: "울트라네크로즈마", en: "Ultra Necrozma", ja: "ウルトラネクロズマ" }, // i18n-keep: track title catalog
  "leg-zac-zam": { ko: "자시안, 자마젠타", en: "Zacian & Zamazenta", ja: "ザシアン、ザマゼンタ" }, // i18n-keep: track title catalog
  "leg-kor-mir": { ko: "코라이돈, 미라이돈", en: "Koraidon & Miraidon", ja: "コライドン、ミライドン" }, // i18n-keep: track title catalog
};

const RECENT_KEY = "ypl-battle:music-recent";
let recent = (() => {
  try {
    const saved = JSON.parse(typeof sessionStorage !== "undefined" ? sessionStorage.getItem(RECENT_KEY) || "[]" : "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
})();

export function pickTrack(pool, recentList = recent) {
  if (!pool || pool.length === 0) return null;
  if (pool.length === 1) return pool[0];
  const excludeCount = Math.min(12, pool.length - 1);
  const blocked = new Set(recentList.slice(-excludeCount));
  let candidates = pool.filter(k => !blocked.has(k));
  if (candidates.length === 0) {
    const last = recentList[recentList.length - 1];
    candidates = pool.filter(k => k !== last);
  }
  if (candidates.length === 0) candidates = pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function recordRecent(key) {
  if (!key) return;
  recent = [...recent.filter(k => k !== key), key].slice(-20);
  try {
    if (typeof sessionStorage !== "undefined") sessionStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch { /* ignore storage quota */ }
}

const OAC = typeof window !== "undefined" && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
const MAX_CACHED_BUFFERS = 4;
let dec = null;
const buffers = new Map();

function evictBuffers(keepKeys) {
  while (buffers.size > MAX_CACHED_BUFFERS) {
    const victim = [...buffers.keys()].find(k => !keepKeys.has(k));
    if (!victim) break;
    buffers.delete(victim);
  }
}

function loadTrack(key) {
  if (!OAC || !key) return Promise.resolve(null);
  if (buffers.has(key)) {
    const existing = buffers.get(key);
    buffers.delete(key);
    buffers.set(key, existing);
    return existing;
  }
  const base = import.meta.env?.BASE_URL ?? "/";
  const p = fetch(`${base}music/${key}.m4a`)
    .then(res => (res.ok ? res.arrayBuffer() : null))
    .then(data => data && new Promise(resolve => (dec ||= new OAC(2, 1, 44100)).decodeAudioData(data, resolve, () => resolve(null))))
    .then(buf => {
      if (!buf && buffers.get(key) === p) buffers.delete(key);
      return buf || null;
    })
    .catch(() => {
      if (buffers.get(key) === p) buffers.delete(key);
      return null;
    });
  buffers.set(key, p);
  evictBuffers(new Set([key, now?.key, pickedKey].filter(Boolean)));
  return p;
}

const FADE = 1.0;
const FADE_IN = 1.6;

let now = null;
let wantScene = null;
let pickedKey = null;
let visGain = null;
const trackListeners = new Set();

function notifyTrack() {
  const cur = currentTrack();
  trackListeners.forEach(fn => fn(cur));
}

export function currentTrack() {
  return wantScene && pickedKey ? { scene: wantScene, key: pickedKey } : null;
}

export function onTrack(fn) {
  trackListeners.add(fn);
  return () => trackListeners.delete(fn);
}

function getVisGain(c) {
  if (!visGain || visGain.context !== c) {
    visGain = c.createGain();
    visGain.gain.value = typeof document !== "undefined" && document.hidden ? 0 : 1;
    visGain.connect(channel(c, "music"));
  }
  return visGain;
}

function stopSource(src, gain, fade) {
  if (!src || !gain) return;
  const ctx = gain.context;
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  if (ctx.state !== "running") {
    gain.gain.value = 0;
    try { src.stop(); } catch { /* already stopped */ }
    return;
  }
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(0, t + fade);
  try { src.stop(t + fade + 0.06); } catch { /* already stopped */ }
}

function stopCurrent(fade = FADE) {
  if (!now) return;
  stopSource(now.src, now.gain, fade);
  now = null;
}

function startBuffer(c, buf, key, into) {
  const src = c.createBufferSource();
  src.buffer = buf;
  const sr = buf.sampleRate;
  const loopLen = (LENGTH[key] || 0) / sr;
  const lead = Math.max(0, (buf.length - (LENGTH[key] || buf.length) - PAD * 2) / sr) + PAD / sr;
  const end = loopLen > 1 ? Math.min(buf.duration - PAD / sr, lead + loopLen) : buf.duration - PAD / sr;
  src.loop = true;
  src.loopStart = Math.max(0, end - loopLen);
  src.loopEnd = Math.max(src.loopStart + 0.5, end);
  src.connect(into);
  src.start(c.currentTime + 0.04, src.loopStart);
  return src;
}

function startKey(name, key) {
  if (!heard("music")) return;
  whenAudio(c => {
    if (wantScene !== name || pickedKey !== key || !heard("music")) return;
    if (now?.scene === name && now?.key === key) return;
    loadTrack(key).then(buf => {
      if (!buf || wantScene !== name || pickedKey !== key || !heard("music")) return;
      if (now?.scene === name && now?.key === key) return;
      stopCurrent(FADE);
      const t = c.currentTime + 0.04;
      const gain = c.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(1, t + FADE_IN);
      gain.connect(getVisGain(c));
      const src = startBuffer(c, buf, key, gain);
      now = { scene: name, key, src, gain };
    });
  });
}

if (typeof window !== "undefined") {
  onMix(() => {
    if (!heard("music")) {
      if (now) stopCurrent(0.25);
    } else if (wantScene && pickedKey && !now) {
      startKey(wantScene, pickedKey);
    }
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (!visGain) return;
    const c = visGain.context;
    const t = c.currentTime;
    visGain.gain.cancelScheduledValues(t);
    visGain.gain.setValueAtTime(visGain.gain.value, t);
    if (document.hidden) {
      visGain.gain.linearRampToValueAtTime(0, t + 0.25);
    } else {
      if (c.state === "suspended" && heard("music")) c.resume().catch(() => {});
      visGain.gain.linearRampToValueAtTime(1, t + 0.35);
    }
  });
}

export function music(name) {
  const prevScene = wantScene;
  wantScene = name;
  if (!name) {
    pickedKey = null;
    stopCurrent();
    notifyTrack();
    return;
  }

  if (prevScene !== name || !pickedKey) {
    const pool = POOLS[name] || POOLS.battle;
    pickedKey = pickTrack(pool);
    recordRecent(pickedKey);
    notifyTrack();
  }

  if (now?.scene === name && now?.key === pickedKey) return;
  startKey(name, pickedKey);
}

export function nextTrack() {
  if (!wantScene) return;
  const pool = POOLS[wantScene] || POOLS.battle;
  const next = pickTrack(pool, [...recent, pickedKey].filter(Boolean));
  if (!next) return;
  pickedKey = next;
  recordRecent(next);
  notifyTrack();
  startKey(wantScene, next);
}

export function useMusic(name) {
  useEffect(() => { music(name); }, [name]);
  useEffect(() => () => music(null), []);
}
