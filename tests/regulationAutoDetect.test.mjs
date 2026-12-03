import test from "node:test";
import assert from "node:assert/strict";
import {
  extractDeltaFromBanlist,
  findNextRegulation,
  parseShowdownChampionsFormats,
} from "../scripts/detect-regulation.mjs";

const SAMPLE_FORMATS_TS = `
	{
		name: "[Gen 9 Champions] BSS Reg M-E",
		mod: 'champions',
		ruleset: ['Flat Rules'],
	},
	{
		name: "[Gen 9 Champions] BSS Reg M-D",
		mod: 'champions',
		ruleset: ['Flat Rules'],
		banlist: ['Heatran', 'Tatsugiri', 'Greninja-Bond', 'Choice Band', 'Heatranite'],
	},
	{
		name: "[Gen 9 Champions] VGC 2026 Reg M-E",
		mod: 'champions',
		gameType: 'doubles',
		ruleset: ['Flat Rules'],
	},
	{
		name: "[Gen 9 Champions] VGC 2026 Reg M-E (Bo3)",
		mod: 'champions',
		gameType: 'doubles',
		ruleset: ['Flat Rules', 'Best of = 3'],
	},
	{
		name: "[Gen 9 Champions] VGC 2026 Reg M-D",
		mod: 'champions',
		gameType: 'doubles',
		ruleset: ['Flat Rules'],
		banlist: ['Heatran', 'Tatsugiri', 'Greninja-Bond', 'Choice Band', 'Heatranite'],
	},
`;

test("parseShowdownChampionsFormats extracts singles, doubles, and banlist per regulation", () => {
  const regs = parseShowdownChampionsFormats(SAMPLE_FORMATS_TS);
  assert.deepEqual(regs.map(r => r.id), ["m-d", "m-e"]);
  const md = regs.find(r => r.id === "m-d");
  assert.equal(md.singlesId, "gen9championsbssregmd");
  assert.equal(md.doublesId, "gen9championsvgc2026regmd");
  assert.deepEqual(md.banlist, ["Heatran", "Tatsugiri", "Greninja-Bond", "Choice Band", "Heatranite"]);
  const me = regs.find(r => r.id === "m-e");
  assert.equal(me.singlesId, "gen9championsbssregme");
  assert.equal(me.doublesId, "gen9championsvgc2026regme");
  assert.deepEqual(me.banlist, []);
});

test("findNextRegulation returns unseen complete regulation and null when up to date", () => {
  const regs = parseShowdownChampionsFormats(SAMPLE_FORMATS_TS);
  const next = findNextRegulation({ regulations: { "m-d": {} } }, regs);
  assert.equal(next?.id, "m-e");
  const none = findNextRegulation({ regulations: { "m-d": {}, "m-e": {} } }, regs);
  assert.equal(none, null);
});

test("extractDeltaFromBanlist separates species forms and item IDs cleanly", () => {
  const delta = extractDeltaFromBanlist(["Heatran", "Tatsugiri", "Greninja-Bond", "Choice Band", "Heatranite"]);
  assert.deepEqual(delta.addedPokemon, [
    "Heatran",
    "Tatsugiri",
    "Tatsugiri [Droopy Form]",
    "Tatsugiri [Stretchy Form]",
    "Greninja [Battle Bond]",
  ]);
  assert.deepEqual(delta.addedItems, ["choiceband", "heatranite"]);
  assert.deepEqual(delta.unknown, []);
});
