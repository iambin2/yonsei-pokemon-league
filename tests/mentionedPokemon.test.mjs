import assert from "node:assert/strict";
import test from "node:test";
import { mentionedPokemon } from "../src/services/mentionedPokemon.js";

const names = [["하마돈", "Hippowdon"], ["야돈", "Slowpoke"], ["한카리아스", "Garchomp"], ["메가한카리아스", "Garchomp-Mega"], ["뮤", "Mew"]];
test("the first Pokémon a post names stands for it, the title before the body", () => {
  assert.equal(mentionedPokemon(["하품 이야기", "선봉은 하마돈, 뒤는 한카리아스"], names).sprite, "Hippowdon");
  assert.equal(mentionedPokemon(["한카리아스 샘플", "하마돈"], names).sprite, "Garchomp");
  assert.equal(mentionedPokemon(["메가한카리아스가 강합니다"], names).sprite, "Garchomp-Mega", "the longer name at the same place");
});
test("a name inside another word, or a one letter name, is not a mention", () => {
  assert.equal(mentionedPokemon(["사야돈이", "야돈까스 먹자", "뮤지컬"], names), null);
  assert.equal(mentionedPokemon(["야돈은 귀엽다"], names).sprite, "Slowpoke");
  assert.equal(mentionedPokemon(["", undefined], names), null);
});
