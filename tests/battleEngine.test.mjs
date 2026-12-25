// The battle engine as the battle function drives it: state saved as JSON after every turn, a choice that waits kept apart,
// and a finished battle replayed from its input log to the very same log.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { ENGINE, formatId, validateTeam, startBattle, loadBattle, choose, forfeit, readout, replay, randomTeam, setPool, alone } from "../supabase/functions/battle/engine.mjs";
import { requestKey, slotPasses } from "../src/services/battleLog.js";
import { explicit, picker } from "./battlePicker.mjs";

const sp = (spread) => ({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...spread });
const set = (species, item, ability, moves, nature, evs) => ({ species, item, ability, moves, nature, evs: sp(evs), level: 50 });
const TEAM = [
  set("Garchomp", "Choice Scarf", "Rough Skin", ["Earthquake", "Dragon Claw", "Rock Slide", "Protect"], "Jolly", { hp: 2, atk: 32, spe: 32 }),
  set("Charizard-Mega-Y", "Charizardite Y", "Blaze", ["Heat Wave", "Air Slash", "Solar Beam", "Protect"], "Timid", { hp: 2, spa: 32, spe: 32 }),
  set("Incineroar", "Sitrus Berry", "Intimidate", ["Fake Out", "Flare Blitz", "Throat Chop", "Parting Shot"], "Adamant", { hp: 32, atk: 32, spd: 2 }),
  set("Rotom-Wash", "Leftovers", "Levitate", ["Hydro Pump", "Thunderbolt", "Will-O-Wisp", "Protect"], "Modest", { hp: 32, spa: 32, spd: 2 }),
  set("Kingambit", "Black Glasses", "Defiant", ["Kowtow Cleave", "Sucker Punch", "Iron Head", "Protect"], "Adamant", { hp: 32, atk: 32, spe: 2 }),
  set("Sinistcha", "Mental Herb", "Hospitality", ["Matcha Gotcha", "Rage Powder", "Trick Room", "Strength Sap"], "Relaxed", { hp: 32, def: 32, spa: 2 }),
];
const noClock = log => log.split("\n").filter(line => !line.startsWith("|t:|")).join("\n");

// An old node_modules fails elsewhere in ways that read as wrong data or a broken replay (2026-12-23: 0.10.13 stood in for 0.11.2).
test("the installed engine is the one package.json pins and ENGINE names", () => {
  const require = createRequire(import.meta.url);
  const pinned = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).devDependencies;
  for (const name of ["@pkmn/sim", "@pkmn/mods"]) {
    // neither package exports its package.json, so the file is read where Node would find the package
    const file = require.resolve.paths(name).map(dir => `${dir}/${name}/package.json`).find(existsSync);
    assert.equal(JSON.parse(readFileSync(file, "utf8")).version, pinned[name], `${name} in node_modules is not the pinned one: run npm ci`);
  }
  assert.ok(ENGINE.startsWith(`@pkmn/sim@${pinned["@pkmn/sim"]} `), ENGINE);
});

test("legal teams pass Showdown's validator in both regulations and both formats", () => {
  for (const reg of ["m-c", "m-b"]) for (const kind of ["singles", "doubles"]) {
    const problems = validateTeam(formatId(reg, kind), reg === "m-b" ? [...TEAM.slice(0, 5), set("Whimsicott", "Focus Sash", "Prankster", ["Tailwind", "Moonblast", "Encore", "Protect"], "Timid", { hp: 2, spa: 32, spe: 32 })] : TEAM);
    assert.equal(problems, null, `${reg} ${kind}: ${problems}`);
  }
  assert.ok(validateTeam(formatId("m-c", "doubles"), [{ ...TEAM[2], moves: ["Knock Off"] }])?.length, "an illegal move is refused");
  assert.deepEqual(validateTeam(formatId("m-c", "singles"), []), ["파티는 1마리에서 6마리까지입니다."]);
});

test("a random party is six legal species, one of each, every one holding an item, no item twice, in every regulation and format, and it battles", () => {
  for (const reg of ["m-c", "m-b"]) for (const kind of ["singles", "doubles"]) {
    const formatid = formatId(reg, kind);
    for (let n = 0; n < 20; n++) {
      const team = randomTeam(formatid);
      assert.equal(team.length, 6);
      assert.equal(validateTeam(formatid, team), null, `${formatid}: ${validateTeam(formatid, team)}`);
      const items = team.map(set => set.item);
      assert.ok(items.every(Boolean), "every Pokémon holds an item");
      assert.equal(new Set(items).size, items.length, "no item twice");
      assert.ok(team.every(set => set.moves.length === 4 || set.species === "Ditto"), "four moves each (Ditto has only Transform)");
      // a whole set: the item is the set's own, never another's handed on (2026-11-18); Mega Stones may be many
      const pool = setPool(formatid);
      assert.ok(team.every(m => pool.find(e => e.species === m.species).sets.some(s => s.items[0] === m.item && s.moves.join() === m.moves.join())), "each holds its own set whole");
    }
  }
  const battle = startBattle({ formatid: formatId("m-c", "doubles"), seed: [5, 6, 7, 8], p1: { name: "갑", team: randomTeam(formatId("m-c", "doubles")) }, p2: { name: "을", team: randomTeam(formatId("m-c", "doubles")) } });
  assert.ok(choose(battle, {}, "p1", "team 1, 2, 3, 4").ok);
  assert.ok(choose(battle, {}, "p2", "team 1, 2, 3, 4").ok);
  assert.equal(battle.turn, 1);
});

test("a party still being built battles as it stands: two Pokémon, an empty ability; a Pokémon with no move is refused", () => {
  const two = [{ ...TEAM[0], ability: "" }, { ...TEAM[2], item: "" }];
  for (const kind of ["singles", "doubles"]) assert.equal(validateTeam(formatId("m-c", kind), two), null, kind);
  assert.match(validateTeam(formatId("m-c", "doubles"), [{ ...TEAM[0], moves: [] }])[0], /기술이 하나도 없는 포켓몬\(Garchomp\)/);
  // the team preview asks for no more than the party has, and the battle runs
  const battle = startBattle({ formatid: formatId("m-c", "doubles"), seed: [1, 2, 3, 4], p1: { name: "갑", team: two }, p2: { name: "을", team: TEAM } });
  assert.ok(choose(battle, {}, "p1", "team 1, 2").ok);
  assert.ok(choose(battle, {}, "p2", "team 1, 2, 3, 4").ok);
  assert.equal(battle.turn, 1);
  assert.equal(battle.p1.pokemon[0].ability, "sandveil", "the species' first ability stands in for an empty one");
});

test("a battle saved after every turn ends, and its input log replays to the same log", () => {
  for (const kind of ["singles", "doubles"]) for (const seed of [[1, 2, 3, 4], [9, 8, 7, 6], [5, 5, 5, 5]]) {
    const formatid = formatId("m-c", kind);
    let state = JSON.stringify(startBattle({ formatid, seed, p1: { name: "가", team: TEAM }, p2: { name: "나", team: TEAM } }).toJSON());
    let pending = {};
    const pick = { p1: picker(seed[0] + 11), p2: picker(seed[1] + 17) };
    let out;
    for (let step = 0; step < 4000; step++) {
      out = readout(loadBattle(state));
      if (out.ended) break;
      const side = ["p1", "p2"].find(id => out.request[id] && !out.request[id].wait && !pending[id]);
      assert.ok(side, "someone must be asked to choose");
      let done = false;
      for (let tries = 0; tries < 30 && !done; tries++) {
        const battle = loadBattle(state);
        const choice = pick[side](out.request[side], battle.gameType);
        const result = choose(battle, pending, side, choice);
        if (!result.ok) continue;
        done = true;
        if (result.committed) {
          state = JSON.stringify(battle.toJSON()); pending = {};
          // the battle function answers a committed choice with the engine's own readout, not a reload of the state it saved: the two must be one
          assert.deepEqual(readout(battle), readout(loadBattle(JSON.parse(state))), `${kind} ${seed} turn ${battle.turn}: the readout survives a save`);
        } else pending = { ...pending, [side]: choice };
      }
      assert.ok(done, `${kind}: no legal choice found`);
    }
    assert.ok(out.ended, `${kind} ${seed}: the battle ended`);
    assert.ok(["p1", "p2", "tie"].includes(out.winner));
    const again = readout(replay(out.inputLog));
    assert.equal(noClock(again.log), noClock(out.log), `${kind} ${seed}: the replay is the same battle`);
    assert.equal(again.winner, out.winner);
  }
});

test("a doubles log from before 0.11.2, which wrote a locked move with its target, still replays", () => {
  const battle = startBattle({ formatid: formatId("m-c", "doubles"), seed: [1, 2, 3, 4], p1: { name: "가", team: TEAM }, p2: { name: "나", team: TEAM } });
  const play = (p1, p2) => { assert.ok(battle.choose("p1", p1), p1); assert.ok(battle.choose("p2", p2), p2); };
  play("team 2, 6, 3, 4", "team 5, 6, 3, 4");
  play("move 3 +1, move 2", "move 4, move 3");
  assert.equal(battle.p1.active[0].getLockedMove(), "solarbeam", "Solar Beam is charging");
  play("move 1, move 2", "move 3 +1, move 3");
  const { log, inputLog } = readout(battle);
  const old = inputLog.replace(/^>p1 move solarbeam,/m, ">p1 move solarbeam +1,");
  assert.notEqual(old, inputLog);
  assert.equal(noClock(readout(replay(old)).log), noClock(log));
});

test("each player sees their own secrets, spectators see neither", () => {
  const battle = startBattle({ formatid: formatId("m-c", "singles"), seed: [1, 1, 1, 1], p1: { name: "가", team: TEAM }, p2: { name: "나", team: TEAM } });
  choose(battle, {}, "p1", "team 1, 2, 3");
  choose(battle, { p1: "team 1, 2, 3" }, "p2", "team 4, 5, 6");
  const out = readout(battle);
  assert.match(out.sideLog.p1, /\|switch\|p1a: Garchomp\|Garchomp, L50, [MF]\|(?!100\/100)\d+\/\d+/, "own HP as it is");
  assert.match(out.spectatorLog, /\|switch\|p1a: Garchomp\|Garchomp, L50, [MF]\|100\/100/, "spectators read percentages");
  assert.match(out.sideLog.p2, /\|switch\|p1a: Garchomp\|Garchomp, L50, [MF]\|100\/100/, "the foe reads percentages");
  assert.equal(out.request.p2.side.pokemon[0].details, "Rotom-Wash, L50");
});

test("a wrong choice is refused with the engine's reason, and forfeit is replayable", () => {
  const formatid = formatId("m-c", "singles");
  const battle = startBattle({ formatid, seed: [3, 3, 3, 3], p1: { name: "가", team: TEAM }, p2: { name: "나", team: TEAM } });
  const wrong = choose(battle, {}, "p1", "move 9");
  assert.equal(wrong.ok, false);
  assert.match(wrong.error, /Invalid choice/);
  const waiting = choose(battle, {}, "p1", "team 1, 2, 3");
  assert.deepEqual(waiting, { ok: true, committed: false });
  forfeit(battle, "p1");
  const out = readout(battle);
  assert.equal(out.winner, "p2");
  assert.equal(readout(replay(out.inputLog)).winner, "p2");
  // a forfeit (or a timeout) is answered with this readout too, not a reload of the saved state
  assert.deepEqual(out, readout(loadBattle(JSON.parse(JSON.stringify(battle.toJSON())))));
});

// jsonb keeps keys in its own order: the state read back from the database is the same battle with its keys moved
const reorder = value => Array.isArray(value) ? value.map(reorder)
  : value && typeof value === "object" ? Object.fromEntries(Object.keys(value).reverse().map(k => [k, reorder(value[k])])) : value;

test("a choice on a request that has moved on is refused as stale, whatever order the stored state keeps its keys in", () => {
  const formatid = formatId("m-c", "singles");
  let state = startBattle({ formatid, seed: [2, 2, 2, 2], p1: { name: "가", team: TEAM }, p2: { name: "나", team: TEAM } }).toJSON();
  const asked = () => { const out = readout(loadBattle(JSON.parse(JSON.stringify(state)))); return requestKey(out.turn, out.request.p1); };
  const preview = asked();
  // the key the client sends (from a view built on the in-memory state) matches the state read back from the database
  assert.equal(choose(loadBattle(reorder(state)), {}, "p1", "team 1, 2, 3", preview).ok, true);
  const battle = loadBattle(state);
  choose(battle, {}, "p1", "team 1, 2, 3", preview);
  assert.equal(choose(battle, { p1: "team 1, 2, 3" }, "p2", "team 1, 2, 3").committed, true);
  state = reorder(battle.toJSON());
  // the team preview's answer arriving again (its response was lost) does not become turn 1's move
  const late = choose(loadBattle(state), {}, "p1", "move 1", preview);
  assert.equal(late.ok, false);
  assert.equal(late.stale, true);
  assert.equal(choose(loadBattle(state), {}, "p1", "move 1", asked()).ok, true);
  // a client that sends no key is still served
  assert.equal(choose(loadBattle(state), {}, "p1", "move 1").ok, true);
});

test("Showdown's default and auto are refused: in doubles they log no target and the battle would not replay", () => {
  const battle = startBattle({ formatid: formatId("m-c", "doubles"), seed: [1, 2, 3, 4], p1: { name: "가", team: TEAM }, p2: { name: "나", team: TEAM } });
  for (const choice of ["default", "auto", "team 1, 2, 3, 4, default", " Default "]) assert.equal(choose(battle, {}, "p1", choice).ok, false, choice);
  assert.equal(battle.inputLog.some(line => /default|auto/.test(line)), false);
});

test("two fall in doubles with one left on the bench: the second slot passes, so the choice is complete", () => {
  const memento = { ...TEAM[2], moves: ["Fake Out", "Flare Blitz", "Memento", "Parting Shot"] };
  const rotom = { ...TEAM[3], moves: ["Hydro Pump", "Protect", "Memento"] };
  const battle = startBattle({ formatid: formatId("m-c", "doubles"), seed: [1, 2, 3, 4], p1: { name: "가", team: TEAM }, p2: { name: "나", team: [memento, rotom, TEAM[4]] } });
  assert.equal(choose(battle, {}, "p1", "team 6, 5, 1, 2").ok, true);
  assert.equal(choose(battle, { p1: "team 6, 5, 1, 2" }, "p2", "team 1, 2, 3").committed, true);
  assert.equal(choose(battle, {}, "p1", "move 2, move 4").ok, true);
  assert.equal(choose(battle, { p1: "move 2, move 4" }, "p2", "move 3 1, move 3 1").committed, true);
  const request = battle.p2.activeRequest;
  assert.deepEqual(request.forceSwitch, [true, true], "Showdown asks both");
  assert.deepEqual([slotPasses(request, 0), slotPasses(request, 1)], [false, true]);
  assert.equal(explicit(request), "switch 3, pass");
  assert.equal(choose(battle, {}, "p2", "switch 3").ok, false, "one switch alone is incomplete");
  assert.equal(choose(battle, {}, "p2", explicit(request)).ok, true);
});

test("two players with one name: the side that won is the winner, after a save and a load too", () => {
  for (const loser of ["p1", "p2"]) {
    const battle = startBattle({ formatid: formatId("m-c", "singles"), seed: [4, 4, 4, 4], p1: { name: "같은 이름", team: TEAM }, p2: { name: "같은 이름", team: TEAM } });
    forfeit(battle, loser);
    const won = loser === "p1" ? "p2" : "p1";
    assert.equal(readout(battle).winner, won);
    assert.equal(readout(loadBattle(JSON.parse(JSON.stringify(battle.toJSON())))).winner, won);
    assert.equal(readout(replay(readout(battle).inputLog)).winner, won);
  }
});

test("a Mega brought with the Mega's own ability starts as its base form with a base ability, and gets the Mega's on evolving", () => {
  const formatid = formatId("m-c", "singles");
  const zard = set("Charizard-Mega-Y", "Charizardite Y", "Drought", ["Heat Wave", "Protect"], "Timid", { spa: 32, spe: 32 });
  const foe = set("Garchomp", "Choice Scarf", "Rough Skin", ["Earthquake"], "Jolly", { atk: 32, spe: 32 });
  const battle = startBattle({ formatid, seed: [1, 2, 3, 4], p1: { name: "a", team: [zard] }, p2: { name: "b", team: [foe] } });
  battle.makeChoices("team 1", "team 1");
  assert.equal(battle.p1.active[0].ability, "blaze");
  assert.ok(!battle.log.some(line => line.startsWith("|-weather|SunnyDay")), "no sun before it evolves");
  battle.makeChoices("move 2 mega", "move 1");
  assert.equal(battle.p1.active[0].ability, "drought");
});

/* 거꾸로 배틀 (2026-11-30): the same format with Showdown's Inverse Mod. One hit each way, read off the engine's own log */
const firstHit = (formatid, attacker, move, defender) => {
  const battle = startBattle({ formatid, seed: [1, 2, 3, 4], p1: { name: "a", team: [set(attacker.species, attacker.item, attacker.ability, [move], "Hardy", {})] }, p2: { name: "b", team: [set(defender.species, defender.item, defender.ability, ["Swords Dance"], "Hardy", { spe: 0 })] } });
  choose(battle, {}, "p1", "team 1"); choose(battle, { p1: "team 1" }, "p2", "team 1");
  const saved = loadBattle(JSON.parse(JSON.stringify(battle.toJSON())));
  choose(saved, {}, "p1", "move 1"); choose(saved, { p1: "move 1" }, "p2", "move 1");
  const line = readout(saved).log.split("\n").find(l => /^\|-(supereffective|resisted|immune)\|p2a/.test(l));
  return line ? line.split("|")[1] : "neutral";
};
test("거꾸로 배틀 inverts the type chart: weakness resists, resistance and type immunity hit ×2, an ability's immunity stands", () => {
  const chomp = { species: "Garchomp", item: "Life Orb", ability: "Rough Skin" }, roar = { species: "Incineroar", item: "Life Orb", ability: "Blaze" };
  const gengar = { species: "Gengar", item: "Leftovers", ability: "Cursed Body" }, rotom = { species: "Rotom-Wash", item: "Leftovers", ability: "Levitate" };
  for (const kind of ["singles"]) {
    const plain = formatId("m-c", kind), inverse = formatId("m-c", kind, true);
    assert.equal(inverse, plain + "inverse");
    assert.equal(firstHit(plain, chomp, "Earthquake", gengar), "-supereffective");
    assert.equal(firstHit(inverse, chomp, "Earthquake", gengar), "-resisted");
    assert.equal(firstHit(plain, roar, "Fake Out", gengar), "-immune");
    assert.equal(firstHit(inverse, roar, "Fake Out", gengar), "-supereffective");
    assert.equal(firstHit(inverse, roar, "Flare Blitz", rotom), "-supereffective");
    assert.equal(firstHit(inverse, chomp, "Earthquake", rotom), "-immune", "Levitate is an ability, not the chart");
  }
  assert.equal(formatId("m-c", "doubles", true), "gen9championsvgc2026regmcinverse");
  assert.equal(validateTeam(formatId("m-c", "doubles", true), TEAM), null);
  assert.equal(randomTeam(formatId("m-b", "singles", true)).length, 6);
  assert.ok(setPool(formatId("m-c", "singles", true)).length > 0);
});

// docs/SAMPLE_SETS.md 6장, "Partners in a random party"
test("a doubles random party holds the partner each of its sets needs", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const m = (species, item, ability, ...moves) => ({ species, item, ability, moves });
  const f = formatId("m-d", "doubles"), names = team => alone(f, team).map(x => x.species);
  const seeded = m("Sneasler", "Grassy Seed", "Unburden", "Close Combat"), dozo = m("Dondozo", "Leftovers", "Unaware", "Order Up");
  assert.deepEqual(names([seeded, dozo]), ["Sneasler", "Dondozo"]);
  assert.deepEqual(names([seeded, dozo, m("Rillaboom", "Miracle Seed", "Grassy Surge", "Fake Out"), m("Tatsugiri", "Tatsugirinite", "Commander", "Muddy Water")]), []);
  // the Mega's own weather counts, and a Mega's first ability needs nothing
  assert.deepEqual(names([m("Venusaur", "Focus Sash", "Chlorophyll", "Sludge Bomb"), m("Charizard", "Charizardite Y", "Blaze", "Heat Wave")]), []);
  assert.deepEqual(names([m("Venusaur", "Venusaurite", "Chlorophyll", "Sludge Bomb")]), []);
  const seen = new Set();
  for (const meta of [false, true]) for (let i = 0; i < 300; i++) {
    const team = randomTeam(f, random, { meta });
    assert.deepEqual(names(team), [], team.map(x => `${x.species} [${x.item}]`).join(", "));
    for (const x of team) seen.add(x.species);
  }
  assert.ok(["Dondozo", "Excadrill", "Sneasler"].every(s => seen.has(s)), "the sets that need a partner are still drawn");
  // where no partner can stand beside it, the Pokémon is still drawn
  const mc = formatId("m-c", "doubles");
  let raichu = 0;
  for (let i = 0; i < 1500 && !raichu; i++) raichu += randomTeam(mc, random).some(x => x.species === "Raichu-Alola");
  assert.ok(raichu);
});
