import test from "node:test";
import assert from "node:assert/strict";
import { dexFor, formatId, validateTeam } from "../supabase/functions/battle/engine.mjs";
import { faults, hpAt50 } from "../scripts/check-sets.mjs";
import { ensureBellyDrumEvenHp, generateIdealSets } from "../scripts/fill-missing-samples.mjs";
import { upgradeRegulationSets } from "../scripts/upgrade-regulation-sets.mjs";
import { deriveMegaStoneKorean } from "../scripts/sync-localization-ko.mjs";

test("role-aware generateIdealSets builds legal, common-sense-checked sets including Mega sets", () => {
  const formatid = formatId("m-d", "singles");
  const dex = dexFor(formatid);
  for (const name of ["Heatran", "Latias", "Dondozo", "Gliscor", "Regieleki"]) {
    const sp = dex.species.get(name);
    const sets = generateIdealSets(sp, formatid, "singles");
    assert.ok(sets.length >= 1, `${name} should produce at least one set`);
    for (const s of sets) {
      const team = [{ name: "", species: sp.name, ability: s.ability, item: s.items[0], moves: s.moves, nature: s.nature, evs: s.evs, level: 50 }];
      assert.equal(validateTeam(formatid, team), null, `${name} set must be legal`);
      assert.deepEqual(faults(sp.name, s, "singles"), [], `${name} set must pass common-sense and live-learnset checks`);
    }
  }
  const heatranSets = generateIdealSets(dex.species.get("Heatran"), formatid, "singles");
  assert.ok(heatranSets.some(s => s.items[0] === "Heatranite" && s.mega), "Heatran should include its Mega Stone set");
});

test("rule-driven upgradeRegulationSets automatically adds newly unlocked Mega Stones and item upgrades", () => {
  const fakeData = {
    "m-d": {
      singles: [
        {
          species: "Heatran",
          usage: 0.1,
          sets: [{ weight: 1, ability: "Flash Fire", items: ["Leftovers"], moves: ["Magma Storm", "Earth Power", "Flash Cannon", "Taunt"], nature: "Modest", evs: { hp: 32, spa: 32, spe: 2 } }],
        },
        {
          species: "Goodra-Hisui",
          usage: 0.05,
          sets: [{ weight: 1, ability: "Gooey", items: ["Leftovers"], moves: ["Draco Meteor", "Dragon Tail", "Flamethrower", "Heavy Slam"], nature: "Quiet", evs: { hp: 32, spa: 32, atk: 2 } }],
        },
      ],
      doubles: [],
    },
  };
  const fakeManifest = {
    regulations: {
      "m-d": { addedItems: ["heatranite", "assaultvest"] },
    },
  };
  const changes = upgradeRegulationSets(fakeData, "m-d", fakeManifest);
  assert.ok(changes.some(c => c.includes("Heatran") && c.includes("Heatranite")), "should auto-add newly unlocked Mega set");
  assert.ok(changes.some(c => c.includes("Goodra-Hisui") && c.includes("Assault Vest")), "should auto-upgrade bulky 4-attack set to Assault Vest");
  assert.equal(fakeData["m-d"].singles[0].sets[0].items[0], "Heatranite");
  assert.equal(fakeData["m-d"].singles[1].sets[0].items[0], "Assault Vest");
});

test("deriveMegaStoneKorean automatically names brand-new Champions Mega Stones", () => {
  const koMap = { heatran: "히드런", charizard: "리자몽", garchomp: "한카리아스" };
  assert.equal(deriveMegaStoneKorean({ name: "Heatranite", megaStone: { Heatran: "Heatran-Mega" } }, koMap), "히드런나이트");
  assert.equal(deriveMegaStoneKorean({ name: "Charizardite X", megaStone: { Charizard: "Charizard-Mega-X" } }, koMap), "리자몽나이트X");
  assert.equal(deriveMegaStoneKorean({ name: "Garchompite Z", megaStone: { Garchomp: "Garchomp-Mega-Z" } }, koMap), "한카리아스나이트Z");
});

test("live Champions learnset check blocks removed SV moves and Belly Drum helper enforces even HP", () => {
  assert.ok(faults("Dondozo", { items: ["Leftovers"], ability: "Unaware", moves: ["Wave Crash", "Yawn", "Protect", "Body Press"], nature: "Impish", evs: { hp: 32, def: 32, spd: 2 } }).length > 0);
  const fixed = ensureBellyDrumEvenHp("Azumarill", ["Belly Drum", "Aqua Jet", "Play Rough", "Liquidation"], { hp: 26, atk: 31, def: 9 });
  assert.equal(hpAt50("Azumarill", fixed) % 2, 0);
  assert.equal(Object.values(fixed).reduce((a, b) => a + b, 0), 66);
});
