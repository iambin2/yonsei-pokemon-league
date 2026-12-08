/* 배틀 배경음악 (DESIGN.md "Battle", Sound).
   100% 공식 포켓몬 BGM 트랙(public/music/*.m4a, -20 LUFS 정규화·심리스 루프)을 Web Audio 단일 마스터 버스(cries.js channel("music"))로 재생한다.
   HTML5 Audio 우회 없이 iOS/데스크톱 모두에서 사운드 시트 음량·음소거·덕킹(duck)·마스터 리미터가 동일하게 동작한다. */
import { useEffect } from "react";
import { channel, whenAudio } from "./cries.js";
import { LENGTH, PAD } from "./musicMeta.js";

const POOLS = {
  lobby: ["lobby"],
  battle: ["battle", "battle-2", "battle-3"],
  tower: ["tower"],
  "wt-r64": ["wt-qf"],
  "wt-r32": ["wt-qf"],
  "wt-r16": ["wt-qf"],
  "wt-qf": ["wt-qf"],
  "wt-sf": ["wt-sf"],
  "wt-final": ["wt-final"],
};

const OAC = typeof window !== "undefined" && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
let dec = null;
const buffers = new Map();

function loadTrack(key) {
  if (!OAC) return Promise.resolve(null);
  if (!buffers.has(key)) {
    const base = import.meta.env?.BASE_URL ?? "/";
    buffers.set(
      key,
      fetch(`${base}music/${key}.m4a`)
        .then(res => (res.ok ? res.arrayBuffer() : null))
        .then(data => data && new Promise(resolve => (dec ||= new OAC(2, 1, 44100)).decodeAudioData(data, resolve, () => resolve(null))))
        .catch(() => null),
    );
  }
  return buffers.get(key);
}

const FADE = 1.0;
const FADE_IN = 1.6;
const HEAT_OUT = 0.35;
const HEAT_GAP = 0.08;
const HEAT_IN = 0.25;

let now = null;
let wantScene = null;
let wantHeat = 0;
let pickedKey = null;
let hot = false;
let heatSrc = null;
let heatGain = null;

function stopSource(src, gain, fade) {
  if (!src || !gain) return;
  const t = gain.context.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(0, t + fade);
  try { src.stop(t + fade + 0.06); } catch { /* already stopped */ }
}

function stopCurrent(fade = FADE) {
  if (heatSrc) {
    stopSource(heatSrc, heatGain, fade);
    heatSrc = null;
    heatGain = null;
  }
  hot = false;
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

function switchHeat(c, nextHot) {
  if (!now || hot === nextHot) return;
  hot = nextHot;
  if (nextHot) {
    loadTrack("battle-heat").then(buf => {
      if (!buf || !now || !hot || heatSrc) return;
      const t = c.currentTime + 0.04;
      now.gain.gain.cancelScheduledValues(t);
      now.gain.gain.setValueAtTime(now.gain.gain.value, t);
      now.gain.gain.linearRampToValueAtTime(0, t + HEAT_OUT);

      const tIn = t + HEAT_OUT + HEAT_GAP;
      const g = c.createGain();
      g.gain.setValueAtTime(0, tIn);
      g.gain.linearRampToValueAtTime(1, tIn + HEAT_IN);
      g.connect(channel(c, "music"));
      heatGain = g;
      heatSrc = startBuffer(c, buf, "battle-heat", g);
    });
  } else {
    const t = c.currentTime + 0.04;
    if (heatSrc && heatGain) {
      stopSource(heatSrc, heatGain, HEAT_OUT);
      heatSrc = null;
      heatGain = null;
    }
    const tIn = t + HEAT_OUT + HEAT_GAP;
    now.gain.gain.cancelScheduledValues(t);
    now.gain.gain.setValueAtTime(now.gain.gain.value, t);
    now.gain.gain.linearRampToValueAtTime(1, tIn + HEAT_IN);
  }
}

export function music(name, heat = 0) {
  const prevScene = wantScene;
  wantScene = name;
  wantHeat = heat;
  if (!name) {
    pickedKey = null;
    stopCurrent();
    return;
  }

  const nextHot = heat >= 1;
  if (now?.scene === name) {
    if (name === "battle" || name === "tower" || name.startsWith("wt-")) {
      switchHeat(now.gain.context, nextHot);
    }
    return;
  }

  if (prevScene !== name || !pickedKey) {
    const pool = name === "battle" && heat >= 0.5 && heat < 1 ? POOLS["wt-qf"] : (POOLS[name] || POOLS.battle);
    pickedKey = pool[Math.floor(Math.random() * pool.length)];
  }
  const key = pickedKey;

  whenAudio(c => {
    if (wantScene !== name || now?.scene === name) return;
    loadTrack(key).then(buf => {
      if (!buf || wantScene !== name || now?.scene === name) return;
      stopCurrent(FADE);
      const t = c.currentTime + 0.04;
      const gain = c.createGain();
      const startHot = wantHeat >= 1 && (name === "battle" || name === "tower" || name.startsWith("wt-"));
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(startHot ? 0 : 1, t + FADE_IN);
      gain.connect(channel(c, "music"));
      const src = startBuffer(c, buf, key, gain);
      now = { scene: name, key, src, gain };
      if (startHot) switchHeat(c, true);
    });
  });
}

export function useMusic(name, heat = 0) {
  useEffect(() => { music(name, heat); }, [name, heat]);
  useEffect(() => () => music(null), []);
}
