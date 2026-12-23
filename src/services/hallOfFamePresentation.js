import { displaySeasonLabel, generationNumberFromLegacyLabel, generationText } from "./seasonLabel.js";
import { loadRecordsPokemonDirectory, resolveRecordsPokemonName } from "./recordsPokemon.js";
import { spriteUrlForSlug } from "./teamBuilderCore.js";
import { lang } from "../i18n/lang.js";
import { t } from "../i18n/t.js";
import { cleanName as clean, toID as showdownId } from "./textId.js";
// Spacing varies between stored names (오거폰(우물의가면), 오거폰 (우물의 가면)); match without it.
const key = (value) => clean(value).toLowerCase().replace(/\s+/g, "");

export function isNormalizedChampionsHallOfFame(event = {}) {
  return event?.event_type === "champions" && event?.championship_phase === "final";
}

export function normalizedChampionLabel(generationNumber, battleFormat) {
  const generation = Number(generationNumber);
  if (!Number.isInteger(generation) || generation <= 0) return "챔피언"; // i18n-keep: 저장되고 맞춰 보는 칭호 이름(championTitle이 화면의 말)
  const format = battleFormat === "singles" ? "싱글" : battleFormat === "doubles" ? "더블" : ""; // i18n-keep: 저장되고 맞춰 보는 칭호 이름
  return `${generation}대${format ? ` ${format}` : ""} 챔피언`; // i18n-keep: 저장되고 맞춰 보는 칭호 이름
}

/* the hall of fame's words in the reader's language (2026-12-01): the stored labels above stay Korean, since titles are kept and
   matched by them; these say a generation and a champion on the screen */
const suffix = n => (n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th");
// the words after a generation's (or an order's) figure: 대, 3rd, 代目; champion adds 챔피언 (대 챔피언, 3rd Champion, 代目チャンピオン)
export const generationUnit = (n, champion = false) => (lang() === "en" ? `${suffix(Number(n))}${champion ? ` ${t("챔피언")}` : ""}`
  : champion ? t("대 챔피언||the words after a generation's figure") : t("대||the words after a generation's figure"));
export const orderUnit = n => (lang() === "en" ? suffix(Number(n)) : t("호||the words after a title holder's order"));
export function championTitle(generation, battleFormat = null) {
  const n = Number(generation);
  if (!Number.isInteger(n) || n <= 0) return t("챔피언");
  return battleFormat === "singles" ? t("{0}대 싱글 챔피언", [n]) : battleFormat === "doubles" ? t("{0}대 더블 챔피언", [n]) : t("{0}대 챔피언", [n]);
}
const GENERATION_ONLY = /^\d+대$/;
// generationText's words said in the reader's language: "6대" is 6th, 6代目; a label it cannot read stays as stored
export function generationWord(label) {
  const text = generationText(label);
  return GENERATION_ONLY.test(text) ? t("{0}대", [parseInt(text, 10)]) : text;
}
// a stored generation with 챔피언 after it, as the hall of fame's lines say it: 6대 챔피언; a label it cannot read keeps its own words
export function championOfLabel(label) {
  const text = generationText(label);
  if (!text) return t("챔피언");
  return GENERATION_ONLY.test(text) ? t("{0}대 챔피언", [parseInt(text, 10)]) : t("{0} 챔피언", [text]);
}

export function legacyChampionLabel(label) {
  const stored = clean(label);
  if (!stored) return "챔피언"; // i18n-keep: 저장된 표기
  return /챔피언\s*$/.test(stored) ? stored : `${stored} 챔피언`; // i18n-keep: 저장된 표기
}

export function normalizedSeasonLabel(season = {}) {
  const series = clean(season?.series).toUpperCase();
  const number = Number(season?.number);
  if (!series || !Number.isInteger(number) || number <= 0) return "";
  return displaySeasonLabel(`${series} SEASON ${number}`);
}

export { generationNumberFromLegacyLabel };

// The hall of fame in generation order, oldest first (the last is the reigning champion): normalized entries, and legacy
// site_data entries keyed by generation, a site_data row replacing a remote legacy row of the same generation.
export function mergeHallOfFame(legacyRows, normalizedRows) {
  const legacyChamps = Array.isArray(legacyRows) ? legacyRows : [];
  const remoteRows = Array.isArray(normalizedRows) ? normalizedRows : [];
  const legacyByGeneration = new Map();
  for (const row of remoteRows.filter(row => row.kind === "legacy")) legacyByGeneration.set(row.generationNumber, row);
  for (const row of legacyChamps) {
    legacyByGeneration.set(generationNumberFromLegacyLabel(row.gen), {
      ...row,
      kind: "legacy",
      generationNumber: generationNumberFromLegacyLabel(row.gen),
    });
  }
  return [
    ...legacyByGeneration.values(),
    ...remoteRows.filter(row => row.kind === "normalized"),
  ].sort((a, b) => Number(a.generationNumber || 0) - Number(b.generationNumber || 0)
    || String(a.format || "").localeCompare(String(b.format || "")));
}

/* showdownId imported from ./textId.js */

// Form names no directory entry spells: the official Pokédex names (pokemonkorea.co.kr)
// and the older legacy spellings.
const LEGACY_FORM_IDS = {
  "다투곰(붉은 달)": "ursalunabloodmoon",
  "다투곰(블러드문)": "ursalunabloodmoon",
  "드레디어(히스이의 모습)": "lilliganthisui",
  "드레디어(히스이)": "lilliganthisui",
  "쉐이미(스카이폼)": "shayminsky",
  "오거폰(우물의 가면)": "ogerponwellspring",
  "오거폰(물)": "ogerponwellspring",
};

// The team builder's PokeOS 3D renders; forms are named base-forme there.
export function showdownSpriteUrl(record = {}) {
  const base = showdownId(record.baseSpecies || record.canonicalName);
  const forme = showdownId(record.forme);
  return base ? spriteUrlForSlug(`${base}${forme ? `-${forme}` : ""}`) : "";
}

export function buildHallOfFameArtworkLookup(directory) {
  const lookup = new Map();
  // the same keys find the record too, so a party member kept by its Korean name is said in the reader's language (hallPokemonName)
  const records = new Map();
  const add = (candidate, image, record) => {
    // First record wins, so a shared Korean name stays on the base form.
    if (key(candidate) && !lookup.has(key(candidate))) { lookup.set(key(candidate), image); records.set(key(candidate), record); }
  };
  for (const [pokemonId, record] of directory || []) {
    const image = showdownSpriteUrl(record);
    if (!image) continue;
    // the records page asks for a picture by the name on the screen, in any of the three languages (allNames)
    for (const candidate of [pokemonId, record?.pokemonId, record?.canonicalName, record?.displayName, ...(record?.allNames || [])]) add(candidate, image, record);
  }
  for (const [name, pokemonId] of Object.entries(LEGACY_FORM_IDS)) {
    const record = directory?.get?.(pokemonId);
    if (record) { lookup.set(key(name), showdownSpriteUrl(record)); records.set(key(name), record); }
  }
  Object.defineProperty(lookup, "records", { value: records });
  return lookup;
}

/* a party member's name as the reader's language says it: the stored name (often Korean, typed by an operator) finds its record,
   whose localName follows the language; a name no record knows stays as it was written */
export function hallPokemonName(member = {}, lookup) {
  if (lang() === "ko") return member?.name || ""; // Korean shows the name exactly as it was written
  for (const candidate of [member?.pokemonId, member?.pokemon_id, member?.id, member?.name]) {
    const record = lookup?.records?.get?.(key(candidate));
    if (record?.localName) return record.localName;
  }
  return member?.name || "";
}

/* the records' stored names (old parties, typed in Korean) in the reader's language, so an old entry and a new one of the same Pokémon
   stand on one row in every language; Korean reads them as written and needs no lookup */
export function legacyPokemonNamer(directory) {
  if (lang() === "ko" || !directory) return (name) => name;
  const lookup = buildHallOfFameArtworkLookup(directory);
  return (name) => hallPokemonName({ name }, lookup);
}

let artworkLookupPromise = null;

export function loadHallOfFameArtworkLookup() {
  if (!artworkLookupPromise) {
    artworkLookupPromise = loadRecordsPokemonDirectory().then(buildHallOfFameArtworkLookup);
  }
  return artworkLookupPromise;
}

export function resolveHallOfFameArtwork(member = {}, lookup) {
  for (const candidate of [member?.pokemonId, member?.pokemon_id, member?.id, member?.name]) {
    const image = lookup?.get?.(key(candidate));
    if (image) return image;
  }
  // An old record may name a mega without its letter ("메가리자몽" where X and Y both exist). The species' own picture is never the
  // wrong form, so it stands in rather than an empty cell.
  const name = String(member?.name || "");
  if (name.startsWith("메가")) return lookup?.get?.(key(name.slice(2))) || ""; // i18n-keep: 저장된 포켓몬 이름을 읽는다
  return "";
}

export function buildChampionshipHallOfFameParty(members = [], pokemonDirectory = new Map(), artworkLookup = new Map()) {
  return (Array.isArray(members) ? members : [])
    .slice()
    .sort((a, b) => Number(a?.slot || 0) - Number(b?.slot || 0))
    .map((member) => ({
      name: resolveRecordsPokemonName(member?.pokemon_id, member?.pokemon_name_snapshot, pokemonDirectory),
      pokemonId: member?.pokemon_id || "",
      img: resolveHallOfFameArtwork({ pokemonId: member?.pokemon_id, name: member?.pokemon_name_snapshot }, artworkLookup),
    }));
}
