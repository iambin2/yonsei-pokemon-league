// Every sample set of the current regulation makes sense as a whole (scripts/check-sets.mjs): no Light Clay without a screen, no Heat
// Rock without the sun, no Weather Ball without weather in singles, no ability or item that does nothing for its moves (2026-11-19, the
// owner: "빛의점토인데 벽 기술이 없는 경우 같이 상식에서 벗어난 샘플들 좀 있음. 전부 상식 선에서의 샘플로 완성 부탁").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { faults, misspent } from "../scripts/check-sets.mjs";
import { RANKER_OVERRIDES_MD } from "../scripts/ranker-overrides-md.mjs";
import { DEFAULT_REGULATION_ID } from "../src/data/teamBuilderRegulations.js";

const sets = JSON.parse(readFileSync(new URL("../src/data/random-sets.json", import.meta.url), "utf8"));

test("every active and m-c sample set makes sense", () => {
  const bad = [];
  for (const reg of new Set([DEFAULT_REGULATION_ID, "m-c"])) {
    for (const kind of ["singles", "doubles"]) for (const e of sets[reg][kind]) for (const s of e.sets) {
      const f = faults(e.species, s, kind);
      if (kind === "singles" && reg === DEFAULT_REGULATION_ID) f.push(...misspent(s));
      if (f.length) bad.push(`${reg} ${kind} ${e.species} [${s.items[0]}: ${s.moves.join(", ")}]: ${f.join("; ")}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("the checks catch what they are for", () => {
  const set = (items, moves, ability = "Prankster", nature = "Bold") => ({ items, moves, ability, nature, evs: { hp: 32, def: 32, spd: 2 } });
  assert.ok(faults("Klefki", set(["Light Clay"], ["Draining Kiss", "Thunder Wave", "Spikes", "Foul Play"])).length);
  assert.deepEqual(faults("Klefki", set(["Light Clay"], ["Light Screen", "Reflect", "Thunder Wave", "Draining Kiss"])), []);
  assert.ok(faults("Castform", set(["Life Orb"], ["Weather Ball", "Thunder", "Ice Beam", "Energy Ball"], "Forecast", "Modest")).length);
  assert.ok(faults("Wigglytuff", set(["Leftovers"], ["Calm Mind", "Nasty Plot", "Moonblast", "Flamethrower"], "Competitive", "Calm")).length);
  // Belly Drum sets must have even level-50 HP (Azumarill base HP 100 -> 175 + evHP, so evHP=26 is 201 odd, evHP=27 is 202 even)
  assert.ok(faults("Azumarill", { items: ["Sitrus Berry"], moves: ["Belly Drum", "Aqua Jet", "Play Rough", "Liquidation"], ability: "Huge Power", nature: "Adamant", evs: { hp: 26, atk: 31, def: 9 } }).length);
  assert.deepEqual(faults("Azumarill", { items: ["Sitrus Berry"], moves: ["Belly Drum", "Aqua Jet", "Play Rough", "Liquidation"], ability: "Huge Power", nature: "Adamant", evs: { hp: 27, atk: 31, def: 8 } }), []);
  // points against the nature, the item or the plan; and a berry move without its berry
  assert.equal(misspent({ items: ["Focus Sash"], moves: ["Trick Room"], nature: "Adamant", evs: { hp: 32, spe: 32 } }).length, 3);
  assert.deepEqual(misspent(set(["Leftovers"], ["Trick Room"])), []);
  // the same points are left alone in a build a player brought as a whole
  assert.deepEqual(misspent({ items: ["Focus Sash"], moves: ["Trick Room"], nature: "Adamant", evs: { hp: 32, spe: 32 }, from: "1" }), []);
  assert.ok(faults("Simisear", set(["Focus Sash"], ["Belch", "Flamethrower"], "Gluttony")).length);
  // Rapid Spin's Speed is something to pass, and so are Superpower's drops under Contrary, but not without it
  assert.deepEqual(faults("Tatsugiri", set(["Leftovers"], ["Rapid Spin", "Baton Pass", "Surf"], "Storm Drain")), []);
  assert.deepEqual(faults("Malamar", set(["Leftovers"], ["Superpower", "Baton Pass"], "Contrary")), []);
  // Wide Guard beside Protect is another job, Protect beside Detect is not; a Weakness Policy is a boost for Stored Power
  assert.deepEqual(faults("Armarouge", set(["Weakness Policy"], ["Stored Power", "Armor Cannon", "Wide Guard", "Protect"], "Flash Fire", "Modest"), "doubles"), []);
  assert.ok(faults("Blaziken", set(["Leftovers"], ["Protect", "Detect", "Flare Blitz"], "Speed Boost")).length);
  assert.ok(faults("Malamar", set(["Leftovers"], ["Superpower", "Baton Pass"], "Suction Cups")).length);
  // a player's set as scripts/learn-cpu-sets.mjs reads it has one item, not a list (that threw from 2026-11-09 to 11-23)
  assert.ok(faults("Klefki", { item: "Life Orb", moves: ["Thunder Wave", "Spikes", "Reflect", "Light Screen"], ability: "Prankster" }).length);
});

// The hand-set builds are whole builds (docs/SAMPLE_SETS.md 6장): never the same moves, nature and points under another item, never a
// Focus Sash on a Pokémon given full HP (but for a build a player's article shows, `from`), and weights that add up to one.
test("the hand-set m-d builds are each a build of their own", () => {
  const bad = [];
  for (const kind of ["singles", "doubles"]) for (const [species, list] of Object.entries(RANKER_OVERRIDES_MD[kind])) {
    const seen = new Set();
    if (Math.abs(list.reduce((sum, s) => sum + s.weight, 0) - 1) > 1e-6) bad.push(`${species}: weights`);
    for (const s of list) {
      const key = `${[...s.moves].sort()}|${s.nature}|${Object.entries(s.evs).sort()}`;
      if (seen.has(key)) bad.push(`${species} [${s.items[0]}]: only the item differs`);
      seen.add(key);
      if (!s.from && s.items[0] === "Focus Sash" && (s.evs.hp || 0) >= 20) bad.push(`${species}: Focus Sash with full HP`);
      if (Object.values(s.evs).reduce((a, b) => a + b, 0) !== 66) bad.push(`${species} [${s.items[0]}]: points`);
      bad.push(...[...faults(species, s, kind), ...misspent(s)].map(f => `${kind} ${species} [${s.items[0]}: ${s.moves.join(", ")}]: ${f}`));
    }
  }
  assert.deepEqual(bad, []);
});
