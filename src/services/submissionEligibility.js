import { CUP_RULES } from "../data/index.js";
import { t } from "../i18n/t.js";
import { resolveCanonicalPokemonIdentity, validateTeam } from "./teamBuilderCore.js";

/**
 * Official submission eligibility is intentionally separate from validateTeam().valid.
 * A party may be incomplete (fewer than six Pokémon or fewer than four moves) and
 * still be submitted; only an empty party or an actual legality/identity failure
 * makes it ineligible.
 */
export function validateSubmissionEligibility({
  team = [],
  regulation,
  regulationId,
  cupRuleId,
  assignedTypeId,
  detailData,
  detailStatus,
  legalItems,
  displayPokemon,
} = {}) {
  const members = Array.isArray(team) ? team : [];
  const errors = [];
  const warnings = [];
  const maxTeamSize = Number(regulation?.maxTeamSize || 6);
  const dataReady = Boolean(detailData)
    && (!detailStatus || detailStatus === "ready");

  if (!members.length) errors.push(t("포켓몬을 1마리 이상 선택해 주세요."));
  if (members.length > maxTeamSize) errors.push(t("포켓몬은 최대 {0}마리까지 제출합니다.", [maxTeamSize]));

  if (!dataReady) {
    errors.push(t("파티 적합성을 확인할 수 없습니다. 데이터를 다시 불러온 후 시도해 주세요."));
  }
  if (dataReady && !Array.isArray(legalItems)) {
    errors.push(t("파티 적합성을 확인할 수 없습니다. 사용 가능 도구 데이터를 다시 불러온 후 시도해 주세요."));
  }

  for (const member of members) {
    const name = displayPokemon?.(member?.pokemon) || member?.pokemon?.name || t("알 수 없는 포켓몬");
    if (!member?.pokemon?.name || member.resolutionState === "unresolved") {
      errors.push(t("{0}의 포켓몬 정보를 확인할 수 없습니다.", [name]));
      continue;
    }
    if (dataReady && !resolveCanonicalPokemonIdentity(member, { detailData }).resolved) {
      errors.push(t("{0}의 포켓몬 정보를 확인할 수 없습니다.", [name]));
    }
  }

  if (dataReady && Array.isArray(legalItems) && members.every(member => member?.pokemon?.name)) {
    const validation = validateTeam({
      team: members,
      regulation,
      regulationId,
      cupRuleId,
      assignedTypeId,
      detailData,
      detailStatus: "ready",
      legalItems,
      displayPokemon,
    });
    errors.push(...validation.errors);
  }

  const cupRule = CUP_RULES[cupRuleId] || CUP_RULES.none;
  if (cupRule.kind === "monotype" && !assignedTypeId) {
    errors.push(t("모노타입 챌린지의 타입을 선택해 주세요."));
  }

  if (members.length > 0 && members.length < maxTeamSize) {
    warnings.push(t("포켓몬이 {0}/{1}마리 설정되었습니다. 미완성 상태로도 제출됩니다.", [members.length, maxTeamSize]));
  }
  for (const member of members) {
    const moveCount = Array.isArray(member?.moves) ? member.moves.filter(Boolean).length : 0;
    if (moveCount < 4) warnings.push(t("{0}의 기술이 {1}/4개 설정되었습니다.", [displayPokemon?.(member?.pokemon) || member?.pokemon?.name || t("포켓몬"), moveCount]));
  }

  return {
    eligible: errors.length === 0,
    errors: [...new Set(errors)],
    warnings: [...new Set(warnings)],
  };
}

/* deadline: 대회의 파티 제출 마감(대회 시작). 마감 뒤 제출도 받으므로 운영진이 볼 수 있게 그 시각들을 남긴다. */
export function buildSubmissionStatusRows(registrations = [], submissions = [], deadline = null) {
  const latestByRegistration = new Map();
  const lateByRegistration = new Map();
  const deadlineMs = deadline ? new Date(deadline).getTime() : NaN;
  for (const submission of Array.isArray(submissions) ? submissions : []) {
    const registrationId = submission?.registration_id || submission?.registrationId;
    if (!registrationId) continue;
    const submittedAt = submission?.submitted_at || submission?.submittedAt || null;
    if (submittedAt && new Date(submittedAt).getTime() > deadlineMs) {
      lateByRegistration.set(registrationId, [...(lateByRegistration.get(registrationId) || []), submittedAt].sort());
    }
    const revision = Number(submission?.revision || 0);
    const previous = latestByRegistration.get(registrationId);
    if (!previous || revision > previous.revision) {
      latestByRegistration.set(registrationId, {
        revision,
        submittedAt: submission?.submitted_at || submission?.submittedAt || null,
      });
    }
  }
  return (Array.isArray(registrations) ? registrations : []).map(registration => {
    const latest = latestByRegistration.get(registration?.id);
    return {
      registrationId: registration?.id || null,
      registrationName: registration?.registration_name || registration?.registrationName || "",
      hasSubmission: Boolean(latest),
      latestRevision: latest?.revision || null,
      latestSubmittedAt: latest?.submittedAt || null,
      lateSubmittedAt: lateByRegistration.get(registration?.id) || [],
    };
  });
}

export function buildBracketSubmissionStatusModel(bracket = {}, statuses = []) {
  const statusByRegistrationId = new Map(
    (Array.isArray(statuses) ? statuses : [])
      .filter(status => status?.registrationId)
      .map(status => [status.registrationId, status])
  );
  const statusFor = (registrationId, name, participantId = null, entryParticipantId = null) => {
    const status = statusByRegistrationId.get(registrationId);
    return {
      participantId,
      entryParticipantId,
      registrationId,
      name: name || status?.registrationName || t("이름 없음"),
      hasSubmission: Boolean(status?.hasSubmission),
      latestSubmittedAt: status?.latestSubmittedAt || null,
      lateSubmittedAt: status?.lateSubmittedAt || [],
    };
  };

  if (bracket?.mode === "team") {
    const teams = (Array.isArray(bracket?.participants) ? bracket.participants : [])
      .filter(team => team?.entryId && Array.isArray(team?.memberIdentities))
      .map(team => {
        const members = team.memberIdentities
          .slice()
          .sort((a, b) => Number(a?.memberOrder || 0) - Number(b?.memberOrder || 0))
          .filter(member => member?.entryParticipantId && member?.registrationId)
          .map(member => statusFor(member.registrationId, member.name, null, member.entryParticipantId));
        return {
          teamId: team.id || null,
          entryId: team.entryId,
          teamName: team.name || t("이름 없는 팀"),
          submitted: members.filter(member => member.hasSubmission).length,
          total: members.length,
          members,
        };
      })
      .filter(team => team.total > 0);
    return {
      mode: "team",
      submitted: teams.reduce((sum, team) => sum + team.submitted, 0),
      total: teams.reduce((sum, team) => sum + team.total, 0),
      teams,
    };
  }

  const participants = (Array.isArray(bracket?.participants) ? bracket.participants : [])
    .filter(participant => participant?.registrationId || participant?.registration_id)
    .map(participant => statusFor(
      participant.registrationId || participant.registration_id,
      participant.name,
      participant.id || null,
      participant.entryParticipantId || participant.entry_participant_id || null
    ));
  return {
    mode: "individual",
    submitted: participants.filter(participant => participant.hasSubmission).length,
    total: participants.length,
    participants,
  };
}

// 선수 이름의 같음. 띄어쓰기와 대소문자만 다른 이름은 같은 선수다(docs/db/player_name_unique.sql의 고유 색인과 같은 규칙).
export const playerNameKey = name => String(name || "").replace(/\s+/g, "").toLowerCase();

/* 신청 이름 정리 (운영위, 2026-11-05): 보이지 않는 문자와 앞뒤의 문장부호를 떼고 띄어쓰기를 한 칸으로 줄인다.
   이름 안의 글자는 건드리지 않는다(이제빈 B 같은 동명이인 이름이 그대로 남는다). */
const INVISIBLE = /[\u0000-\u001F\u007F\u00AD\u200B-\u200F\u2028-\u202F\u2060\uFEFF]/g;
const EDGE_MARKS = /^[\s\p{P}\p{S}]+|[\s\p{P}\p{S}]+$/gu;
export const tidyApplicantName = name => String(name || "").normalize("NFC").replace(INVISIBLE, "").replace(EDGE_MARKS, "").replace(/\s+/g, " ").trim();

/* 비슷한 이름의 선수: 같은 이름(playerNameKey)은 아니지만 문장부호만 다르거나, 한 글자만 다르거나, 기존 이름 뒤에 무언가를 붙인
   이름(이제빈컴공). 신청 화면이 "혹시 이 이름인가요"로 묻는 데 쓴다. 가까운 순서로 셋까지. */
const looseKey = name => playerNameKey(name).replace(/[\p{P}\p{S}]/gu, "");
function oneEditApart(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i += 1; j += 1; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i += 1; else if (b.length > a.length) j += 1; else { i += 1; j += 1; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}
export function similarPlayerNames(players = [], name = "") {
  const key = playerNameKey(name), loose = looseKey(name);
  if (!loose) return [];
  const rows = [];
  for (const player of Array.isArray(players) ? players : []) {
    const other = player?.display_name;
    const otherKey = playerNameKey(other), otherLoose = looseKey(other);
    if (!otherLoose || otherKey === key) continue;
    const rank = otherLoose === loose ? 0
      : loose.length >= 2 && otherLoose.length >= 2 && oneEditApart(loose, otherLoose) ? 1
      : otherLoose.length >= 2 && loose.startsWith(otherLoose) ? 2 : -1;
    if (rank >= 0) rows.push({ name: String(other).trim(), rank });
  }
  return rows.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "ko")).slice(0, 3).map(row => row.name);
}

// 이름이 같은 Player. DB 색인이 둘을 허락하지 않지만, 색인 전의 데이터가 둘이면 고르지 않고 멈춘다.
export function findPlayerByName(players = [], name = "") {
  const key = playerNameKey(name);
  if (!key) return null;
  const matches = (Array.isArray(players) ? players : []).filter(player => playerNameKey(player?.display_name) === key);
  if (matches.length > 1) throw new Error(t("'{0}' 이름의 선수가 2명 이상 존재합니다. 관리자가 직접 확인해야 합니다.", [String(name).trim()]));
  return matches[0] || null;
}

// 동명이인이 쓸 다음 이름: 이제빈 B, 이제빈 C …. 이미 있는 선수의 이름은 건너뛰고, 기존 이름 끝의 글자(이제빈 B)는 떼고 센다.
// ponytail: Z까지만 센다. 한 이름에 스물다섯 명이 넘으면 null이고, 신청 화면은 동명이인 선택지를 내지 않는다.
export function nextAliasName(players = [], name = "") {
  const base = String(name || "").trim().replace(/\s+[A-Z]$/, "");
  if (!base) return null;
  const taken = new Set((Array.isArray(players) ? players : []).map(player => playerNameKey(player?.display_name)));
  for (let code = 66; code <= 90; code += 1) {
    const alias = `${base} ${String.fromCharCode(code)}`;
    if (!taken.has(playerNameKey(alias))) return alias;
  }
  return null;
}

export function selectSubmissionRegistration(registrations = [], registrationName = "") {
  const key = playerNameKey(registrationName);
  if (!key) return null;
  const matches = (Array.isArray(registrations) ? registrations : []).filter(registration =>
    ["application", "advancement", "manual"].includes(registration?.registration_source || registration?.registrationSource)
    && playerNameKey(registration?.registration_name || registration?.registrationName) === key
  );
  if (matches.length > 1) {
    const ambiguous = new Error(t("동일한 이름의 신청자가 있어 자동으로 확인할 수 없습니다. 운영진에게 문의해 주세요."));
    ambiguous.code = "YPL_AMBIGUOUS_REGISTRATION";
    throw ambiguous;
  }
  return matches[0] || null;
}

// A promoted champion keeps the completed Rookie registration. Only the open
// event can receive another party; never resolve this by array order or copying it.
export function selectWritableSubmissionRegistration(registrations = [], registrationName = "", events = []) {
  const writableIds = new Set(events.filter(event => ["open", "running"].includes(event.status) && !event.record_applied_at).map(event => event.id));
  const selected = selectSubmissionRegistration(registrations.filter(row => writableIds.has(row.event_id)), registrationName);
  if (selected) return selected;
  if (selectSubmissionRegistration(registrations, registrationName)) throw new Error(t("현재 파티를 제출할 수 없는 대회입니다."));
  return null;
}
