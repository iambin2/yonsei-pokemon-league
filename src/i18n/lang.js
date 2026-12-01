/* The site's language (사이트의 언어): 한국어, English or 日本語, remembered on each device. Plain JS with no React, since the battle
   function's bundle reaches it through src/services/streak.js (scripts/build-battle-engine.mjs); the hook is useLang.js. */
import { loadCatalog, t } from "./t.js";

const KEY = "ypl:lang:v1";
const OLD_KEY = "ypl-battle:lang:v1"; // the battle's own switch before the whole site had one (2026-11-30)
// the choice as the switch shows it: each language in its own words
export const LANGS = [["ko", "한국어"], ["en", "English"], ["ja", "日本語"]];
const known = v => LANGS.some(([k]) => k === v);

/* the stored language, the battle's older key moved over once */
export function readStoredLang(storage) {
  try {
    const saved = storage.getItem(KEY);
    if (saved != null) return known(saved) ? saved : "ko";
    const old = storage.getItem(OLD_KEY);
    if (old == null) return "ko";
    const moved = known(old) ? old : "ko";
    storage.setItem(KEY, moved);
    storage.removeItem(OLD_KEY);
    return moved;
  } catch { return "ko"; }
}

let current = readStoredLang(globalThis.localStorage);
// the page says its language from the start (screen readers, the browser's own hyphenation and quotes)
if (typeof document !== "undefined") document.documentElement.lang = current;
const listeners = new Set();

export const lang = () => current;
export const onLang = f => { listeners.add(f); return () => listeners.delete(f); };
/* the catalog is read first, so nothing draws in a language whose words are not there yet */
export async function setLang(next) {
  const to = known(next) ? next : "ko";
  await loadCatalog(to);
  if (to === current) return;
  current = to;
  try { globalThis.localStorage.setItem(KEY, to); } catch { /* 이번 방문 동안만 바뀐다 */ }
  if (typeof document !== "undefined") document.documentElement.lang = to;
  listeners.forEach(f => f());
}
export const setLangForTest = next => { current = next; };

/* a trainer's name as the battle shows it: the computer is named 컴퓨터 in every log (engine.mjs CPU_NAME) and a player with the computer
   who gave no name plays as 나; both are kept in Korean and said in the reader's language */
export const trainerName = name => (name === "컴퓨터" ? t("컴퓨터") : name === "나" ? t("나") : name);
