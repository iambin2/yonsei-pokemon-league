import { lang } from "../i18n/lang.js";
import { REGULATIONS } from "../data/index.js";
import { canonicalBaseName, localizedPokemonName, pokemonPoolForRegulation, resolveCanonicalPokemonId } from "./teamBuilderCore.js";
import { cleanName as clean } from "./textId.js";
// PokeAPI spells Farfetch’d/Sirfetch’d with U+2019; Showdown names use ASCII.
const key = (value) => clean(value).toLowerCase().replace(/’/g, "'");

export function formDisplayName(record, korean) {
  const id = key(record?.id);
  if (!korean) return clean(record?.name);
  // Official Korean mega naming, matching legacy snapshots such as 메가메타그로스.
  const mega = clean(record?.forme).match(/^Mega(?:-([A-Z]))?$/);
  if (mega) return `메가${korean}${mega[1] || ""}`; // i18n-keep: 데이터를 빌드할 때 쓰는 한국어 이름
  if (id.endsWith("alola")) return `알로라 ${korean}`; // i18n-keep: 데이터를 빌드할 때 쓰는 한국어 이름
  if (id.endsWith("hisui")) return `히스이 ${korean}`; // i18n-keep: 데이터를 빌드할 때 쓰는 한국어 이름
  if (id.endsWith("galar")) return `가라르 ${korean}`; // i18n-keep: 데이터를 빌드할 때 쓰는 한국어 이름
  if (id === "rotomheat") return `히트${korean}`; // i18n-keep: 데이터를 빌드할 때 쓰는 한국어 이름
  if (id === "rotomwash") return `워시${korean}`; // i18n-keep: 데이터를 빌드할 때 쓰는 한국어 이름
  if (id === "rotomfrost") return `프로스트${korean}`; // i18n-keep: 데이터를 빌드할 때 쓰는 한국어 이름
  if (id === "rotomfan") return `스핀${korean}`; // i18n-keep: 데이터를 빌드할 때 쓰는 한국어 이름
  if (id === "rotommow") return `커트${korean}`; // i18n-keep: 데이터를 빌드할 때 쓰는 한국어 이름
  return korean;
}

// Records show the exact name the team builder showed when the party was
// built, so forms such as 루가루암 (한밤중의 모습) stay distinct.
function builderNamesById(detailData, koreanByEnglish) {
  const names = new Map();
  for (const regulation of Object.values(REGULATIONS)) {
    for (const pokemon of pokemonPoolForRegulation(regulation, detailData, [], { includeUnavailableMega: true })) {
      const id = resolveCanonicalPokemonId(detailData, pokemon);
      const record = detailData.pokedex?.[id];
      // Cosmetic forms resolve to the base record; the base entry names it.
      if (!record || names.has(id) || (pokemon.name !== canonicalBaseName(pokemon.name) && record.name === record.baseSpecies)) continue;
      const localized = localizedPokemonName(pokemon, koreanByEnglish);
      if (localized !== pokemon.name) names.set(id, localized);
    }
  }
  return names;
}

export function buildRecordsPokemonDirectory(detailData, speciesNames) {
  const directory = new Map();
  const koreanById = speciesNames?.koreanById || new Map();
  const koreanByEnglish = speciesNames?.koreanByEnglish || new Map();
  const builderNames = builderNamesById(detailData || {}, koreanByEnglish);
  for (const [id, record] of Object.entries(detailData?.pokedex || {})) {
    const canonicalName = clean(record?.name);
    const korean = koreanById.get(String(record?.num)) || koreanByEnglish.get(key(canonicalName));
    directory.set(id, {
      pokemonId: id,
      dexNumber: record?.num ?? null,
      canonicalName,
      baseSpecies: clean(record?.baseSpecies),
      forme: clean(record?.forme),
      /* a partner medal's colour: its type, the one that is not 노말 when it has two */
      type: String((record?.types || []).find(t => t !== "Normal") || record?.types?.[0] || "").toLowerCase(),
      displayName: builderNames.get(id) || formDisplayName({ ...record, id }, korean),
    });
  }
  return directory;
}

export function resolveRecordsPokemonName(pokemonId, snapshotName, directory) {
  const fallback = clean(snapshotName);
  const canonical = directory?.get?.(clean(pokemonId));
  if (!canonical) return fallback;
  return clean(canonical.localName || canonical.displayName || canonical.canonicalName || fallback) || fallback;
}

function isSpriteName(value) {
  const candidate = clean(value);
  return Boolean(candidate && /[a-z0-9]/i.test(candidate) && !/[^\x00-\x7f]/.test(candidate));
}

export function resolveRecordsSpriteName(pokemonId, snapshotName, directory) {
  const snapshot = clean(snapshotName);
  if (isSpriteName(snapshot)) return snapshot;
  return clean(directory?.get?.(clean(pokemonId))?.canonicalName);
}

/* the name as a language says it (src/i18n/lang.js; the reader's own unless another is asked for): Korean is the built displayName;
   English and Japanese set the base species' name (Showdown's English, or the Japanese column) in the form words the team builder uses
   (localizedPokemonName). A form with no words of its own stands after the name in brackets. displayName itself stays Korean: the admin
   keeps partners' names by it. The form words are the catalogs' own, held here too because only the reader's catalog is loaded and an
   address may name a Pokémon in another language (findRecordsPokemon); tests/recordsPokemonNames.test.mjs keeps the two equal. */
export const FORM_WORDS = {
  en: { Mega: "Mega {0} {1}{2}", Alola: "Alolan {0}", Galar: "Galarian {0}", Hisui: "Hisuian {0}", Heat: "Heat {0}", Wash: "Wash {0}", Frost: "Frost {0}", Fan: "Fan {0}", Mow: "Mow {0}", other: "{0} ({1})" },
  ja: { Mega: "メガ{0}{1}{2}", Alola: "{0}（アローラのすがた）", Galar: "{0}（ガラルのすがた）", Hisui: "{0}（ヒスイのすがた）", Heat: "ヒート{0}", Wash: "ウォッシュ{0}", Frost: "フロスト{0}", Fan: "スピン{0}", Mow: "カット{0}", other: "{0}({1})" },
};
const MEGA = /^(?:(F|M)-)?Mega(?:-([XYZ]))?$/;
const REGIONAL = ["Alola", "Galar", "Hisui"];
const ROTOM = ["Heat", "Wash", "Frost", "Fan", "Mow"];
function localName(baseSpecies, forme, displayName, japanese, language = lang()) {
  const words = FORM_WORDS[language];
  if (!words) return displayName;
  const base = language === "ja" && japanese ? japanese : baseSpecies;
  if (!base) return displayName;
  if (!forme) return base;
  const say = (word, extra = "") => words[word].replace(/\{(\d)\}/g, (_, i) => [base, extra][i] || "").replace(/ {2,}/g, " ").trim();
  const mega = MEGA.exec(forme);
  if (mega) return say("Mega", mega[2]);
  if (REGIONAL.includes(forme) || (ROTOM.includes(forme) && baseSpecies === "Rotom")) return say(forme);
  return say("other", forme.replace(/-/g, " "));
}

/* the Pokémon an address names (?pokemon=), whichever language it was written in: a shared link keeps the words of whoever shared it,
   and the rows are named in the reader's. Rows come most registered first, so where a Korean name covers several forms, or an old
   record's Korean row stands beside the localized one, the fuller row answers. A name no record knows is matched as written. */
export function findRecordsPokemon(rows, asked, directory) {
  if (!asked) return null;
  const names = new Set([key(asked)]);
  for (const record of directory?.values() || []) {
    const own = (record.allNames || []).map(key);
    if (own.includes(key(asked))) own.forEach(name => names.add(name));
  }
  return rows.find(row => names.has(key(row.name))) || null;
}

// 사전은 이름만 쓰므로 822KB 배틀 데이터 대신 데이터 빌드가 미리 잘라 둔 작은 파일(records-pokemon.json, 압축 28KB)을 받는다.
// 홈의 챔피언 그림이 이 사전을 기다린다. 받은 글은 함께 쓰고, 사전(Map)은 부를 때마다 새로 만들어 부른 쪽마다 따로 갖는다.
const DIRECTORY_URL = new URL("../data/records-pokemon.json", import.meta.url).href;
let sourcePromise = null;
export async function loadRecordsPokemonDirectory() {
  const source = sourcePromise ||= fetch(DIRECTORY_URL)
    .then(response => { if (!response.ok) throw new Error(`${response.status} ${DIRECTORY_URL}`); return response.text(); })
    .catch(error => { sourcePromise = null; throw error; });
  const rows = JSON.parse(await source);
  return new Map(Object.entries(rows).map(([id, [dexNumber, canonicalName, baseSpecies, forme, displayName, type = "", japanese = ""]]) =>
    // localName is read when it is asked for (and is not one of the entry's own fields), so a directory kept from before a change of
    // language answers in the new one; allNames is what the same Pokémon is called in every language
    [id, Object.defineProperties({ pokemonId: id, dexNumber, canonicalName, baseSpecies, forme, displayName, type }, {
      localName: { get: () => localName(baseSpecies, forme, displayName, japanese) },
      allNames: { get: () => [displayName, canonicalName, ...Object.keys(FORM_WORDS).map(language => localName(baseSpecies, forme, displayName, japanese, language))] },
    })]));
}
