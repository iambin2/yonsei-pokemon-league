import { ALIGNMENTS, STAT_KEYS, TEAM_STORAGE_KEY, normalizeSavedTeam } from "./teamBuilderCore.js";

/* 팀 빌더에 저장된 팀을 쇼다운의 파티 형식으로 옮긴다. 규정 검사는 배틀 함수가 쇼다운 검사기로 한다.
   Champions의 능력 포인트는 쇼다운의 노력치 칸에 그대로 들어간다(champions 모드가 그렇게 계산한다). */
export function showdownTeam(team, detailData) {
  return (team?.members || []).filter(member => member.pokemonId || member.pokemonName).map(member => ({
    name: "",
    species: detailData?.pokedex?.[member.pokemonId]?.name || member.pokemonName,
    item: member.item || "",
    ability: member.ability || "",
    moves: (member.moves || []).filter(Boolean),
    nature: (ALIGNMENTS.find(alignment => alignment.id === member.alignment) || ALIGNMENTS[0]).name,
    evs: Object.fromEntries(STAT_KEYS.map(key => [key, Number(member.statPoints?.[key] || 0)])),
    level: 50,
  }));
}

export function readSavedTeams(storageOrOptions = globalThis.localStorage, maybeOptions = {}) {
  const isOptions = storageOrOptions && typeof storageOrOptions.getItem !== "function";
  const storage = isOptions ? globalThis.localStorage : storageOrOptions;
  const { includeEmpty = false, onError = "empty" } = isOptions ? storageOrOptions : maybeOptions;
  try {
    const rawText = storage?.getItem(TEAM_STORAGE_KEY);
    if (!rawText) return [];
    const raw = JSON.parse(rawText);
    if (!Array.isArray(raw)) return [];
    return raw
      .map(normalizeSavedTeam)
      .filter(team => (includeEmpty ? Boolean(team) : Boolean(team?.members?.length)))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  } catch (error) {
    if (onError === "null") {
      console.warn("[YPL] 저장된 팀을 읽지 못했습니다.", error); // i18n-keep: a developer's console line
      return null;
    }
    return [];
  }
}
