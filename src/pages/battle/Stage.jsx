import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import Modal from "../../components/common/Modal.jsx";
import { TypeMark } from "../../components/common/Board.jsx";
import { onSpriteError, spriteUrl } from "../../services/teamBuilderCore.js";
import { defensiveMatchups, statRange } from "../../services/calculatorCore.js";
import { createBattleReader, toID } from "../../services/battleLog.js";
import * as fx from "./stageFx.js";
import * as cam from "./stageCamera.js";
import { actorFlipped } from "./spriteFacing.js";
import { buzz, cry, loadCry } from "./cries.js";
import { sfx, conditionSound } from "./sfx.js";
import { DUR, EASE_IN, EASE_OUT, reduced } from "../../components/common/motion.js";
import { courtOut, dropCourt, holdCourt, landCourt } from "./court.js";
import { arrive, previewLeaves, ruleLeaves, slabOut, stageOpens } from "./changeover.js";
import { HIDDEN_VOLATILES, STAT, STATUS, currentTypes, effLabel, effectType, effectWord, effectiveness, maxPP } from "./battleWords.js";
// the words and the matchups live in battleWords.js (plain JS, so the battle tests read them as the screen does)
export { STATUS, effLabel, effectWord, effectiveness };
import Fig from "../../components/common/Fig.jsx";
import { Bang, Bar, Mon } from "../../components/common/Board.jsx";
import Icon from "../../components/common/Icon.jsx";
import { lang, trainerName } from "../../i18n/lang.js";
import { useLang } from "../../i18n/useLang.js";
import { trainerLine } from "../../services/worldTournamentRoster.js";
import { sep, t } from "../../i18n/t.js";

/* 배틀 무대 (DESIGN.md "Battle", The stage). 경기장 위에 두 편이 마주 서고, 각 포켓몬 머리 위에 쇼다운처럼 상태 막대가 뜬다.
   날씨, 필드, 룸, 벽, 설치기는 무대 위에 그대로 남아 보이고, 기록 한 줄마다 stageFx.js의 연출이 돈다.
   무대의 바탕은 페이지의 바탕이고, 조명이 꺼진 경기장은 그 바탕으로 어두워진다(검거나 남색인 판이 따로 서지 않는다). */

export const other = side => (side === "p1" ? "p2" : "p1");
export const keyOf = ident => String(ident).slice(0, 3);
const slotKey = (side, slot) => `${side}${"abcdef"[slot]}`;

/* ---------- what the stage shows, taken from the reader's state ---------- */
// standing: a Pokémon whose HP reached 0 stays on the stage until its fall is played (the log marks it fainted at the blow);
// falling: its fall has begun, so its plate goes out as it sinks (2026-11-06: the plate went out at the blow, before the bar emptied)
const monSnap = (mon, standing = false, falling = false) => mon && {
  name: mon.name, species: mon.species, hp: mon.hp, maxhp: mon.maxhp, status: mon.status, fainted: mon.fainted, standing, falling,
  boosts: { ...mon.boosts }, volatiles: [...(mon.volatiles || [])], gender: mon.gender, level: mon.level,
  item: mon.item, ability: mon.ability, moves: [...(mon.moves || [])], ppUsed: { ...(mon.ppUsed || {}) },
  // a typing a move or an ability changed, and Roost's grounding (battleWords.js currentTypes reads them)
  types: mon.types ? [...mon.types] : undefined, addedType: mon.addedType, roost: mon.roost,
  teraType: mon.teraType || "", dynamaxed: Boolean(mon.dynamaxed),
};
function sameSpecies(a, b) {
  const ia = toID(a), ib = toID(b);
  if (!ia || !ib) return false;
  if (ia === ib) return true;
  const sa = String(a || "").replace(/-\*$/, ""), sb = String(b || "").replace(/-\*$/, "");
  return sa.startsWith(sb + "-") || sb.startsWith(sa + "-");
}
function roster(side) {
  // the team in its preview order; those not yet seen stand as they were shown
  const seen = Object.values(side.team);
  const list = side.preview.length ? side.preview.map(species => seen.find(m => m.name === species || sameSpecies(m.species, species)) || { species, hp: 1, maxhp: 1 }) : seen;
  return list.map(m => ({ species: m.species, name: m.name || "", fainted: Boolean(m.fainted), status: m.status && m.status !== "fnt" ? m.status : "", out: side.active.includes(m), seen: Boolean(m.name),
    hp: m.hp, maxhp: m.maxhp, item: m.item || "", ability: m.ability || "", moves: [...(m.moves || [])], ppUsed: { ...(m.ppUsed || {}) } }));
}
export function sceneOf(state, standing = null) {
  const side = id => {
    const s = state.sides[id];
    return { active: s.active.map((m, slot) => monSnap(m, Boolean(standing?.has(slotKey(id, slot))), standing?.get(slotKey(id, slot)) === "fall")), conditions: [...s.conditions], since: { ...s.since }, layers: { ...s.layers }, roster: roster(s), gimmicksUsed: [...(s.gimmicksUsed || [])] };
  };
  return { turn: state.turn, weather: state.weather, weatherSince: state.weatherSince, fields: [...state.fields], fieldSince: { ...state.fieldSince }, ended: state.ended, winner: state.winner, players: { ...state.players }, p1: side("p1"), p2: side("p2") };
}

/* ---------- words ---------- */
// turns a field effect lasts; the ones an item stretches by three say so
const LASTS = { trickroom: 5, gravity: 5, magicroom: 5, wonderroom: 5, tailwind: 4, safeguard: 5, mist: 5, luckychant: 5 };
const STRETCH = { raindance: 5, sunnyday: 5, sandstorm: 5, snowscape: 5, snow: 5, hail: 5, electricterrain: 5, psychicterrain: 5, grassyterrain: 5, mistyterrain: 5, reflect: 5, lightscreen: 5, auroraveil: 5 };
function turnsLeft(id, since, turn) {
  const base = LASTS[id] || STRETCH[id];
  if (!base || since == null) return "";
  const left = Math.max(1, Math.min(base, base - (turn - since)));
  return STRETCH[id] ? t("{0}~{1}턴", [left, left + 3]) : t("{0}턴||{0} turns", [left]);
}
const multiplier = (stat, n) => {
  const b = stat === "accuracy" || stat === "evasion" ? 3 : 2;
  const v = n >= 0 ? (b + n) / b : b / (b - n);
  return `×${Number(v.toFixed(2))}`;
};
export const nameOf = (res, species) => res.text.pokedex[toID(species)] || species;
export const typesOf = (res, species) => res.detail.pokedex[toID(species)]?.types || [];

/* every picture either side may send in is fetched as soon as the team preview names it, so no Pokémon arrives as an empty frame */
const fetched = new Set();
// PokeOS keeps one cry a species; a form that cries differently in the games has its own file, named by its id (scripts/build-cries.py)
const FORM_CRIES = new Set(["palafinhero"]);
const cryKey = (res, species) => { const id = toID(species); return FORM_CRIES.has(id) ? id : res.detail.pokedex[id]?.num; };
// Zero to Hero: Palafin comes back as its Hero form, so that picture and cry are fetched with it
const withComeback = species => (toID(species) === "palafin" ? [species, "Palafin-Hero"] : [species]);
function preload(state, res) {
  for (const side of ["p1", "p2"]) {
    const s = state.sides[side];
    for (const species of [...s.preview, ...Object.values(s.team).map(m => m.species)].flatMap(withComeback)) {
      if (!species || fetched.has(species)) continue;
      fetched.add(species);
      loadCry(cryKey(res, species));
      const img = new Image();
      img.decoding = "async";
      img.src = spriteUrl(species);
    }
  }
}

// a picture fetched and decoded before it is shown (a Mega Evolution's new form), or given up on after a moment
const decoded = src => { const img = new Image(); img.src = src; return Promise.race([img.decode?.().catch(() => {}), new Promise(resolve => setTimeout(resolve, 1100))]); };

/* ---------- the tape: the log played one line at a time on the stage ---------- */
// how long a line stays the newest before the next one comes, counted from when it lit (its effect plays inside this time)
const MSG_MS = 680;
/* lines that are the result of the blow before them (critical, matchup, the damage itself, a guard or a substitute taking it):
   Showdown runs them as one beat with the move, so they land with the impact and the line before them does not hold its reading
   time; their words join the move's in the box (the move dim, the newest lit) */
// the beat between a blow landing and its HP going down (2026-11-18: 포켓몬 챔피언스's plate starts counting about 300 after the impact)
const HP_BEAT = 300;
const RESULT = /^\|-(crit|supereffective|resisted|immune|miss|fail|activate|hitcount)\||^\|-damage\|(?!.*\|\[from\])/;
const GUARD = /Protect|Detect|Shield|Bunker|Silk Trap|Bulwark|Max Guard|Wide Guard|Quick Guard|Mat Block|Obstruct/i;
const part = (line, n) => line.split("|")[n] || "";
// another direct hit on k among the results that follow (a multi-hit move)
const moreHits = (lines, k) => { for (const l of lines) { if (!RESULT.test(l)) return false; if (/^\|-damage\|/.test(l) && keyOf(part(l, 2)) === k) return true; } return false; };
const ofKey = line => line.match(/\|\[of\] (p\d[a-d])/)?.[1] || "";
// what the minor lines right after a move say about its blow, so the move can draw it: how hard by target, who is missed, whose guard holds
function aheadOf(lines) {
  const ahead = { power: {}, missed: new Set(), blocked: new Set() };
  for (const line of lines) {
    if (!line.startsWith("|-")) break;
    const cmd = part(line, 1), k = keyOf(part(line, 2));
    const add = n => { ahead.power[k] = (ahead.power[k] || 1) + n; };
    if (cmd === "-crit") add(.3);
    else if (cmd === "-supereffective") add(.3);
    else if (cmd === "-resisted") add(-.3);
    else if (cmd === "-miss") ahead.missed.add(keyOf(part(line, 3) || part(line, 2)));
    else if (cmd === "-activate" && GUARD.test(part(line, 3))) ahead.blocked.add(k);
  }
  return ahead;
}
/* what the stage says and the whole log are kept outside the match's own state: a line said or logged draws only the part that reads
   it (Say, the log), not the whole match with its deck and party again (2026-11-10, measured at a phone's speed: every line of a turn
   drew the match two or three times, each with its layouts) */
const makeBox = first => {
  let value = first;
  const subs = new Set();
  return { get: () => value, set: next => { value = next; subs.forEach(f => f()); }, sub: f => { subs.add(f); return () => subs.delete(f); } };
};
export const useBox = box => useSyncExternalStore(box.sub, box.get);
// epoch: a jump (a replay's seek, a change of side) starts the tape again from the top and catches up at once, as a page opened mid-battle does
// live: a battle being played (not a replay); a replay at its start readies its pictures before the opening (below)
// seated: the one watching plays it, so the end's board names the rows 상대 and 나
/* how a side is said to someone watching: by its trainer, never as 상대 (2026-12-27) */
export const WATCHED = { mon: (trainer, name) => t("{0}의 {1}", [trainer, name]), team: trainer => t("{0}||a trainer's side", [trainer]) };
export function useStageTape(log, res, perspective, epoch = 0, live = false, seated = false) {
  const liveRef = useRef(live);
  liveRef.current = live;
  const seatedRef = useRef(seated);
  seatedRef.current = seated;
  const reader = useRef(null);
  const done = useRef(0);
  const running = useRef(false);
  const taken = useRef(null); // the log last read, or being read
  const seenEpoch = useRef(epoch);
  // the language the log was read in: a switch reads it again from the start in the other one
  const seenText = useRef(res.text);
  const latest = useRef({ log, epoch });
  latest.current = { log, epoch };
  const stageRef = useRef(null);
  const [scene, setScene] = useState(null);
  const [lines] = useState(() => makeBox([]));
  const [said] = useState(() => makeBox([]));
  const [playing, setPlaying] = useState(false);
  const [kick, setKick] = useState(0);
  // a replay standing at its start readies its team's pictures before its opening plays (ready below)
  const warming = useRef(null);
  // the newest log, read when a run ends: lines that came while it played are played next, not left until the log moves again
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const reset = () => { reader.current = createBattleReader({ text: res.text, moves: res.detail.moves, pokedex: res.detail.pokedex, trainerName, perspective, whose: seatedRef.current ? null : WATCHED }); done.current = 0; };
  if (!reader.current) reset();

  useEffect(() => {
    if (running.current || log == null) return;
    taken.current = log;
    const all = String(log).split("\n");
    if (epoch !== seenEpoch.current || all.length < done.current || seenText.current !== res.text) {
      seenEpoch.current = epoch; seenText.current = res.text; reset(); lines.set([]); said.set([]);
      // what a cut-off run left on the stage (a Mega Evolution's dark, the opening's hidden leads and plates) goes back first
      if (stageRef.current) { fx.clearFinal(stageRef.current); fx.settle(stageRef.current); stageRef.current.classList.remove("bs-intro"); }
    }
    const fresh = all.slice(done.current);
    if (!fresh.length) return;
    running.current = true;
    // a page opened mid-battle catches up at once; only what arrives while it is open is played
    const catchUp = done.current === 0;
    const R = reader.current;
    if (!catchUp && !fx.instant()) setPlaying(true);
    (async () => {
      await null; // out of the effect: flushSync may not run inside React's own work
      let pending = [], lastSaid = [], saidAt = 0;
      const flushLines = () => { if (pending.length) { const add = pending; pending = []; flushSync(() => lines.set([...lines.get(), ...add])); } };
      const standing = new Map(); // slot → "blow" (HP at 0, still standing) or "fall" (sinking)
      // a scene that says what the last one said draws nothing (a line of words alone, a result the plates do not show)
      let drawn = "";
      const put = next => { const sig = JSON.stringify(next); if (sig === drawn) return; drawn = sig; flushSync(() => setScene(next)); };
      /* a Pokémon behind its substitute comes out of it to use a move and goes back once the move's beat is over, as in 포켓몬
         champions (footage, 2026-11-23): out holds the slots shown as the Pokémon though their doll stands, behind the one out now */
      const out = new Set();
      let behind = "";
      const sceneNow = () => ({ ...sceneOf(R.state, standing), out: [...out] });
      const show = () => put(sceneNow());
      const monAt = key => R.state.sides[key.slice(0, 2)].active[key.charCodeAt(2) - 97];
      const swapDoll = async (key, toDoll) => {
        const stage = stageRef.current;
        await fx.sink(stage, key);
        if (toDoll) out.delete(key); else out.add(key);
        show();
        await fx.rise(stage, key);
      };
      // back behind the doll if it still stands there; a Pokémon that fell or left, or whose doll is gone, is only let go of
      const backBehind = async () => {
        const key = behind, mon = monAt(key);
        behind = "";
        if (mon && !mon.fainted && mon.hp > 0 && mon.volatiles.includes("substitute") && out.has(key)) await swapDoll(key, true);
        else { out.delete(key); show(); }
      };
      const own = key => key.startsWith(perspective);
      // the cry of the one standing in a slot (DESIGN.md "Battle", Cries): its own as it comes out, lower as it falls
      const cryOf = (key, rate = 1) => { const mon = R.state.sides[key.slice(0, 2)].active[key.charCodeAt(2) - 97]; return cry(cryKey(res, mon?.species), rate); };
      const word = key => { const mon = R.state.sides[key.slice(0, 2)].active[key.charCodeAt(2) - 97]; const name = mon && R.speciesName(mon.species), who = !seatedRef.current && R.state.players[key.slice(0, 2)]; return !mon ? "" : who ? WATCHED.mon(who, name) : `${own(key) ? "" : t("상대 ||Opposing ")}${name}`; };
      // the blow being played: who struck with what, and what the lines after it said about each target
      const freshBlow = () => ({ from: "", type: "", crit: new Set(), strong: new Set(), weak: new Set(), hit: new Set(), hits: {}, on: false });
      let blow = freshBlow();
      let chained = false; // the line before this one handed its reading time on (it and this one are one beat)
      let shown = [];
      const busy = {}; // the HP still moving on each Pokémon: a second hit on it (a multi-hit move) waits for the first
      let landing = []; // HP moves of this beat started together (a spread move's targets), awaited when the beat ends
      // the camera (DESIGN.md "Battle", The camera): pushed in while a beat plays, back to wide once its words have stood
      let framed = false, shotId = 0, opened = false;
      let leads = []; // the leads' entrances still playing
      let opening = false; // the opening stands as a scene (a tap on the stage plays it to its end) until its leads have landed
      const opened0 = () => { if (opening) { opening = false; fx.sceneOff(); } };
      // the plates wait for the leads (.bs-intro), and a side's come on as its lead stands (data-up)
      const intro = st => { st.classList.add("bs-intro"); st.closest(".bt-arena")?.querySelectorAll("[data-up]").forEach(el => { delete el.dataset.up; }); };
      const toWide = () => { shotId += 1; if (framed) { framed = false; return cam.wide(stageRef.current); } return null; };
      const push = (key, scale, duration) => { const stage = stageRef.current; if (!stage) return; shotId += 1; framed = true; cam.frame(stage, fx.spot(stage, key), scale, duration); };
      try {
      for (let i = 0; i < fresh.length; i++) {
        if (latest.current.epoch !== epoch) break; // a jump came while this played: the next run starts again
        const line = fresh[i];
        const next = fresh[i + 1] || "";
        done.current += 1;
        const before = {};
        for (const side of ["p1", "p2"]) R.state.sides[side].active.forEach((m, s) => { if (m) before[slotKey(side, s)] = { hp: m.hp, maxhp: m.maxhp }; });
        /* a line the reader cannot read is passed over, never the battle (2026-11-16: read outside any guard, one such line left
           the tape marked as running for good, and the battle stood still until the page was loaded again) */
        /* the beat over (a line that is not its result), the one out of its doll goes back before the line is read: read first, the
           scene drawn as it goes back would already show what the line changes (2026-11-23, doubles: the other side's doll breaking
           with no effect at all) */
        if (behind && !RESULT.test(line) && !/^\|-sideend\||\|\[from\] move:/.test(line)) {
          if (landing.length) { await Promise.all(landing); landing = []; }
          await backBehind();
        }
        let read;
        try { read = R.read(line); } catch (err) { console.error("stage read", err); continue; }
        const { lines: text, event, reveal } = read;
        if (event?.verb === "turn") pending.push({ turn: event.turn });
        pending.push(...text.map(t => ({ text: t })));
        if (text.length) lastSaid = text;
        if (event?.verb === "enter" || /^\|(poke|teampreview)/.test(line)) preload(R.state, res);
        // a hidden page keeps no animation clock and throttles its timers: it reads on without effects, as does a stage that is gone
        if (catchUp || fx.instant() || document.hidden || !alive.current) continue;
        const result = RESULT.test(line);
        if (!result) {
          if (landing.length) { await Promise.all(landing); landing = []; }
          // a line caused by the move itself (Brick Break taking a screen down before it hits) is still its blow
          if (!/^\|move\||^\|-sideend\||\|\[from\] move:/.test(line)) blow.on = false;
          // a fall keeps the camera on the one falling
          if (!blow.on && !/^\|faint\|/.test(line)) toWide();
        }
        // one beat: a move and its results; the leads sent out together; the stat changes of one cause (Intimidate on both foes)
        const chain = (blow.on || /^\|move\|/.test(line)) && (RESULT.test(next) || /^\|-sideend\|/.test(next))
          /* the leads are one beat: a side's two go out together (doubles), and the other side's ball is thrown while ours is still
             landing (2026-11-10, measured on a phone: 선출 확정 to the first choice took 7.7 s, each side's throw, entrance and cry
             waited out before the next began) */
          || (R.state.turn === 0 && /^\|switch\|/.test(line) && /^\|switch\|/.test(next))
          || (/^\|-(un)?boost\|/.test(line) && /^\|-(un)?boost\|/.test(next));
        flushLines();
        // the first lead's words wait for the opening's board (the box would say 가랏 under it before anyone is thrown)
        const opener = event?.verb === "enter" && !opened && R.state.turn === 0;
        if (text.length && !opener) { shown = chained ? [...shown, ...text].slice(-2) : text; flushSync(() => said.set(shown)); saidAt = performance.now(); }
        chained = chain;
        const stage = stageRef.current;
        const k = event?.ident ? keyOf(event.ident) : "";
        if (reveal) { fx.popup(stage, keyOf(reveal.ident), t("{0}의 특성", [word(keyOf(reveal.ident))]), reveal.ability, own(keyOf(reveal.ident)), "ability"); await fx.wait(420); }
        // lines the reader keeps as words alone still show on the stage
        const raw = part(line, 1), rk = keyOf(part(line, 2));
        if (raw === "-activate" && /confusion/i.test(part(line, 3))) await fx.sway(stage, rk);
        else if (raw === "-activate" && /Substitute/.test(part(line, 3))) fx.hit(stage, rk, { share: .2 });
        else if (raw === "-prepare") { const m = res.detail.moves[toID(part(line, 3))]; await fx.gather(stage, rk, m?.type || "Normal"); }
        else if (raw === "-transform") await fx.morph(stage, rk);
        else if (raw === "-hitcount") await busy[rk]; // the count is said in the message window once the last hit has landed
        // an effect that fails is skipped, never the battle: the lines read on and the scene still follows them
        try { switch (event?.verb) {
          case "strike": case "chase": case "self": {
            blow = { ...freshBlow(), from: k, type: event.type, on: true };
            const data = res.detail.moves[event.move] || {};
            /* the camera frames the user as it gathers and pans to its target as the move travels, holding there through the blow;
               a spread move stays wide and leans in a little on its user */
            // the move itself carries the camera on from the user (moveFx.js: on the user, on both, on the target)
            if (event.move !== "substitute" && monAt(k)?.volatiles.includes("substitute")) { behind = k; await swapDoll(k, false); }
            push(k, event.spread ? 1.05 : 1.12, 420);
            await fx.move(stage, { ...event, priority: data.priority || 0 }, keyOf, aheadOf(fresh.slice(i + 1)));
            break;
          }
          /* as in 포켓몬 챔피언스, nothing is written over a Pokémon: the message window says the critical hit, the matchup, a miss;
             the stage shows them by the camera, the weight of the blow and the sound */
          case "crit": blow.crit.add(k); push(k, 1.25, 160); break;
          case "super": blow.strong.add(k); break;
          case "resist": blow.weak.add(k); break;
          case "take": case "hp": {
            const was = before[k];
            if (event.hp === 0 && !event.heal) standing.set(k, "blow");
            // the stage as this line leaves it: the lines after it are read on while it plays (a multi-hit move's further hits),
            // and its bar must not show their HP before they land
            const view = sceneNow();
            const direct = event.verb === "take";
            const again = direct && blow.on && blow.hit.has(k);
            // one hit of several: each keeps a short rhythm and its number stands apart from the one before
            const nth = direct && blow.on ? (blow.hits[k] = (blow.hits[k] || 0) + 1) - 1 : 0;
            const several = again || (direct && blow.on && moreHits(fresh.slice(i + 1), k));
            if (direct) blow.hit.add(k);
            const strike = { share: 0, crit: blow.crit.has(k), strong: blow.strong.has(k), weak: blow.weak.has(k), direct };
            const source = ofKey(line);
            const knockout = direct && event.hp === 0;
            const run = (async () => {
              await busy[k];
              // weight (DESIGN.md "Battle", Weight): the blow that knocks out plays on at half speed with the camera on its target
              if (direct && blow.on && nth === 0 && knockout) { push(k, strike.crit ? 1.25 : 1.18, 260); fx.slowMo(stage, 680); }
              // a further hit of a multi-hit move lands its own blow, and its HP goes with it
              if (again) fx.burst(stage, k, blow.type, .8);
              const lost = was && event.maxhp ? was.hp - event.hp : 0;
              /* as in 포켓몬 챔피언스 (2026-11-18, counted in its footage frame by frame): nothing on the stage stops at a blow; the
                 target reels at once and its HP goes down a beat after (HP_BEAT), so the blow is read before the number. A multi-hit
                 move's hits keep their quick rhythm */
              const reel = direct && !several && lost > 0 ? fx.hit(stage, k, { ...strike, share: lost / event.maxhp }) : null;
              if (reel) await fx.wait(HP_BEAT);
              put(view);
              if (!lost) return;
              if (own(k) && direct && lost / event.maxhp >= .5) buzz(20);
              // HP that flows: a draining move heals from its target (the gain fills once the motes arrive), Leech Seed feeds its seeder
              if (lost < 0 && event.from === "drain" && source) await fx.flow(stage, source, k);
              if (lost > 0 && event.from === "leechseed" && source) fx.flow(stage, k, source);
              const drain = fx.drain(stage, k, was.hp / was.maxhp, event.hp / event.maxhp, { quick: several });
              if (own(k) && was.hp / was.maxhp > 0.2 && event.hp > 0 && event.hp / event.maxhp <= 0.2) sfx("lowHp");
              if (lost < 0) await Promise.all([drain, fx.heal(stage, k)]);
              else {
                const shook = reel || fx.hit(stage, k, { ...strike, share: several ? .1 : lost / event.maxhp });
                await Promise.all([drain, several ? null : shook, direct ? null : fx.residual(stage, k, event.from)]);
              }
            })().catch(err => console.error("stage", err));
            busy[k] = run;
            const whole = run;
            if (chain) landing.push(whole); else await Promise.all([...landing, whole]);
            if (!chain) landing = [];
            break;
          }
          case "fall": {
            // the stadium's lamps dim a step while it sinks, and come back as it goes out
           
            fx.darken(stage, .7, 1100);
            // the bar has emptied by now (the blow's HP is awaited before this line); the plate goes out as the Pokémon sinks
            if (standing.has(k)) { standing.set(k, "fall"); show(); }
            await Promise.all([fx.faint(stage, k), fx.instant() ? null : cryOf(k, .85)]);
            standing.delete(k); show(); toWide(); break;
          }
          case "enter": {
            /* a Pokémon that changes places takes its name and HP with it, and the next one's light as it comes out of its ball: written over
               at once, the plate told of one not there yet for close to a second */
            const plate = () => stageRef.current?.closest(".bt-arena")?.querySelector(`.bt-plate[data-bar="${k}"]`);
            const swaps = R.state.turn > 0 && !fx.instant() && !reduced(), old = swaps && event.leaving && plate()?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.leave, easing: EASE_IN, fill: "forwards" });
            if (event.leaving) { await fx.leave(stage, k, { drag: event.drag }); }
            const first = !opened && R.state.turn === 0;
            /* going in from the team preview (DESIGN.md "Battle", Going in): the stage stands in the preview's place with its lamps off,
               no board or veil over anything (2026-11-07, the user: the 배틀 시작 popup made the start stutter) */
            const fresh = first && !stageRef.current;
            // the plates wait for the leads: on a stage already standing (a replay's start) they go out before anything is shown
            if (first && stageRef.current) intro(stageRef.current);
            /* the changeover (changeover.js, the almanac's, 2026-11-24): the team preview's entries leave top to bottom, the pick
               with them, and the stage keeps its box; a lit rule draws across its top as the battle's frame stands there, and the court
               tones in under it (2026-11-08, the user: the lit cards cut to the dark court in one frame; 2026-11-10: a transition of
               its own, not the lift) */
            // the column's parts in reading order (the menu's rows one by one) with 기권 last
            const sideParts = () => {
              const side = document.querySelector(".bt-match .bt-side");
              const forfeit = side?.querySelector(".bt-forfeit");
              const parts = side ? [...side.children].flatMap(el => (el.classList.contains("bt-menu") ? [...el.children] : [el])).filter(el => el !== forfeit) : [];
              return [...parts, forfeit].filter(Boolean);
            };
            const stood = new Set(fresh ? sideParts() : []);
            // the preview's court goes on as the battle's (court.js): its picture stands under the entries as they leave
            if (fresh) { holdCourt(); await previewLeaves(document.querySelector(".bt-match .bt-stagebox")); }
            standing.delete(k);
            show();
            if (swaps) { const el = plate(); if (el) el.style.opacity = "0"; old?.cancel(); }
            // the stage mounts with the first lead, so it is read again here
            const st = stageRef.current;
            const carried = fresh && landCourt("#ypl-main .bt-match .bs-stage.hud", { lights: false });
            const ruled = fresh ? stageOpens(st) : null;
            /* what is new beside it and under it (the party in the column, the keys) comes in reading order after the stage, 기권 last,
               each at its own light: a locked deck at the locked light, never lit first (2026-11-24, recorded: the moves stood in full
               colour, then dropped). What stood through the change (the head, the menu) stays as it is */
            if (fresh) arrive([...sideParts().filter(el => !stood.has(el)), ...document.querySelectorAll(".bt-match .bt-deck > *")], DUR.light);
            // the opening (DESIGN.md "Battle", The big moments): the court tones in out of the page's ground, then the throws
            if (first && st) {
              opened = true;
              // each side's plates come in as its lead stands (and all of them by the first turn, or the end of this run)
              intro(st);
              // nobody stands before their ball is thrown (the canvas draws the Pokémon, so it is the canvas that hides them), the court at the ground
              fx.hideAll(st, { dark: true });
              /* on a phone 선출 확정 stands at the foot of the long team preview, and the stage that replaces it was left above the
                 screen, the throws with it: in the same frame the stage first paints, the page comes back up to it, so it is one change */
              if (fresh) {
                const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-height")) || 0;
                const top = (st.closest(".bt-arena") || st).getBoundingClientRect().top - bar;
                if (top < 0) window.scrollBy({ top, behavior: "instant" });
                // the pictures go onto the GPU one a frame while the rule draws, so the court's light and the throws never stop for an upload
                await Promise.all([fx.warm(st, ["p1", "p2"].flatMap(s => R.state.sides[s].preview.map(spriteUrl)).concat(fx.SUBSTITUTE)), ruled]);
              }
              fx.sceneOn(); opening = true;
              await fx.opening(st);
              if (carried) dropCourt(true);
              if (ruled) ruled.then(ruleLeaves);
            }
            if (opener && text.length) { shown = text; flushSync(() => said.set(shown)); saidAt = performance.now(); }
           
            /* a Pokémon sent in mid-battle is framed on its side. The leads (DESIGN.md "Battle", The big moments) are thrown ours
               from behind first, then theirs while ours is still landing (below); the camera goes back to the wide shot of the two
               facing each other with the line after them */
            const partnered = R.state.turn === 0 && /^\|switch\|/.test(fresh[i - 1] || "") && part(fresh[i - 1], 2).slice(0, 2) === part(line, 2).slice(0, 2);
            if (R.state.turn === 0 && !partnered) push(k, R.state.gameType === "doubles" ? 1.16 : 1.3, 420);
            else if (R.state.turn > 0 && !chain) push(k, 1.08, 420);
            const call = () => fx.orSkipped(cryOf(k));
            const lit = () => { const el = swaps && plate(); if (!el?.style.opacity) return; el.style.removeProperty("opacity"); el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.light, easing: EASE_OUT }); };
            if (R.state.turn === 0 && !event.leaving) {
              /* a lead: its side's plates switch on as it comes out of its ball, and the next lead's ball is thrown before this one
                 has landed (260 after, its partner and the other side alike since the time ladder, 2026-11-16); what follows the leads waits for them all */
              const hud = st?.closest(".bt-arena")?.querySelector(`.bt-band.${own(k) ? "own" : "foe"} > .bt-mons`);
              const up = () => { if (hud) hud.dataset.up = ""; };
              leads.push(fx.enter(st, k, { cry: call, out: up }).then(up, up));
              if (/^\|switch\|/.test(next)) await fx.wait(260);
              else { await Promise.all(leads); leads = []; opened0(); }
            } else if (chain) { fx.enter(st, k, { cry: call, out: lit }).then(lit, lit); await fx.wait(260); } else await fx.enter(st, k, { cry: call, out: lit }).then(lit, lit);
            break;
          }
          case "change": {
            const next = R.state.sides[k.slice(0, 2)].active[k.charCodeAt(2) - 97];
            const ready = next ? decoded(spriteUrl(next.species)) : null;
            if (fresh[i + 1]?.startsWith("|-mega|")) {
              if (!own(k)) stage?.dispatchEvent(new CustomEvent("wt-gimmick", { detail: { own: false } }));
              fx.sceneOn(); await Promise.all([fx.megaStart(stage, k), ready]);
            }
            else await ready;
            show();
            if (!fresh[i + 1]?.startsWith("|-mega|")) await fx.flashMon(stage, k);
            break;
          }
          case "mega": show(); await Promise.all([fx.megaEnd(stage, k), fx.instant() ? null : fx.orSkipped(cryOf(k))]); fx.sceneOff(); break;
          case "zpower":
            if (!own(k)) stage?.dispatchEvent(new CustomEvent("wt-gimmick", { detail: { own: false } }));
            fx.sceneOn(); show(); await fx.zMoveStart(stage, k); fx.sceneOff(); break;
          case "dynamax":
            if (event.on && !own(k)) stage?.dispatchEvent(new CustomEvent("wt-gimmick", { detail: { own: false } }));
            fx.sceneOn(); show();
            if (event.on) await Promise.all([fx.dynamaxStart(stage, k), fx.instant() ? null : fx.orSkipped(cryOf(k))]);
            else await fx.dynamaxEnd(stage, k);
            fx.sceneOff();
            break;
          case "tera":
            if (!own(k)) stage?.dispatchEvent(new CustomEvent("wt-gimmick", { detail: { own: false } }));
            fx.sceneOn(); show(); await fx.teraStart(stage, k, event.type); fx.sceneOff(); break;
          case "status": show(); await fx.status(stage, k, event.status); break;
          case "cure": show(); sfx("cure", { pan: own(k) ? -.4 : .4 }); await fx.flashMon(stage, k, .5); break;
          // it does not affect it, or the move fails: the games' dull double knock
          case "immune": case "fail": show(); sfx("fail", { pan: k && !own(k) ? .4 : -.4 }); break;
          case "boost": show(); if (chain) { fx.boost(stage, k, event.amount); await fx.wait(100); } else await fx.boost(stage, k, event.amount); break;
          case "weather": show(); if (!event.upkeep && event.id) await Promise.all([fx.wait(420), fx.weatherIn(stage, event.id)]); break;
          case "field": show(); conditionSound(event.id, event.on); await Promise.all([fx.wait(420), event.on && event.id === "trickroom" ? fx.twist(stage) : null]); break;
          case "side":
            if (!event.id) sfx("swoosh");
            else if (event.on || !blow.on) conditionSound(event.id, event.on, event.side === perspective ? -.4 : .4);
            // a screen that a blow breaks falls apart before it fades; one that runs out only fades
            // (inside a blow the hit lands while the shards still fall)
            if (!event.on && blow.on) { fx.shatter(stage, event.side === perspective, event.id); await fx.wait(100); show(); break; }
            show(); await fx.wait(420); break;
          case "protect": await fx.shield(stage, k, event.id); break;
          case "ability": fx.popup(stage, k, t("{0}의 특성", [word(k)]), event.name, own(k), "ability"); await fx.wait(420); show(); break;
          case "item": fx.popup(stage, k, t("{0}의 도구", [word(k)]), event.name, own(k), "item"); await fx.wait(420); show(); break;
          case "volatile":
            // the doll put up or gone (broken, or the move that made it failed): the one standing sinks and the other rises in its place;
            // a Pokémon already out of its doll to use a move only stays out. A broken doll waits under its words a moment first, as in
            // 포켓몬 champions' footage (the line "…의 대타가 사라졌다" stands half a second before the doll goes white)
            if (event.id === "substitute" && !(out.delete(k) && !event.on)) {
              if (!event.on) await fx.hold(saidAt, 500);
              await fx.sink(stage, k); show(); await fx.rise(stage, k); break;
            }
            show();
            break;
          case "cant": show(); await fx.cant(stage, k, event.why); break;
          /* the turn's line runs along the message window by itself: waited out, its 1100 stood between every turn's last word and
             the keys coming back (2026-11-10, measured: 1.1 to 1.9 s of nothing at the end of each turn) */
          case "turn": show(); stageRef.current?.classList.remove("bs-intro"); await toWide(); sfx("turn"); fx.turnMark(stage); break;
          case "end": {
            /* the end (DESIGN.md "Battle", The big moments): the camera holds on the wide shot (2026-11-06: its push onto the winner
               moved the whole screen for no reason) and the arena's own frame says it in one beat with the result band: the winner's
               rule draws in under its strip and the loser's mutes; that is the celebration */
            // the strips turn with the message, not after the camera has settled
            show();
            fx.sceneOn();
            await Promise.all([toWide(), fx.final(stage, { winner: event.winner, perspective })]);
            fx.sceneOff();
            break;
          }
          default: show();
        } } catch (err) { console.error("stage", err); show(); }
        /* an ability's or an item's plate has stood its own beat and stays over its owner: its line is not held again. Nor is the end's:
           the message window turns to the result band as the strips say it, one beat (2026-11-24) */
        if (text.length && !chain && !["ability", "item", "end"].includes(event?.verb)) await fx.hold(saidAt, MSG_MS);
      }
      if (landing.length) await Promise.all(landing);
      if (leads.length) await Promise.all(leads);
      if (behind) await backBehind();
      opened0();
      toWide();
      stageRef.current?.classList.remove("bs-intro");
      /* a replay standing at its start (the team preview read, nobody out yet): its arena waits with the lamps off, as a stadium
         before a match, and its teams' pictures go onto the GPU now, one a frame, so the opening's board switches on over a calm page
         and no throw stops for an upload (2026-11-07, the user: "아직 시작 부분이 좀 버벅이는 것 같아"; measured at a phone's speed: the
         arena drawn lit then dimmed, and a 136 ms stop as the first lead's picture went up mid-throw) */
      const st0 = stageRef.current;
      if (catchUp && !liveRef.current && st0 && R.state.turn === 0 && !["p1", "p2"].some(s => R.state.sides[s].active.some(Boolean))) {
        fx.hideAll(st0, { dark: true });
        warming.current = fx.warm(st0, ["p1", "p2"].flatMap(s => R.state.sides[s].preview.map(spriteUrl)).concat(fx.SUBSTITUTE));
      }
      flushLines();
      if (lastSaid.length && shown.at(-1) !== lastSaid.at(-1)) flushSync(() => said.set(lastSaid));
      put(sceneOf(R.state));
      // whatever fails in the run, the tape is given back: the scene follows the state and the next lines are read
      } catch (err) { console.error("stage tape", err); try { put(sceneOf(R.state)); } catch { /* the scene stays as it stood */ } }
      fx.sceneClear(); // a run cut short leaves no scene open
      running.current = false;
      // the log moved on (or jumped) while this played: read it again
      if (latest.current.log !== log || latest.current.epoch !== epoch) setKick(n => n + 1);
      else setPlaying(false);
    })();
  }, [log, kick, epoch, res.text]);

  /* a log that has just grown is playing from the render that brings it, not from the one after: in between, the next turn's keys stood in
     the locked ones' place and the move chosen lost its light (2026-12-26, recorded). One already taken in, or cut short, is not waited for */
  const due = !playing && log !== taken.current && log != null && done.current > 0 && !fx.instant() && epoch === seenEpoch.current && seenText.current === res.text && String(log).split("\n").length > done.current;

  // read: how many lines of the log the stage has taken in, so a replay knows when a turn has finished playing
  return { scene, lines, said, playing: playing || due, stageRef, read: done.current, ready: () => warming.current || Promise.resolve(), state: reader.current.state, speciesName: reader.current.speciesName };
}

/* ---------- the stage ---------- */
// a status carries its type's square, as a type tag does
export const STATUS_TYPE = { brn: "fire", par: "electric", psn: "poison", tox: "poison", slp: "normal", frz: "ice" };
/* an HP count reads the same wherever it stands: what is left bold, what it is out of dim (257/257); a percent is left as it is */
export function Hp({ of: text }) {
  const [left, full] = String(text).split("/");
  return full ? <span>{left}<small className="bt-hp-of">/{full}</small></span> : text;
}
/* a move told in a row (a set's card, a Pokémon's sheet): its type's colour with the type's symbol in white, as the move keys have it */
export function MoveRow({ res, type, name, pp, empty = false }) {
  const word = res.text.types[type] || type;
  return <span className={`bt-cmove type-${toID(type)}${empty ? " empty" : ""}`}><span className="bt-move-type" title={word}>{word}</span><b>{name}</b>{pp && <i>{pp}</i>}</span>;
}
const hpTone = share => (share <= .2 ? "type-fire" : share <= .5 ? "type-electric" : "type-grass");
// HP as one bar that empties from the right, green while half stands, yellow to a fifth, red under it; stageFx.drain moves it
export function Gauge({ share }) {
  return <span className={`bt-hp ${hpTone(share)}`} aria-hidden="true"><b style={{ "--f": Math.max(0, Math.min(1, share)) }} /></span>;
}

/* a Pokémon's name and HP on its side's band (DESIGN.md "Battle", The bands; 2026-12-26, the owner's pick of draft B: as plates on the
   stage they stood over the Pokémon and their bars were 61 long). Our HP is exact, the foe's in percent as Showdown shows it; a status
   rides by the name. Tapping it opens the Pokémon's sheet. now: the one a choice is asked for in doubles, under a lit rule */
const goneOf = mon => mon.fainted && (!mon.standing || mon.falling);
// a long name in half a band takes the small size before it is cut
const longName = name => name.length > (/[ㄱ-힣ぁ-ヿ]/.test(name) ? 7 : 11);
function Plate({ slotKey: key, mon, own, who = "", res, two, now, onInfo }) {
  if (!mon) return <span />;
  const exact = own && mon.maxhp !== 100;
  const share = mon.fainted || !mon.maxhp ? 0 : mon.hp / mon.maxhp;
  const hp = mon.fainted ? 0 : exact ? mon.hp : Math.max(mon.hp > 0 ? 1 : 0, Math.round(share * 100));
  // a knocked-out Pokémon keeps its plate (bar at 0) until its fall begins
  const gone = goneOf(mon);
  const status = mon.status && mon.status !== "fnt" ? mon.status : "";
  const name = nameOf(res, mon.species) || mon.name || "";
  const teraType = mon.teraType || "";
  const state = mon.fainted ? t("쓰러짐||fainted") : `HP ${hp}${exact ? ` / ${mon.maxhp}` : "%"}`;
  return (
    <button type="button" className={"bt-plate" + (own ? " own" : "") + (gone ? " out" : "") + (now ? " now" : "")} data-bar={key} onClick={onInfo}
      aria-label={(who ? t("{0} 정보, {1}", [WATCHED.mon(who, name), state]) : own ? t("{0} 정보, {1}", [name, state]) : t("상대 {0} 정보, {1}", [name, state]))}>
      <span className="bt-plate-top">
        <b className={"bt-plate-name" + (two && longName(name) ? " long" : "")}>{name}</b>
        {mon.gender && <i className={`bt-sex ${mon.gender}`} aria-hidden="true">{mon.gender === "M" ? "♂" : "♀"}</i>}
        {/* every Pokémon here is level 50; a level is shown only when it is not */}
        {mon.level !== 50 && <span className="bt-plate-lv">{t("Lv{0}", [mon.level])}</span>}
        {teraType && <TypeMark id={toID(teraType)} label={t("테라 {0}", [res.text.types?.[teraType] || teraType])} />}
        {status && <span className={`bt-st type-${STATUS_TYPE[status] || "normal"}`}>{STATUS[status]}</span>}
      </span>
      <Gauge share={share} />
      <span className="bt-plate-num">{gone ? t("쓰러짐") : <Hp of={exact ? `${hp}/${mon.maxhp}` : `${hp}%`} />}</span>
    </button>
  );
}
/* what changed on a Pokémon and what clings to it, at its side's corner of the stage: a stage as the games show it, an arrow and its
   count (2026-11-18: 방어 ×1.5 read as a calculator's figure); the multiplier stays in the Pokémon's card. In doubles the foe's stand
   under their own half of the band; ours, in one corner, lead with whose they are */
function CornerMarks({ side, scene, doubles, own, res }) {
  const rows = (doubles ? [0, 1] : [0]).map(slot => {
    const mon = scene?.[side]?.active?.[slot];
    if (!mon || goneOf(mon)) return null;
    const items = [
      ...Object.entries(mon.boosts || {}).filter(([, v]) => v).map(([k, v]) => ({ key: k, cls: "bt-mark " + (v > 0 ? "up" : "down"), text: `${STAT[k] || k} ${v > 0 ? "▲" : "▼"}${Math.abs(v)}` })),
      ...(mon.volatiles || []).filter(v => !HIDDEN_VOLATILES.has(v)).map(v => ({ key: v, cls: "bt-mark", text: effectWord(res, v) })),
    ];
    return items.length ? <Marks key={slot} items={items} lead={own && doubles ? nameOf(res, mon.species) : ""} /> : null;
  });
  if (!rows.some(Boolean)) return null;
  return <div className="bt-corner">{own ? rows : rows.map((r, i) => r || <span key={`e${i}`} />)}</div>;
}
/* a Pokémon's marks on one line (2026-11-30, the owner's pick of draft D4 a): what does not fit folds into its count, +N, at the line's
   end, never cut unsaid; the Pokémon's card (a tap on its band) lists them all. Folded by measure, in the DOM only, so a mark coming or
   going never draws the stage again */
function Marks({ items, lead = "" }) {
  const box = useRef(null);
  const sig = items.map(m => m.text).join("|");
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const fold = () => {
      const marks = [...el.querySelectorAll(".bt-mark")], more = marks.pop();
      marks.forEach(m => { m.hidden = false; });
      more.hidden = true;
      if (el.scrollWidth <= el.clientWidth + 1) return;
      more.hidden = false;
      let shown = marks.length;
      while (shown > 0 && el.scrollWidth > el.clientWidth + 1) { marks[--shown].hidden = true; more.textContent = `+${marks.length - shown}`; }
    };
    fold();
    const watch = new ResizeObserver(fold);
    watch.observe(el);
    return () => watch.disconnect();
  }, [sig]);
  return <span className="bt-marks" ref={box}>
    {lead && <b className="bt-marks-who">{lead}</b>}
    {items.map(m => <span key={m.key} className={m.cls}>{m.text}</span>)}
    <span className="bt-mark bt-mark-more" hidden />
  </span>;
}
const plates = (side, scene, own, doubles, res, onInfo, asked = null, who = "") => (doubles ? [0, 1] : [0]).map(slot => {
  const key = slotKey(side, slot);
  return <Plate key={key} slotKey={key} mon={scene?.[side]?.active?.[slot]} own={own} who={who} res={res} two={doubles} now={doubles && asked === slot} onInfo={() => onInfo?.(key)} />;
});

/* where each of the ones chosen stands on the team preview's court (LobbyStage line): the ones that go out first near and large at the
   left, the rest behind them to the right, their places fixed by how many are brought, so choosing one never moves another */
function linePlace(slot, n, doubles) {
  const leads = doubles && n > 2 ? 2 : 1, rest = n - leads, back = slot >= leads;
  const from = leads === 2 ? .62 : n > 4 ? .36 : .56, step = rest > 1 ? (.88 - from) / (rest - 1) : 0;
  const x = back ? from + step * (slot - leads) : leads === 2 ? .17 + slot * .25 : n > 4 ? .15 : .24;
  const wide = back ? Math.min(.27, step ? step * 1.1 : .27) : leads === 2 ? .3 : n > 4 ? .26 : .42;
  return { left: `${x * 100}%`, height: `min(${back ? 48 : 66}%, ${(wide * 100).toFixed(1)}cqw)` };
}
function SideField({ side, scene, own, doubles, line = 0 }) {
  const s = scene?.[side];
  const slots = line ? Array.from({ length: line }, (_, i) => i) : doubles ? [0, 1] : [0];
  return (
    <div className={`bs-side ${own ? "own" : "foe"}`}>
      {slots.map(slot => {
        const key = slotKey(side, slot);
        const mon = s?.active?.[slot];
        const alive = mon && (!mon.fainted || mon.standing);
        const doll = mon?.volatiles.includes("substitute") && !scene?.out?.includes(key);
        const src = alive ? (doll ? fx.SUBSTITUTE : spriteUrl(mon.species)) : "";
        return (
          <div key={slot} className="bs-slot" data-mon={key} data-pos={line ? "own-line" : `${own ? "own" : "foe"}${doubles ? `-d${slot}` : ""}`} style={line ? linePlace(slot, line, doubles) : undefined}>
            {/* the picture is drawn by the GPU stage (gl.js), which reads what stands here; the element keeps the place and the doll */}
            {alive && <div className="bs-mon" key={mon.name} data-name={mon.name}>
              <img src={src} alt="" draggable="false" decoding="async" data-flip={actorFlipped(own, src) ? "1" : undefined} onError={onSpriteError()} />
            </div>}
          </div>
        );
      })}
    </div>
  );
}

/* a side's party on its band or its lobby strip (DESIGN.md "Battle", The bands): each Pokémon stands on its own floor, and the floor is its HP, so a
   glance reads who is left and how much. Light says where each one is, as everywhere on the board: the ones out lit, the rest of
   the bench dim, one the battle has not shown yet muted with a bare floor, a fainted one grey on an empty floor. slots: the places
   kept for a party not known yet (the computer's, a random party), each a ? on a bare floor. */
const SIX = 6;
export function Roster({ list, slots = 0, label }) {
  return <span className="bt-roster" role="img" aria-label={label}>
    {list.map((m, i) => <span key={i} className={`stand bt-rm ${m.light}`}>
      <i className="floor">{m.share != null && <Gauge share={m.share} />}</i>
      <Mon src={spriteUrl(m.species)} draggable="false" onError={onSpriteError()} />
      {m.status && <b className={`bt-st bt-rm-st type-${STATUS_TYPE[m.status] || "normal"}`}>{STATUS[m.status]}</b>}
    </span>)}
    {Array.from({ length: Math.max(0, slots - list.length) }, (_, i) => <span key={`e${i}`} className="stand bt-rm none"><i className="floor" /><b className="bt-rm-q">?</b></span>)}
  </span>;
}
export const rosterSaid = (res, list) => list.map(m => `${nameOf(res, m.species)}${m.light === "off" ? t(" 쓰러짐") : m.light === "lit" ? t(" 나와 있음") : m.light === "mute" ? t(" 아직 나오지 않음") : ""}${m.status ? ` ${STATUS[m.status]}` : ""}`).join(sep());

/* a side's party as its band or a phone's head tells it (DESIGN.md "Battle", The bands). own: our side, whose brought Pokémon (known) we
   know before they come out; the ones a team preview left at home are not shown, as the games show only the party brought. onParty: it is
   the key to that party's sets. name: the trainer's, for one watching */
export function SideParty({ side, scene, name = "", who = name, res, known = null, mine = false, onParty = null }) {
  const s = scene?.[side];
  const knows = species => known?.some(k => sameSpecies(k, species));
  const own = Boolean(known);
  const list = (s?.roster || []).filter(m => !own || !known.length || m.seen || knows(m.species)).map(m => ({
    species: m.species, status: m.status,
    light: m.fainted ? "off" : m.out ? "lit" : !m.seen && !own ? "mute" : "dim",
    share: m.fainted ? 0 : !m.seen && !own ? null : m.maxhp ? m.hp / m.maxhp : 1,
  }));
  const Tag = onParty ? "button" : "div";
  return (
    <Tag {...(onParty ? { type: "button", onClick: onParty, "aria-label": t("{0}의 파티 열기", [who]) } : {})} className={"bt-band-party" + (onParty ? " key" : "")}>
      {name && <b className="bt-trainer">{name}</b>}
      {/* a battle without a team preview shows a foe only once it comes out: the rest of the six wait as bare floors */}
      <Roster list={list} slots={own || s?.roster?.length >= SIX ? 0 : SIX} label={t("{0}의 파티, {1}", [who, rosterSaid(res, list)])} />
      {onParty && <span className="bt-band-more" aria-hidden="true">{name && <span>{mine ? t("내 파티") : t("파티")}</span>}<Icon n="chevr" size={16} /></span>}
    </Tag>
  );
}

/* the HUD's tags (DESIGN.md "Battle", The HUD): a side's conditions by its plates, the field's under the foe's. Each lights in as it
   comes and goes out where it stood before it leaves, so a hazard laid or a screen ending never cuts the line (2026-11-10, the user:
   the strip grew "전환 애니메이션 없이 갑자기 뚝 하고") */
function Tags({ tags }) {
  const shown = useRef([]);
  const [, redraw] = useState(0);
  const now = Date.now(), here = new Set(tags.map(t => t.key)), list = [...tags];
  // a tag gone from the scene keeps its place, behind the one it followed, until it has gone out
  shown.current.forEach((t, i) => {
    if (here.has(t.key)) return;
    const out = t.out || now;
    if (now - out >= DUR.leave) return;
    const after = shown.current.slice(0, i).reverse().find(p => list.some(m => m.key === p.key));
    list.splice(after ? list.findIndex(m => m.key === after.key) + 1 : 0, 0, { ...t, out });
  });
  shown.current = list;
  const leaving = list.some(t => t.out);
  useEffect(() => { if (!leaving) return; const t = setTimeout(() => redraw(n => n + 1), DUR.leave); return () => clearTimeout(t); });
  // the ones that stay slide into the room a tag left (or a ×2 took) from where they stood, never jumping
  const box = useRef(null), at = useRef(new Map());
  useLayoutEffect(() => {
    const was = at.current;
    at.current = new Map([...(box.current?.children || [])].map(el => {
      const p = was.get(el.dataset.k), dx = p ? p[0] - el.offsetLeft : 0, dy = p ? p[1] - el.offsetTop : 0;
      if ((dx || dy) && !reduced()) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: DUR.light, easing: EASE_OUT });
      return [el.dataset.k, [el.offsetLeft, el.offsetTop]];
    }));
  });
  return <div ref={box} className="bt-fieldchips">{list.map(t => <span key={t.key} data-k={t.key} className={(t.type ? `type-${t.type}` : "") + (t.out ? " out" : "")}>
    {t.word}{t.left && <span>{t.left}</span>}</span>)}</div>;
}

// the message window over the bottom of the stage: the newest line lit, the one before it dim; when the game asks
// (리자몽은 무엇을 할까?) the question is the newest
/* result: at the end the window becomes the result band, the court still standing over it with the last Pokémon on it (2026-12-24, the
   owner's pick of draft A): the result in one word at the left and how many each side had left as thin figures at the
   right, the winner's lit and the loser's muted; how it ended stands under the word only when there is something to say (a forfeit, the
   clock, the bracket, a rematch asked for). Over the 2px lit rule when it is won or watched, the hairline when the seat lost.
   { title, line, won, left: [near, far] or null, winner: 0, 1 or -1, h } */
// the result band's body: in the message window (tall, wide) or, on a short window, at the head of the column beside the stage (BattlePage)
export function ResultBand({ result, className = "bt-say bt-result" }) {
  return <div className={className + (result.won ? " inv" : "")} role="status">
    <div className="bt-result-main"><b>{result.title}</b>{result.line && <span>{result.line}</span>}</div>
    {result.left && <div className="bt-result-left" role="img" aria-label={t("남은 포켓몬 {0} 대 {1}", result.left)}>
      {result.left.map((n, i) => <React.Fragment key={i}>{i === 1 && <small aria-hidden="true">{t("대||between two scores")}</small>}
        <Fig value={String(n)} h={result.h} label="" className={result.winner >= 0 && result.winner !== i ? "mute" : ""} /></React.Fragment>)}
    </div>}
  </div>;
}
/* note: a line said in the window itself and not over the keys: what went wrong with a choice (error, with its mark), or the first
   battle's word on holding a move, in the last line's place while the game asks; onTail: the window's end, where
   the choices put 메가진화 and 다시 고르기 (Choices.jsx tailKeys); quote: what the other trainer says (월드 토너먼트), over the last line:
   as a plate on the stage it covered our Pokémon's legs (2026-12-24) */
export function Say({ said: box, ask, note = "", error = false, quote = "", onTail = null, result = null }) {
  const said = useBox(box);
  if (result) return <ResultBand result={quote ? { ...result, line: quote } : result} />;
  const shown = ask ? [...(note || quote ? [note || quote] : said.slice(-1)), ask] : quote ? [quote, ...said.slice(-1)] : note ? [...said.slice(-1), note] : said;
  return <div className="bt-say"><div className="bt-say-lines" aria-live="polite">{shown.map((line, i) => <p key={`${line}-${i}-${shown.length}`} className={error && line === note ? "error" : undefined}>{error && line === note && <Bang />}{line}</p>)}</div>
    <div className="bt-say-tail" ref={onTail} /></div>;
}


/* the clock on the stage (DESIGN.md "Battle", The clock): the seconds of a decision as a thin figure, and a line under them emptying
   as the 90 run out; amber under 30, red for the last 10. mine: the decision owed is ours.
   held: an operator paused the clock; the seconds it holds stand dim and still, with no warning tone */
const CLOCK = 90;
function Clock({ left, mine, held = false }) {
  if (left == null) return null;
  const share = Math.max(0, Math.min(1, left / CLOCK));
  const tone = held ? " held" : left <= 10 ? " hot" : left <= 30 ? " warm" : "";
  return <div className={"bt-clock" + tone + (mine ? " mine" : "")} role="timer" aria-label={held ? t("시계 멈춤, {0}초 남음", [left]) : (mine ? t("내 선택까지 {0}초", [left]) : t("선택까지 {0}초", [left]))}>
    <Fig value={String(left)} h={32} label="" ticks />
    <i aria-hidden="true"><b style={{ "--f": share }} /></i>
  </div>;
}

// dark: the stage stands with its lamps off from its first frame (a replay playing from its start, whose opening switches them on)
// onFoeParty (a phone): the foe's strip is the key to the foe's party, as ours is to 내 파티 (DESIGN.md "Battle", The party)
/* strips: which of the two party strips stand. "both" for one watching; "foe" for a seat, whose own party stands in the deck under the
   moves (Choices.jsx Party), told once; "none" once the end's deck shows both sides (Sets.jsx EndSides). foeName: whether the foe's strip
   says the name the head beside it already says */
export function Stage({ scene, stageRef, perspective, doubles, res, names, said, ask, known, onParty, onFoeParty = null, clock = null, held = false, mine = false, dark = false, result = null, tournament = null, note = "", error = false, onTail = null, watching = false, strips = "both", band = "line", low = false, tight = false, asked = null }) {
  const foe = other(perspective);
  const curLang = useLang();
  const [info, setInfo] = useState(null);
  const [callout, setCallout] = useState(null);
  const spokenRef = useRef(new Set());

  const fireCallout = kind => {
    if (!tournament?.opponent || spokenRef.current.has(kind)) return;
    const text = trainerLine(tournament.opponent, kind, curLang);
    if (!text) return;
    spokenRef.current.add(kind);
    setCallout(`${tournament.opponentName || names[foe]}: ${text}`);
  };

  useEffect(() => {
    if (!callout) return undefined;
    const timer = setTimeout(() => setCallout(null), 3500);
    return () => clearTimeout(timer);
  }, [callout]);

  const foeGimmickCount = scene?.[foe]?.gimmicksUsed?.length || 0;
  const aliveFoe = (scene?.[foe]?.roster || []).filter(m => !m.fainted).length;
  const rosterReady = (scene?.[perspective]?.roster?.length || 0) >= 2 && (scene?.[foe]?.roster?.length || 0) >= 2;

  useEffect(() => {
    if (!tournament?.opponent || !scene) return;
    if (scene.turn === 1) fireCallout("intro");
    if (foeGimmickCount > 0) fireCallout("gimmick");
    if (rosterReady && !scene.ended && aliveFoe === 1) fireCallout("clutch");
    if (scene.ended && scene.winner === perspective) fireCallout("defeat");
  }, [tournament, scene?.turn, scene?.ended, scene?.winner, aliveFoe, rosterReady, foeGimmickCount]);
  /* before its first paint: a replay's arena drawn lit and dimmed a few frames later when its reading reached the start flashed as it
     opened (2026-11-07, the user: the arena flashed as a battle started) */
  useLayoutEffect(() => { if (dark) fx.hideAll(stageRef.current, { dark: true }); }, []);
  const fields = scene?.fields || [];
  /* the GPU stage reads who stands where when that changes (a Pokémon comes, goes, changes its form or its doll), and draws the field
     as the scene leaves it. It read the stage's places after every draw of the match, a layout each time (2026-11-10); a stage that
     changes its size is read again by the stage itself (gl.js measure) */
  const stood = [foe, perspective].map(side => (scene?.[side]?.active || []).map(m => (m && (!m.fainted || m.standing) ? `${m.name}:${m.species}:${m.volatiles.includes("substitute")}` : "")).join()).join("/");
  const laid = JSON.stringify([scene?.weather, fields, ...[foe, perspective].flatMap(side => [scene?.[side]?.conditions, scene?.[side]?.layers])]);
  useLayoutEffect(() => {
    const st = stageRef.current;
    if (!st) return;
    fx.sync(st);
    fx.field(st, { weather: scene?.weather || "", fields, foe: { conditions: scene?.[foe]?.conditions || [], layers: scene?.[foe]?.layers || {} }, own: { conditions: scene?.[perspective]?.conditions || [], layers: scene?.[perspective]?.layers || {} } });
  }, [stood, laid, doubles, perspective]);
  const chips = [
    scene?.weather && { key: scene.weather, word: res.text.default[scene.weather]?.weatherName || scene.weather, left: turnsLeft(scene.weather, scene.weatherSince, scene.turn) },
    ...fields.map(f => ({ key: f, word: effectWord(res, f), left: turnsLeft(f, scene.fieldSince[f], scene.turn) })),
  ].filter(Boolean);
  // a side's conditions with its lamp in the move's type colour, and the layers a hazard has
  const sideTags = side => {
    const s = scene?.[side];
    return (s?.conditions || []).map(c => ({ key: c, type: effectType(c), word: `${effectWord(res, c)}${s.layers[c] > 1 ? ` ×${s.layers[c]}` : ""}`, left: turnsLeft(c, s.since[c], scene.turn) }));
  };
  return (
    <div className="bt-arena" data-band={strips === "none" ? "none" : band} data-low={tight ? "tight" : low ? "" : undefined} data-both={strips === "both" ? "" : undefined}>
      {strips !== "none" && <div className={"bt-band foe" + (doubles ? " two" : "")}>
        {band !== "bare" && <SideParty side={foe} scene={scene} name={strips === "both" ? names[foe] : ""} who={names[foe]} res={res} onParty={onFoeParty} />}
        <div className="bt-mons">{plates(foe, scene, false, doubles, res, setInfo, null, watching ? names[foe] : "")}</div>
      </div>}
      <div className="bs-stage hud" ref={stageRef} onPointerDown={() => fx.skip(stageRef.current)}>
        {/* the arena, the Pokémon, every effect, the field and the camera are one GPU picture (gl.js) under these places */}
        <div className="bs-world">
          <SideField side={foe} scene={scene} own={false} doubles={doubles} />
          <SideField side={perspective} scene={scene} own doubles={doubles} />
        </div>
        {/* the turn, the winner, an ability's plate and the opening stand here, outside the camera, so they keep the middle */}
        <div className="bs-over" aria-hidden="true" />
        {/* over the stage only its corners say anything: what changed on the foe's and the field's tags at the top left, ours at the bottom
            right; under the court our band, then the message window */}
        <div className="bt-hud">
          <div className="bt-hud-foe">{strips !== "none" && <CornerMarks side={foe} scene={scene} doubles={doubles} res={res} />}<Tags tags={[...sideTags(foe), ...chips]} /></div>
          <div className="bt-hud-own"><Tags tags={sideTags(perspective)} />{strips !== "none" && <CornerMarks side={perspective} scene={scene} doubles={doubles} own res={res} />}</div>
          {strips !== "none" && <div className={"bt-band own" + (doubles ? " two" : "")}>
            {strips === "both" && <SideParty side={perspective} scene={scene} name={names[perspective]} res={res} known={known} mine={mine} onParty={onParty} />}
            <div className="bt-mons">{plates(perspective, scene, true, doubles, res, setInfo, asked, watching ? names[perspective] : "")}</div>
          </div>}
          <Say said={said} ask={ask} note={note} error={error} quote={callout} onTail={onTail} result={result} />
          <Clock left={clock} held={held} mine={mine} />
        </div>
      </div>
      {info && scene && <MonInfo res={res} mon={scene[info.slice(0, 2)].active[info.charCodeAt(2) - 97]} own={info.startsWith(perspective)} who={watching ? names[info.slice(0, 2)] : ""} onClose={() => setInfo(null)} />}
    </div>
  );
}

/* before a battle (DESIGN.md "Battle", Opening and waiting): the court with our leads on the near side and the far side empty until
   the opponent comes. A change of team or format sends the leads in again, out of the same light as in a battle. */
// awaiting: the opponent has not come yet, and the far floor stands empty
// random: our party is drawn when the battle opens, so our near floor stands empty until the leads come out
// (2026-11-06: the random party showed six switched-off panels while a saved team showed the court; both are the court now)
// foeLead: the opponent known before the battle (the computer, as its 난이도's Pokémon) stands on the far side, out of the same light
/* res: the dex, so a lead cries as it comes out (ball only).
   ball: the team preview's court (2026-11-18, the user: "그냥 정보 없이 배틀 무대로 하자. 몬스터볼 등장 연출 그대로 활용해서"): each lead
   chosen is thrown from its ball as in a battle, every time, and one that gives its place up is called back first.
   line: how many are brought; everyone chosen stands there in order, not the lead alone (2026-12-24) */
export function LobbyStage({ leads: asked, doubles, label, awaiting = false, random = false, foeLead = null, ball = false, res = null, line = 0, stood = false }) {
  const ref = useRef(null);
  const [held, setHeld] = useState(asked);
  const leads = ball ? held : asked;
  const turn = useRef(0);
  useEffect(() => {
    if (!ball || held.join("|") === asked.join("|")) return;
    const t = ++turn.current;
    const gone = held.map((sp, slot) => (sp && asked[slot] !== sp ? slot : -1)).filter(slot => slot >= 0);
    Promise.all(gone.map(slot => fx.leave(ref.current, slotKey("p1", slot)))).then(() => { if (t === turn.current) setHeld(asked); });
  }, [ball, asked.join("|")]);
  const scene = { p1: { active: leads.map(species => ({ name: species, species, volatiles: [] })) }, p2: { active: foeLead ? [{ name: foeLead, species: foeLead, volatiles: [] }] : [] } };
  /* the first court of a visit comes once the stage's paintings are there (stageFx whenPainted), a few frames after its frame, and
     switches on as it comes; every court after it stands at once. Until then nobody stands in it */
  /* under a slab of 도전의 탑 being laid down as this court (towerLand.js) the stage is built once the slab lies there, its own picture
     until then: built with the screen, it held the slab still for as long as it took (2026-12-26). So with a court carried here (court.js) */
  const [painted, setPainted] = useState(() => fx.painted() && !slabOut() && !courtOut());
  const late = useRef(!fx.painted());
  useEffect(() => {
    if (painted) return undefined;
    let on = true;
    Promise.all([fx.whenPainted(), slabOut(), courtOut()]).then(() => { if (on) setPainted(true); });
    return () => { on = false; };
  }, []);
  /* before paint, so a new lead never shows for a frame before it comes out of the light. Every time the court stands, its Pokémon come
     out of the light (2026-11-18, the user: "배틀 창에서 포켓몬이 등장하는 애니메이션이 없어"; T1 had kept one already seen standing) */
  const before = useRef([]);
  // stood: this court was seen a moment ago and is only drawn again (another of the page's tabs and back), so whoever stood on it stands
  const kept = useRef(stood ? { own: leads.join("|"), foe: foeLead } : {});
  const still = (side, who) => { if (kept.current[side] !== who) kept.current[side] = null; return kept.current[side] === who; };
  useLayoutEffect(() => {
    if (!painted) return;
    fx.sync(ref.current);
    const same = still("own", leads.join("|"));
    // in the team preview only the lead that is new to its place is thrown; the one that kept its place stands
    // and it cries as it comes out of its ball, its own cry, as in a battle (res: the dex its number is read from). 2026-11-22, the owner:
    // "원본 울음소리가 완전히 없어": the court had only the ball's sound
    leads.forEach((sp, slot) => { if (sp && !same && (!ball || before.current[slot] !== sp)) fx.enter(ref.current, slotKey("p1", slot), { ball, cry: ball && res ? () => cry(cryKey(res, sp)) : null }); });
    before.current = leads;
  }, [painted, leads.join("|"), doubles]);
  useLayoutEffect(() => { if (!painted) return; fx.sync(ref.current); if (foeLead && !still("foe", foeLead)) fx.enter(ref.current, slotKey("p2", 0), { ball: false }); }, [painted, foeLead, doubles]);
  useLayoutEffect(() => {
    if (painted && late.current && !reduced()) ref.current?.querySelector(".bs-gl")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.tone, easing: EASE_OUT });
  }, [painted]);
  return (
    <div className="bs-stage" ref={ref} role="img" aria-label={label}>
      <div className="bs-world">
        {/* a floor still to be filled (the opponent not come, a random party not drawn) stands still and empty: no light breathes
            on it (2026-11-24, the almanac: nothing breathes); 참가 대기 is the amber mark and its word on the strip */}
        {painted && foeLead && !awaiting && <SideField side="p2" scene={scene} doubles={false} />}
        {!random && painted && <SideField side="p1" scene={scene} own doubles={doubles} line={line} />}
      </div>
      {/* a plate said on the court as it goes dark (a 연승 도전 floor's master, Streak.jsx), outside the camera as in a battle */}
      <div className="bs-over" aria-hidden="true" />
    </div>
  );
}
/* before a battle the arena stands as the battle will stand it (DESIGN.md "Battle", Opening and waiting): the foe's strip, the court,
   our strip, one frame. The foe's party is not known yet, so its six are bare floors; ours are the team chosen, lit on bare floors
   (the battle lights their HP), or six bare floors for a random party. foe: the opponent's name or where it will come from (muted
   until someone is there), foeNote a dim word after it (the computer's level), waiting the amber lamp of 참가 대기. ours: our name,
   or the field it is typed in. */
/* the player's name before a battle or a run: a field on a line always drawn with the edit mark after it, so it never reads as a caption
   (2026-11-09); 배틀 열기 has it on our strip, 도전의 탑 over its key. Enter does what the key does */
export function NameField({ id, value, onChange, onEnter, error = "" }) {
  return <label className="bt-name-field"><input id={id} className="bt-name" aria-label={t("내 이름")} value={value} maxLength={20} autoComplete="nickname" enterKeyHint="go" placeholder={t("내 이름")}
    aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
    onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); onEnter?.(); } }} /><Icon n="edit" size={16} /></label>;
}
export const NameError = ({ id, children }) => <p className="q-error t12 bt-name-error" id={`${id}-error`} role="alert"><Bang />{children}</p>;

/* the strips are the lobby's menu (2026-11-18, the owner's draft B, "무대가 메뉴"): onFoe makes the foe's strip a key that opens what
   is chosen of the match (상대, 난이도, 형식), onOurs makes our party a key that opens the parties (규정, the random party, the saved
   teams). Nothing unknown is drawn: no ? on bare floors; the foe's strip says the format (foeWord), ours the random party in words
   (oursWord) or the team's six */
export function LobbyArena({ res, foe, foeNote = "", foeMuted = false, waiting = false, ours, six = [], foeWord = "", oursWord = "", onFoe = null, onOurs = null, children }) {
  const list = six.map(species => ({ species, light: "lit", share: null }));
  const who = <>{waiting && <i className="lamp sig" aria-hidden="true" />}<b className={"bt-trainer" + (foeMuted ? " mute" : "")}>{foe}</b>{foeNote && <span className="bt-who-note">{foeNote}</span>}</>;
  const party = list.length ? <Roster list={list} label={t("내 파티, {0}", [rosterSaid(res, list)])} /> : oursWord ? <span className="bt-strip-word">{oursWord}</span> : null;
  /* the arena lights as one thing with the page (data-rise, motion.js light): its strips stood lit in the first frame beside panels
     still dark, and the court's box stood black for the frame before its picture was drawn (2026-11-10, coming back from a battle) */
  return <div className="bt-arena bt-lobby-arena" data-rise="">
    <div className="bt-strip foe">
      <span className="bt-strip-row">
        {onFoe ? <button type="button" className="bt-who bt-strip-key" onClick={onFoe} aria-haspopup="dialog" aria-label={t("상대 바꾸기, {0} {1} {2}", [foe, foeNote, foeWord])}>
          {foeWord && <span className="bt-strip-word">{foeWord}</span>}{who}<Icon n="chevr" size={16} /></button>
          : <span className="bt-who">{who}</span>}
        {!onFoe && foeWord && <span className="bt-strip-word">{foeWord}</span>}
      </span>
    </div>
    {children}
    <div className="bt-strip own">
      <span className="bt-strip-row">
        {ours}
        {onOurs ? <button type="button" className="bt-strip-key bt-party-key" onClick={onOurs} aria-haspopup="dialog" aria-label={t("파티 바꾸기, {0}", [list.length ? rosterSaid(res, list) : oursWord])}>
          {party}<Icon n="chevr" size={16} /></button> : party}
      </span>
    </div>
  </div>;
}

/* ---------- a Pokémon's sheet: what the games and Showdown let a player look up mid-battle ---------- */
const STAT_KEYS = ["hp", "atk", "def", "spa", "spd", "spe"];
/* The sheet reads in the order a player asks (DESIGN.md "Battle", A Pokémon's sheet): how it stands (the Pokémon on its floor, its
   types, HP large with its bar and status), what it can do (its moves as the type-coloured keys of the party cards, with the PP it
   has left, and a muted cell for each move not yet seen), what it carries (특성, 도구), how strong it is (base stats as bars, the
   stage's changes beside them, the Lv50 speed range), and what hits it (약점 and 무효 as type tags). Lit is what is known, dim what
   is not. */
const STAT_SHORT = k => (k === "hp" ? "HP" : STAT[k]);
function MonInfo({ res, mon, own, who = "", onClose }) {
  if (!mon) return null;
  const dex = res.detail.pokedex[toID(mon.species)] || {};
  const types = currentTypes(res, mon);
  const weak = defensiveMatchups(types);
  const typeTag = t => <TypeMark key={t} id={toID(t)} label={res.text.types[t] || t} />;
  const abilityName = a => res.text.abilities[toID(a)]?.name || a;
  const [lo, hi] = dex.baseStats ? statRange(dex.baseStats.spe, "spe") : [0, 0];
  const share = mon.maxhp ? mon.hp / mon.maxhp : 0;
  const hp = own && mon.maxhp !== 100 ? `${mon.hp}/${mon.maxhp}` : `${Math.max(mon.hp > 0 ? 1 : 0, Math.round(share * 100))}%`;
  const status = mon.status && mon.status !== "fnt" ? mon.status : "";
  const moves = mon.moves.slice(0, 4);
  const unseen = own ? 0 : 4 - moves.length;
  const boosts = Object.entries(mon.boosts || {}).filter(([, v]) => v);
  const effects = (mon.volatiles || []).filter(v => !HIDDEN_VOLATILES.has(v));
  const mark = k => { const v = mon.boosts?.[k]; return v ? <span className={"bt-mark " + (v > 0 ? "up" : "down")}>{multiplier(k, v)}</span> : null; };
  return (
    <Modal title={who ? WATCHED.mon(who, nameOf(res, mon.species)) : `${own ? "" : t("상대 ||Opposing ")}${nameOf(res, mon.species)}`} onClose={onClose}>
      <div className="bt-info">
        <div className="pn stand bt-info-hero">
          <span className="floor" />
          <Mon src={spriteUrl(mon.species)} className="bt-info-mon" onError={onSpriteError()} />
          <span className="bt-info-id">
            <span className="tb-types">{types.map(typeTag)}</span>
            <span className="t12 dim">{[t("Lv{0}", [mon.level || 50]), mon.gender === "M" ? t("수컷") : mon.gender === "F" ? t("암컷") : ""].filter(Boolean).join(sep())}</span>
          </span>
          <span className="bt-info-hp">
            {status && <span className={`bt-st type-${STATUS_TYPE[status] || "normal"}`}>{STATUS[status]}</span>}
            <b>{mon.fainted ? t("쓰러짐") : <Hp of={hp} />}</b>
          </span>
          <span className="bt-info-bar"><Gauge share={share} /></span>
        </div>

        <section className="bt-info-block" aria-label={own ? t("기술") : t("보인 기술")}>
          <span className="t12 dim">{own ? t("기술") : t("보인 기술 {0}/4", [moves.length])}</span>
          <div className="bt-info-moves">
            {moves.map(m => {
              const data = res.detail.moves[toID(m)] || {}, max = maxPP(res, m), used = mon.ppUsed?.[toID(m)] || 0;
              return <MoveRow key={m} res={res} type={data.type || "Normal"} name={res.text.moves[toID(m)]?.name || m} pp={max && `${Math.max(0, max - used)}/${max}`} />;
            })}
            {Array.from({ length: unseen }, (_, i) => <span key={`u${i}`} className="bt-info-unseen">{t("모름")}</span>)}
          </div>
        </section>

        <div className="bt-info-facts">
          <span className="pn"><small>{t("특성")}</small><b className={mon.ability ? "" : "unknown"}>{mon.ability ? abilityName(mon.ability) : (lang() === "en" ? new Intl.ListFormat("en", { type: "disjunction" }).format((dex.abilities || []).map(abilityName)) : (dex.abilities || []).map(abilityName).join(t(" 또는 ")))}</b></span>
          <span className="pn"><small>{t("도구")}</small><b className={mon.item ? "" : "unknown"}>{mon.item ? res.text.items[toID(mon.item)]?.name || mon.item : t("모름")}</b></span>
        </div>

        {dex.baseStats && <section className="bt-info-block" aria-label={t("종족값")}>
          <span className="t12 dim">{t("종족값")}</span>
          <div className="pn bt-info-stats">
            {STAT_KEYS.map(k => <span key={k} className="bt-info-stat">
              <small>{STAT_SHORT(k)}</small>
              <Bar value={dex.baseStats[k] / 200} />
              <b>{dex.baseStats[k]}</b>
              <span className="bt-info-stat-side">{k === "spe" ? <>{mark(k)}<span className="t12 dim">{t("{0}~{1}||range", [lo, hi])}</span></> : mark(k)}</span>
            </span>)}
          </div>
        </section>}

        {(boosts.some(([k]) => k === "accuracy" || k === "evasion") || effects.length > 0) && <div className="bt-info-tags">
          {boosts.filter(([k]) => k === "accuracy" || k === "evasion").map(([k, v]) => <span key={k} className={"bt-mark " + (v > 0 ? "up" : "down")}>{`${STAT[k]} ${multiplier(k, v)}`}</span>)}
          {effects.map(v => <span key={v} className="bt-mark">{effectWord(res, v)}</span>)}
        </div>}

        {(["4", "2", "0"].some(m => weak[m]?.length)) && <section className="bt-info-block" aria-label={t("상성")}>
          <span className="t12 dim">{t("받는 상성")}</span>
          <div className="stack bt-info-match">
            {[["4", t("약점 ×4")], ["2", t("약점 ×2")], ["0", t("무효||Immune")]].map(([m, label]) => weak[m]?.length > 0 && <span key={m} className="pn">
              <small>{label}</small><span className="tb-types">{weak[m].map(typeTag)}</span>
            </span>)}
          </div>
        </section>}
      </div>
    </Modal>
  );
}
