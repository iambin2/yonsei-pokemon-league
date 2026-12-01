// The battle text and names in Japanese (scripts/build-battle-text.mjs, scripts/build-names-ja.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));

test("Japanese battle text speaks Japanese", () => {
  const ja = read("src/data/battle-text-ja.json");
  assert.equal(ja.pokedex.charizard, "リザードン");
  assert.equal(ja.moves.flamethrower.name, "かえんほうしゃ");
  assert.match(ja.default.default.opposingPokemon, /相手/);
});

test("the Japanese names cover moves and natures", () => {
  const names = read("src/data/names-ja.json");
  assert.equal(names.moves.flamethrower, "かえんほうしゃ");
  assert.equal(names.natures.adamant, "いじっぱり");
  assert.equal(Object.keys(names.natures).length, 25);
});
