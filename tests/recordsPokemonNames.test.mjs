import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { legacyPokemonNamer, buildHallOfFameArtworkLookup, resolveHallOfFameArtwork } from "../src/services/hallOfFamePresentation.js";
import { buildNormalizedRecordsProjection } from "../src/services/normalizedRecordsProjection.js";
import { FORM_WORDS, findRecordsPokemon, loadRecordsPokemonDirectory } from "../src/services/recordsPokemon.js";
import { setLangForTest } from "../src/i18n/lang.js";

const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");

test("a Pokémon's address opens in every language, whichever language it was shared in", async t => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, text: async () => read("data/records-pokemon.json") }));
  t.after(() => setLangForTest("ko"));
  const directory = await loadRecordsPokemonDirectory();
  const named = {
    garchomp: ["한카리아스", "Garchomp", "ガブリアス"],
    garchompmega: ["메가한카리아스", "Mega Garchomp", "メガガブリアス"],
    charizardmegax: ["메가리자몽X", "Mega Charizard X", "メガリザードンX"],
    raichualola: ["알로라 라이츄", "Alolan Raichu", "ライチュウ（アローラのすがた）"],
    rotomwash: ["워시로토무", "Wash Rotom", "ウォッシュロトム"],
    lycanrocmidnight: ["루가루암 (한밤중의 모습)", "Lycanroc (Midnight)", "ルガルガン(Midnight)"],
  };
  for (const [at, language] of ["ko", "en", "ja"].entries()) {
    setLangForTest(language);
    const rows = Object.keys(named).map(id => ({ name: directory.get(id).localName }));
    for (const names of Object.values(named)) for (const asked of names) {
      assert.equal(findRecordsPokemon(rows, asked, directory)?.name, names[at], `${asked} read in ${language}`);
    }
    assert.equal(findRecordsPokemon(rows, "없는포켓몬", directory), null);
  }
  // one Korean name covers several forms: the form the rows have answers
  setLangForTest("en");
  assert.equal(findRecordsPokemon([{ name: "Wooper (Paldea)" }], "우파", directory).name, "Wooper (Paldea)");
  // before the directory arrives, and for a name it lacks, the name is matched as written
  assert.equal(findRecordsPokemon([{ name: "메가리자몽" }], "메가리자몽", null).name, "메가리자몽");
});

test("an old party's Korean names join the reader's rows, its champion and its picture with them", async t => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, text: async () => read("data/records-pokemon.json") }));
  t.after(() => setLangForTest("ko"));
  const directory = await loadRecordsPokemonDirectory();
  const data = {
    champions: [{ name: "가", gen: "초대", season: 1, team: "따라큐, 히스이 대검귀" }],
    brackets: [{
      id: "old", mode: "individual", format: "elim", applied: { tournamentKey: "pylite", date: "2024.02", season: "YPL 시즌 1" },
      participants: [{ id: "a", name: "가", party: "따라큐, 히스이 대검귀" }, { id: "b", name: "나", party: "따라큐, 메가리자몽" }],
    }],
  };
  const named = { ko: ["따라큐", "히스이 대검귀"], en: ["Mimikyu", "Hisuian Samurott"], ja: ["ミミッキュ", "ダイケンキ（ヒスイのすがた）"] };
  for (const [language, [mimikyu, samurott]] of Object.entries(named)) {
    setLangForTest(language);
    const snapshot = buildNormalizedRecordsProjection(data, {}, directory);
    const row = name => snapshot.pokemon.find(p => p.name === name);
    assert.equal(snapshot.pokemon.length, 3);
    assert.deepEqual([row(mimikyu).entries, row(mimikyu).champions.length], [2, 1]);
    assert.deepEqual([row(samurott).entries, row(samurott).champions.length], [1, 1]);
    // a mega whose letter was never written stays as it was written, and no directory means the names stay too
    assert.equal(row("메가리자몽").entries, 1);
    assert.equal(legacyPokemonNamer(null)("따라큐"), "따라큐");
    assert.match(resolveHallOfFameArtwork({ name: samurott }, buildHallOfFameArtworkLookup(directory)), /samurott-hisui/);
  }
});

test("the form words said without a catalog are the catalogs' own", () => {
  const keys = { Mega: "메가{0}{1}{2}", Alola: "알로라 {0}", Galar: "가라르 {0}", Hisui: "히스이 {0}", Heat: "히트{0}", Wash: "워시{0}", Frost: "프로스트{0}", Fan: "스핀{0}", Mow: "커트{0}", other: "{0} ({1})||form" };
  for (const [language, words] of Object.entries(FORM_WORDS)) {
    const catalog = JSON.parse(read(`i18n/${language}.json`));
    assert.deepEqual(words, Object.fromEntries(Object.entries(keys).map(([form, ko]) => [form, catalog[ko]])));
  }
});
