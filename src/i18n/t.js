/* t("한국어 원문 {0}", [값]): a line of the screen in the reader's language. The Korean source is the key of en.json and ja.json, and
   Korean fills the source itself. {0}, {1} … are values; in the Korean only, {0:subject} (topic, object, conjunctive, directional)
   puts the particle that fits the value after it (josa.js). A catalog value is a string or, for English plurals, { one, other }
   (one when values[0] is 1). A key the catalog lacks, or holds as null, is shown in Korean. */
import { josa } from "../services/josa.js";
import { lang } from "./lang.js";

const catalogs = { ko: {} };

function fill(text, values, korean) {
  return text.replace(/\{(\d+)(?::(\w+))?\}/g, (hole, i, kind) => {
    if (!values || !(i in values)) return hole;
    const v = String(values[i]);
    return korean && kind ? josa(v, kind) : v;
  });
}

export function t(ko, values) {
  const entry = catalogs[lang()]?.[ko];
  const text = typeof entry === "string" ? entry : entry && typeof entry.other === "string" ? (values?.[0] === 1 ? entry.one ?? entry.other : entry.other) : null;
  return text == null ? fill(ko, values, true) : fill(text, values, false);
}

/* a [key, label, …] row of a choice list made once at import, whose labels read the language when they are read:
   liveRow("open", () => t("공개 방")) destructures as [key, label] like the plain row it replaces */
export function liveRow(key, ...words) {
  const row = [key];
  words.forEach((w, i) => Object.defineProperty(row, i + 1, { enumerable: true, get: () => (typeof w === "function" ? w() : w) }));
  return row;
}

// each catalog is its own file the build splits off, read once; the battle function's bundle never calls this
const files = () => import.meta.glob(["./en.json", "./ja.json"], { import: "default" });
export async function loadCatalog(to) {
  if (catalogs[to]) return;
  catalogs[to] = await files()[`./${to}.json`]();
}
export const catalogReady = () => Boolean(catalogs[lang()]);
export const setCatalogForTest = (to, catalog) => { catalogs[to] = catalog; };
