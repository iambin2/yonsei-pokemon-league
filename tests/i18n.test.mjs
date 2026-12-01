// The site's language (src/i18n): Korean fills its own source, English and Japanese read a catalog keyed by that Korean source.
import test from "node:test";
import assert from "node:assert/strict";

const store = new Map();
const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { rich, t, setCatalogForTest } = await import("../src/i18n/t.js");
const { lang, onLang, readStoredLang, setLang, setLangForTest } = await import("../src/i18n/lang.js");

test("ko fills the source itself, particles chosen by the name", () => {
  setLangForTest("ko");
  assert.equal(t("{0:subject} 기권했다.", ["리자몽"]), "리자몽이 기권했다.");
  assert.equal(t("{0:subject} 기권했다.", ["피카츄"]), "피카츄가 기권했다.");
  assert.equal(t("저장한 팀 {0}개", [3]), "저장한 팀 3개");
  assert.equal(t("공격||Atk"), "공격", "a context after || is never shown");
});

test("en and ja read the catalog, and a missing key falls back to the Korean", () => {
  setCatalogForTest("en", { "{0:subject} 기권했다.": "{0} forfeited.", "저장한 팀 {0}개": { one: "{0} saved team", other: "{0} saved teams" }, "빈 값": null });
  setLangForTest("en");
  assert.equal(t("{0:subject} 기권했다.", ["Charizard"]), "Charizard forfeited.");
  assert.equal(t("저장한 팀 {0}개", [1]), "1 saved team");
  assert.equal(t("저장한 팀 {0}개", [2]), "2 saved teams");
  assert.equal(t("사전에 없는 문장"), "사전에 없는 문장");
  assert.equal(t("빈 값"), "빈 값", "a null entry is not translated yet");
  assert.equal(t("{0}연승||{0} win streak", [3]), "3연승", "a missing context key falls back to its Korean");
  assert.equal(t("{0:topic} 없다", ["리자몽"]), "리자몽은 없다", "the Korean fallback keeps its particles");
  setLangForTest("ko");
});

test("a translation says a value its own way", () => {
  setCatalogForTest("en", { "{0}위": "{0:ordinal}", "{0}년 {1}월": "{1:month} {0}", "{0}층 {1}에서 끝났습니다.": "Ended at {1}.{0:omit}", "{0}연승, {1}회 도전": "{0} wins, {1} runs" });
  setLangForTest("en");
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map(n => t("{0}위", [n])), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "103rd"]);
  assert.equal(t("{0}년 {1}월", [2026, 11]), "November 2026");
  assert.equal(t("{0}층 {1}에서 끝났습니다.", [3, "Floor 3, game 1"]), "Ended at Floor 3, game 1.");
  assert.deepEqual(rich(t("{0}연승, {1}회 도전"), ["<3>", 2]), ["<3>", " wins, ", 2, " runs"]);
  setLangForTest("ko");
  assert.equal(t("{0}위", [1]), "1위");
  assert.deepEqual(rich(t("{0}연승, {1}회 도전"), ["<3>", 2]), ["<3>", "연승, ", 2, "회 도전"]);
});

test("the old battle key moves over once", () => {
  store.clear();
  storage.setItem("ypl-battle:lang:v1", "en");
  assert.equal(readStoredLang(storage), "en");
  assert.equal(storage.getItem("ypl:lang:v1"), "en");
  assert.equal(storage.getItem("ypl-battle:lang:v1"), null);
  storage.setItem("ypl:lang:v1", "xx");
  assert.equal(readStoredLang(storage), "ko", "an unknown value is Korean");
});

test("setLang tells its listeners once the catalog is there", async () => {
  setCatalogForTest("ja", {});
  let heard = 0;
  const off = onLang(() => { heard += 1; });
  await setLang("ja");
  assert.equal(lang(), "ja");
  assert.equal(heard, 1);
  await setLang("ja");
  assert.equal(heard, 1, "the same language is not news");
  off();
  setLangForTest("ko");
});
