// The site's language (src/i18n): Korean fills its own source, English and Japanese read a catalog keyed by that Korean source.
import test from "node:test";
import assert from "node:assert/strict";

const store = new Map();
const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { t, setCatalogForTest } = await import("../src/i18n/t.js");
const { lang, onLang, readStoredLang, setLang, setLangForTest } = await import("../src/i18n/lang.js");

test("ko fills the source itself, particles chosen by the name", () => {
  setLangForTest("ko");
  assert.equal(t("{0:subject} 기권했다.", ["리자몽"]), "리자몽이 기권했다.");
  assert.equal(t("{0:subject} 기권했다.", ["피카츄"]), "피카츄가 기권했다.");
  assert.equal(t("저장한 팀 {0}개", [3]), "저장한 팀 3개");
});

test("en and ja read the catalog, and a missing key falls back to the Korean", () => {
  setCatalogForTest("en", { "{0:subject} 기권했다.": "{0} forfeited.", "저장한 팀 {0}개": { one: "{0} saved team", other: "{0} saved teams" }, "빈 값": null });
  setLangForTest("en");
  assert.equal(t("{0:subject} 기권했다.", ["Charizard"]), "Charizard forfeited.");
  assert.equal(t("저장한 팀 {0}개", [1]), "1 saved team");
  assert.equal(t("저장한 팀 {0}개", [2]), "2 saved teams");
  assert.equal(t("사전에 없는 문장"), "사전에 없는 문장");
  assert.equal(t("빈 값"), "빈 값", "a null entry is not translated yet");
  assert.equal(t("{0:topic} 없다", ["리자몽"]), "리자몽은 없다", "the Korean fallback keeps its particles");
  setLangForTest("ko");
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
