/* The battle's language (배틀 화면의 언어): Korean, or English for a player who reads the battle in English.
   Only the battle page and what it shows switch; the rest of the site stays Korean. Each device keeps its own choice.
   Every word on the battle screen is written as L("한국어", "English") where it is drawn, never in a constant made at import,
   so the screen reads the language at the moment it draws. */
const KEY = "ypl-battle:lang:v1";
const read = () => { try { return localStorage.getItem(KEY) === "en" ? "en" : "ko"; } catch { return "ko"; } };
let lang = read();
const listeners = new Set();

export const battleLang = () => lang;
export const isEnglish = () => lang === "en";
export const L = (ko, en) => (lang === "en" ? en : ko);
export function setBattleLang(next) {
  const to = next === "en" ? "en" : "ko";
  if (to === lang) return;
  lang = to;
  try { localStorage.setItem(KEY, to); } catch { /* 이번 방문 동안만 바뀐다 */ }
  listeners.forEach(f => f());
}
export const onBattleLang = f => { listeners.add(f); return () => listeners.delete(f); };
/* a [key, word, …] row of a choice list made once at import whose words read the language when they are read:
   liveRow("open", ["공개 방", "Public room"]) destructures as [key, label] like the plain row it replaces */
export function liveRow(key, ...words) {
  const row = [key];
  words.forEach((w, i) => Object.defineProperty(row, i + 1, { enumerable: true, get: () => (Array.isArray(w) ? L(w[0], w[1]) : w) }));
  return row;
}
/* a trainer's name as the battle shows it: the computer is named 컴퓨터 in every log (engine.mjs CPU_NAME) and a player with the computer
   who gave no name plays as 나; both are kept in Korean and said in English as Computer and Me */
const NAMED = { 컴퓨터: "Computer", 나: "Me" };
export const trainerName = name => (NAMED[name] ? L(name, NAMED[name]) : name);
// the choice as the switch shows it: each language in its own words
export const LANGS = [["ko", "한국어"], ["en", "English"]];
