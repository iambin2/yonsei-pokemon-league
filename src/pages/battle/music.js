/* 배틀 배경음악 (DESIGN.md "Battle", Sound).
   포켓몬 쇼다운 공식 공개 오디오 CDN(play.pokemonshowdown.com/audio/)의 포켓몬 공식 배틀 브금을 우선 재생하며,
   오프라인·네트워크 차단 시에는 기존 로컬 public/music/*.m4a 트랙으로 자동 폴백한다.
   사운드 시트(cries.js mixOf / onMix)의 전체·배경음악 음량과 음소거를 실시간으로 따른다. */
import { useEffect } from "react";
import { channel, mixOf, onMix, whenAudio } from "./cries.js";

const SHOWDOWN_AUDIO = "https://play.pokemonshowdown.com/audio/";

// 씬별 포켓몬 공식 브금 트랙 풀 (Pokémon Showdown 공개 오디오 카탈로그)
const OFFICIAL_TRACKS = {
  battle: [
    "bw-trainer.mp3",
    "xy-trainer.mp3",
    "sm-trainer.mp3",
    "dpp-trainer.mp3",
    "hgss-johto-trainer.mp3",
    "oras-trainer.mp3",
  ],
  lobby: ["dpp-rival.mp3", "xy-rival.mp3"],
  tower: ["hgss-johto-trainer.mp3", "dpp-rival.mp3", "bw-rival.mp3"],
  "wt-qf": ["bw2-kanto-gym-leader.mp3", "bw2-homika-dogars.mp3", "bw-subway-trainer.mp3"],
  "wt-sf": ["spl-elite4.mp3", "bw2-rival.mp3", "oras-rival.mp3"],
  "wt-final": ["sm-rival.mp3", "hgss-kanto-trainer.mp3", "bw-rival.mp3", "spl-elite4.mp3"],
};

function pickOfficialUrl(name) {
  const pool = OFFICIAL_TRACKS[name] || OFFICIAL_TRACKS.battle;
  const track = pool[Math.floor(Math.random() * pool.length)];
  return `${SHOWDOWN_AUDIO}${track}`;
}

function targetMusicVolume() {
  const m = mixOf();
  if (!m || m.all?.mute || m.music?.mute) return 0;
  return Math.min(1, Math.max(0, (m.all?.v ?? 1) * (m.music?.v ?? 0.5)));
}

// ---------- HTML5 Audio 공식 브금 재생기 ----------
let htmlAudio = null;
let htmlFadeTimer = null;
let htmlTrackName = null;

function stopHtmlAudio(fadeMs = 600) {
  clearInterval(htmlFadeTimer);
  htmlFadeTimer = null;
  const el = htmlAudio;
  htmlAudio = null;
  htmlTrackName = null;
  if (!el) return;
  const startVol = el.volume;
  if (fadeMs <= 0 || startVol <= 0.01) {
    try { el.pause(); el.src = ""; } catch { /* ignore */ }
    return;
  }
  const steps = 12;
  let step = 0;
  const timer = setInterval(() => {
    step += 1;
    el.volume = Math.max(0, startVol * (1 - step / steps));
    if (step >= steps) {
      clearInterval(timer);
      try { el.pause(); el.src = ""; } catch { /* ignore */ }
    }
  }, Math.max(20, Math.round(fadeMs / steps)));
}

onMix(() => {
  if (htmlAudio && !htmlFadeTimer) {
    htmlAudio.volume = targetMusicVolume();
  }
});

// ---------- 로컬 .m4a Web Audio 폴백 (오프라인/차단 시) ----------
const OAC = typeof window !== "undefined" && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
let dec = null;
const buffers = new Map();
function loadLocal(name) {
  if (!OAC) return Promise.resolve(null);
  const key = name.startsWith("wt-") ? "battle" : name;
  if (!buffers.has(key)) {
    buffers.set(key, fetch(`${import.meta.env?.BASE_URL ?? "/"}music/${key}.m4a`)
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(data => data && new Promise(resolve => (dec ||= new OAC(2, 1, 44100)).decodeAudioData(data, resolve, () => resolve(null))))
      .catch(() => null));
  }
  return buffers.get(key);
}

const LENGTH = { battle: 4089273, lobby: 3848727, tower: 3024000 };
const INTRO = { battle: 240545 };
const LAYER = { battle: "battle-heat" };
const PAD = 2048;
const FADE = 1.2, FADE_IN = 2.4, HEAT = 1.4;

let now = null;
let want = null, hot = 0;

function stopLocal(fade = FADE) {
  if (!now) return;
  const { srcs, gain } = now, t = gain.context.currentTime;
  gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(0, t + fade);
  for (const src of srcs) try { src.stop(t + fade + .05); } catch { /* already stopped */ }
  now = null;
}

function playLocalFallback(name) {
  const localName = name.startsWith("wt-") ? "battle" : name;
  Promise.all([loadLocal(localName), LAYER[localName] ? loadLocal(LAYER[localName]) : null, new Promise(resolve => whenAudio(resolve))]).then(([buffer, layer, c]) => {
    if (!buffer || want !== name || now?.name === name) return;
    stopLocal();
    const gain = c.createGain(), t = c.currentTime + .05;
    const play = (buf, into) => {
      const src = c.createBufferSource(); src.buffer = buf;
      const sr = buf.sampleRate, end = (buf.length - PAD) / sr;
      src.loop = true; src.loopStart = end - (LENGTH[localName] || LENGTH.battle) / sr; src.loopEnd = end;
      src.connect(into); src.start(t, end - (INTRO[localName] ?? LENGTH[localName] ?? LENGTH.battle) / sr);
      return src;
    };
    const srcs = [play(buffer, gain)];
    let over = null;
    if (layer) { over = c.createGain(); over.gain.value = hot; over.connect(gain); srcs.push(play(layer, over)); }
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(.15, t + FADE_IN * .42); gain.gain.linearRampToValueAtTime(1, t + FADE_IN);
    gain.connect(channel(c, "music"));
    now = { name, srcs, gain, over };
  });
}

export function music(name, heat = 0) {
  want = name; hot = heat;
  if (!name) {
    stopHtmlAudio();
    stopLocal();
    return;
  }
  if (htmlTrackName === name && htmlAudio) return;
  if (now?.name === name) {
    if (now.over) {
      const g = now.over.gain, t = now.over.context.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(hot, t + HEAT);
    }
    return;
  }

  // 공식 포켓몬 쇼다운 오디오 우선 재생 (실패 시 로컬 .m4a 폴백)
  whenAudio(() => {
    if (want !== name || htmlTrackName === name) return;
    stopHtmlAudio(400);
    stopLocal(0.4);
    if (typeof Audio === "undefined") {
      playLocalFallback(name);
      return;
    }
    const el = new Audio(pickOfficialUrl(name));
    el.loop = true;
    el.volume = 0;
    htmlAudio = el;
    htmlTrackName = name;

    const fallback = () => {
      if (htmlAudio === el) {
        stopHtmlAudio(0);
        if (want === name) playLocalFallback(name);
      }
    };
    el.addEventListener("error", fallback, { once: true });

    const p = el.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        if (htmlAudio !== el) return;
        let step = 0;
        const steps = 16;
        htmlFadeTimer = setInterval(() => {
          step += 1;
          const target = targetMusicVolume();
          el.volume = Math.min(target, target * (step / steps));
          if (step >= steps) {
            clearInterval(htmlFadeTimer);
            htmlFadeTimer = null;
            el.volume = targetMusicVolume();
          }
        }, 75);
      }).catch(fallback);
    }
  });
}

export function useMusic(name, heat = 0) {
  useEffect(() => { music(name, heat); }, [name, heat]);
  useEffect(() => () => music(null), []);
}
