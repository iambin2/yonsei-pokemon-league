/* t("한국어 원문 {0}", [값]): a line of the screen in the reader's language. The Korean source is the key of en.json and ja.json, and
   Korean fills the source itself. {0}, {1} … are values; in the Korean only, {0:subject} (topic, object, conjunctive, directional)
   puts the particle that fits the value after it (josa.js). A catalog value is a string or, for English plurals, { one, other }
   (one when values[0] is 1). A translation may say a value its own way: {0:ordinal} (English 1st, 2nd), {0:month} (a month's number
   as the language names it), or leave a value the Korean needs and it does not with {0:omit}. A key the catalog lacks, or holds as
   null, is shown in Korean. The same Korean said two ways in another language carries the second way after || as its context
   ("공격||Atk", a stat in a narrow column); Korean shows what is before it. */
import { josa } from "../services/josa.js";
import { lang } from "./lang.js";

const catalogs = { ko: {} };

const ordinal = n => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;
const SAY = {
  ordinal: v => (lang() === "en" ? ordinal(Number(v)) : v),
  month: v => new Date(Date.UTC(2000, Number(v) - 1)).toLocaleString(lang(), { month: "long", timeZone: "UTC" }),
  omit: () => "",
};

function fill(text, values, korean) {
  return text.replace(/\{(\d+)(?::(\w+))?\}/g, (hole, i, kind) => {
    if (!values || !(i in values)) return hole;
    const v = String(values[i]);
    return !kind ? v : korean ? josa(v, kind) : SAY[kind] ? SAY[kind](v) : v;
  });
}

export function t(ko, values) {
  const entry = catalogs[lang()]?.[ko];
  const text = typeof entry === "string" ? entry : entry && typeof entry.other === "string" ? (values?.[0] === 1 ? entry.one ?? entry.other : entry.other) : null;
  return text == null ? fill(ko.replace(/\|\|[\s\S]*$/, ""), values, true) : fill(text, values, false);
}

/* a line with marked-up values: rich(t("{0}연승, {1}회 도전"), [<b key="w">{wins}</b>, <b key="r">{runs}</b>]) is the line's words with
   each value in its place (t() leaves the holes when it gets no values), for React to draw */
// the separator a list's items take in the reader's language: ", " in Korean and English, "、" in Japanese
export const sep = () => t(", ||list separator");

export const rich = (text, values) => text.split(/\{(\d+)(?::\w+)?\}/).map((part, i) => (i % 2 ? values[part] : part)).filter(part => part !== "");

/* a [key, label, …] row of a choice list made once at import, whose labels read the language when they are read:
   liveRow("open", () => t("공개 방")) destructures as [key, label] like the plain row it replaces */
export function liveRow(key, ...words) {
  const row = [key];
  words.forEach((w, i) => Object.defineProperty(row, i + 1, { enumerable: true, get: () => (typeof w === "function" ? w() : w) }));
  return row;
}

// each catalog is its own file the build splits off, read once; the battle function's bundle never calls this
const files = () => import.meta.glob(["./en.json", "./ja.json"], { import: "default" });
// the game's names in Japanese (move, item, ability, nature; scripts/build-names-ja.mjs) come with the Japanese catalog
const nameFiles = () => import.meta.glob(["../data/names-ja.json"], { import: "default" });
const names = {};
export async function loadCatalog(to) {
  if (catalogs[to]) return;
  const [catalog, table] = await Promise.all([files()[`./${to}.json`](), to === "ja" ? nameFiles()["../data/names-ja.json"]() : null]);
  if (table) names[to] = table;
  catalogs[to] = catalog;
}
/* the names of moves, items, abilities and natures in the reader's language, by Showdown id; null for English (the names are
   Showdown's own) and for Korean (the team builder's own table, src/data/teamBuilderLocalization.js) */
export const gameNames = () => names[lang()] || null;
export const catalogReady = () => Boolean(catalogs[lang()]);
export const setCatalogForTest = (to, catalog) => { catalogs[to] = catalog; };
