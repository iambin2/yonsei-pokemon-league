// Builds src/data/battle-text-ko.json, the battle messages the battle screen speaks, from Showdown's Korean text (MIT),
// and battle-text-ja.json the same way from Showdown's Japanese text (below, JA_FILL).
// The Korean battle messages are the game's own, taken by Showdown from Pokémon Champions; they are quoted as they are
// (DESIGN.md, Voice and tone). A message Showdown has not translated yet falls back to its English.
//
//   node scripts/build-battle-text.mjs
//
// The commit is the one the battle engine is built from (supabase/functions/battle/engine.mjs, ENGINE), so a move's
// messages match the engine that plays it. Moving the engine means moving this commit and running the script again.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { formDisplayName } from "../src/services/recordsPokemon.js";
import { KO } from "../src/data/teamBuilderLocalization.js";
import { DATA_ID_OVERRIDES, localizedPokemonName } from "../src/services/teamBuilderCore.js";
import { setCatalogForTest } from "../src/i18n/t.js";
import { setLang } from "../src/i18n/lang.js";

export const SHOWDOWN_COMMIT = "035c1a1f3c2ed286cda4c0d8623800699cd2c1c0";
const BASE = `https://raw.githubusercontent.com/smogon/pokemon-showdown/${SHOWDOWN_COMMIT}/data/text`;
const OUTPUT = new URL("../src/data/battle-text-ko.json", import.meta.url);
// the same messages in Showdown's own English, for a player who switches the battle to English (src/services/battleLang.js),
// and what each move, ability and item does in its English short description (the Korean side is battle-info-ko.json)
const OUTPUT_EN = new URL("../src/data/battle-text-en.json", import.meta.url);
const OUTPUT_JA = new URL("../src/data/battle-text-ja.json", import.meta.url);
// the games' Japanese names of moves, items and abilities (scripts/build-names-ja.mjs), for those Showdown has not named
const NAMES_JA = new URL("../src/data/names-ja.json", import.meta.url);
const INFO_EN = new URL("../src/data/battle-info-en.json", import.meta.url);
const DROP = new Set(["desc", "shortDesc", "flavor"]);
const CHAMPIONS = new URL("../src/data/champions-data.json", import.meta.url);

// Lines Showdown has not translated yet, in the game's own voice, so the battle never speaks English. Used only where the
// Korean file has nothing; a line Showdown translates later wins. Most are the generic fallbacks under an effect's own line.
export const KO_FILL = {
  default: {
    default: {
      start: "  ({POKEMON}에게 {EFFECT}의 효과가 생겼다!)",
      activate: "  ({EFFECT}의 효과가 나타났다!)",
      startTeamEffect: "  ({TEAM}에게 {EFFECT}의 효과가 생겼다!)",
      endTeamEffect: "  ({TEAM}의 {EFFECT} 효과가 끝났다!)",
      startFieldEffect: "  ({EFFECT}의 효과가 생겼다!)",
      endFieldEffect: "  ({EFFECT}의 효과가 끝났다!)",
      eatItem: "  {POKEMON:topic} {ITEM:object} 먹었다!",
      removeItem: "  {POKEMON}의 {ITEM:subject} 없어졌다!",
      activateItem: "  {POKEMON:topic} {ITEM:object} 사용했다!",
      healFromEffect: "  {POKEMON:topic} {EFFECT:directional} 체력을 회복했다!",
      damagePercentage: "  ({POKEMON:topic} 체력을 {PERCENTAGE}% 잃었다!)",
      boostFromItem: "  {ITEM} 때문에 {POKEMON}의 {STAT:subject} 올라갔다!",
      boost2FromItem: "  {ITEM} 때문에 {POKEMON}의 {STAT:subject} 크게 올라갔다!",
      boost3FromItem: "  {ITEM} 때문에 {POKEMON}의 {STAT:subject} 매우 크게 올라갔다!",
      unboostFromItem: "  {ITEM} 때문에 {POKEMON}의 {STAT:subject} 떨어졌다!",
      unboost2FromItem: "  {ITEM} 때문에 {POKEMON}의 {STAT:subject} 크게 떨어졌다!",
      unboost3FromItem: "  {ITEM} 때문에 {POKEMON}의 {STAT:subject} 매우 크게 떨어졌다!",
      cantNoMove: "  {POKEMON:topic} 움직일 수 없다!",
      typeChangeFromEffect: "  {POKEMON:topic} {EFFECT} 때문에 {TYPE}타입이 됐다!",
    },
  },
  moves: {
    brickbreak: { activate: "  {POKEMON:topic} {TEAM}의 벽을 깨뜨렸다!" },
    ragingbull: { activate: "  {POKEMON:topic} {TEAM}의 벽을 깨뜨렸다!" },
    conversion: { typeChange: "  {SOURCE}의 타입으로 바뀌었다!" },
    mindblown: { damage: "  ({POKEMON:topic} 자신의 체력을 깎아 기술의 위력을 올렸다!)" },
    pursuit: { activate: "  ({TARGET:topic} 교체되려 하고 있다...)" },
    roost: { start: "  ({POKEMON:topic} 이번 턴 동안 비행타입이 아니게 됐다)" },
    wrap: { move: "  {POKEMON}의 공격이 계속된다!" },
  },
  abilities: {
    forewarn: { activateNoTarget: "  {POKEMON:topic} 위험예지로 {MOVE:object} 알아챘다!" },
    naturalcure: { activate: "  ({POKEMON:topic} 자연회복으로 상태 이상이 나았다!)" },
    persistent: { activate: "  {POKEMON:topic} {MOVE}의 효과를 2턴 늘렸다!" },
  },
};

// Lines Showdown's Japanese has not translated yet (null in data/text/ja/default.ts), for a player who switches to Japanese.
// Each is built from Showdown's own Japanese lines next to it, which are the Japanese games' text, changing only the part
// that differs (the item, the effect, the adverb); a line that cannot be grounded that way is left to fall back to English.
// - boost/unboost from an item: boost3FromItem ("{POKEMON}は {ITEM}で {STAT}が ぐぐーんと 上がった！") with the adverbs of
//   boost, boost2, unboost, unboost2 and unboost3.
// - healFromEffect: healFromZEffect ("{POKEMON}は Ｚパワーで 体力を 回復した！").
// - endTeamEffect: reflect, lightscreen, auroraveil end ("{TEAM}の リフレクターが なくなった！").
// - endFieldEffect: mudsport, watersport end ("どろあそびの 効果が なくなった！").
// - eatItem: bugbite removeItem ("{SOURCE}は {ITEM}を 奪って 食べた！") without the stealing.
// - removeItem: incinerate removeItem ("{POKEMON}の {ITEM}は 焼けてなくなった！") without the burning.
// - activateItem: the games' item line ("{TRAINER}は {ITEM}を 使った！"), the holder in the trainer's place.
// - megaNoItem: mega ("{POKEMON}の {ITEM}と {TRAINER}の キーストーンが 反応した！") without the stone.
export const JA_FILL = {
  default: {
    default: {
      megaNoItem: "  {POKEMON}と {TRAINER}の キーストーンが 反応した！",
      endTeamEffect: "  {TEAM}の {EFFECT}が なくなった！",
      endFieldEffect: "  {EFFECT}の 効果が なくなった！",
      eatItem: "  {POKEMON}は {ITEM}を 食べた！",
      removeItem: "  {POKEMON}の {ITEM}は なくなった！",
      activateItem: "  {POKEMON}は {ITEM}を 使った！",
      healFromEffect: "  {POKEMON}は {EFFECT}で 体力を 回復した！",
      boostFromItem: "  {POKEMON}は {ITEM}で {STAT}が 上がった！",
      boost2FromItem: "  {POKEMON}は {ITEM}で {STAT}が ぐーんと 上がった！",
      unboostFromItem: "  {POKEMON}は {ITEM}で {STAT}が 下がった！",
      unboost2FromItem: "  {POKEMON}は {ITEM}で {STAT}が がくっと 下がった！",
      unboost3FromItem: "  {POKEMON}は {ITEM}で {STAT}が がくーんと 下がった！",
    },
  },
};

// Lines Showdown's Korean has with the particle left off the Pokémon ("{POKEMON} 방어 태세에 들어갔다!"), set right over its text.
export const KO_FIX = {
  moves: {
    protect: { start: "  {POKEMON:topic} 방어 태세에 들어갔다!", block: "  {POKEMON:topic} 공격으로부터 몸을 지켰다!" },
    maxguard: { activate: "  {POKEMON:topic} 공격으로부터 몸을 지켰다!" },
    healblock: { start: "  {POKEMON:topic} 회복 동작을 봉인당했다!" },
  },
};
export const applyFix = (data, fix = KO_FIX) => {
  for (const [table, rows] of Object.entries(fix)) for (const [id, row] of Object.entries(rows)) Object.assign(data[table][id], row);
  return data;
};

// The text files are object literals behind one type annotation, at a fixed commit of a trusted repository.
function evaluate(source) {
  const module = { exports: {} };
  const body = source.replace(/^import .*$/gm, "").replace(/export const (\w+)\s*:[^=]+=/g, "module.exports.$1 =");
  new Function("module", body)(module);
  return module.exports;
}

// Strings only, the top-level (current generation) ones, Korean first and English under it.
function merge(english = {}, korean = {}, fill = {}) {
  const out = {};
  for (const [id, entry] of Object.entries(english)) {
    const row = {};
    for (const [key, value] of Object.entries(entry || {})) {
      if (typeof value !== "string" || DROP.has(key)) continue;
      const ko = korean?.[id]?.[key];
      row[key] = typeof ko === "string" ? ko : fill[id]?.[key] ?? value;
    }
    if (Object.keys(row).length) out[id] = row;
  }
  return out;
}

// A name Showdown has not translated (mega stones, the newest items) takes the one the team builder shows.
const HANGUL = /[\uac00-\ud7a3]/;
const toKey = name => String(name).toLowerCase().replace(/[^a-z0-9]/g, "");
export const KANA = /[\u3040-\u30ff\u4e00-\u9fff\uff10-\uff5a]/;
const named = (table, korean = {}, script = HANGUL) => {
  for (const [id, row] of Object.entries(table)) if (row.name && !script.test(row.name) && korean[id]) row.name = korean[id];
  return table;
};

export function buildBattleText(files, champions = { pokedex: {}, speciesNames: {} }) {
  const en = name => Object.values(evaluate(files[`en/${name}`]))[0];
  const ko = name => Object.values(evaluate(files[`ko/${name}`]))[0];
  const koNames = evaluate(files["ko/names"]);
  const enNames = evaluate(files["en/names"]);
  const pick = (table, key) => Object.fromEntries(Object.entries(enNames[table] || {}).map(([id, value]) => [id, typeof koNames[table]?.[id] === "string" ? koNames[table][id] : value]));
  const pokedex = Object.fromEntries(Object.entries(merge(en("pokedex"), ko("pokedex"))).map(([id, row]) => [id, row.name]));
  // A form Showdown names only in English (알로라 나인테일, 메가 forms) takes the name the team builder and the records give it.
  for (const [id, record] of Object.entries(champions.pokedex)) {
    const own = pokedex[String(record.baseSpecies).toLowerCase().replace(/[^a-z0-9]/g, "")];
    const base = /[가-힣]/.test(own) ? own : champions.speciesNames?.koreanById?.[record.num];
    if (pokedex[id] && /[가-힣]/.test(base) && !/[가-힣]/.test(pokedex[id])) pokedex[id] = formDisplayName(record, base);
  }
  return applyFix({
    commit: SHOWDOWN_COMMIT,
    default: merge(en("default"), ko("default"), KO_FILL.default),
    moves: named(merge(en("moves"), ko("moves"), KO_FILL.moves), KO.moves),
    abilities: named(merge(en("abilities"), ko("abilities"), KO_FILL.abilities), KO.abilities),
    items: named(merge(en("items"), ko("items")), KO.items),
    pokedex,
    stats: pick("StatNames"),
    types: pick("TypeNames"),
  });
}

// Japanese: Showdown's Japanese over its English, JA_FILL where both are silent. A name Showdown lacks takes the games'
// Japanese name (names-ja.json; species from champions-data.json japaneseById, a Mega form as メガ + the species, the way
// Showdown's Japanese names its other Megas, X and Y full-width as in メガリザードンＸ). What has no Japanese anywhere stays English.
export function buildBattleTextJa(files, champions = { pokedex: {}, speciesNames: {} }, names = {}) {
  const en = name => Object.values(evaluate(files[`en/${name}`]))[0];
  const ja = name => Object.values(evaluate(files[`ja/${name}`]))[0];
  const jaNames = evaluate(files["ja/names"]);
  const enNames = evaluate(files["en/names"]);
  const pick = table => Object.fromEntries(Object.entries(enNames[table] || {}).map(([id, value]) => [id, typeof jaNames[table]?.[id] === "string" ? jaNames[table][id] : value]));
  const pokedex = Object.fromEntries(Object.entries(merge(en("pokedex"), ja("pokedex"))).map(([id, row]) => [id, row.name]));
  for (const [id, record] of Object.entries(champions.pokedex)) {
    if (!pokedex[id] || KANA.test(pokedex[id])) continue;
    const own = pokedex[String(record.baseSpecies).toLowerCase().replace(/[^a-z0-9]/g, "")];
    const base = KANA.test(own) ? own : champions.speciesNames?.japaneseById?.[record.num];
    const mega = String(record.forme || "").match(/^Mega(?:-([A-Z]))?$/);
    const letter = mega?.[1] ? String.fromCharCode(mega[1].charCodeAt(0) + 0xfee0) : "";
    if (KANA.test(base)) pokedex[id] = mega ? `メガ${base}${letter}` : base;
  }
  // a form whose Japanese name is the species' own (ライチュウ for Raichu-Alola) takes its form's words
  const before = { ...pokedex };
  const jaBase = record => before[toKey(record.baseSpecies)];
  nameForms(pokedex, champions, record => (KANA.test(jaBase(record)) ? jaBase(record) : null),
    { keep: id => (!champions.pokedex[id]?.forme ? !gendered(champions, id) : before[id] !== jaBase(champions.pokedex[id])) });
  return {
    commit: SHOWDOWN_COMMIT,
    default: merge(en("default"), ja("default"), JA_FILL.default),
    moves: named(merge(en("moves"), ja("moves")), names.moves, KANA),
    abilities: named(merge(en("abilities"), ja("abilities")), names.abilities, KANA),
    items: named(merge(en("items"), ja("items")), names.items, KANA),
    pokedex,
    stats: pick("StatNames"),
    types: pick("TypeNames"),
  };
}
export function validateBattleTextJa(data) {
  const problems = [];
  if (data.pokedex?.charizard !== "リザードン") problems.push("species names are not Japanese");
  if (data.moves?.flamethrower?.name !== "かえんほうしゃ") problems.push("move names are not Japanese");
  if (!/相手/.test(data.default?.default?.opposingPokemon || "")) problems.push("the opposing Pokémon is not 相手の");
  if (Object.keys(data.moves || {}).length < 900) problems.push("too few moves");
  if (problems.length) throw new Error(`Japanese battle text failed validation:\n- ${problems.join("\n- ")}`);
  return data;
}

/* English and Japanese name a form the way the team builder does (localizedPokemonName, in the language lang() is set to): Showdown's
   own "Ninetales-Alola" becomes "Alolan Ninetales" and 「キュウコン（アローラのすがた）」, a gendered form "Indeedee ♀". base(record) is the
   species' name in the language; keep(id) leaves a name Showdown already gives its form (メガリザードンＸ). A form the team builder
   never names stands after the name in brackets in English, and Japanese keeps the species' name. */
const BUILDER_NAME = Object.fromEntries(Object.entries(DATA_ID_OVERRIDES).map(([name, id]) => [id, name]));
const REGION = { Alola: "Alolan", Galar: "Galarian", Hisui: "Hisuian" };
// the games' English words for forms the team builder does not name
const FORM_EN = { "Rapid-Strike": "Rapid Strike Style", Wellspring: "Wellspring Mask", Hearthflame: "Hearthflame Mask",
  Cornerstone: "Cornerstone Mask", Therian: "Therian Forme", Origin: "Origin Forme" };
// a species whose female is a form of its own (Indeedee-F) has its male as the base: each carries its sign
export const gendered = (champions, id) => !champions.pokedex[id]?.forme && champions.pokedex[`${id}f`]?.forme === "F";
export function nameForms(pokedex, champions, base, { english = false, keep = () => false } = {}) {
  const sign = (b, s) => (english ? `${b} ${s}` : `${b}${s}`);
  for (const [id, record] of Object.entries(champions.pokedex)) {
    if (!pokedex[id] || keep(id)) continue;
    const b = base(record);
    if (!b) continue;
    const forme = String(record.forme || "");
    const gender = forme.match(/^([MF])-Mega$/)?.[1];
    const paldea = forme.match(/^Paldea(?:-(\w+))?$/);
    const name = BUILDER_NAME[id] || (gender ? `${record.baseSpecies}-Mega` : /(^|-)Mega(-|$)/.test(forme) ? record.name
      : REGION[forme] ? `${record.baseSpecies} [${REGION[forme]} Form]` : null);
    pokedex[id] = !forme ? (gendered(champions, id) ? sign(b, "♂") : b)
      : forme === "F" ? sign(b, "♀")
      : gender ? sign(localizedPokemonName({ name }, { get: () => b }), gender === "F" ? "♀" : "♂")
      : english && paldea ? `Paldean ${b}${paldea[1] ? ` (${paldea[1]} Breed)` : ""}`
      : name ? localizedPokemonName({ name }, { get: () => b })
      : paldea ? `${b}（パルデアのすがた）`
      : english ? `${b} (${FORM_EN[forme] || forme.replace(/-/g, " ")})` : b;
  }
  return pokedex;
}
// the reader's language for localizedPokemonName, its catalog given here as the site's loader is not there in Node
export async function inLanguage(code, catalog, build) {
  setCatalogForTest(code, catalog);
  await setLang(code);
  try { return build(); } finally { await setLang("ko"); }
}

// English: Showdown's English as it is, no Korean under it
export function buildBattleTextEn(files, champions = { pokedex: {} }) {
  const en = name => Object.values(evaluate(files[`en/${name}`]))[0];
  const names = evaluate(files["en/names"]);
  const pokedex = nameForms(Object.fromEntries(Object.entries(merge(en("pokedex"))).map(([id, row]) => [id, row.name])), champions,
    record => record.forme ? record.baseSpecies : record.name, { english: true });
  Object.assign(pokedex, { nidoranf: "Nidoran♀", nidoranm: "Nidoran♂" }); // the games' own, where Showdown writes Nidoran-F
  return {
    commit: SHOWDOWN_COMMIT,
    default: merge(en("default")), moves: merge(en("moves")), abilities: merge(en("abilities")), items: merge(en("items")),
    pokedex, stats: { ...names.StatNames }, types: { ...names.TypeNames },
  };
}
export function buildBattleInfoEn(files) {
  const en = name => Object.values(evaluate(files[`en/${name}`]))[0];
  const said = table => Object.fromEntries(Object.entries(en(table)).map(([id, row]) => [id, row?.shortDesc || row?.desc]).filter(([, d]) => typeof d === "string" && d));
  return { moves: said("moves"), abilities: said("abilities"), items: said("items") };
}

export function validateBattleText(data) {
  const problems = [];
  if (!/^\{POKEMON\}의 \*\*\{MOVE\}\*\*!$/.test(data.default?.default?.move || "")) problems.push("the move message is not the Korean one");
  if (data.moves?.flamethrower?.name !== "화염방사") problems.push("move names are not Korean");
  if (data.pokedex?.charizard !== "리자몽") problems.push("species names are not Korean");
  if (Object.keys(data.moves || {}).length < 900) problems.push("too few moves");
  if (problems.length) throw new Error(`battle text failed validation:\n- ${problems.join("\n- ")}`);
  return data;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const names = ["default", "moves", "abilities", "items", "pokedex", "names"];
  const files = {};
  await Promise.all(names.flatMap(name => ["en", "ko", "ja"].map(async lang => {
    const url = lang === "en" ? `${BASE}/${name}.ts` : `${BASE}/${lang}/${name}.ts`;
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`${response.status} ${url}`);
    files[`${lang}/${name}`] = await response.text();
  })));
  const champions = JSON.parse(readFileSync(CHAMPIONS, "utf8"));
  const json = JSON.stringify(validateBattleText(buildBattleText(files, champions)));
  writeFileSync(OUTPUT, json);
  console.log(`${fileURLToPath(OUTPUT)}: ${(json.length / 1024).toFixed(0)} KB`);
  const catalog = code => JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), "utf8"));
  const english = await inLanguage("en", catalog("en"), () => buildBattleTextEn(files, champions));
  if (english.moves?.flamethrower?.name !== "Flamethrower" || english.pokedex?.charizard !== "Charizard") throw new Error("the English battle text failed validation");
  writeFileSync(OUTPUT_EN, JSON.stringify(english));
  writeFileSync(INFO_EN, JSON.stringify(buildBattleInfoEn(files)));
  console.log(`${fileURLToPath(OUTPUT_EN)}, ${fileURLToPath(INFO_EN)}`);
  const japanese = validateBattleTextJa(await inLanguage("ja", catalog("ja"), () => buildBattleTextJa(files, champions, JSON.parse(readFileSync(NAMES_JA, "utf8")))));
  writeFileSync(OUTPUT_JA, JSON.stringify(japanese));
  const unnamed = (table) => Object.entries(table).filter(([, row]) => row.name && !KANA.test(row.name)).map(([id]) => id);
  console.log(`${fileURLToPath(OUTPUT_JA)}; left in English: moves ${unnamed(japanese.moves).length}, abilities ${unnamed(japanese.abilities).length}, items ${unnamed(japanese.items).length}, species ${Object.values(japanese.pokedex).filter((name) => !KANA.test(name)).length}`);
}
