// 월드 토너먼트 상태 머신, 대진표 생성, 로컬 기록 및 순위표 추상화 레이어.
// - 8강 / 4강: Bo3 기믹 피어리스 (세트마다 4대 기믹 중 1개 선택, 사용 기믹은 해당 매치 남은 세트 잠금)
// - 결승: Bo1 리미트 해제 (한 세트에서 4대 기믹 모두 사용 가능)
// - 1단계는 localStorage에 기록을 저장하되, 추후 Supabase SQL + 칭호 지급으로 교체할 수 있게 인터페이스를 분리한다.
import { createScoutingReport, ingestScoutingLog } from "./battleScouting.js";
import { WORLD_TRAINERS, adaptTeamForGimmick } from "./worldTournamentRoster.js";

export const ALL_GIMMICKS = ["mega", "zmove", "dynamax", "terastallize"];

function chooseAiGimmick(trainer, remainingGimmicks = ALL_GIMMICKS) {
  if (!remainingGimmicks.length) return "terastallize";
  const hasMega = Object.values(trainer.gimmickItems || {}).some(g => g.mega);
  const hasZ = Object.values(trainer.gimmickItems || {}).some(g => g.zmove);
  const order = ["mega", "terastallize", "dynamax", "zmove"];
  for (const g of order) {
    if (!remainingGimmicks.includes(g)) continue;
    if (g === "mega" && !hasMega) continue;
    if (g === "zmove" && !hasZ && remainingGimmicks.length > 1) continue;
    return g;
  }
  return remainingGimmicks[0];
}

export const TOURNAMENT_RUN_KEY = "ypl-battle:world-tournament:run:v1";
export const TOURNAMENT_BOARD_KEY = "ypl-battle:world-tournament:board:v1";
export const WORLD_TOURNAMENT_TITLE = "월드 챔피언"; // i18n-keep: 명예의 전당 칭호 연동 키
export const worldTournamentGrantId = season => `world-tournament:${String(season || "s1")}`;

export const TOURNAMENT_ROUNDS = [
  { id: "qf", labelKey: "8강", winsNeeded: 2, fearless: true, tier: 1 }, // i18n-keep: t()에 넘기는 번역 키
  { id: "sf", labelKey: "4강", winsNeeded: 2, fearless: true, tier: 2 }, // i18n-keep: t()에 넘기는 번역 키
  { id: "final", labelKey: "결승", winsNeeded: 1, fearless: false, tier: 3 }, // i18n-keep: t()에 넘기는 번역 키
];

function shuffle(list, rng = Math.random) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function trainerById(id) {
  return WORLD_TRAINERS.find(t => t.id === id) || WORLD_TRAINERS[0];
}

// 8인 토너먼트 대진표 생성: 8강(Tier 1) → 4강(Tier 2) → 결승(Tier 3 챔피언) 순차 해금 구조
export function buildBracket(rng = Math.random) {
  const t1 = shuffle(WORLD_TRAINERS.filter(t => t.tier === 1), rng);
  const t2 = shuffle(WORLD_TRAINERS.filter(t => t.tier === 2), rng);
  const t3 = shuffle(WORLD_TRAINERS.filter(t => t.tier === 3), rng);

  // 왼쪽 브래킷: [플레이어 vs t1[0]], [t2[0] vs t1[1]] -> 4강에서 플레이어 vs t2[0]
  // 오른쪽 브래킷: [t3[0] vs t1[2]], [t2[1] vs t1[3]] -> 결승에서 플레이어 vs t3[0]
  return {
    qfOpponentId: t1[0].id,
    sfOpponentId: t2[0].id,
    finalOpponentId: t3[0].id,
    slots: [
      { kind: "player" },
      { kind: "trainer", id: t1[0].id },
      { kind: "trainer", id: t2[0].id },
      { kind: "trainer", id: t1[1].id },
      { kind: "trainer", id: t3[0].id },
      { kind: "trainer", id: t1[2].id },
      { kind: "trainer", id: t2[1].id },
      { kind: "trainer", id: t1[3].id },
    ],
  };
}

export function currentRoundSpec(run) {
  return TOURNAMENT_ROUNDS[run?.roundIndex ?? 0] || TOURNAMENT_ROUNDS[0];
}

export function currentOpponent(run) {
  const idx = run?.roundIndex ?? 0;
  const b = run?.bracket;
  if (!b) return WORLD_TRAINERS[0];
  const id = idx === 0 ? b.qfOpponentId : idx === 1 ? b.sfOpponentId : b.finalOpponentId;
  return trainerById(id);
}

export function createTournamentRun({ playerName = "P1", playerTeam, teamId = "", rng = Math.random }) {
  const bracket = buildBracket(rng);
  return {
    id: `wt-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
    playerName: String(playerName || "P1"),
    teamId,
    playerTeam: (playerTeam || []).map(m => ({ ...m, level: 50, dynamaxLevel: 0 })),
    bracket,
    roundIndex: 0, // 0: 8강, 1: 4강, 2: 결승
    phase: "sideboard", // "sideboard" | "battle" | "result"
    status: "active", // "active" | "won" | "lost"
    p1Score: 0,
    p2Score: 0,
    p1LockedGimmicks: [],
    p2LockedGimmicks: [],
    scouting: createScoutingReport(),
    currentSet: null,
    totalTurns: 0,
    setsPlayed: 0,
    history: [], // [{ roundId, opponentId, p1Score, p2Score, winner }]
  };
}

export function startTournamentSet(run, { playerTeam, playerGimmick = null, leadIndex = 0 }) {
  if (!run || run.status !== "active") throw new Error("not active");
  const spec = currentRoundSpec(run);
  const foe = currentOpponent(run);

  let p1Allowed;
  let p2Allowed;
  let chosenP1 = playerGimmick;
  let chosenP2 = null;

  if (spec.fearless) {
    const p1Avail = ALL_GIMMICKS.filter(g => !run.p1LockedGimmicks.includes(g));
    if (!chosenP1 || !p1Avail.includes(chosenP1)) {
      throw new Error("gimmick locked");
    }
    const p2Avail = ALL_GIMMICKS.filter(g => !run.p2LockedGimmicks.includes(g));
    chosenP2 = chooseAiGimmick(foe, p2Avail);
    p1Allowed = [chosenP1];
    p2Allowed = [chosenP2];
  } else {
    // 결승전 리미트 해제: 4대 기믹 모두 사용 가능
    p1Allowed = [...ALL_GIMMICKS];
    p2Allowed = [...ALL_GIMMICKS];
    chosenP1 = "all";
    chosenP2 = "all";
  }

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
      p1Gimmick: chosenP1,
      p2Gimmick: chosenP2,
      p1Allowed,
      p2Allowed,
      p1Team: orderedPlayerTeam,
      p2Team: adaptedFoeTeam,
    },
  };
}

export function finishTournamentSet(run, { winner, turns = 0, p1Log = "" }) {
  if (!run || !run.currentSet) return run;
  const spec = currentRoundSpec(run);
  const foe = currentOpponent(run);
  const nextScouting = ingestScoutingLog(run.scouting, p1Log, "p2");
  const totalTurns = (run.totalTurns || 0) + Math.max(0, Number(turns) || 0);
  const setsPlayed = (run.setsPlayed || 0) + 1;

  // 무승부(|tie|)는 AI 승리로 처리하지 않고 점수와 기믹 잠금을 유지한 채 재경기 인터미션으로 복귀한다.
  if (winner === "tie") {
    return {
      ...run,
      scouting: nextScouting,
      totalTurns,
      setsPlayed,
      phase: "sideboard",
      lastSetResult: { winner: "tie", turns },
      currentSet: null,
    };
  }

  const p1Won = winner === "p1";
  const p1Score = run.p1Score + (p1Won ? 1 : 0);
  const p2Score = run.p2Score + (p1Won ? 0 : 1);

  const p1LockedGimmicks = spec.fearless && run.currentSet.p1Gimmick !== "all"
    ? [...new Set([...run.p1LockedGimmicks, run.currentSet.p1Gimmick])]
    : run.p1LockedGimmicks;
  const p2LockedGimmicks = spec.fearless && run.currentSet.p2Gimmick !== "all"
    ? [...new Set([...run.p2LockedGimmicks, run.currentSet.p2Gimmick])]
    : run.p2LockedGimmicks;

  // 매치 승리
  if (p1Score >= spec.winsNeeded) {
    const history = [...run.history, { roundId: spec.id, opponentId: foe.id, p1Score, p2Score, winner: "p1" }];
    if (run.roundIndex >= TOURNAMENT_ROUNDS.length - 1) {
      return {
        ...run,
        p1Score,
        p2Score,
        p1LockedGimmicks,
        p2LockedGimmicks,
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
    // 다음 라운드 해금 (4강 또는 결승)
    return {
      ...run,
      roundIndex: run.roundIndex + 1,
      p1Score: 0,
      p2Score: 0,
      p1LockedGimmicks: [],
      p2LockedGimmicks: [],
      scouting: createScoutingReport(),
      totalTurns,
      setsPlayed,
      history,
      phase: "sideboard",
      lastSetResult: { winner: "p1", turns, roundCleared: spec.id },
      currentSet: null,
    };
  }

  // 매치 패배
  if (p2Score >= spec.winsNeeded) {
    const history = [...run.history, { roundId: spec.id, opponentId: foe.id, p1Score, p2Score, winner: "p2" }];
    return {
      ...run,
      p1Score,
      p2Score,
      p1LockedGimmicks,
      p2LockedGimmicks,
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

  // Bo3 다음 세트 사이드보드 인터미션
  return {
    ...run,
    p1Score,
    p2Score,
    p1LockedGimmicks,
    p2LockedGimmicks,
    scouting: nextScouting,
    totalTurns,
    setsPlayed,
    phase: "sideboard",
    lastSetResult: { winner, turns },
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
  try {
    if (run) storage?.setItem(TOURNAMENT_RUN_KEY, JSON.stringify(run));
    else storage?.removeItem(TOURNAMENT_RUN_KEY);
  } catch { /* private mode */ }
}

export function readTournamentBoard(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(TOURNAMENT_BOARD_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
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
