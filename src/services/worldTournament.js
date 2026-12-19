// 월드 토너먼트 상태 머신, 64강(6라운드) Bo1 대진표, 드래프트·세팅 루프, 로컬 순위표 추상화 레이어.
// - 64강 / 32강 / 16강 / 8강 / 4강 / 결승: Bo1 단판 승부, 매 판 4대 기믹(메가진화/Z기술/다이맥스/테라스탈) 전부 활성화
// - 66 National Dex 드래프트 → 챔피언십 엔트리 세팅 → 64강 브래킷 → VS 페이스오프 → 배틀 → 우승 대관식 (초기 엔트리 고정)
// - 로컬 저장소 인터페이스를 유지해 추후 Supabase SQL + 칭호 지급으로 교체 가능하게 둔다.
import { createScoutingReport, ingestScoutingLog } from "./battleScouting.js";
import { WORLD_TRAINERS, adaptTeamForGimmick } from "./worldTournamentRoster.js";
import { CORE_POOL, ZMOVE_POOL, assembleDraftTeam, buildTournamentDraft } from "./worldTournamentDraft.js";
import { toID } from "./battleLog.js";
import { shuffle } from "./textId.js";
import { readStorageJson, removeStorageKey, writeStorageJson } from "./localJson.js";
import { getGuestToken, hasGuestToken } from "./battleIdentity.js";

const COMPOUND_BASE_SPECIES = new Set(["hooh", "porygonz", "jangmoo", "hakamoo", "kommoo", "tapukoko", "tapulele", "tapubulu", "tapufini", "chienpao", "tinglu", "chiyu", "wochien", "mrmime", "mrrime", "typenull"]);
export function baseSpeciesId(species) {
  const full = toID(species);
  if (!full) return "";
  if (COMPOUND_BASE_SPECIES.has(full)) return full;
  return toID(String(species || "").split("-")[0]);
}

export const ALL_GIMMICKS = ["mega", "zmove", "dynamax", "terastallize"];

export const TOURNAMENT_RUN_KEY = "ypl-battle:world-tournament:run:v4";
export const TOURNAMENT_BOARD_KEY = "ypl-battle:world-tournament:board:v1";
export const WORLD_TOURNAMENT_TITLE = "월드 챔피언"; // i18n-keep: 명예의 전당 칭호 연동 키
export const worldTournamentGrantId = season => `world-tournament:${String(season || "s1")}`;

export const TOURNAMENT_ROUNDS = [
  { id: "r64", labelKey: "64강", winsNeeded: 1, fearless: false, tier: 1 }, // i18n-keep: t()에 넘기는 번역 키
  { id: "r32", labelKey: "32강", winsNeeded: 1, fearless: false, tier: 1 }, // i18n-keep: t()에 넘기는 번역 키
  { id: "r16", labelKey: "16강", winsNeeded: 1, fearless: false, tier: 2 }, // i18n-keep: t()에 넘기는 번역 키
  { id: "qf", labelKey: "8강", winsNeeded: 1, fearless: false, tier: 2 }, // i18n-keep: t()에 넘기는 번역 키
  { id: "sf", labelKey: "4강", winsNeeded: 1, fearless: false, tier: 3 }, // i18n-keep: t()에 넘기는 번역 키
  { id: "final", labelKey: "결승", winsNeeded: 1, fearless: false, tier: 3 }, // i18n-keep: t()에 넘기는 번역 키
];

/* shuffle imported from ./textId.js */

export function trainerById(id) {
  return WORLD_TRAINERS.find(t => t.id === id) || WORLD_TRAINERS[0];
}

// 64강(6라운드) 토너먼트 대진표 생성:
// 예선 블록(64강 Tier 1 → 32강 Tier 1 → 16강 Tier 2) → 결선(8강 Tier 2 → 4강 Tier 3 → 결승 Tier 3)
export function buildBracket(rng = Math.random) {
  const t1 = shuffle(WORLD_TRAINERS.filter(t => t.tier === 1), rng);
  const t2 = shuffle(WORLD_TRAINERS.filter(t => t.tier === 2), rng);
  const t3 = shuffle(WORLD_TRAINERS.filter(t => t.tier === 3), rng);

  const p = { kind: "player" };
  const slot = id => ({ kind: "trainer", id });

  const opponents = [
    t1[0].id, // 64강
    t1[1].id, // 32강
    t2[0].id, // 16강
    t2[1].id, // 8강
    t3[0].id, // 4강
    t3[1].id, // 결승
  ];

  return {
    opponents,
    qfOpponentId: t2[1].id,
    sfOpponentId: t3[0].id,
    finalOpponentId: t3[1].id,
    matches: {
      early: {
        r64: [
          { a: p, b: slot(t1[0].id), winner: null },
          { a: slot(t1[1].id), b: slot(t1[2].id), winner: null },
          { a: slot(t2[0].id), b: slot(t1[3].id), winner: null },
          { a: slot(t1[4].id), b: slot(t1[5].id), winner: null },
        ],
        r32: [
          { a: null, b: null, winner: null },
          { a: null, b: null, winner: null },
        ],
        r16: { a: null, b: null, winner: null },
      },
      finals: {
        qf: [
          { a: p, b: slot(t2[1].id), winner: null },
          { a: slot(t3[0].id), b: slot(t2[2].id), winner: null },
          { a: slot(t3[1].id), b: slot(t2[3].id), winner: null },
          { a: slot(t3[2].id), b: slot(t2[4].id), winner: null },
        ],
        sf: [
          { a: null, b: null, winner: null },
          { a: null, b: null, winner: null },
        ],
        final: { a: null, b: null, winner: null },
      },
    },
  };
}

function cloneBracket(bracket) {
  return JSON.parse(JSON.stringify(bracket));
}

function advanceBracketAfterWin(bracket, roundIndex) {
  if (!bracket?.matches) return bracket;
  const next = cloneBracket(bracket);
  const { early, finals } = next.matches;
  const playerSlot = { kind: "player" };

  if (roundIndex === 0) {
    early.r64[0].winner = playerSlot;
    early.r64[1].winner = early.r64[1].a; // t1[1]
    early.r64[2].winner = early.r64[2].a; // t2[0]
    early.r64[3].winner = early.r64[3].a; // t1[4]
    early.r32[0] = { a: playerSlot, b: early.r64[1].winner, winner: null };
    early.r32[1] = { a: early.r64[2].winner, b: early.r64[3].winner, winner: null };
  } else if (roundIndex === 1) {
    early.r32[0].winner = playerSlot;
    early.r32[1].winner = early.r32[1].a; // t2[0]
    early.r16 = { a: playerSlot, b: early.r32[1].winner, winner: null };
  } else if (roundIndex === 2) {
    early.r16.winner = playerSlot;
  } else if (roundIndex === 3) {
    finals.qf[0].winner = playerSlot;
    finals.qf[1].winner = finals.qf[1].a; // t3[0]
    finals.qf[2].winner = finals.qf[2].a; // t3[1]
    finals.qf[3].winner = finals.qf[3].a; // t3[2]
    finals.sf[0] = { a: playerSlot, b: finals.qf[1].winner, winner: null };
    finals.sf[1] = { a: finals.qf[2].winner, b: finals.qf[3].winner, winner: null };
  } else if (roundIndex === 4) {
    finals.sf[0].winner = playerSlot;
    finals.sf[1].winner = finals.sf[1].a; // t3[1]
    finals.final = { a: playerSlot, b: finals.sf[1].winner, winner: null };
  } else if (roundIndex === 5) {
    finals.final.winner = playerSlot;
  }
  return next;
}

function markBracketLoss(bracket, roundIndex, opponentId) {
  if (!bracket?.matches) return bracket;
  const next = cloneBracket(bracket);
  const { early, finals } = next.matches;
  const foeSlot = { kind: "trainer", id: opponentId };
  if (roundIndex === 0) early.r64[0].winner = foeSlot;
  else if (roundIndex === 1) early.r32[0].winner = foeSlot;
  else if (roundIndex === 2) early.r16.winner = foeSlot;
  else if (roundIndex === 3) finals.qf[0].winner = foeSlot;
  else if (roundIndex === 4) finals.sf[0].winner = foeSlot;
  else if (roundIndex === 5) finals.final.winner = foeSlot;
  return next;
}

export function currentRoundSpec(run) {
  return TOURNAMENT_ROUNDS[run?.roundIndex ?? 0] || TOURNAMENT_ROUNDS[0];
}

export function currentOpponent(run) {
  const idx = run?.roundIndex ?? 0;
  const b = run?.bracket;
  if (!b) return WORLD_TRAINERS[0];
  const id = b.opponents?.[idx] || (idx <= 3 ? b.qfOpponentId : idx === 4 ? b.sfOpponentId : b.finalOpponentId);
  return trainerById(id);
}

export function createTournamentRun({ playerName = "P1", playerTeam = null, draft = null, teamId = "", rng = Math.random }) {
  const bracket = buildBracket(rng);
  const hasTeam = Array.isArray(playerTeam) && playerTeam.length > 0;
  const builtDraft = hasTeam ? null : (draft || buildTournamentDraft(rng));
  return {
    id: `wt-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    playerName: String(playerName || "P1"),
    teamId,
    draft: builtDraft,
    draftPicks: builtDraft ? Array(builtDraft.length).fill("") : [],
    playerTeam: hasTeam ? playerTeam.map(m => ({ ...m, level: 50, dynamaxLevel: 0 })) : [],
    bracket,
    roundIndex: 0, // 0: 8강, 1: 4강, 2: 결승
    phase: hasTeam ? "bracket" : "draft", // "draft" | "bracket" | "vs" | "battle" | "reward" | "result"
    status: "active", // "active" | "won" | "lost"
    p1Score: 0,
    p2Score: 0,
    p1LockedGimmicks: [],
    p2LockedGimmicks: [],
    scouting: createScoutingReport(),
    reward: null,
    currentSet: null,
    totalTurns: 0,
    setsPlayed: 0,
    history: [],
  };
}

export function pickDraftSlot(run, slotIndex, species) {
  if (!run || run.phase !== "draft" || !Array.isArray(run.draft)) return run;
  if (slotIndex < 0 || slotIndex >= run.draft.length) return run;
  const nextPicks = [...(run.draftPicks || Array(run.draft.length).fill(""))];
  nextPicks[slotIndex] = species;
  return { ...run, draftPicks: nextPicks };
}

export function confirmTournamentDraft(run, builtTeam = null) {
  if (!run || run.phase !== "draft" || !Array.isArray(run.draft)) return run;
  if ((run.draftPicks || []).some(p => !p)) throw new Error("6마리를 모두 선택해야 합니다."); // i18n-keep: 서비스 도메인 검증 오류
  const playerTeam = Array.isArray(builtTeam) && builtTeam.length === 6
    ? builtTeam.map(m => ({ ...m, level: 50, dynamaxLevel: 0 }))
    : assembleDraftTeam(run.draft, run.draftPicks);
  return {
    ...run,
    playerTeam,
    phase: "setup",
  };
}

export function openTournamentSetup(run) {
  if (!run || run.status !== "active" || !run.playerTeam?.length) return run;
  return { ...run, phase: "setup" };
}

export function confirmTournamentSetup(run, updatedTeam = null) {
  if (!run || run.status !== "active") return run;
  const playerTeam = Array.isArray(updatedTeam) && updatedTeam.length === 6
    ? updatedTeam.map(m => ({ ...m, level: 50, dynamaxLevel: 0 }))
    : run.playerTeam;
  return {
    ...run,
    playerTeam,
    phase: "bracket",
  };
}

export function enterVsFaceoff(run) {
  if (!run || run.status !== "active") return run;
  return { ...run, phase: "vs" };
}

export function startTournamentSet(run, { playerTeam, leadIndex = 0 } = {}) {
  if (!run || run.status !== "active") throw new Error("not active");
  const foe = currentOpponent(run);

  const p1Allowed = [...ALL_GIMMICKS];
  const p2Allowed = [...ALL_GIMMICKS];

  const orderedPlayerTeam = (playerTeam || run.playerTeam).map(m => ({ ...m, level: 50, dynamaxLevel: 0 }));
  if (leadIndex > 0 && leadIndex < orderedPlayerTeam.length) {
    const [lead] = orderedPlayerTeam.splice(leadIndex, 1);
    orderedPlayerTeam.unshift(lead);
  }
  const adaptedFoeTeam = adaptTeamForGimmick(foe, p2Allowed, 0);

  return {
    ...run,
    playerTeam: orderedPlayerTeam,
    phase: "battle",
    currentSet: {
      setNumber: run.p1Score + run.p2Score + 1,
      p1Gimmick: "all",
      p2Gimmick: "all",
      p1Allowed,
      p2Allowed,
      p1Team: orderedPlayerTeam,
      p2Team: adaptedFoeTeam,
    },
  };
}

export function buildReinforceChoices(playerTeam = [], rng = Math.random) {
  const owned = new Set((playerTeam || []).map(m => baseSpeciesId(m.species)));
  const pool = [...CORE_POOL, ...ZMOVE_POOL].filter(m => !owned.has(baseSpeciesId(m.species)));
  const picked = [];
  const seenBase = new Set();
  for (const m of shuffle(pool, rng)) {
    const base = baseSpeciesId(m.species);
    if (seenBase.has(base)) continue;
    seenBase.add(base);
    picked.push({ ...m, moves: [...m.moves], evs: { ...m.evs }, level: 50, dynamaxLevel: 0 });
    if (picked.length >= 3) break;
  }
  return picked;
}

export function applyReinforcement(run, chosenMember = null, replaceIndex = -1) {
  if (!run || run.status !== "active") return run;
  let playerTeam = run.playerTeam || [];
  if (chosenMember && replaceIndex >= 0 && replaceIndex < playerTeam.length) {
    const chosenBase = baseSpeciesId(chosenMember.species);
    const conflict = playerTeam.some((m, i) => i !== replaceIndex && baseSpeciesId(m.species) === chosenBase);
    if (conflict) return run;
    playerTeam = playerTeam.map((m, i) => (i === replaceIndex ? { ...chosenMember, level: 50, dynamaxLevel: 0 } : m));
  }
  return {
    ...run,
    playerTeam,
    reinforceChoices: null,
    phase: "bracket",
  };
}

export function finishTournamentSet(run, { winner, turns = 0, p1Log = "" }) {
  if (!run || !run.currentSet) return run;
  const spec = currentRoundSpec(run);
  const foe = currentOpponent(run);
  const nextScouting = ingestScoutingLog(run.scouting, p1Log, "p2");
  const totalTurns = (run.totalTurns || 0) + Math.max(0, Number(turns) || 0);
  const setsPlayed = (run.setsPlayed || 0) + 1;

  // 무승부는 패배로 처리하지 않고 현재 라운드를 유지한 채 브래킷으로 복귀한다.
  if (winner === "tie") {
    return {
      ...run,
      scouting: nextScouting,
      totalTurns,
      setsPlayed,
      phase: "bracket",
      lastSetResult: { winner: "tie", turns },
      currentSet: null,
    };
  }

  const p1Won = winner === "p1";
  const p1Score = run.p1Score + (p1Won ? 1 : 0);
  const p2Score = run.p2Score + (p1Won ? 0 : 1);

  if (p1Won) {
    const history = [...run.history, { roundId: spec.id, opponentId: foe.id, p1Score, p2Score, winner: "p1", turns }];
    const bracket = advanceBracketAfterWin(run.bracket, run.roundIndex);
    if (run.roundIndex >= TOURNAMENT_ROUNDS.length - 1) {
      return {
        ...run,
        bracket,
        p1Score,
        p2Score,
        scouting: nextScouting,
        totalTurns,
        setsPlayed,
        history,
        phase: "result",
        status: "won",
        completedAt: new Date().toISOString(),
        lastSetResult: { winner: "p1", turns },
        currentSet: null,
      };
    }
    const nextRound = Math.min(TOURNAMENT_ROUNDS.length - 1, (run.roundIndex || 0) + 1);
    const hitQuarterFinals = run.roundIndex === 2;
    return {
      ...run,
      bracket,
      roundIndex: nextRound,
      p1Score: 0,
      p2Score: 0,
      scouting: createScoutingReport(),
      totalTurns,
      setsPlayed,
      history,
      phase: hitQuarterFinals ? "reinforce" : "bracket",
      reinforceChoices: hitQuarterFinals ? buildReinforceChoices(run.playerTeam) : null,
      reward: null,
      lastSetResult: { winner: "p1", turns, roundCleared: spec.id },
      currentSet: null,
    };
  }

  const history = [...run.history, { roundId: spec.id, opponentId: foe.id, p1Score, p2Score, winner: "p2", turns }];
  const bracket = markBracketLoss(run.bracket, run.roundIndex, foe.id);
  return {
    ...run,
    bracket,
    p1Score,
    p2Score,
    scouting: nextScouting,
    totalTurns,
    setsPlayed,
    history,
    phase: "result",
    status: "lost",
    completedAt: new Date().toISOString(),
    lastSetResult: { winner: "p2", turns },
    currentSet: null,
  };
}

// =========================================================================
// 로컬 저장소 및 순위표(추후 Supabase RPC로 교체 가능한 추상화)
// =========================================================================
export function readTournamentRun(storage = globalThis.localStorage) {
  try { return JSON.parse(storage?.getItem(TOURNAMENT_RUN_KEY) || "null"); } catch { return null; }
}

export function saveTournamentRun(run, storage = globalThis.localStorage) {
  if (run) writeStorageJson(TOURNAMENT_RUN_KEY, run, storage);
  else removeStorageKey(TOURNAMENT_RUN_KEY, storage);
}

export function readTournamentBoard(storage = globalThis.localStorage) {
  const raw = readStorageJson(TOURNAMENT_BOARD_KEY, [], storage);
  return Array.isArray(raw) ? raw : [];
}

export function recordTournamentChampion(run, storage = globalThis.localStorage) {
  if (!run || run.status !== "won") return readTournamentBoard(storage);
  const board = readTournamentBoard(storage);
  const name = run.playerName || "P1";
  const existing = board.find(r => r.trainer_name === name);
  if (existing) {
    existing.titles = (existing.titles || 0) + 1;
    existing.best_turns = existing.best_turns ? Math.min(existing.best_turns, run.totalTurns) : run.totalTurns;
    existing.updated_at = run.completedAt || new Date().toISOString();
  } else {
    board.push({
      trainer_name: name,
      titles: 1,
      best_turns: run.totalTurns || 0,
      updated_at: run.completedAt || new Date().toISOString(),
      mine: true,
    });
  }
  board.sort((a, b) => (b.titles - a.titles) || ((a.best_turns || 999) - (b.best_turns || 999)));
  try { storage?.setItem(TOURNAMENT_BOARD_KEY, JSON.stringify(board.slice(0, 50))); } catch { /* ignore */ }
  return board;
}

function supabaseEnv() {
  const url = typeof import.meta !== "undefined" ? import.meta.env?.VITE_SUPABASE_URL : "";
  const key = typeof import.meta !== "undefined" ? import.meta.env?.VITE_SUPABASE_ANON_KEY : "";
  return url && key ? { url: url.replace(/\/?$/, "/"), key } : null;
}

export async function fetchTournamentBoard(storage = globalThis.localStorage) {
  const local = readTournamentBoard(storage);
  const env = supabaseEnv();
  if (!env) return local;
  try {
    const { token: visitorAccessToken } = await import("./visitorAuth.js").catch(() => ({ token: async () => null }));
    const accessToken = await visitorAccessToken().catch(() => null);
    const hasGuest = hasGuestToken(storage);
    const call = body => fetch(new URL("rest/v1/rpc/wt_board", env.url), {
      method: "POST",
      headers: { apikey: env.key, Authorization: `Bearer ${accessToken || env.key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout?.(5000),
    });
    let res = await call(hasGuest ? { p_guest_token: getGuestToken(storage) } : {});
    if (!res.ok && hasGuest && res.status === 404) res = await call({});
    if (!res.ok) return local;
    const rows = await res.json();
    if (!Array.isArray(rows) || !rows.length) return local;
    const myNames = new Set(local.filter(r => r.mine).map(r => r.trainer_name));
    return rows.map(r => ({
      trainer_name: r.trainer_name,
      titles: Number(r.titles || 0),
      best_turns: Number(r.best_turns || 0),
      updated_at: r.updated_at,
      mine: Boolean(r.mine) || myNames.has(r.trainer_name),
    }));
  } catch {
    return local;
  }
}

export async function submitTournamentChampion(run, storage = globalThis.localStorage) {
  const local = recordTournamentChampion(run, storage);
  const env = supabaseEnv();
  if (!env || !run || run.status !== "won") return local;
  try {
    const { token: visitorAccessToken } = await import("./visitorAuth.js").catch(() => ({ token: async () => null }));
    const accessToken = await visitorAccessToken().catch(() => null);
    const res = await fetch(new URL("rest/v1/rpc/wt_record_champion", env.url), {
      method: "POST",
      headers: { apikey: env.key, Authorization: `Bearer ${accessToken || env.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_trainer_name: String(run.playerName || "P1").slice(0, 24),
        p_total_turns: Math.max(1, Number(run.totalTurns) || 1),
        p_team_species: (run.playerTeam || []).map(m => m.species),
        p_guest_token: getGuestToken(storage),
      }),
      signal: AbortSignal.timeout?.(5000),
    });
    if (!res.ok) return local;
  } catch { /* SQL 미적용 또는 오프라인 시 로컬 기록으로 폴백 */ }
  return local;
}
