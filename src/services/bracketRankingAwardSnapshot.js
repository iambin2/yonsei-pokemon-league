import { NORMALIZED_BRACKET_RUNTIME_SOURCE } from "./bracketMatchSnapshot.js";

export const RUNTIME_PLACEMENT_AWARD_REASON = "normalized bracket placement";

export const MAX_POINTS = 1000;

// the master league and the 챔피언스 final award points; 루키 리그 and 파이컵 라이트 have none (the owner, 2026-12-24)
const PLACEMENT_POLICY = {
  master: {
    champion: { points_delta: 60, win_delta: 1, runner_up_delta: 0, top4_delta: 0 },
    runner_up: { points_delta: 40, win_delta: 0, runner_up_delta: 1, top4_delta: 0 },
    semifinalist: { points_delta: 20, win_delta: 0, runner_up_delta: 0, top4_delta: 1 },
  },
};

/* 포인트 정책 (2026-11-22, the owner's draft 4 A): the operators may change the points per place from the 운영 page. The table lives in
   site_data (pointPolicy: { individual: { master: { win, ru, sf } } }); App hands it here once it loads, so the record sheet's
   preview and the awards written read the same numbers. Events already recorded keep the points they were given. */
let customTable = null;
export function setPointTable(table) { customTable = table && typeof table === "object" ? table : null; }
const POINT_KEY = { champion: "win", runner_up: "ru", semifinalist: "sf" };
export const DEFAULT_POINT_TABLE = {
  individual: Object.fromEntries(Object.entries(PLACEMENT_POLICY).map(([d, p]) => [d, Object.fromEntries(Object.entries(p).map(([k, v]) => [POINT_KEY[k], v.points_delta]))])),
};
// a team event reads the same table: the points are the team's, and a member's record counts no 우승, 준우승 or 4강 for them
function placementsFor(isTeamEvent, division) {
  const base = PLACEMENT_POLICY[division];
  const custom = customTable?.individual?.[division];
  return Object.fromEntries(Object.entries(base).map(([k, v]) => {
    const n = Number(custom?.[POINT_KEY[k]] ?? NaN);
    return [k, { ...v, ...(isTeamEvent ? { win_delta: 0, runner_up_delta: 0, top4_delta: 0 } : {}),
      points_delta: Number.isFinite(n) && n >= 0 && n <= MAX_POINTS ? n : v.points_delta }];
  }));
}

/* 팀전 (2026-12-24, the owner: "팀원 수로 나누지만, 깔끔한 점수를 위해 진행자가 점수를 상향 혹은 하향 조정할 수 있어"): a place's points are
   divided by that team's own size, to a whole number. The share is where the host starts; what the host leaves in the record sheet is final. */
export function teamMemberPoints(points, size) {
  if (!Number.isInteger(size) || size < 1) throw new Error("팀원 수를 알 수 없어 팀전 포인트를 나눌 수 없습니다."); // i18n-keep: 관리자만 봄
  return Math.round(Number(points) / size);
}

const AWARD_FIELDS = [
  "result_id",
  "player_id",
  "award_kind",
  "points_delta",
  "win_delta",
  "runner_up_delta",
  "top4_delta",
  "counts_series",
  "counts_season",
  "reason",
];

function eventDivision(event) {
  const division = String(event?.division || "").trim().toLowerCase();
  if (division === "other") return null;
  if (["master", "light", "rookie"].includes(division)) return division;

  const eventType = String(event?.event_type || "").trim().toLowerCase();
  if (eventType === "light") return "light";
  if (eventType === "rookie") return "rookie";
  if (eventType === "pokecup") return "master";
  return null;
}

function rankingEnabled(event) {
  const configured = event?.competition_settings?.rankingEnabled;
  return typeof configured === "boolean" ? configured : true;
}

function getPlacementPointPolicy(event, isTeamEvent) {
  if (!event || (isTeamEvent ? !event.is_team_event : event.is_team_event)) {
    return {
      enabled: false,
      division: null,
      reason: isTeamEvent ? "individual_event" : "team_event",
      points: null,
    };
  }

  // 챔피언스 (2026-12-24, the owner: "해당 시즌 점수에만 안 들어가고 통산 점수에는 들어가"): the final gives the master league's points to
  // the series ranking and none to its season's, and the qualifier gives none. Read before the event's own setting: every pair is saved
  // with rankingEnabled=false.
  const champions = String(event.event_type || "").toLowerCase() === "champions";
  if (champions && event.championship_phase !== "final") {
    return { enabled: false, division: null, reason: "champions_qualifier", points: { win: 0, ru: 0, sf: 0 } };
  }

  const division = champions ? "master" : eventDivision(event);
  if (!division) {
    return { enabled: false, division: null, reason: "unsupported_division", points: null };
  }
  // before the event's own setting: an old row may still carry rankingEnabled=true
  if (division !== "master") {
    return { enabled: false, division, reason: division, points: { win: 0, ru: 0, sf: 0 } };
  }
  const placements = placementsFor(isTeamEvent, division);
  const points = {
    win: placements.champion.points_delta,
    ru: placements.runner_up.points_delta,
    sf: placements.semifinalist.points_delta,
  };
  if (!champions && !rankingEnabled(event)) {
    return { enabled: false, division, reason: "ranking_disabled", points, placements };
  }

  return {
    enabled: true,
    countsSeason: !champions,
    division: champions ? null : division,
    reason: null,
    points,
    placements,
  };
}

export function getIndividualPlacementPointPolicy(event) {
  return getPlacementPointPolicy(event, false);
}

export function getTeamPlacementPointPolicy(event) {
  return getPlacementPointPolicy(event, true);
}

// teamPoints: { entryId: points each member gets }, the host's own numbers; a team it does not name gets its share
export function buildEventRankingAwardSnapshot(event, resultRows = [], entryParticipants = [], { teamPoints = {} } = {}) {
  const isTeamEvent = Boolean(event?.is_team_event);
  const policy = isTeamEvent
    ? getTeamPlacementPointPolicy(event)
    : getIndividualPlacementPointPolicy(event);
  if (!policy.enabled) return { skipped: true, reason: policy.reason, rows: [] };

  const runtimeResults = (resultRows || [])
    .filter(row => row?.source === NORMALIZED_BRACKET_RUNTIME_SOURCE);
  const participantsByEntryId = new Map();
  for (const participant of entryParticipants || []) {
    if (!participant?.entry_id) continue;
    const rows = participantsByEntryId.get(participant.entry_id) || [];
    rows.push(participant);
    participantsByEntryId.set(participant.entry_id, rows);
  }

  const placedEntryIds = new Set(runtimeResults.filter(result => result.placement_code !== "placed").map(result => result.entry_id));
  for (const [entryId, points] of Object.entries(teamPoints)) {
    if (!isTeamEvent || !placedEntryIds.has(entryId)) throw new Error("조정한 포인트가 이 대회에서 입상한 팀의 것이 아닙니다."); // i18n-keep: 관리자만 봄
    if (!Number.isInteger(points) || points < 0 || points > MAX_POINTS) throw new Error(`조정한 포인트는 0에서 ${MAX_POINTS} 사이의 정수여야 합니다.`); // i18n-keep: 관리자만 봄
  }

  const rows = runtimeResults.flatMap(result => {
    if (!result?.id || !result?.entry_id) {
      throw new Error("대진표 결과에 랭킹 포인트 연결용 ID 또는 출전 ID가 없습니다."); // i18n-keep: 관리자만 봄
    }

    // 5위 이하는 순위만 남는다: 포인트 정책에 없는 자리다
    if (result.placement_code === "placed") return [];

    const participants = participantsByEntryId.get(result.entry_id) || [];
    if (!isTeamEvent && participants.length !== 1) {
      throw new Error(
        `개인 결과 '${result.id}'의 출전 정보 '${result.entry_id}'에는 출전 선수가 정확히 1명이어야 하지만 ${participants.length}명입니다.` // i18n-keep: 관리자만 봄
      );
    }

    if (isTeamEvent) {
      if (!participants.length) {
        throw new Error(`팀 결과 '${result.id}'의 출전 정보 '${result.entry_id}'에는 출전 선수가 최소 1명이어야 합니다.`); // i18n-keep: 관리자만 봄
      }

      const playerIds = new Set();
      for (const participant of participants) {
        const playerId = participant?.player_id;
        if (!playerId) {
          throw new Error(`팀 결과 '${result.id}'의 출전 선수에 선수 정보가 없습니다.`); // i18n-keep: 관리자만 봄
        }
        if (playerIds.has(playerId)) {
          throw new Error(`팀 결과 '${result.id}'의 출전 정보 '${result.entry_id}'에 선수 '${playerId}'가 중복되어 있습니다.`); // i18n-keep: 관리자만 봄
        }
        playerIds.add(playerId);
      }
    }

    const placement = policy.placements[result.placement_code];
    if (!placement) {
      throw new Error(`지원하지 않는 대진표 입상 결과 '${result.placement_code}'입니다.`); // i18n-keep: 관리자만 봄
    }

    const points = isTeamEvent
      ? teamPoints[result.entry_id] ?? teamMemberPoints(placement.points_delta, participants.length)
      : placement.points_delta;
    return participants.map(participant => ({
      result_id: result.id,
      player_id: participant.player_id,
      award_kind: "placement",
      ...placement,
      points_delta: points,
      counts_series: true,
      counts_season: policy.countsSeason,
      reason: RUNTIME_PLACEMENT_AWARD_REASON,
    }));
  });

  return { skipped: false, reason: null, rows };
}

function awardKey(row) {
  return `${row?.result_id || ""}|${row?.player_id || ""}`;
}

function normalizedValue(field, value) {
  if (["points_delta", "win_delta", "runner_up_delta", "top4_delta"].includes(field)) {
    return Number(value || 0);
  }
  if (["counts_series", "counts_season"].includes(field)) return Boolean(value);
  return value === undefined ? null : value;
}

export function samePlacementAwardValues(left, right) {
  return AWARD_FIELDS.every(field =>
    normalizedValue(field, left?.[field]) === normalizedValue(field, right?.[field])
  );
}

export function buildBracketRankingAwardSyncPlan(existingRows = [], desiredRows = []) {
  const runtimeRows = (existingRows || []).filter(row =>
    row?.source === NORMALIZED_BRACKET_RUNTIME_SOURCE && row?.award_kind === "placement"
  );
  const protectedPlacementRows = (existingRows || []).filter(row =>
    row?.award_kind === "placement" && row?.source !== NORMALIZED_BRACKET_RUNTIME_SOURCE
  );

  const protectedByKey = new Map(protectedPlacementRows.map(row => [awardKey(row), row]));
  const existingByKey = new Map();
  for (const row of runtimeRows) {
    const key = awardKey(row);
    if (!row?.result_id || !row?.player_id) continue;
    if (existingByKey.has(key)) {
      throw new Error(`대진표 입상 랭킹 포인트 '${key}'가 데이터베이스에 중복되어 있습니다.`); // i18n-keep: 관리자만 봄
    }
    existingByKey.set(key, row);
  }

  const desiredKeys = new Set();
  const inserts = [];
  const updates = [];

  for (const desired of desiredRows || []) {
    if (!desired?.result_id || !desired?.player_id) {
      throw new Error("랭킹 포인트 기록에 결과 ID 또는 선수 ID가 없습니다."); // i18n-keep: 관리자만 봄
    }
    if (desired.award_kind && desired.award_kind !== "placement") {
      throw new Error("대진표 랭킹 포인트 기록에는 입상만 포함할 수 있습니다."); // i18n-keep: 관리자만 봄
    }
    if (desired.source && desired.source !== NORMALIZED_BRACKET_RUNTIME_SOURCE) {
      throw new Error("대진표 랭킹 포인트 기록에 다른 출처가 포함되어 있습니다."); // i18n-keep: 관리자만 봄
    }

    const key = awardKey(desired);
    if (desiredKeys.has(key)) {
      throw new Error(`랭킹 포인트 기록에 '${key}'가 중복되어 있습니다.`); // i18n-keep: 관리자만 봄
    }
    desiredKeys.add(key);

    const protectedRow = protectedByKey.get(key);
    if (protectedRow) {
      throw new Error(
        `결과/선수 '${key}'에는 이미 '${protectedRow.source || "unknown"}' 출처의 입상 포인트가 있어 대진표 포인트로 덮어쓸 수 없습니다.` // i18n-keep: 관리자만 봄
      );
    }

    const payload = {
      ...(desired.id ? { id: desired.id } : {}),
      result_id: desired.result_id,
      player_id: desired.player_id,
      award_kind: "placement",
      points_delta: Number(desired.points_delta || 0),
      win_delta: Number(desired.win_delta || 0),
      runner_up_delta: Number(desired.runner_up_delta || 0),
      top4_delta: Number(desired.top4_delta || 0),
      counts_series: Boolean(desired.counts_series),
      counts_season: Boolean(desired.counts_season),
      reason: desired.reason ?? null,
      ...(desired.created_at ? { created_at: desired.created_at } : {}),
    };
    const existing = existingByKey.get(key);
    if (!existing) {
      inserts.push(payload);
    } else if (!samePlacementAwardValues(existing, payload)) {
      updates.push({ id: existing.id, payload });
    }
  }

  const deleteIds = runtimeRows
    .filter(row => row?.id && !desiredKeys.has(awardKey(row)))
    .map(row => row.id);

  return { inserts, updates, deleteIds };
}
