import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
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
  // an old record's Korean name stands as its own row in English: the fuller row of the same Pokémon answers for both
  setLangForTest("en");
  assert.equal(findRecordsPokemon([{ name: "Mimikyu" }, { name: "따라큐" }], "따라큐", directory).name, "Mimikyu");
  // before the directory arrives, and for a name it lacks, the name is matched as written
  assert.equal(findRecordsPokemon([{ name: "메가리자몽" }], "메가리자몽", null).name, "메가리자몽");
});

test("the form words said without a catalog are the catalogs' own", () => {
  const keys = { Mega: "메가{0}{1}{2}", Alola: "알로라 {0}", Galar: "가라르 {0}", Hisui: "히스이 {0}", Heat: "히트{0}", Wash: "워시{0}", Frost: "프로스트{0}", Fan: "스핀{0}", Mow: "커트{0}", other: "{0} ({1})||form" };
  for (const [language, words] of Object.entries(FORM_WORDS)) {
    const catalog = JSON.parse(read(`i18n/${language}.json`));
    assert.deepEqual(words, Object.fromEntries(Object.entries(keys).map(([form, ko]) => [form, catalog[ko]])));
  }
});
