/* The battle's language, now the site's (src/i18n/lang.js): this file only keeps the battle's L("한국어", "English") working until
   those calls move to t() (docs/superpowers/plans/2026-12-01-site-languages.md Task 3), then it goes. */
import { LANGS as SITE_LANGS, lang, onLang, setLang } from "../i18n/lang.js";

export const battleLang = lang;
export const isEnglish = () => lang() === "en";
export const L = (ko, en) => (lang() === "en" ? en : ko);
export const setBattleLang = setLang;
export const onBattleLang = onLang;
/* a [key, word, …] row of a choice list made once at import whose words read the language when they are read:
   liveRow("open", ["공개 방", "Public room"]) destructures as [key, label] like the plain row it replaces */
export function liveRow(key, ...words) {
  const row = [key];
  words.forEach((w, i) => Object.defineProperty(row, i + 1, { enumerable: true, get: () => (Array.isArray(w) ? L(w[0], w[1]) : w) }));
  return row;
}
const NAMED = { 컴퓨터: "Computer", 나: "Me" };
export const trainerName = name => (NAMED[name] ? L(name, NAMED[name]) : name);
// the battle's switch still offers the two languages its words are written in
export const LANGS = SITE_LANGS.slice(0, 2);
